import { getCompletionContent } from "@/lib/parsers/openai-response";

describe("getCompletionContent", () => {
  it("returns the first chat completion message", () => {
    expect(
      getCompletionContent({
        choices: [{ message: { content: '{"ingredients":[]}' } }],
      }),
    ).toBe('{"ingredients":[]}');
  });

  it("rejects malformed completion responses", () => {
    expect(() => getCompletionContent({ choices: [] })).toThrow(
      "Invalid response from OpenAI API",
    );
    expect(() =>
      getCompletionContent({
        choices: [{ message: { content: null } }],
      }),
    ).toThrow("No response from OpenAI API");
  });
});
