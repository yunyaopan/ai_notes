export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function getCompletionContent(data: unknown): string {
  if (!isRecord(data) || !Array.isArray(data.choices)) {
    throw new Error("Invalid response from OpenAI API");
  }

  const choice = data.choices[0];
  if (!isRecord(choice) || !isRecord(choice.message)) {
    throw new Error("Invalid response from OpenAI API");
  }

  const content = choice.message.content;
  if (typeof content !== "string" || !content) {
    throw new Error("No response from OpenAI API");
  }

  return content;
}
