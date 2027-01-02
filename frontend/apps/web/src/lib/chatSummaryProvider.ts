import {
  applyChatSettings,
  CHAT_SUMMARY_PROMPT_SCHEMA_VERSION,
  generateChatSummaryDraft,
  resolveProviderConfig,
  type ChatSummaryPlan,
  type LlmEnv,
} from '@almamesh/llm';
import { getCurrentPlace, useChatStore, useProfilesStore } from '@almamesh/store';
import type { ChatSummarizeFn, ChatSummaryGenerationResult } from '../hooks/useChatThread';
import { savedHomes, textsForAi, toldPlace } from './homePrivacy';

function readChatSummaryLlmEnv(): LlmEnv {
  const env = import.meta.env as unknown as Record<string, string | undefined>;
  return applyChatSettings({
    VITE_LLM_API_BASE: env.VITE_LLM_API_BASE,
    VITE_LLM_API_KEY: env.VITE_LLM_API_KEY,
    VITE_LLM_MODEL: env.VITE_LLM_MODEL,
    VITE_LLM_PRIVACY_MODE: env.VITE_LLM_PRIVACY_MODE,
    VITE_LLM_ENGINE: env.VITE_LLM_ENGINE,
  });
}

/**
 * Generate one optional rolling-memory draft with the same explicitly
 * configured chat provider. Planning, validation, and persistence stay local.
 */
function resolvedChatConfig() {
  const config = resolveProviderConfig(readChatSummaryLlmEnv());
  return config;
}

function configFingerprint(config: ReturnType<typeof resolvedChatConfig>): string {
  // Kept in memory only. Including the credential is intentional: rotating the
  // key invalidates a queued job just like changing endpoint/model/privacy.
  return JSON.stringify([
    config.engine,
    config.baseUrl,
    config.model,
    config.privacyMode,
    config.apiKey ?? '',
  ]);
}

/** The plan as the AI may read it: nothing in it says where the person lives now (homePrivacy.ts). */
function planForAi(plan: ChatSummaryPlan): ChatSummaryPlan {
  const home = getCurrentPlace(useProfilesStore.getState().profiles[plan.profile_id]);
  const homes = home ? [home.label] : [];
  const trip = toldPlace(useChatStore.getState().threads[plan.thread_id]?.as_of?.place, homes);
  const { answer, recalled } = textsForAi([...homes, ...savedHomes(plan.profile_id)], trip?.label);
  const previous = plan.previous_summary;
  return {
    ...plan,
    messages_to_summarize: plan.messages_to_summarize.map((message) => (message.role === 'assistant' ? { ...message, content: answer(message.content) } : message)),
    ...(previous ? { previous_summary: {
      ...previous,
      items: previous.items.map((item) => ({ ...item, text: recalled(item.text) })),
      open_questions: previous.open_questions.map(recalled),
    } } : {}),
  };
}

/** Bind one immutable provider snapshot before a summary job is detached. */
export function prepareProviderChatSummary(): ChatSummarizeFn {
  const config = resolvedChatConfig();
  const fingerprint = configFingerprint(config);
  return async (
    plan: ChatSummaryPlan,
    signal?: AbortSignal,
  ): Promise<ChatSummaryGenerationResult> => {
    if (signal?.aborted || configFingerprint(resolvedChatConfig()) !== fingerprint) {
      throw new DOMException('Chat summary provider changed', 'AbortError');
    }
    return {
      draft: await generateChatSummaryDraft({
        plan: planForAi(plan),
        config,
        ...(signal === undefined ? {} : { signal }),
      }),
      generator: {
        kind: 'llm',
        model: config.model,
        prompt_schema_version: CHAT_SUMMARY_PROMPT_SCHEMA_VERSION,
      },
    };
  };
}

const generateWithCurrentProvider: ChatSummarizeFn = async (plan, signal) =>
  prepareProviderChatSummary()(plan, signal);

/** Back-compatible callable plus a synchronous binding hook used by chat. */
export const generateProviderChatSummary: ChatSummarizeFn = Object.assign(
  generateWithCurrentProvider,
  { prepare: prepareProviderChatSummary },
);
