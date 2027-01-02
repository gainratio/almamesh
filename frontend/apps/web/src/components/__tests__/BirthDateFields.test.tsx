import i18n from '../../i18n/config';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fieldsOf, type Language, readDateFields, useLanguageStore } from '@almamesh/store';

import { BirthDateFields } from '../BirthDateFields';

async function setLanguage(language: Language): Promise<void> {
  useLanguageStore.setState({ language });
  await i18n.changeLanguage(language);
}

/** The fields on a page that keeps what was typed, as setup and Settings do. */
function show({ stored = '', browser = 'en-IN' } = {}) {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue(browser);
  let typed = fieldsOf(stored);
  function Page() {
    const [fields, setFields] = useState(typed);
    typed = fields;
    return <BirthDateFields legend="Born on" legendClassName="" boxClassName="" fields={fields} onChange={setFields} />;
  }
  render(<Page />);
  const [day, month, year] = (['bday-day', 'bday-month', 'bday-year'] as const).map(
    (token) => document.querySelector<HTMLInputElement | HTMLSelectElement>(`[autocomplete="${token}"]`)!,
  );
  return { user: userEvent.setup(), dayNow: () => readDateFields(typed).isoDay, day, month, year };
}

const labels = () => screen.getAllByText((_, element) => element?.tagName === 'LABEL').map((label) => label.textContent);

describe('BirthDateFields', () => {
  afterEach(async () => {
    vi.unstubAllEnvs();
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
    ['5', 'November', '1990-11-05', 'Write the year with four digits.'],
    ['31', 'April', '1990', 'April 1990 has 30 days.'],
    ['29', 'February', '1990', 'February 1990 has 28 days.'],
    ['5', 'November', '2990', 'This day is in the future.'],
    ['5', 'November', '1890', 'The year must be 1900 or later.'],
  ])('%s %s %s is no date, and says why: %s', async (typedDay, typedMonth, typedYear, sentence) => {
    const { user, dayNow, day, month, year } = show();
    await user.type(day, typedDay);
    await user.selectOptions(month, typedMonth);
    await user.type(year, typedYear);
    expect(dayNow()).toBe('');
    expect(screen.getByText(sentence)).toBeTruthy();
  });

  describe.each(['typed', 'pasted'])('a whole date %s into the day box', (how) => {
    it.each(['1/2', '1 2', '1/2/1990', '2.5.1980', '1980-03-04', '4 March 1980'])(
      '"%s" stays there and is refused, never cut down to another day',
      async (text) => {
        const { user, dayNow, day, month, year } = show();
        await user.click(day);
        await (how === 'typed' ? user.keyboard(text) : user.paste(text));
        await user.selectOptions(month, 'March');
        await user.type(year, '1980');
        expect([day.value, dayNow()]).toEqual([text, '']);
        expect(screen.getByText('Write the day with one or two digits.')).toBeTruthy();
      },
    );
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
  ] as const)('names the months in %s, also on an American clock', async (language, [january, may, november], sentence) => {
    vi.stubEnv('TZ', 'America/Los_Angeles');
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

  it('are one named group of labelled fields, with the number keys for day and year', () => {
    show();
    const group = screen.getByRole('group', { name: 'Born on' });
    for (const name of ['Day', 'Month', 'Year']) expect(group.contains(screen.getByLabelText(name))).toBe(true);
    expect(screen.getByLabelText('Day').getAttribute('inputmode')).toBe('numeric');
    expect(screen.getByLabelText('Year').getAttribute('inputmode')).toBe('numeric');
  });
});
