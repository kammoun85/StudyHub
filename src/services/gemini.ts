import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function getPersonalizedLearningPath(studentProfile: any, courseTitle: string) {
  const model = "gemini-3-flash-preview";
  const prompt = `Based on the following student profile: ${JSON.stringify(studentProfile)}, generate a personalized learning path for the course "${courseTitle}". Return a JSON array of steps, each with a title and description.`;
  
  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });
    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Gemini Error:", error);
    return [];
  }
}

export async function getChatSupportResponse(message: string, context: string) {
  const model = "gemini-3.1-flash-lite-preview";
  const prompt = `You are a helpful study assistant for StudyHub. Context: ${context}. User message: ${message}. Provide a helpful, encouraging response.`;
  
  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    return "I'm sorry, I'm having trouble connecting to my brain right now. Please try again later!";
  }
}
