import { afterEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import i18n from '../../../../i18n/config';
import { GOLDEN, goldenYoga } from '../../../../test/yogaFixtures';
import { DashboardYogasCard } from '../DashboardYogasCard';

const CHART = '1988-08-08T01:14:00+00:00';
const DIFFICULT = goldenYoga(CHART, 'parivartana_dainya');
const CANCELLED = goldenYoga('1972-03-10T08:15:00+00:00', 'kemadruma');

const texts = (elements: readonly HTMLElement[]): readonly (string | null)[] =>
  elements.map(({ textContent }) => textContent);

describe('DashboardYogasCard', () => {
  afterEach(() => i18n.changeLanguage('en'));

  it('lists every yoga of the chart under a heading that says what kind it is', () => {
    render(<DashboardYogasCard yogas={GOLDEN[CHART].yogas} />);
    expect(texts(screen.getAllByRole('heading', { level: 4 }))).toEqual([
      'Supportive and mixed patterns',
      'Patterns that ask for care',
      'The overall shape of the chart',
    ]);
    expect(screen.getAllByRole('heading', { level: 5 })).toHaveLength(GOLDEN[CHART].yogas.length);
    expect(screen.getByTestId('dashboard-yogas-primer').textContent).toContain(
      'They do not decide what happens in a life.',
    );
  });

  it('says in words that a yoga is a difficult one, what it means, why, and what would help', () => {
    render(<DashboardYogasCard yogas={[DIFFICULT]} />);
    const row = within(screen.getByTestId('dashboard-yoga-item'));
    expect(row.getByText('Asks for care')).toBeTruthy();
    expect(texts(row.getAllByRole('term'))).toEqual([
      'What the tradition says',
      'Why it is in this chart',
      'What would weaken it',
      'Source',
    ]);
    expect(texts(row.getAllByRole('definition')).slice(0, 2)).toEqual([
      'Setbacks, half-finished plans, and trouble from rivals.',
      DIFFICULT.description,
    ]);
  });

  it('shows what cancels a cancelled yoga right beside it', () => {
    render(<DashboardYogasCard yogas={[CANCELLED]} />);
    const row = within(screen.getByTestId('dashboard-yoga-item'));
    expect(row.getByText('Cancelled in this chart')).toBeTruthy();
    expect(row.getByText('What cancels it here')).toBeTruthy();
    expect(row.getByText(/The Moon and Jupiter are together in the 9th house/)).toBeTruthy();
  });

  it('speaks the reader’s language', async () => {
    await i18n.changeLanguage('es');
    render(<DashboardYogasCard yogas={[DIFFICULT]} />);
    expect(screen.getByText('Patrones que piden cuidado')).toBeTruthy();
    expect(screen.getByText('Pide cuidado')).toBeTruthy();
    expect(screen.getByText(/están cada uno en el signo del otro/)).toBeTruthy();
  });

  it('says so when the chart has none of them', () => {
    render(<DashboardYogasCard yogas={[]} />);
    expect(screen.getByText('None of the yogas AlmaMesh looks for is in this chart.')).toBeTruthy();
    expect(screen.queryByTestId('dashboard-yogas-primer')).toBeNull();
  });
});
