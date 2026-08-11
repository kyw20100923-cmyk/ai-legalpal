import Anthropic from "@anthropic-ai/sdk";

let cached: Anthropic | undefined;

export function getAnthropicClient() {
  if (!cached) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error("ANTHROPIC_API_KEY 환경변수가 설정되지 않았습니다.");
    }
    cached = new Anthropic({ apiKey });
  }
  return cached;
}

export const CLASSIFY_MODEL = "claude-haiku-4-5";
export const GROUND_MODEL = "claude-sonnet-5";
