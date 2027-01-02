import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import i18n from '../../../../i18n/config';
import { reportStabilityMarkers, yogaClaimId } from '../../../../lib/stability';
import { contrast, READABLE } from '../../../../test/contrast';
import { GOLDEN, goldenYoga, SAVED } from '../../../../test/yogaFixtures';
import { ReportYogas } from '../ReportYogas';

const CHART = '1988-08-08T01:14:00+00:00';
const GOOD = goldenYoga('1972-03-10T08:15:00+00:00', 'raja');
const DIFFICULT = goldenYoga(CHART, 'parivartana_dainya');
const CANCELLED = goldenYoga('1972-03-10T08:15:00+00:00', 'kemadruma');

const STYLES = readFileSync(resolve(__dirname, '../../../../styles/report-print.css'), 'utf8');
/** Every colour that a yoga's words are printed in, by the name of its variable. */
const INKS = new Set(
  Array.from(STYLES.matchAll(/\.report-yoga-[^{]+\{[^}]*\scolor: var\(--([\w-]+)\)/g), ([, name]) => name),
);
const shade = (name: string): string => new RegExp(`--${name}: (#[0-9a-f]{6})`).exec(STYLES)?.[1] ?? '';

const text = (): string => screen.getByTestId('report-yogas').textContent ?? '';

describe('ReportYogas', () => {
  afterEach(async () => {
    cleanup();
    await i18n.changeLanguage('en');
  });

  it('lists every yoga of the chart under a heading that says what kind it is', () => {
    render(<ReportYogas yogas={GOLDEN[CHART].yogas} audience="you" />);
    const headings = screen.getAllByRole('heading', { level: 3 });
    expect(headings.map(({ textContent }) => textContent)).toEqual([
      'Supportive and mixed patterns',
      'Patterns that ask for care',
      'The overall shape of the chart',
    ]);
    expect(screen.getAllByTestId('report-yoga')).toHaveLength(GOLDEN[CHART].yogas.length);
    expect(text()).toContain('They do not decide what happens in a life.');
    expect(text()).toContain('Source: Brihat Parashara Hora Shastra, chapter 34, verse 13');
  });

  it('prints how clearly a yoga shows in words, with the points behind them', () => {
    render(<ReportYogas yogas={[GOOD]} audience="you" />);
    expect(screen.getByText('Shows strongly')).toBeTruthy();
    expect(text()).toContain('Total +3 on a scale from −6 to +5.');
    expect(text()).not.toContain('%');
  });

  it('says in words that a yoga is a difficult one, and what would weaken it', () => {
    render(<ReportYogas yogas={[DIFFICULT]} audience="you" />);
    const row = within(screen.getByTestId('report-yoga'));
    expect(row.getByText('Asks for care')).toBeTruthy();
    expect(row.getByText(/The books used here give no rule that cancels it/)).toBeTruthy();
  });

  it('prints what cancels a cancelled yoga, and no strength for it', () => {
    render(<ReportYogas yogas={[CANCELLED]} audience="you" />);
    expect(text()).toContain('Cancelled in this chart');
    expect(text()).toContain('The Moon and Jupiter are together in the 9th house.');
    expect(screen.queryByText(/^Shows (strongly|in part|weakly)$/)).toBeNull();
  });

  it('prints its words in colours that can be read on the report’s paper', () => {
    expect(INKS).toContain('report-ink');
    const faint = [...INKS].filter((ink) => contrast(shade(ink), shade('report-paper')) < READABLE);
    expect(faint).toEqual([]);
  });

  it('points to the full list under the yogas', () => {
    render(<ReportYogas yogas={[DIFFICULT]} audience="you" />);
    const last = screen.getByTestId('report-yogas').lastElementChild;
    expect(last).toBe(screen.getByTestId('yoga-list-link'));
  });

  it('speaks the reader’s language', async () => {
    await i18n.changeLanguage('hi');
    render(<ReportYogas yogas={[DIFFICULT]} audience="you" />);
    expect(text()).toContain('सावधानी माँगने वाले योग');
    expect(text()).toContain('एक-दूसरे की राशि में हैं');
  });

  it('still prints a chart saved by an older version', () => {
    const { yogas } = SAVED[0];
    render(<ReportYogas yogas={yogas} audience="you" />);
    expect(screen.getAllByTestId('report-yoga')).toHaveLength(yogas.length);
  });

  it.each([
    ['stable', false],
    ['sensitive', true],
  ] as const)('marks a yoga birth-time %s', (variant, nearCusp) => {
    const claimId = yogaClaimId(GOOD.name);
    const stability = reportStabilityMarkers([{ claimId, houseDependent: true }], nearCusp);
    render(<ReportYogas yogas={[GOOD]} audience="you" stability={stability} />);
    const chip = screen.getByTestId('report-stability-chip');
    expect(chip.getAttribute('data-variant')).toBe(variant);
    expect(chip.textContent).toContain(variant);
  });

  it('leaves the birth-time mark out when nobody worked it out', () => {
    render(<ReportYogas yogas={[GOOD]} audience="you" />);
    expect(screen.queryByTestId('report-stability-chip')).toBeNull();
  });
});
