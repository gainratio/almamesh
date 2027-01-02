import { afterEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import i18n from '../../../../i18n/config';
import { reportStabilityMarkers, yogaClaimId } from '../../../../lib/stability';
import { GOLDEN, goldenYoga, SAVED } from '../../../../test/yogaFixtures';
import { ReportYogas } from '../ReportYogas';

const CHART = '1988-08-08T01:14:00+00:00';
const GOOD = goldenYoga('1972-03-10T08:15:00+00:00', 'raja');
const DIFFICULT = goldenYoga(CHART, 'parivartana_dainya');
const CANCELLED = goldenYoga('1972-03-10T08:15:00+00:00', 'kemadruma');

const text = (): string => screen.getByTestId('report-yogas').textContent ?? '';

describe('ReportYogas', () => {
  afterEach(() => i18n.changeLanguage('en'));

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
    expect(text()).toContain('BPHS is the Brihat Parashara Hora Shastra');
  });

  it('prints how clearly a yoga shows, with the points that make up the number', () => {
    render(<ReportYogas yogas={[GOOD]} audience="you" />);
    expect(text()).toContain('Shows strongly (82%)');
    expect(text()).toContain('Total +3 on a scale from −6 to +5.');
    // Anyone can check the number: 3 is 9 steps up a scale of 11.
    expect(Math.round((100 * (3 + 6)) / (5 + 6))).toBe(82);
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
    expect(text()).not.toContain('%');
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
