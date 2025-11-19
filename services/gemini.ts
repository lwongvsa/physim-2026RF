import { GoogleGenAI } from "@google/genai";
import { SimulationParams, ExperimentResult } from '../types';

// Initialize Gemini Client
const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export const explainPhysics = async (params: SimulationParams): Promise<string> => {
  if (!apiKey) return "API Key not configured.";

  const prompt = `
    As a physics professor, explain the "Ring Fountain" (or Worthington Jet) phenomenon based on the following simulation parameters:
    - Drop Height: ${params.dropHeight} cm
    - Ring Inner Radius: ${params.innerRadius} cm
    - Ring Outer Radius: ${params.outerRadius} cm
    - Ring Mass: ${params.mass} g

    Explain how these specific parameters likely affect the maximum height of the water jet. 
    Provide a concise theoretical prediction. Use simple markdown formatting.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: "You are a helpful physics tutor specializing in fluid dynamics.",
      }
    });
    return response.text || "No explanation available.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Failed to retrieve physics explanation. Please check your API key.";
  }
};

export const analyzeResults = async (results: ExperimentResult[]): Promise<string> => {
    if (!apiKey) return "API Key not configured.";
    if (results.length === 0) return "No data to analyze yet.";

    const dataSummary = results.map(r => 
        `H_drop=${r.params.dropHeight}cm, R_in=${r.params.innerRadius}cm, MaxH=${r.maxHeight.toFixed(1)}cm`
    ).join('\n');

    const prompt = `
      Analyze the following experimental data from a Ring Fountain simulation:
      ${dataSummary}

      Identify the trend between Drop Height/Ring Geometry and the Resulting Jet Max Height. 
      Does it follow expected physics scaling laws (e.g. H_jet ~ H_drop)?
      Keep it brief and insightful.
    `;

    try {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
        });
        return response.text || "No analysis available.";
      } catch (error) {
        console.error("Gemini API Error:", error);
        return "Failed to analyze results.";
      }
}
