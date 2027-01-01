import { describe, expect, it } from "vitest";

import {
  buildChatMessages,
  GROUNDING_RULE,
  LAYMAN_CHAT_REGISTER,
  OUTPUT_DISCIPLINE_RULES,
  PRIVACY_RULE,
  REFLECTION_RULE,
} from "../index";
import { REPORT_CHART } from "./report-fixture";

// The PDF a person hands to their own AI assistant prints these same rules, so
// each one must be the text the in-app chat really sends, not a second copy.
const chatPrompt = buildChatMessages(REPORT_CHART, "What about work?")
  .map((message) => message.content)
  .join("\n");

describe("rules shared by the in-app chat and the assistant file", () => {
  it.each([
    ["GROUNDING_RULE", GROUNDING_RULE],
    ["REFLECTION_RULE", REFLECTION_RULE],
    ["OUTPUT_DISCIPLINE_RULES", OUTPUT_DISCIPLINE_RULES],
    ["PRIVACY_RULE", PRIVACY_RULE],
    ["LAYMAN_CHAT_REGISTER", LAYMAN_CHAT_REGISTER],
  ])("the chat prompt carries %s verbatim", (_name, rule) => {
    expect(rule).toBeTruthy();
    expect(chatPrompt).toContain(rule);
  });
});
