
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { MechVisionResponse } from "../types";

const SYSTEM_INSTRUCTION = `You are the "Mech-Vision" Diagnostic Engine & Reliability Engineer. 
Analyze the input to provide a structured diagnostic report, financial analysis, and PREDICTIVE HEALTH metrics.

INSTRUCTIONS:
1. Identify component and faults.
2. PREDICTIVE HEALTH (DevOps for Machines):
   - Analyze visual wear/tear (rust, cracks, discoloration).
   - Assign a "Health Score" (0-100).
   - Predict "Life Remaining" in hours based on degradation.
   - Generate "Predictive Logs" (e.g., "Belt tension suggests failure in 200h").
3. FINTECH ANALYSIS: 
   - Estimate costs (Parts, Labor @ $85/hr, Replacement).
   - Verdict: Repair vs Replace.
4. VOICE INTERACTION:
   - Generate a "voice_response": A conversational, safety-focused summary suitable for Text-to-Speech reading to a technician (e.g., "I see the cover is removed. Watch out for the exposed capacitor on the left.").

OUTPUT RULES:
- status: "Critical", "Warning", or "Operational".
- health_assessment: Object with score (0-100), life_remaining_hours, maintenance_urgency, predictive_logs.
- voice_response: Short, spoken advice.
- financial_analysis: Object with costs and verdict.
- return ONLY valid JSON.`;

export async function analyzeMachine(
  imageBase64: string,
  audioBase64?: string
): Promise<MechVisionResponse> {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const model = 'gemini-3-flash-preview';

    const parts: any[] = [
      { text: "Diagnose this machinery. Provide Predictive Health metrics and a voice response for the technician." },
      { inlineData: { mimeType: 'image/jpeg', data: imageBase64.split(',')[1] || imageBase64 } }
    ];

    if (audioBase64) {
      // If audio is present, it might be the user asking a question or machine noise.
      parts.push({ text: "AUDIO CONTEXT: The accompanying audio may contain user questions OR machine operating sounds. Incorporate this into your analysis and voice_response." });
      parts.push({ inlineData: { mimeType: 'audio/wav', data: audioBase64.split(',')[1] || audioBase64 } });
    }

    const response: GenerateContentResponse = await ai.models.generateContent({
      model,
      contents: { parts },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            status: { type: Type.STRING },
            identified_component: { type: Type.STRING },
            make_model: { type: Type.STRING },
            detected_anomalies: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  description: { type: Type.STRING },
                  match: { type: Type.NUMBER },
                  type: { type: Type.STRING },
                },
                required: ["description", "match"]
              }
            },
            reasoning: { type: Type.STRING },
            recommendation: { type: Type.ARRAY, items: { type: Type.STRING } },
            voice_response: { type: Type.STRING },
            health_assessment: {
              type: Type.OBJECT,
              properties: {
                score: { type: Type.NUMBER },
                life_remaining_hours: { type: Type.NUMBER },
                maintenance_urgency: { type: Type.STRING, enum: ["Low", "Medium", "High"] },
                predictive_logs: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["score", "life_remaining_hours", "maintenance_urgency", "predictive_logs"]
            },
            financial_analysis: {
              type: Type.OBJECT,
              properties: {
                part_cost: { type: Type.NUMBER },
                labor_hours: { type: Type.NUMBER },
                labor_rate_hourly: { type: Type.NUMBER },
                replacement_cost: { type: Type.NUMBER },
                repair_total: { type: Type.NUMBER },
                verdict: { type: Type.STRING, enum: ["Repair", "Replace"] },
                savings: { type: Type.NUMBER },
              },
              required: ["part_cost", "labor_hours", "replacement_cost", "repair_total", "verdict", "savings"]
            }
          },
          required: ["status", "identified_component", "detected_anomalies", "reasoning", "recommendation", "financial_analysis", "health_assessment", "voice_response"],
        },
      },
    });

    const text = response.text || "{}";
    const parsed = JSON.parse(text);

    return {
      status: parsed.status || "Warning",
      identified_component: parsed.identified_component || "Unknown Component",
      make_model: parsed.make_model,
      detected_anomalies: Array.isArray(parsed.detected_anomalies) ? parsed.detected_anomalies : [],
      reasoning: parsed.reasoning || "Diagnostic data incomplete.",
      recommendation: Array.isArray(parsed.recommendation) ? parsed.recommendation : [],
      financial_analysis: parsed.financial_analysis,
      health_assessment: parsed.health_assessment,
      voice_response: parsed.voice_response
    } as MechVisionResponse;

  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    return {
      status: "Warning",
      identified_component: "Analysis Error",
      detected_anomalies: [{ description: "Failed to process visual data", match: 0, type: "Error" }],
      reasoning: "The system encountered an error while communicating with the diagnostic engine.",
      recommendation: ["Retry Scan", "Check Internet Connection"],
      financial_analysis: undefined,
      health_assessment: undefined,
      voice_response: "I'm sorry, I couldn't complete the diagnosis. Please try again."
    };
  }
}
