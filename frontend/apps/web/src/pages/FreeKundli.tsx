import type { ReactElement } from 'react';
import { CalculatorPage } from '../components/seo/CalculatorPage';

export default function FreeKundli(): ReactElement {
  return (
    <CalculatorPage
      slug="free-kundli"
      title="Free kundli (janam kundali)"
      intro="Enter your birth date, time and place, and see your kundli, the birth chart used in Indian astrology. It is free, with no login and no phone number."
      items={[
        'Your lagna (rising sign) and rashi (Moon sign), and the sign, degree and house of every planet',
        'Your nakshatra (birth star) and its pada (quarter)',
        'The dasha (planetary period) you are in now, and the dates of the ones before and after it',
        'Navamsa (D9) and the other divisional charts, up to D60',
        'The yogas in your chart (combinations of planets), explained in plain words',
        'A PDF of your chart to save or print',
      ]}
      faq={[
        {
          question: 'Is it really free?',
          answer:
            'Yes. There is no paid version and no account to make. If you connect your own AI, that service may charge you.',
        },
        {
          question: 'Do you store my birth details?',
          answer: 'No. They are saved in your own browser, not with us.',
        },
        {
          question: 'What if I don’t know my exact birth time?',
          answer:
            'Enter the time you have. A few minutes can move your lagna into the next sign, so the app can also compare birth times with dated events from your life, such as a marriage or a new job, and show which times fit best.',
        },
      ]}
    />
  );
}
