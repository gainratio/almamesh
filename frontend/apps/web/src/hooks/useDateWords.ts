import { useTranslation } from 'react-i18next';
import {
  DATE_PARTS,
  type DateFields,
  type DatePart,
  daysInMonth,
  FIRST_YEAR,
  readDateFields,
  useLanguageStore,
} from '@almamesh/store';

import { birthDateLocale } from '../lib/dates';

interface DateWords {
  /** Day, month and year in the order this reader writes them. */
  readonly order: readonly DatePart[];
  /** January to December. */
  readonly monthNames: readonly string[];
  /** Why these fields hold no day, in one sentence; '' when they do hold one. */
  readonly problemIn: (fields: DateFields, asked?: readonly DatePart[]) => string;
}

const MONTH_FIRST: readonly DatePart[] = ['month', 'day', 'year'];

function monthNamesIn(locale: string): string[] {
  const name = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' });
  return Array.from({ length: 12 }, (_, month) => name.format(Date.UTC(FIRST_YEAR, month)));
}

/** "November 1990", in the order and grammar of the language. */
function monthAndYear({ month, year }: DateFields, locale: string): string {
  const words = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return words.format(Date.UTC(Number(year), Number(month) - 1));
}

/** What date fields say, in the language of the app. */
export function useDateWords(): DateWords {
  const { t } = useTranslation('common');
  const language = useLanguageStore((s) => s.language);
  const locale = birthDateLocale(language, navigator.language);
  const order = locale === 'en-US' ? MONTH_FIRST : DATE_PARTS;

  const problemIn = (fields: DateFields, asked: readonly DatePart[] = DATE_PARTS): string => {
    const { problem } = readDateFields(fields, asked);
    if (problem === null) return '';
    if (problem === 'no_such_day') {
      return t('date_fields.no_such_day', { month: monthAndYear(fields, locale), days: daysInMonth(fields) });
    }
    const blank = order
      .filter((part) => asked.includes(part) && fields[part] === '')
      .map((part) => t(`date_fields.${part}`).toLowerCase());
    return t(`date_fields.${problem}`, { first: FIRST_YEAR, parts: new Intl.ListFormat(locale).format(blank) });
  };

  return { order, monthNames: monthNamesIn(locale), problemIn };
}
