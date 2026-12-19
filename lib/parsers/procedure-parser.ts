import type { ParsedProcedure } from "@/lib/types/recipe";
import { getCompletionContent, isRecord } from "@/lib/parsers/openai-response";

export async function parseProcedures(text: string): Promise<ParsedProcedure[]> {
  if (!text.trim()) return [];

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const prompt = `Parse the following cooking procedure text into ordered steps. Extract step numbers and instructions.

IMPORTANT: Retain the original language of the input text. Do not translate or change the language of the instructions.

Return a JSON object with a "procedures" array where each step has:
- step_number: number (the step number, starting from 1)
- instruction: string (the instruction text, in the same language as the input)

Procedure text:
${text}

Return only valid JSON object with a "procedures" array, no markdown, no code blocks. Example format:
{"procedures": [{"step_number": 1, "instruction": "Mix flour and water"}, {"step_number": 2, "instruction": "Knead the dough"}]}
`;

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are a helpful assistant that parses cooking procedures into structured JSON format. Always return valid JSON objects with a procedures array. Always retain the original language of the input text - do not translate or change the language.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.3,
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`OpenAI API error: ${error}`);
    }

    const data: unknown = await response.json();
    const content = getCompletionContent(data);

    // Parse the JSON response
    const parsed: unknown = JSON.parse(content);
    const procedures =
      isRecord(parsed) && Array.isArray(parsed.procedures)
        ? parsed.procedures
        : [];
    
    return procedures.map((value) => {
      const procedure = isRecord(value) ? value : {};
      return {
        step_number: Number(procedure.step_number) || 0,
        instruction:
          typeof procedure.instruction === "string"
            ? procedure.instruction
            : "",
      };
    });
  } catch (error) {
    console.error("Error parsing procedures:", error);
    throw new Error(`Failed to parse procedures: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}

