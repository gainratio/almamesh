import type { ReactElement } from 'react';
import { CalculatorPage } from '../components/seo/CalculatorPage';

export default function KundliMatching(): ReactElement {
  return (
    <CalculatorPage
      slug="kundli-matching"
      title="Free kundli matching (36 guna milan)"
      intro="In India, many families compare two kundlis before a wedding. Here you can do it for free, with no login and no phone number."
      items={[
        'The eight kutas (parts) of guna milan, with the points for each and the total out of 36',
        'Whether there is nadi dosha, bhakoot dosha or Mangal dosha (manglik), and whether a traditional rule cancels it',
        'Which houses of one chart the other person’s planets fall in',
        'The dashas (planetary periods) of both people, side by side',
        'A PDF of the match',
      ]}
      faq={[
        {
          question: 'What is guna milan?',
          answer:
            'It is a traditional way to compare two kundlis before a wedding. It looks at the rashi (Moon sign) and nakshatra (birth star) of both people and gives up to 36 points in eight parts, called kutas.',
        },
        {
          question: 'How do I add the other person?',
          answer:
            'Make your own chart first. Press the round sign at the top, beside the AlmaMesh name, and then “Manage people”. Beside your own name, press “This is me”. Then press “Add a person”, choose Spouse or Partner (the 36 points are only for couples) and enter their birth details. At the end, press the round sign again and choose the other person.',
        },
        {
          question: 'Should the score decide?',
          answer: 'No. It is a tradition to think about, not a verdict on two people. The decision is yours.',
        },
      ]}
    />
  );
}
