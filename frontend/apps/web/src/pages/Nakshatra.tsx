import type { ReactElement } from 'react';
import { CalculatorPage } from '../components/seo/CalculatorPage';

export default function Nakshatra(): ReactElement {
  return (
    <CalculatorPage
      slug="nakshatra"
      title="Find your nakshatra (birth star)"
      intro="Indian astrology divides the Moon’s path through the sky into 27 parts, called nakshatras. Yours is the one the Moon was in when you were born. Enter your birth date, time and place to see it. It is free, with no account."
      items={[
        'Your nakshatra and its pada (quarter)',
        'Your rashi (Moon sign) and lagna (rising sign)',
        'The nakshatra and pada of every planet',
        'Your dashas (planetary periods), which are counted from your nakshatra',
      ]}
      faq={[
        {
          question: 'What is a pada?',
          answer: 'Each nakshatra has four equal parts, called padas. The app shows which one the Moon was in.',
        },
        {
          question: 'Does the exact birth time matter?',
          answer:
            'Sometimes. The Moon takes about a day to cross a nakshatra and about six hours to cross a pada. If you were born close to a change, the time decides which side you are on.',
        },
      ]}
    />
  );
}
