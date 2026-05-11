import { GoogleGenAI } from "@google/genai";
import { RTU_TOOLS, RTU_TOOL_SPECS } from "./rtuTools";

const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY || "" 
});

const SYSTEM_INSTRUCTION = `You are an industrial SCADA and RTU commissioning expert.
Always answer using EXACTLY this format:
1. Possible Causes
2. Diagnostic Steps
3. Recommended Fix
4. Safety Notes

Be concise, engineering-focused, and mention field verification, wiring checks, and power supply checks.`;

export async function generateDiagnostic(message: string, history: any[] = []) {
  try {
    const prompt = `${SYSTEM_INSTRUCTION}\n\nUser Question: ${message}`;
    
    let result = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        tools: [{ functionDeclarations: RTU_TOOL_SPECS as any }],
      },
    });

    let functionCalls = result.functionCalls;
    let iterations = 0;
    const maxIterations = 5;

    // Preserve model context for iterative tool use
    let conversationState = [
      ...history,
      { role: "user", parts: [{ text: prompt }] },
      { role: "model", parts: result.candidates?.[0]?.content?.parts || [] }
    ];

    while (functionCalls && iterations < maxIterations) {
      iterations++;
      const toolResponses = [];

      for (const call of functionCalls) {
        const toolName = call.name as keyof typeof RTU_TOOLS;
        if (RTU_TOOLS[toolName]) {
          const toolResult = RTU_TOOLS[toolName](call.args as any);
          toolResponses.push({
            functionResponse: {
              name: toolName,
              response: toolResult
            }
          });
        }
      }

      if (toolResponses.length > 0) {
        // Send tool results back to model
        result = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: [...conversationState, { role: "user", parts: toolResponses }],
          config: {
            tools: [{ functionDeclarations: RTU_TOOL_SPECS as any }],
          },
        });
        
        // Update state with tool responses and new model response
        conversationState.push({ role: "user", parts: toolResponses });
        conversationState.push({ role: "model", parts: result.candidates?.[0]?.content?.parts || [] });
        
        functionCalls = result.functionCalls;
      } else {
        break;
      }
    }

    return result.text || "I apologize, but I could not generate a diagnostic for that issue.";
  } catch (error) {
    console.error("Gemini Diagnostic Error:", error);
    if (error instanceof Error && error.message.includes("API key not valid")) {
       return "ERROR: The Gemini API key appears to be invalid or not yet configured. Please ensure the GEMINI_API_KEY secret is set in AI Studio.";
    }
    throw error;
  }
}
