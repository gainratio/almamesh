/**
 * EventRow — one editable life-event row in the rectification wizard.
 *
 * Renders four fields (date, how exact the date is, category, optional note) and
 * a delete control.
 * All labels are localized from the `rectify` namespace; category option text
 * uses `rectify:categories.<category>` keys — never raw enum values.
 *
 * The event itself lives in the caller (EventEntryStep → useLifeEventsStore) and holds a
 * whole day or none. What is typed until the day is whole is kept here.
 */
import { type ReactElement, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DATE_PARTS, type DateFields, type DatePart, fieldsOf, type LifeEvent, readDateFields } from '@almamesh/store';
import type { EventDatePrecision, LifeEventCategory } from '@almamesh/shared-types';
import { LIFE_EVENT_CATEGORIES } from '@almamesh/shared-types';
import { DateFieldset } from '../../DateFieldset';

/** What to ask for, by how exactly someone knows the date. */
const ASKED: Readonly<Record<EventDatePrecision, readonly DatePart[]>> = {
  exact: DATE_PARTS,
  month: ['month', 'year'],
  year: ['year'],
  approx: DATE_PARTS,
};

const LABEL = 'text-xs font-medium uppercase tracking-wider text-text-tertiary';
const BOX =
  'rounded border border-border-subtle bg-surface-primary px-2 py-1 text-sm text-text-primary focus:outline-none focus:ring-1 focus:ring-accent-primary';

export interface EventRowProps {
  readonly event: LifeEvent;
  /** The day, or '' until it is whole, together with how exactly it is known. */
  readonly onDateChange: (date: string, precision: EventDatePrecision) => void;
  readonly onCategoryChange: (category: LifeEventCategory | undefined) => void;
  readonly onNoteChange: (note: string) => void;
  readonly onDelete: () => void;
}

export function EventRow({
  event,
  onDateChange,
  onCategoryChange,
  onNoteChange,
  onDelete,
}: EventRowProps): ReactElement {
  const { t } = useTranslation('rectify');
  const precision = event.precision ?? 'exact';
  const [typed, setTyped] = useState<DateFields | null>(null);
  const fields = typed ?? fieldsOf(event.date, ASKED[precision]);

  const record = (next: DateFields, known: EventDatePrecision) => {
    setTyped(next);
    onDateChange(readDateFields(next, ASKED[known]).isoDay, known);
  };

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    onCategoryChange(val !== '' ? (val as LifeEventCategory) : undefined);
  };

  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-3 rounded-lg border border-border-subtle bg-surface-secondary p-3"
      data-testid="event-row"
    >
      <DateFieldset
        kind="event"
        legend={t('entry.date_label')}
        legendClassName="sr-only"
        labelClassName={LABEL}
        boxClassName={BOX}
        fields={fields}
        onChange={(next) => record(next, precision)}
        asked={ASKED[precision]}
      />

      {/* Precision — beside the date, which asks for no more than it says */}
      <div className="flex flex-col gap-1 sm:col-span-2">
        <label htmlFor={`precision-${event.id}`} className={LABEL}>
          {t('entry.precision_label')}
        </label>
        <select
          id={`precision-${event.id}`}
          value={precision}
          onChange={(e) => record(fields, e.target.value as EventDatePrecision)}
          aria-label={t('entry.precision_label')}
          className={BOX}
        >
          <option value="exact">{t('entry.precision_exact')}</option>
          <option value="month">{t('entry.precision_month')}</option>
          <option value="year">{t('entry.precision_year')}</option>
          <option value="approx">{t('entry.precision_approx')}</option>
        </select>
      </div>

      {/* Category */}
      <div className="flex flex-col gap-1">
        <label htmlFor={`category-${event.id}`} className={LABEL}>
          {t('entry.category_label')}
        </label>
        <select
          id={`category-${event.id}`}
          value={event.category ?? ''}
          onChange={handleCategoryChange}
          aria-label={t('entry.category_label')}
          className={BOX}
        >
          <option value="">{t('entry.category_placeholder')}</option>
          {LIFE_EVENT_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {t(`categories.${cat}`)}
            </option>
          ))}
        </select>
      </div>

      {/* Note */}
      <div className="flex flex-col gap-1">
        <label htmlFor={`note-${event.id}`} className={LABEL}>
          {t('entry.note_label')}
        </label>
        <input
          id={`note-${event.id}`}
          type="text"
          value={event.note ?? ''}
          onChange={(e) => onNoteChange(e.target.value)}
          aria-label={t('entry.note_label')}
          placeholder={t('entry.note_label')}
          className={`${BOX} placeholder:text-text-tertiary`}
        />
      </div>

      {/* Delete — auto-width, in line with the boxes of its row */}
      <div className="flex items-end">
        <button
          type="button"
          onClick={onDelete}
          aria-label={t('entry.delete')}
          className="rounded px-2 py-1 text-xs text-status-error hover:bg-status-error/10 focus:outline-none focus:ring-1 focus:ring-status-error"
        >
          {t('entry.delete')}
        </button>
      </div>
    </div>
  );
}
