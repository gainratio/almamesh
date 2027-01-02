/**
 * ReportPdfYogas: the woven yoga story (when a reading exists), then the yoga list
 * of the dashboard and the report, one card each. A card never splits over two pages.
 */

import type { ReactElement } from 'react';
import { Text, View } from '@react-pdf/renderer';
import type { YogaLine } from '../../../lib/yogaList';
import { useReportStyles } from '../theme';
import type { ReportPdfData, ReportPdfYoga, ReportPdfYogaGroup } from '../types';
import { ReportPdfHeading } from './ReportPdfHeading';

interface ReportPdfYogasProps {
  readonly data: ReportPdfData;
}

/** For readers who want to check the result, so in smaller print. */
const DETAIL: ReadonlySet<YogaLine['kind']> = new Set(['timing', 'points', 'source']);

/** Room for a heading and its first card, so a heading never ends a page. */
const HEADING_AND_CARD_PT = 120;

function YogaCard({ yoga }: { readonly yoga: ReportPdfYoga }): ReactElement {
  const s = useReportStyles();
  return (
    <View style={s.yogaCard} wrap={false}>
      <Text style={s.yogaName}>{yoga.name}</Text>
      <Text style={s.yogaBadges}>{yoga.badges}</Text>
      {yoga.stability ? <Text style={s.yogaStability}>{yoga.stability}</Text> : null}
      {yoga.lines.map(({ kind, label, text }) => (
        <Text key={kind} style={DETAIL.has(kind) ? s.yogaDetail : s.yogaLine}>
          <Text style={s.yogaLabel}>{label}: </Text>
          {text}
        </Text>
      ))}
    </View>
  );
}

function YogaGroup({ group }: { readonly group: ReportPdfYogaGroup }): ReactElement {
  const s = useReportStyles();
  return (
    <View style={s.narrativeBlock}>
      <View wrap={false} minPresenceAhead={HEADING_AND_CARD_PT}>
        <Text style={s.narrativeHeading}>{group.heading}</Text>
        <Text style={s.narrativePara}>{group.intro}</Text>
      </View>
      {group.yogas.map((yoga) => (
        <YogaCard key={yoga.id} yoga={yoga} />
      ))}
    </View>
  );
}

export function ReportPdfYogas({ data }: ReportPdfYogasProps): ReactElement {
  const s = useReportStyles();
  const { yogas, yogaNarrative = [], labels } = data;
  return (
    <View>
      <ReportPdfHeading
        eyebrow={labels.yogasEyebrow}
        title={labels.yogasTitle}
        intro={labels.yogasIntro}
      />
      {yogaNarrative.map((paragraph, index) => (
        <Text key={`yoga-narrative-${index}`} style={s.narrativePara}>
          {paragraph}
        </Text>
      ))}
      {yogas.groups.map((group) => (
        <YogaGroup key={group.heading} group={group} />
      ))}
      <Text style={s.yogaDetail}>{yogas.books}</Text>
    </View>
  );
}
