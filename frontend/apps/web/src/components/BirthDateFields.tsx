import { type ChangeEvent, useId } from 'react';
import { useTranslation } from 'react-i18next';
import {
  DATE_PARTS,
  type DateFields,
  type DatePart,
  type DateProblem,
  readDateFields,
  withPlainDigits,
} from '@almamesh/store';

import { useDateWords } from '../hooks/useDateWords';

interface BirthDateFieldsProps {
  /** Names the three fields as one group. */
  readonly legend: string;
  readonly legendClassName: string;
  /** Height and text size, so the boxes match the ones beside them. */
  readonly boxClassName: string;
  /** What is typed so far. `readDateFields` reads the day from it. */
  readonly fields: DateFields;
  readonly onChange: (fields: DateFields) => void;
}

/**
 * Each box is as wide as what goes into it, and the month takes the rest. Where its longest
 * name does not fit beside the others, they move to the next line. Only a month that is
 * wider than a whole line gets narrower, so that its arrow stays on the card.
 */
const WIDTH: Record<DatePart, string> = {
  day: 'w-[3.25rem]',
  month: 'min-w-0 flex-[1_1_max-content]',
  year: 'w-[4.5rem]',
};

const BOX =
  'w-full grow bg-background-tertiary border border-ui-border rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-gold/50';

/** What is typed so far can still become a date, so the sentence is a reminder, not a mistake. */
const UNFINISHED: ReadonlySet<DateProblem | null> = new Set<DateProblem | null>(['missing', 'year_digits']);

/**
 * A birth date as three plain fields: day, month by name, year. The month is a word, so
 * 5 November cannot be taken for 11 May in any country, browser or language.
 *
 * This is what GOV.UK ("Date input") and the US Web Design System ("Memorable date")
 * advise for a date people know by heart. Both also say not to jump to the next field
 * while someone types, so this does not.
 */
export function BirthDateFields({ legend, legendClassName, boxClassName, fields, onChange }: BirthDateFieldsProps) {
  const { t } = useTranslation('common');
  const { order, monthNames, problemIn } = useDateWords();
  const id = useId();
  const isBlank = DATE_PARTS.every((part) => fields[part] === '');
  const tone = UNFINISHED.has(readDateFields(fields).problem) ? 'text-text-secondary' : 'text-status-warning';

  return (
    <fieldset className="min-w-0" aria-describedby={`${id}-problem`} data-testid="birth-date-input">
      <legend className={legendClassName}>{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {order.map((part) => {
          const box = {
            id: `${id}-${part}`,
            value: fields[part],
            autoComplete: `bday-${part}`,
            className: `${BOX} ${boxClassName}`,
            onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
              onChange({ ...fields, [part]: withPlainDigits(event.target.value) }),
          };
          return (
            <div key={part} className={`flex flex-col ${WIDTH[part]}`}>
              <label htmlFor={box.id} className="mb-1 text-sm text-text-secondary">
                {t(`date_fields.${part}`)}
              </label>
              {part === 'month' ? (
                <select {...box}>
                  <option value="" />
                  {monthNames.map((name, index) => (
                    <option key={name} value={index + 1}>
                      {name}
                    </option>
                  ))}
                </select>
              ) : (
                <input {...box} type="text" inputMode="numeric" />
              )}
            </div>
          );
        })}
      </div>
      <p id={`${id}-problem`} aria-live="polite" className={`mt-2 min-h-5 text-sm ${tone}`}>
        {isBlank ? '' : problemIn(fields)}
      </p>
    </fieldset>
  );
}
