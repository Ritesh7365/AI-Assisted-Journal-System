require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./database');
const { analyzeJournalEntry } = require('./ai');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// In-memory cache for analysis results. Key: text, Value: analysis object
const analysisCache = new Map();

// POST /api/journal - Create entry
app.post('/api/journal', (req, res) => {
  const { userId, ambience, text, emotion, summary, keywords } = req.body;

  if (!userId || !text) {
    return res.status(400).json({ error: 'userId and text are required fields' });
  }

  // Use a transaction-like approach or parallel insertions if keywords are present
  db.run(
    `INSERT INTO journals (userId, ambience, text, emotion, summary) VALUES (?, ?, ?, ?, ?)`,
    [userId, ambience, text, emotion, summary],
    function (err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      const journalId = this.lastID;
      
      // If keywords were provided (e.g., from prior analysis), insert them
      if (keywords && Array.isArray(keywords) && keywords.length > 0) {
        const stmt = db.prepare(`INSERT INTO journal_keywords (journalId, keyword) VALUES (?, ?)`);
        keywords.forEach(kw => {
          stmt.run([journalId, kw]);
        });
        stmt.finalize();
      }

      res.status(201).json({ id: journalId, message: 'Journal entry created successfully' });
    }
  );
});

// GET /api/journal/:userId - Get all entries
app.get('/api/journal/:userId', (req, res) => {
  const { userId } = req.params;

  db.all(
    `SELECT * FROM journals WHERE userId = ? ORDER BY createdAt DESC`,
    [userId],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json(rows);
    }
  );
});

// POST /api/journal/analyze - LLM Emotion Analysis
app.post('/api/journal/analyze', async (req, res) => {
  const { text } = req.body;

  if (!text) {
    return res.status(400).json({ error: 'text is required for analysis' });
  }

  // Check cache to reduce LLM cost and latency
  if (analysisCache.has(text)) {
    console.log('Serving analysis from cache');
    return res.json(analysisCache.get(text));
  }

  try {
    // Determine whether to use mock or real API based on presence of API KEY
    let analysisResult;
    if (process.env.GEMINI_API_KEY) {
        analysisResult = await analyzeJournalEntry(text);
    } else {
        console.warn("WARNING: GEMINI_API_KEY is missing. Using mock analysis.");
        // Mock analysis for development if key is missing
        await new Promise(resolve => setTimeout(resolve, 800)); // Simulate delay
        analysisResult = {
            emotion: "calm",
            keywords: ["nature", "peace", "reflection"],
            summary: "User experienced a peaceful moment connecting with nature."
        };
    }

    // Save to cache
    analysisCache.set(text, analysisResult);

    // Prevent cache from growing indefinitely (simple LRU-like behavior would be better, but this works for demo)
    if (analysisCache.size > 1000) {
        const firstKey = analysisCache.keys().next().value;
        analysisCache.delete(firstKey);
    }

    res.json(analysisResult);
  } catch (error) {
    res.status(500).json({ error: 'Failed to analyze text' });
  }
});

// GET /api/journal/insights/:userId - Insights API
app.get('/api/journal/insights/:userId', (req, res) => {
  const { userId } = req.params;

  // We need to run multiple queries to gather insights. 
  // We'll use promises with sqlite to make it cleaner.
  
  const getStats = () => new Promise((resolve, reject) => {
    db.get(
      `SELECT 
        COUNT(*) as totalEntries, 
        (SELECT emotion FROM journals WHERE userId = ? AND emotion IS NOT NULL GROUP BY emotion ORDER BY COUNT(*) DESC LIMIT 1) as topEmotion,
        (SELECT ambience FROM journals WHERE userId = ? AND ambience IS NOT NULL GROUP BY ambience ORDER BY COUNT(*) DESC LIMIT 1) as mostUsedAmbience
       FROM journals WHERE userId = ?`,
       [userId, userId, userId],
       (err, row) => err ? reject(err) : resolve(row)
    );
  });

  const getRecentKeywords = () => new Promise((resolve, reject) => {
    db.all(
        `SELECT jk.keyword 
         FROM journal_keywords jk
         JOIN journals j ON jk.journalId = j.id
         WHERE j.userId = ? 
         ORDER BY j.createdAt DESC 
         LIMIT 20`,
         [userId],
         (err, rows) => {
            if (err) return reject(err);
            
            // Extract unique keywords, taking top 5 recent unique ones
            const uniqueKeywords = [...new Set(rows.map(r => r.keyword))].slice(0, 5);
            resolve(uniqueKeywords);
         }
    );
  });

  Promise.all([getStats(), getRecentKeywords()])
    .then(([stats, recentKeywords]) => {
        res.json({
            totalEntries: stats.totalEntries || 0,
            topEmotion: stats.topEmotion || null,
            mostUsedAmbience: stats.mostUsedAmbience || null,
            recentKeywords: recentKeywords
        });
    })
    .catch(err => {
        res.status(500).json({ error: err.message });
    });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
