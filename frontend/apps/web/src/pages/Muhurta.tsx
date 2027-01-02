import type { ReactElement } from 'react';
import { CalculatorPage } from '../components/seo/CalculatorPage';

export default function Muhurta(): ReactElement {
  return (
    <CalculatorPage
      slug="muhurta"
      title="Muhurta: choosing a good time"
      intro="AlmaMesh does not find muhurtas. For a day you already have in mind, it shows where the planets will be and which dasha (planetary period) you will be in. It is free, with no account."
      items={[
        'The sign, nakshatra (star) and pada (quarter) of the Moon and every planet on that day',
        'The house each one is in, counted from your Moon sign and from your rising sign',
        'Your mahadasha (long period) and antardasha (the shorter period inside it) on that day',
      ]}
      faq={[
        {
          question: 'What is a muhurta?',
          answer:
            'It is a time chosen for something important, such as a wedding, moving house or opening a business, because tradition counts it as a good one.',
        },
        {
          question: 'Can AlmaMesh find a date for my wedding?',
          answer:
            'No. It does not choose dates. For that, look at a panchang (the traditional Indian calendar) or ask an astrologer.',
        },
        {
          question: 'How do I look at a day?',
          answer: 'Make your chart, press “Time travel” on the Dashboard, and pick a day and a place.',
        },
      ]}
    />
  );
}
