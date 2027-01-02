import type { ReactElement } from 'react';
import { Text, View } from '@react-pdf/renderer';
import { useReportStyles } from './theme';

/** The running footer pinned to the bottom of every content page: a note and "3 / 12". */
export function PageFooter({ note }: { readonly note: string }): ReactElement {
  const s = useReportStyles();
  return (
    <>
      <View fixed style={s.pageFooterRule} />
      <Text fixed style={s.pageFooterNote}>
        {note}
      </Text>
      <Text
        fixed
        style={s.pageFooterCounter}
        render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
      />
    </>
  );
}
