import i18n from '../../i18n/config';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DATE_PARTS, type DatePart, fieldsOf, type Language, readDateFields, useLanguageStore } from '@almamesh/store';

import { DateFieldset } from '../DateFieldset';

async function setLanguage(language: Language): Promise<void> {
  useLanguageStore.setState({ language });
  await i18n.changeLanguage(language);
}

interface Shown {
  readonly stored?: string;
  readonly browser?: string;
  readonly asked?: readonly DatePart[];
  readonly kind?: 'birth' | 'event';
}

/** The fields on a page that keeps what was typed, as setup and Settings do. */
function show({ stored = '', browser = 'en-IN', asked = DATE_PARTS, kind = 'birth' }: Shown = {}) {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue(browser);
  let typed = fieldsOf(stored);
  function Page() {
    const [fields, setFields] = useState(typed);
    typed = fields;
    const look = { legendClassName: '', boxClassName: '' };
    return <DateFieldset kind={kind} legend="Born on" {...look} asked={asked} fields={fields} onChange={setFields} />;
  }
  render(<Page />);
  const [day, month, year] = DATE_PARTS.map(
    (part) => document.querySelector<HTMLInputElement | HTMLSelectElement>(`[name="${part}"]`)!,
  );
  return { user: userEvent.setup(), dayNow: () => readDateFields(typed, asked).isoDay, day, month, year };
}

const labels = () => screen.getAllByText((_, element) => element?.tagName === 'LABEL').map((label) => label.textContent);

describe('DateFieldset', () => {
  afterEach(async () => {
    vi.restoreAllMocks();
    await setLanguage('en');
  });

  it('hold a day once all three are filled in, and none before', async () => {
    const { user, dayNow, day, month, year } = show();
    await user.type(day, '5');
    await user.selectOptions(month, 'November');
    await user.type(year, '199');
    expect(dayNow()).toBe('');
    await user.type(year, '0');
    expect(dayNow()).toBe('1990-11-05');
  });

  it('hold no day any more when one is emptied, and say which one', async () => {
    const { user, dayNow, year } = show({ stored: '1972-03-10' });
    await user.clear(year);
    expect(dayNow()).toBe('');
    expect(screen.getByText('Still to fill in: year.')).toBeTruthy();
  });

  it.each([
    ['5', 'November', '90', 'Write the year with four digits.'],
    ['31', 'April', '1990', 'April 1990 has 30 days.'],
    ['29', 'February', '1990', 'February 1990 has 28 days.'],
    ['5', 'November', '2990', 'This date is in the future.'],
    ['5', 'November', '1890', 'The year must be 1900 or later.'],
  ])('%s %s %s is no date, and says why: %s', async (typedDay, typedMonth, typedYear, sentence) => {
    const { user, dayNow, day, month, year } = show();
    await user.type(day, typedDay);
    await user.selectOptions(month, typedMonth);
    await user.type(year, typedYear);
    expect(dayNow()).toBe('');
    expect(screen.getByText(sentence)).toBeTruthy();
  });

  it('say nothing while they are all empty', async () => {
    const { user, day } = show();
    expect(screen.queryByText(/Still to fill in/)).toBeNull();
    await user.type(day, '5');
    expect(screen.getByText('Still to fill in: month and year.')).toBeTruthy();
    await user.clear(day);
    expect(screen.queryByText(/Still to fill in/)).toBeNull();
  });

  it('show a stored day, and say nothing about it', () => {
    const { day, month, year } = show({ stored: '1972-03-10' });
    expect([day.value, month.value, year.value]).toEqual(['10', '3', '1972']);
    expect(screen.queryByText(/./, { selector: 'p' })).toBeNull();
  });

  it.each([
    ['en', 'en-IN', ['Day', 'Month', 'Year']],
    ['en', 'en-US', ['Month', 'Day', 'Year']],
    ['es', 'en-US', ['Día', 'Mes', 'Año']],
    ['pt', 'en-US', ['Dia', 'Mês', 'Ano']],
    ['hi', 'en-US', ['दिन', 'महीना', 'वर्ष']],
  ] as const)('app in %s, browser in %s: the fields are %j', async (language, browser, order) => {
    await setLanguage(language);
    show({ browser });
    expect(labels()).toEqual(order);
  });

  it.each([
    ['en', ['January', 'May', 'November'], 'April 1990 has 30 days.'],
    ['es', ['enero', 'mayo', 'noviembre'], 'El mes de abril de 1990 tiene 30 días.'],
    ['pt', ['janeiro', 'maio', 'novembro'], 'O mês de abril de 1990 tem 30 dias.'],
    ['hi', ['जनवरी', 'मई', 'नवंबर'], 'अप्रैल 1990 में 30 दिन होते हैं।'],
  ] as const)('names the months in %s', async (language, [january, may, november], sentence) => {
    await setLanguage(language);
    const { user, day, month, year } = show();
    const names = [...(month as HTMLSelectElement).options].map((option) => option.text);
    expect(names).toHaveLength(13);
    expect([names[0], names[1], names[5], names[11]]).toEqual(['', january, may, november]);
    await user.type(day, '31');
    await user.selectOptions(month, '4');
    await user.type(year, '1990');
    expect(screen.getByText(sentence)).toBeTruthy();
  });

  it('ask only for the parts that are wanted, and miss only those', async () => {
    const { user, dayNow, month, year } = show({ asked: ['month', 'year'] });
    expect(labels()).toEqual(['Month', 'Year']);
    await user.type(year, '2018');
    expect(screen.getByText('Still to fill in: month.')).toBeTruthy();
    await user.selectOptions(month, 'June');
    expect(dayNow()).toBe('2018-06-01');
  });

  it('take the birthday the browser knows, but only for a birthday', () => {
    const filledInBy = (kind: 'birth' | 'event') => {
      const { day, month, year } = show({ kind });
      return [day, month, year].map((field) => field.getAttribute('autocomplete'));
    };
    expect(filledInBy('birth')).toEqual(['bday-day', 'bday-month', 'bday-year']);
    cleanup();
    expect(filledInBy('event')).toEqual(['off', 'off', 'off']);
  });

  it('are one named group of labelled fields, with the number keys for day and year', () => {
    show();
    const group = screen.getByRole('group', { name: 'Born on' });
    for (const name of ['Day', 'Month', 'Year']) expect(group.contains(screen.getByLabelText(name))).toBe(true);
    expect(screen.getByLabelText('Day').getAttribute('inputmode')).toBe('numeric');
    expect(screen.getByLabelText('Year').getAttribute('inputmode')).toBe('numeric');
  });
});
