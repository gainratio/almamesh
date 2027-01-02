/**
 * ReportYogas: the woven yoga story (when a reading exists), then every yoga the
 * engine found, in the same groups and words as the dashboard and the PDF.
 */

import { useMemo, type ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import type { YogaData } from '@almamesh/browser/types';
import type { VedicInterpretation } from '@almamesh/shared-types';
import {
  formatReportPersonaText,
  personaText,
  type ReportAudience,
} from '../../../lib/reportSelectors';
import { sectionNumeral } from '../../../lib/reportSections';
import type { StabilityMarker } from '../../../lib/stability';
import { buildYogaList, type YogaEntry, type YogaSection } from '../../../lib/yogaList';
import { YogaListLink } from '../../shared/YogaListLink';
import { ReportProse } from './ReportProse';
import { ReportSectionHeading } from './ReportSectionHeading';
import { StabilityChip } from './StabilityChip';

interface ReportYogasProps {
  readonly yogas: readonly YogaData[];
  /** Missing until a reading is made. The yogas are then listed without the story. */
  readonly interpretation?: VedicInterpretation;
  readonly audience: ReportAudience;
  /** Whether each yoga depends on the exact birth time, by claim id. Missing on older charts. */
  readonly stability?: ReadonlyMap<string, StabilityMarker>;
}

function YogaRow({
  entry,
  marker,
}: {
  readonly entry: YogaEntry;
  readonly marker?: StabilityMarker;
}): ReactElement {
  return (
    <li className="report-yoga-item report-avoid-break" data-testid="report-yoga">
      <div className="report-yoga-head">
        <h4 className="report-yoga-name">{entry.name}</h4>
        <StabilityChip marker={marker} />
      </div>
      <p className="report-yoga-badges">
        {entry.badges.map(({ kind, text }) => (
          <span key={kind} className="report-yoga-badge" data-nature={kind === 'nature' ? entry.nature : undefined}>
            {text}
          </span>
        ))}
      </p>
      {entry.lines.map(({ kind, label, text }) => (
        <p key={kind} className="report-yoga-line" data-kind={kind}>
          <span className="report-yoga-label">{label}:</span> {text}
        </p>
      ))}
    </li>
  );
}

function YogaGroupSection({
  section,
  stability,
}: {
  readonly section: YogaSection;
  readonly stability: ReportYogasProps['stability'];
}): ReactElement {
  return (
    <>
      <h3 className="report-subsection-title">{section.heading}</h3>
      <p className="report-assumptions-intro">{section.intro}</p>
      <ul className="report-yoga-list" role="list">
        {section.entries.map((entry) => (
          <YogaRow key={entry.id} entry={entry} marker={stability?.get(entry.claimId)} />
        ))}
      </ul>
    </>
  );
}

export function ReportYogas({
  yogas,
  interpretation,
  audience,
  stability,
}: ReportYogasProps): ReactElement | null {
  const { t, i18n } = useTranslation('report');
  const { language } = i18n;
  const sections = useMemo(
    () => buildYogaList(yogas, t, language),
    [yogas, t, language],
  );
  const narrative = interpretation
    ? formatReportPersonaText(
        personaText(interpretation.integrated_yoga_narrative, audience),
        t('interpretation.section_unavailable'),
      )
    : '';
  const hasYogas = sections.length > 0;

  if (!narrative && !hasYogas) {
    return null;
  }

  return (
    <section className="report-section" data-testid="report-yogas">
      <ReportSectionHeading index={sectionNumeral('yogas')} title={t('yogas.heading')} />
      {hasYogas ? <p className="report-assumptions-intro">{t('yogas.primer')}</p> : null}
      {narrative ? (
        <ReportProse
          text={narrative}
          className="report-avoid-break"
          testid="report-yoga-narrative"
        />
      ) : null}
      {sections.map((section) => (
        <YogaGroupSection key={section.group} section={section} stability={stability} />
      ))}
      <YogaListLink className="report-assumptions-intro" />
    </section>
  );
}
