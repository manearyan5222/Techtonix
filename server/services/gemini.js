const { GoogleGenAI } = require('@google/genai');
require('dotenv').config();

const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

/**
 * Analyzes natural language input (and optional media base64) to produce structured post metadata
 */
async function analyzePostContent(rawText, mediaBase64 = null, mimeType = 'image/jpeg') {
  if (!ai) {
    console.warn('⚠️ GEMINI_API_KEY is not configured. Falling back to rule-based parser.');
    return fallbackAnalysis(rawText);
  }

  try {
    const prompt = `
You are Techtonix AI, an intelligent community information analyzer.
Analyze the following user input and extract structured information for a local community board post.

User Raw Input:
"${rawText}"

Rules for Extraction:
1. Category must be one of: "emergency", "lost", "announcement", "internship", "scholarship", "event", "local_issue", "other".
2. Urgency must be one of: "low", "medium", "high", "critical".
3. Suggested expiry hours: Emergency -> 24, Lost -> 168 (7d), Event -> estimated event end, Internship -> 336 (14d), Other -> 168 (7d).
4. Title must be concise (max 8 words).
5. Extract tags as array of strings.

Return ONLY valid JSON matching this schema:
{
  "title": "string",
  "category": "emergency|lost|announcement|internship|scholarship|event|local_issue|other",
  "summary": "string",
  "location": "string or null",
  "urgency": "low|medium|high|critical",
  "tags": ["string"],
  "suggested_expiry_hours": 24
}
`;

    const contents = [];
    if (mediaBase64) {
      contents.push({
        inlineData: {
          data: mediaBase64,
          mimeType: mimeType
        }
      });
    }
    contents.push(prompt);

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: contents,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const jsonText = response.text;
    const parsed = JSON.parse(jsonText);
    return parsed;
  } catch (err) {
    console.error('Gemini API Analysis error:', err.message);
    return fallbackAnalysis(rawText);
  }
}

function fallbackAnalysis(text) {
  const lower = (text || '').toLowerCase();
  let category = 'other';
  let hours = 168;

  if (lower.includes('lost') || lower.includes('found')) {
    category = 'lost';
    hours = 168;
  } else if (lower.includes('intern') || lower.includes('job') || lower.includes('hiring')) {
    category = 'internship';
    hours = 336;
  } else if (lower.includes('urgent') || lower.includes('emergency') || lower.includes('blood')) {
    category = 'emergency';
    hours = 24;
  } else if (lower.includes('event') || lower.includes('workshop') || lower.includes('hackathon')) {
    category = 'event';
    hours = 48;
  }

  return {
    title: text.length > 50 ? text.substring(0, 47) + '...' : text,
    category,
    summary: text,
    location: 'Campus Main Area',
    urgency: category === 'emergency' ? 'high' : 'medium',
    tags: [category, 'community'],
    suggested_expiry_hours: hours
  };
}

module.exports = { analyzePostContent };
