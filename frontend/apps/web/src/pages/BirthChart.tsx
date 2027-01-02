import type { ReactElement } from 'react';
import { CalculatorPage } from '../components/seo/CalculatorPage';

export default function BirthChart(): ReactElement {
  return (
    <CalculatorPage
      slug="birth-chart"
      title="Free Vedic birth chart"
      intro="A birth chart shows where the Sun, the Moon and the planets were when you were born, and which sign was rising in the east at your birthplace. Enter your birth date, time and place to see yours. It is free, with no account."
      items={[
        'Your lagna (rising sign) and rashi (Moon sign)',
        'The sign, degree, house and nakshatra (star) of every planet',
        'Your kundli, drawn in North or South Indian style',
        'The dashas (planetary periods) of your life, with their dates',
        'Navamsa (D9) and the other divisional charts, up to D60',
        'A PDF of your chart to save or print',
      ]}
      faq={[
        {
          question: 'Why is my sign different here?',
          answer:
            'Vedic astrology measures the signs from the stars. Western astrology measures them from the March equinox. The two are about 24 degrees apart, so your Sun sign here is often the one before.',
        },
        {
          question: 'Which ayanamsha does it use?',
          answer:
            'The ayanamsha is that gap of about 24 degrees, and there are several ways to measure it. AlmaMesh uses Lahiri, the most common one in India. You can choose another in Settings.',
        },
      ]}
    />
  );
}
