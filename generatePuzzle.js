import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({});

const schema = {
  type: "object",
  properties: {
    goal: { type: "string", description: "What the code is supposed to do" },
    code: { type: "string", description: "The broken code, with no comments" },
    expected: { type: "string", description: "What it should print" },
    actual: { type: "string", description: "What the broken code really prints, or the error" },
    explanation: { type: "string", description: "What the bug is and how to fix it" },
  },
  required: ["goal", "code", "expected", "actual", "explanation"],
};

export async function generatePuzzle(topic) {
  const result = await ai.interactions.create(
    {
      model: "gemini-3.5-flash-lite",
      input: `Write a beginner JavaScript debugging puzzle about ${topic}.
Use 3 to 10 lines of code that prints its result with console.log.
The code must contain exactly one real bug, so what it prints is different from what it should print.
Don't hint at the bug in the goal or in code comments.`,
      response_format: { type: "text", mime_type: "application/json", schema },
    },
    { maxRetries: 0, timeout: 30000 }
  );
  return JSON.parse(result.output_text);
}