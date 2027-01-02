/** DashboardYogasCard: the chart's yogas in plain words, worked out without any AI. */

import { useMemo, type ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import type { YogaData } from '@almamesh/browser/types';
import type { YogaNature } from '@almamesh/shared-types';
import {
  buildYogaList,
  type YogaBadge,
  type YogaEntry,
  type YogaLine,
  type YogaSection,
} from '../../../lib/yogaList';
import { YogaListLink } from '../../shared/YogaListLink';
import { Badge, Card, type BadgeProps } from '../../ui';

interface DashboardYogasCardProps {
  readonly yogas: readonly YogaData[];
}

/** The report also prints the timing and the points; here they would only add length. */
const LEFT_TO_THE_REPORT: ReadonlySet<YogaLine['kind']> = new Set(['timing', 'points']);

/** The colour repeats what the words already say. It never says anything on its own. */
const NATURE_VARIANT: Readonly<Record<YogaNature, NonNullable<BadgeProps['variant']>>> = {
  supportive: 'success',
  mixed: 'default',
  challenging: 'warning',
};

function badgeVariant(kind: YogaBadge['kind'], nature?: YogaNature): BadgeProps['variant'] {
  return kind === 'nature' && nature ? NATURE_VARIANT[nature] : 'default';
}

function YogaRow({ entry }: { readonly entry: YogaEntry }): ReactElement {
  return (
    <li className="print-no-break py-4 first:pt-0 last:pb-0" data-testid="dashboard-yoga-item">
      <h5 className="font-display text-base text-text-primary">{entry.name}</h5>
      <p className="mt-1.5 flex flex-wrap gap-1.5">
        {entry.badges.map(({ kind, text }) => (
          <Badge key={kind} variant={badgeVariant(kind, entry.nature)}>
            {text}
          </Badge>
        ))}
      </p>
      <dl className="mt-2.5 space-y-2">
        {entry.lines
          .filter(({ kind }) => !LEFT_TO_THE_REPORT.has(kind))
          .map(({ kind, label, text }) => (
            <div key={kind} className="sm:grid sm:grid-cols-[12rem_1fr] sm:gap-3">
              <dt className="text-xs font-medium leading-relaxed text-text-secondary">{label}</dt>
              <dd className="text-sm leading-relaxed text-text-body">{text}</dd>
            </div>
          ))}
      </dl>
    </li>
  );
}

function YogaGroupSection({ section }: { readonly section: YogaSection }): ReactElement {
  return (
    <section data-testid={`dashboard-yogas-${section.group}`}>
      <h4 className="font-display text-lg text-text-primary">{section.heading}</h4>
      <p className="mb-4 mt-1 text-sm leading-relaxed text-text-secondary">{section.intro}</p>
      <ul role="list" className="divide-y divide-ui-border">
        {section.entries.map((entry) => (
          <YogaRow key={entry.id} entry={entry} />
        ))}
      </ul>
    </section>
  );
}

export function DashboardYogasCard({ yogas }: DashboardYogasCardProps): ReactElement {
  const { t } = useTranslation('dashboard');
  const { t: tr, i18n } = useTranslation('report');
  const { language } = i18n;
  const sections = useMemo(
    () => buildYogaList(yogas, tr, language),
    [yogas, tr, language],
  );

  return (
    <Card
      title={t('chart_visualization.yogas_title')}
      subtitle={t('chart_visualization.yogas_subtitle')}
      data-testid="dashboard-yogas-card"
    >
      {sections.length === 0 ? (
        <p className="text-sm text-text-secondary">{t('chart_visualization.yogas_empty')}</p>
      ) : (
        <div className="space-y-8">
          <p
            className="text-sm leading-relaxed text-text-secondary"
            data-testid="dashboard-yogas-primer"
          >
            {tr('yogas.primer')}
          </p>
          {sections.map((section) => (
            <YogaGroupSection key={section.group} section={section} />
          ))}
        </div>
      )}
      <YogaListLink className="mt-6 text-sm leading-relaxed text-text-secondary" />
    </Card>
  );
}
