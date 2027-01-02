/**
 * The assistant file as a PDF: one line of data, one line of real, selectable
 * text, in order. It typesets what it is given and holds no wording of its own.
 */
import type { ReactElement } from 'react';
import { Document, Page, StyleSheet, Text } from '@react-pdf/renderer';

import { containsDevanagari, glyphSafe } from '../report-pdf/glyphSafe';
import { PageFooter } from '../report-pdf/PageFooter';
import {
  DevanagariContext,
  FONT_BODY,
  FONT_DEVANAGARI,
  FONT_DISPLAY,
  palette,
  space,
  type as typeScale,
  useReportStyles,
} from '../report-pdf/theme';
import type { AssistantFile } from './types';

/** Points a heading or label needs under it, so it never sits alone at the foot of a page. */
const KEEP_WITH_NEXT = 40;
/** A label ends in a colon and fits on one line; anything longer is a sentence. */
const LABEL_MAX_CHARS = 90;

const styles = StyleSheet.create({
  /** Draws "fi" as two letters. Joined into one sign, some assistants' PDF readers keep only the "f". */
  separateLetters: { fontFeatureSettings: { liga: 0 } },
  title: { fontFamily: FONT_DISPLAY, fontSize: typeScale.h2, marginBottom: space.xs, color: palette.inkSoft },
  heading: {
    fontFamily: FONT_DISPLAY,
    fontSize: typeScale.lead,
    marginTop: space.md,
    marginBottom: space.xs,
    color: palette.inkSoft,
  },
  line: { fontFamily: FONT_BODY, fontSize: typeScale.caption, lineHeight: 1.4, marginBottom: 2 },
  label: { color: palette.brassDeep },
  listItem: { paddingLeft: space.sm },
  nested: { paddingLeft: space.lg },
  devanagari: { fontFamily: FONT_DEVANAGARI },
  gap: { fontSize: typeScale.caption, height: space.sm },
});

type TextStyle = (typeof styles)[keyof typeof styles];

interface WordsProps {
  readonly text: string;
  readonly style: readonly TextStyle[];
  readonly keepWithNext?: boolean;
}

function Words({ text, style, keepWithNext = false }: WordsProps): ReactElement {
  const font = containsDevanagari(text) ? [styles.devanagari] : [];
  return (
    <Text style={[...style, ...font]} minPresenceAhead={keepWithNext ? KEEP_WITH_NEXT : undefined}>
      {glyphSafe(text)}
    </Text>
  );
}

/** The facts block indents a detail of the line above by two spaces, and starts list items with "- ". */
function indentOf(text: string): readonly TextStyle[] {
  if (text.startsWith('  ')) return [styles.nested];
  return text.startsWith('- ') ? [styles.listItem] : [];
}

function Line({ text }: { readonly text: string }): ReactElement {
  if (text === '') return <Text style={styles.gap}> </Text>;
  const isLabel = text.endsWith(':') && text.length <= LABEL_MAX_CHARS;
  const style = [styles.line, ...indentOf(text), ...(isLabel ? [styles.label] : [])];
  return <Words text={text} style={style} keepWithNext={isLabel} />;
}

export interface AssistantDocumentProps {
  readonly file: AssistantFile;
  readonly footerNote: string;
  /** The chart's as-of instant, so the same chart always makes the same bytes. */
  readonly creationDate: Date;
}

export function AssistantDocument({ file, footerNote, creationDate }: AssistantDocumentProps): ReactElement {
  const page = useReportStyles().page;
  return (
    <Document title={file.title} author="AlmaMesh" creator="AlmaMesh" producer="AlmaMesh" creationDate={creationDate}>
      <Page size="A4" style={[page, styles.separateLetters]}>
        <Words text={file.title} style={[styles.title]} />
        {file.sections.flatMap(({ heading, lines }) => [
          <Words key={heading} text={heading} style={[styles.heading]} keepWithNext />,
          ...lines.map((text, index) => <Line key={`${heading}-${index}`} text={text} />),
        ])}
        <DevanagariContext.Provider value={containsDevanagari(footerNote)}>
          <PageFooter note={footerNote} />
        </DevanagariContext.Provider>
      </Page>
    </Document>
  );
}
