/**
 * EventRow — unit tests.
 *
 * Verifies:
 *  - renders date, category, note, and precision controls
 *  - fires the appropriate callback on each field change
 *  - precision select defaults to 'exact' when event.precision is undefined
 *  - asks only for what the person knows of the date, and never shows a made-up day
 */
import { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type { LifeEvent } from '@almamesh/store';
// Import i18n config so the singleton is initialised before rendering components
// that call useTranslation() — mirrors the pattern in EventEntryStep.test.tsx.
import '../../../i18n/config';
import { EventRow } from './EventRow';

const baseEvent: LifeEvent = {
  id: 'ev-1',
  date: '2020-06-15',
  category: 'marriage',
  createdAt: '2020-01-01T00:00:00Z',
};

const noop = () => {};

describe('EventRow', () => {
  it('renders date, category, note, and precision controls', () => {
    render(
      <EventRow
        event={baseEvent}
        onDateChange={noop}
        onCategoryChange={noop}
        onNoteChange={noop}
        onDelete={noop}
      />,
    );
    expect(screen.getByRole('group', { name: 'Date' })).toBeTruthy();
    expect(screen.getByLabelText('Category')).toBeTruthy();
    expect(screen.getByLabelText('Note (optional)')).toBeTruthy();
    expect(screen.getByLabelText(/precision/i)).toBeTruthy();
  });

  it('fires onCategoryChange with undefined when blank is selected', () => {
    const onCategoryChange = vi.fn();
    render(
      <EventRow
        event={baseEvent}
        onDateChange={noop}
        onCategoryChange={onCategoryChange}
        onNoteChange={noop}
        onDelete={noop}
      />,
    );
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: '' } });
    expect(onCategoryChange).toHaveBeenCalledWith(undefined);
  });

  it('fires onNoteChange with the new value', () => {
    const onNoteChange = vi.fn();
    render(
      <EventRow
        event={baseEvent}
        onDateChange={noop}
        onCategoryChange={noop}
        onNoteChange={onNoteChange}
        onDelete={noop}
      />,
    );
    fireEvent.change(screen.getByLabelText('Note (optional)'), {
      target: { value: 'civil ceremony' },
    });
    expect(onNoteChange).toHaveBeenCalledWith('civil ceremony');
  });

  it('fires onDelete when the delete button is clicked', () => {
    const onDelete = vi.fn();
    render(
      <EventRow
        event={baseEvent}
        onDateChange={noop}
        onCategoryChange={noop}
        onNoteChange={noop}
        onDelete={onDelete}
      />,
    );
    fireEvent.click(screen.getByLabelText('Delete'));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('hands over the date and how exact it is in one change, so they are never saved apart', () => {
    const onDateChange = vi.fn();
    render(
      <EventRow
        event={baseEvent}
        onDateChange={onDateChange}
        onCategoryChange={noop}
        onNoteChange={noop}
        onDelete={noop}
      />,
    );
    fireEvent.change(screen.getByLabelText(/precision/i), { target: { value: 'year' } });
    expect(onDateChange.mock.calls).toEqual([['2020-01-01', 'year']]);
  });

  it('precision select defaults to exact when event.precision is undefined', () => {
    const eventWithoutPrecision: LifeEvent = { ...baseEvent, precision: undefined };
    render(
      <EventRow
        event={eventWithoutPrecision}
        onDateChange={noop}
        onCategoryChange={noop}
        onNoteChange={noop}
        onDelete={noop}
      />,
    );
    expect((screen.getByLabelText(/precision/i) as HTMLSelectElement).value).toBe('exact');
  });

  it('precision select shows the stored value when event.precision is set', () => {
    const eventWithPrecision: LifeEvent = { ...baseEvent, precision: 'month' };
    render(
      <EventRow
        event={eventWithPrecision}
        onDateChange={noop}
        onCategoryChange={noop}
        onNoteChange={noop}
        onDelete={noop}
      />,
    );
    expect((screen.getByLabelText(/precision/i) as HTMLSelectElement).value).toBe('month');
  });

  it('row root uses CSS grid layout (not flex-wrap)', () => {
    const { getByTestId } = render(
      <EventRow
        event={baseEvent}
        onDateChange={noop}
        onCategoryChange={noop}
        onNoteChange={noop}
        onDelete={noop}
      />,
    );
    const root = getByTestId('event-row');
    expect(root.className).toContain('grid');
    expect(root.className).not.toContain('flex-wrap');
  });
});

/** The row in a list that keeps what the row hands over, as the tray does. */
function showRow(start: Partial<LifeEvent>) {
  let event: LifeEvent = { ...baseEvent, ...start };
  function List() {
    const [current, setCurrent] = useState(event);
    event = current;
    return (
      <EventRow
        event={current}
        onDateChange={(date, precision) => setCurrent((e) => ({ ...e, date, precision }))}
        onCategoryChange={noop}
        onNoteChange={noop}
        onDelete={noop}
      />
    );
  }
  render(<List />);
  const set = (label: string | RegExp, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  /** Every date field on the screen: its label and what it holds. */
  const fields = () =>
    [...screen.getByRole('group', { name: 'Date' }).querySelectorAll<HTMLInputElement>('input, select')].map(
      (field) => `${field.labels?.[0]?.textContent} ${field.value}`.trim(),
    );
  return { set, fields, dateNow: () => event.date };
}

describe('EventRow, the date', () => {
  it.each([
    ['exact', '2018-06-12', ['Month 6', 'Day 12', 'Year 2018']],
    ['month', '2018-06-01', ['Month 6', 'Year 2018']],
    ['year', '2018-11-15', ['Year 2018']],
    ['approx', '2018-06-12', ['Month 6', 'Day 12', 'Year 2018']],
  ] as const)('with precision "%s" asks only for what the person knows', (precision, date, shown) => {
    expect(showRow({ precision, date }).fields()).toEqual(shown);
  });

  it('hands over a day once it is whole, and none before', () => {
    const { set, dateNow } = showRow({ date: '2018-06-12' });
    set('Year', '20');
    expect(dateNow()).toBe('');
    expect(screen.getByText('Write the year with four digits.')).toBeTruthy();
    set('Year', '2020');
    expect(dateNow()).toBe('2020-06-12');
  });

  it('does not turn "2018" into 1 January when an exact date is asked for', () => {
    const { set, fields, dateNow } = showRow({ date: '2018-01-01', precision: 'year' });
    set(/precision/i, 'exact');
    expect(fields()).toEqual(['Month', 'Day', 'Year 2018']);
    expect(dateNow()).toBe('');
  });

  it('keeps a typed day while only the month counts', () => {
    const { set, fields, dateNow } = showRow({ date: '2018-06-12' });
    set(/precision/i, 'month');
    expect([fields(), dateNow()]).toEqual([['Month 6', 'Year 2018'], '2018-06-01']);
    set(/precision/i, 'exact');
    expect([fields(), dateNow()]).toEqual([['Month 6', 'Day 12', 'Year 2018'], '2018-06-12']);
  });
});
