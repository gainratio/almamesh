/** One headed block of the file. Each line is printed, and extracted, as its own line of text. */
export interface AssistantSection {
  readonly heading: string;
  readonly lines: readonly string[];
}

/** The whole file as plain data: the PDF draws exactly this and adds no facts of its own. */
export interface AssistantFile {
  readonly title: string;
  readonly sections: readonly AssistantSection[];
}

/** How sure the birth time is. Never the time itself. */
export interface AssistantBirthTime {
  /** A `TIME_CONFIDENCE` key; absent on charts saved before the question was asked. */
  readonly confidence?: string;
  readonly rectified: boolean;
}

/** Who the chart belongs to, added only when the person ticked the box. An unknown value is ""; its line is left out. */
export interface AssistantBirthDetails {
  readonly name: string;
  readonly date: string;
  readonly time: string;
  readonly timeZone: string;
  readonly place: string;
}
