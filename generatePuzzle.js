import { GoogleGenAI } from "@google/genai";
import { checkPuzzle } from "./checkPuzzle.js";

const ai = new GoogleGenAI({});

const schema = {
  type: "object",
  properties: {
    goal: { type: "string", description: "What the code is supposed to do" },
    code: { type: "string", description: "The broken code, with no comments" },
    fixedCode: { type: "string", description: "The same code with only the bug fixed" },
    expected: { type: "string", description: "What it should print" },
    actual: { type: "string", description: "What the broken code really prints, or the error" },
    explanation: { type: "string", description: "What the bug is and how to fix it" },
  },
  required: ["goal", "code", "fixedCode", "expected", "actual", "explanation"],
};

export async function generatePuzzle(topic, recent = []) { 
  const result = await ai.interactions.create(
    {
      model: "gemini-3.5-flash-lite",
      input: `Write a beginner JavaScript debugging puzzle about ${topic}.
Use 3 to 10 lines of code that prints its result with console.log.
The code must contain exactly one real bug, so what it prints is different from what it should print.
The code must run without crashing and print exactly one line: a number, a string, true, false, undefined or NaN.
Write expected and actual exactly as console.log prints them.
Don't hint at the bug in the goal or in code comments.
Put each statement on its own line, with normal indentation.
Make it clearly different from these recent puzzles:
${recent.map((p) => `- ${p.goal}`).join("\n") || "(none yet)"}`,
      response_format: { type: "text", mime_type: "application/json", schema },
    },
    { maxRetries: 0, timeout: 30000 }
  );
  return JSON.parse(result.output_text);
}