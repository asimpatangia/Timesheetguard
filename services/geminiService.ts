
import { GoogleGenAI, Type } from "@google/genai";

/**
 * Transcribes audio and analyzes incident details.
 * In a real app, you'd send an audio blob. 
 * Here we simulate the prompt logic for the incident reporting.
 */
export const processIncidentVoice = async (audioBase64?: string, textComment?: string) => {
  // Always initialize with the named parameter and direct process.env.API_KEY before generating content
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `
    Analyze this incident report from a telecom tower security guard.
    Original Comment: "${textComment || 'No text provided'}"
    
    Extract a formal transcription and summarize the issue clearly. 
    If audio was provided (simulated), include any urgent safety warnings.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            transcription: { type: Type.STRING },
            summary: { type: Type.STRING },
            urgency: { type: Type.STRING, enum: ["LOW", "MEDIUM", "HIGH"] }
          },
          required: ["transcription", "summary", "urgency"]
        }
      }
    });

    // Access .text property directly from the response
    const text = response.text;
    if (!text) throw new Error("No response text returned");
    
    return JSON.parse(text);
  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
      transcription: textComment || "Could not transcribe audio",
      summary: "Manual entry report",
      urgency: "MEDIUM"
    };
  }
};
