/**
 * Chat Types for Assistant UI Integration
 * TypeScript interfaces for chat threads, messages, and streaming
 *
 * @packageDocumentation
 */

// ============================================================================
// Chat Thread Types
// ============================================================================

/**
 * A time-travel pin (spec 2026-10-08, Data and storage): the period a thread is
 * about. Only a Day pin carries a place; its coordinates never reach the model.
 */
export interface ChatThreadAsOf {
  readonly start: string;
  readonly end: string;
  readonly granularity: 'day' | 'month' | 'year';
  readonly place?: {
    readonly label: string;
    readonly timezone: string;
    readonly latitude: number;
    readonly longitude: number;
  };
}

/**
 * Chat thread metadata
 * Represents a conversation thread without messages.
 *
 * Local-first: every thread belongs to a named profile (person) on this device
 * via `profile_id`, mirroring how charts are scoped per profile. `chart_id`
 * optionally links the thread to the chart it was opened from.
 */
export interface ChatThread {
  id: string;
  /** The profile (person) this thread belongs to — local-first per-person scope. */
  profile_id: string;
  /** Optional chart the conversation was opened from. */
  chart_id?: string;
  title: string | null;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
  message_count: number;
  /** Set only on a time-travel thread: the period its answers are about. */
  as_of?: ChatThreadAsOf;
}

/** Plain answer text inside a message's ordered parts. */
export interface ChatTextPart {
  readonly type: 'text';
  readonly text: string;
}

/** 'skipped': answered without running (past the round's cap); shown as a neutral row, never an error. */
export type ChatToolCallStatus = 'complete' | 'error' | 'skipped';

/**
 * One tool call the assistant made while answering, shown to the user. `result`
 * is the tool's sanitized JSON value, never a raw engine value. The model received
 * it without the city the person lives in now (apps/web homePrivacy.ts).
 */
export interface ChatToolCallPart {
  readonly type: 'tool-call';
  /** 1..128 characters. */
  readonly toolCallId: string;
  /** Matches /^[A-Za-z0-9_-]{1,64}$/. */
  readonly toolName: string;
  /** A plain JSON object. */
  readonly args: Readonly<Record<string, unknown>>;
  /** A JSON value: the tool's sanitized result. */
  readonly result?: unknown;
  readonly status: ChatToolCallStatus;
}

export type ChatMessagePart = ChatTextPart | ChatToolCallPart;

/**
 * Chat message within a thread
 */
export interface ChatMessage {
  id: string;
  thread_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  created_at: string;
  token_count?: number;
  /**
   * Marks a failed-turn notice (e.g. "the model could not answer"). Error
   * turns render as error bubbles in the UI but are EXCLUDED from the
   * model-visible history — feeding an error notice back to the model as a
   * prior assistant turn poisons every subsequent answer.
   */
  error?: true;
  /**
   * Ordered text and tool-call parts (chat store v4). Optional: messages saved
   * before v4 have none, and `content` stays the model-visible text either way.
   */
  readonly parts?: readonly ChatMessagePart[];
  /**
   * Why an error notice was shown, when it matters later. 'app_updated': a stale
   * chunk stopped this turn's send; after the reload the question before it goes
   * back into the composer (2026-10-13).
   */
  readonly notice?: 'app_updated';
  /**
   * Set on a one-line pointer (role 'system') left where a turn was moved from: the thread it
   * moved to. A chat-initiated trip takes its question and answer along (2026-10-14).
   */
  readonly moved_to?: string;
}

/** One grounded fact retained by a rolling chat summary. */
export interface ChatSummaryItem {
  readonly text: string;
  /** Raw messages that support this item. They remain stored verbatim. */
  readonly source_message_ids: readonly string[];
}

/** Generator identity without credentials or other secret configuration. */
export interface ChatSummaryGenerator {
  readonly kind: 'llm';
  readonly model?: string;
  readonly prompt_schema_version: number;
}

/** Provider-produced content before source/provenance validation. */
export interface ChatSummaryDraft {
  readonly items: readonly ChatSummaryItem[];
  readonly open_questions: readonly string[];
}

/**
 * Durable rolling memory for one thread. Raw messages are authoritative; this
 * compact view is accepted only while its SHA-256 source hash still matches.
 */
export interface ChatThreadSummary extends ChatSummaryDraft {
  readonly thread_id: string;
  readonly profile_id: string;
  readonly source_message_ids: readonly string[];
  readonly source_hash: string;
  readonly source_message_count: number;
  readonly through_message_id: string;
  readonly generated_at: string;
  readonly generator: ChatSummaryGenerator;
}

/**
 * Chat thread with all messages included
 */
export interface ChatThreadWithMessages extends ChatThread {
  messages: ChatMessage[];
}

// ============================================================================
// Streaming Event Types
// ============================================================================

/**
 * Streaming token event during message generation
 */
export interface StreamingToken {
  content: string;
}

/**
 * Streaming completion event when message is fully generated
 */
export interface StreamingDone {
  message_id: string;
  token_count: number;
}

/**
 * Streaming error event
 */
export interface StreamingError {
  code: string;
  message: string;
  retryable: boolean;
}
