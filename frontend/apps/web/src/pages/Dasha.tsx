import type { ReactElement } from 'react';
import { CalculatorPage } from '../components/seo/CalculatorPage';

export default function Dasha(): ReactElement {
  return (
    <CalculatorPage
      slug="dasha"
      title="Free Vimshottari dasha calculator"
      intro="Indian astrology divides a life into periods called dashas, each ruled by one planet. Enter your birth date, time and place to see which one you are in now and when the next one starts. It is free, with no account."
      items={[
        'The mahadasha (long period) you are in, the antardasha or bhukti (a shorter period inside it) and the pratyantardasha (shorter still)',
        'The date when the next one starts',
        'Every mahadasha and antardasha of the 120-year cycle, with its dates',
        'For each antardasha, the house its planet is in and the houses it rules in your chart',
      ]}
      faq={[
        {
          question: 'What is Vimshottari dasha?',
          answer:
            'It is the most common way to count dashas. The full cycle takes 120 years, and where it starts depends on where the Moon was when you were born.',
        },
        {
          question: 'Can it tell my future?',
          answer:
            'No. We tested whether AlmaMesh can pick the month of real events in people’s lives, and it did no better than chance. Use it to reflect.',
        },
      ]}
    />
  );
}
