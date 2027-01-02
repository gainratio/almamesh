import type { TimeConfidence } from '@almamesh/constants';

/** One headed block of the file. Each line is printed, and extracted, as its own line of text. */
export interface AssistantSection {
  readonly heading: string;
  readonly lines: readonly string[];
}

/** The whole file as plain data: the PDF draws exactly this and adds no facts of its own. */
export interface AssistantFile {
  /** Without the extension. It names the chart by its signs and day, never the person: assistants show file names. */
  readonly baseName: string;
  readonly title: string;
  readonly sections: readonly AssistantSection[];
}

/**
 * How sure the birth time in the chart is, never the time itself: what the person answered, or
 * "fitted" (the wizard chose it to fit their life events), "changed" (they set another one by hand)
 * or "unrecorded" (saved before the app asked).
 */
export type AssistantBirthTime = TimeConfidence | 'fitted' | 'changed' | 'unrecorded';

/** Who the chart belongs to, added only when the person ticked the box. An unknown value is ""; its line is left out. */
export interface AssistantBirthDetails {
  readonly name: string;
  readonly date: string;
  readonly time: string;
  readonly timeZone: string;
  readonly place: string;
}
