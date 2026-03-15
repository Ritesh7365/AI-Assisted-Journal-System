import { useState, useEffect } from 'react';
import axios from 'axios';
import { Sparkles, BookOpen, BarChart2, Send } from 'lucide-react';
import './App.css';

const API_BASE = 'http://localhost:5000/api';

function App() {
  const [userId, setUserId] = useState('user123');
  const [entries, setEntries] = useState([]);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(false);
  const [analyzingId, setAnalyzingId] = useState(null);

  // Form State
  const [ambience, setAmbience] = useState('forest');
  const [text, setText] = useState('');

  useEffect(() => {
    fetchEntries();
    fetchInsights();
  }, [userId]);

  const fetchEntries = async () => {
    try {
      const res = await axios.get(`${API_BASE}/journal/${userId}`);
      setEntries(res.data);
    } catch (error) {
      console.error('Error fetching entries:', error);
    }
  };

  const fetchInsights = async () => {
    try {
      const res = await axios.get(`${API_BASE}/journal/insights/${userId}`);
      setInsights(res.data);
    } catch (error) {
      console.error('Error fetching insights:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;

    setLoading(true);
    try {
      await axios.post(`${API_BASE}/journal`, {
        userId,
        ambience,
        text
      });
      setText('');
      fetchEntries();
      fetchInsights();
    } catch (error) {
      console.error('Error submitting entry:', error);
      alert('Failed to save entry');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = async (entryId, entryText) => {
    setAnalyzingId(entryId);
    try {
      const res = await axios.post(`${API_BASE}/journal/analyze`, { text: entryText });
      const analysis = res.data;
      
      // Update local state to show analysis immediately
      setEntries(entries.map(entry => 
        entry.id === entryId 
          ? { ...entry, emotion: analysis.emotion, summary: analysis.summary } 
          : entry
      ));
      
      // Refresh insights as they might have changed
      fetchInsights();

    } catch (error) {
      console.error('Error analyzing entry:', error);
      alert('Analysis failed');
    } finally {
      setAnalyzingId(null);
    }
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1 className="app-title">
          <Sparkles className="icon-sparkle" size={28} />
          ArvyaX Nature Journal
        </h1>
        <div className="user-id-input">
          <label htmlFor="userId">User ID:</label>
          <input 
            type="text" 
            id="userId" 
            value={userId} 
            onChange={(e) => setUserId(e.target.value)} 
          />
        </div>
      </header>

      <main className="main-grid">
        <div className="left-column">
          {/* Write Entry Form */}
          <div className="card">
            <h2><BookOpen size={20} /> Write Journal Entry</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Ambience Session</label>
                <select value={ambience} onChange={(e) => setAmbience(e.target.value)}>
                  <option value="forest">Forest Retreat</option>
                  <option value="ocean">Ocean Waves</option>
                  <option value="mountain">Mountain Breeze</option>
                </select>
              </div>
              <div className="form-group">
                <label>How do you feel after the session?</label>
                <textarea 
                  value={text} 
                  onChange={(e) => setText(e.target.value)}
                  placeholder="I felt calm today after listening to the rain..."
                />
              </div>
              <button type="submit" disabled={loading || !text.trim()}>
                <Send size={16} />
                {loading ? 'Saving...' : 'Save Entry'}
              </button>
            </form>
          </div>

          {/* Previous Entries List */}
          <div className="card">
            <h2>Previous Entries ({entries.length})</h2>
            <div className="journal-list">
              {entries.length === 0 ? (
                <p>No entries yet. Write your first journal above!</p>
              ) : (
                entries.map(entry => (
                  <div key={entry.id} className="journal-item">
                    <div className="journal-header">
                      <span className="ambience-badge">🌿 {entry.ambience}</span>
                      <span className="date">{new Date(entry.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="journal-text">{entry.text}</p>
                    
                    {entry.emotion ? (
                      <div className="analysis-result">
                        <h4>AI Analysis</h4>
                        <span className="tag emotion">{entry.emotion}</span>
                        <p>{entry.summary}</p>
                      </div>
                    ) : (
                      <button 
                        className="btn-secondary" 
                        onClick={() => handleAnalyze(entry.id, entry.text)}
                        disabled={analyzingId === entry.id}
                      >
                        <Sparkles size={16} />
                        {analyzingId === entry.id ? 'Analyzing...' : 'Analyze Emotion'}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Insights */}
        <div className="right-column">
          <div className="card">
            <h2><BarChart2 size={20} /> Mental State Insights</h2>
            {insights ? (
              <>
                <div className="insights-grid">
                  <div className="insight-stat">
                    <span className="label">Total Entries</span>
                    <span className="value">{insights.totalEntries}</span>
                  </div>
                  <div className="insight-stat">
                    <span className="label">Top Emotion</span>
                    <span className="value">{insights.topEmotion || '-'}</span>
                  </div>
                  <div className="insight-stat" style={{ gridColumn: 'span 2' }}>
                    <span className="label">Most Used Ambience</span>
                    <span className="value" style={{ textTransform: 'capitalize' }}>
                      {insights.mostUsedAmbience || '-'}
                    </span>
                  </div>
                </div>
                
                {insights.recentKeywords && insights.recentKeywords.length > 0 && (
                  <div className="recent-keywords">
                    <span className="label" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: '#718096' }}>
                      Recent Themes
                    </span>
                    <div className="keywords-list">
                      {insights.recentKeywords.map((kw, i) => (
                        <span key={i} className="tag">{kw}</span>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p>Loading insights...</p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
