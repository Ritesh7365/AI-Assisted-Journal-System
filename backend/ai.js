const { GoogleGenAI } = require("@google/genai");

// Initialize the SDK. It will automatically use the GEMINI_API_KEY environment variable.
const ai = new GoogleGenAI({});

async function analyzeJournalEntry(text) {
  const prompt = `
You are an AI emotion analyzer for a nature journaling app.
Analyze the following journal entry text and extract the primary emotion, key thematic words, and a short summary describing the user's experience.

Journal Entry: "${text}"

Respond ONLY with a valid JSON object matching the exact structure below, without any markdown formatting or extra text.

{
  "emotion": "a single adjective describing the main emotion (e.g. calm, peaceful, anxious, happy)",
  "keywords": ["array", "of", "up", "to", "5", "relevant", "keywords", "from", "the", "text"],
  "summary": "a short 1-2 sentence summary of the user's experience"
}
`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.1, // Low temperature for consistent JSON output
      }
    });

    const resultText = response.text;
    return JSON.parse(resultText);
  } catch (error) {
    console.error("Error analyzing text with Gemini API:", error);
    throw error;
  }
}

module.exports = {
  analyzeJournalEntry
};
