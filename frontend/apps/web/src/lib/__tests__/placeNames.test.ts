/**
 * Taking a city out of a text. The names come from the app's own city list, because a home city can
 * only be picked from it; the texts are what an AI writes and what people type.
 */
import { describe, expect, it } from 'vitest';

import cities from '../../data/cities.min.json';
import { cityDisplayName } from '../geo/cityMatch';
import { placeHider, withoutTimeZones } from '../placeNames';

const CURITIBA = 'Curitiba, Paraná, Brazil';
const MUMBAI = 'Mumbai, Maharashtra, India';

const withoutPlace = (text: string, label: string, options?: Parameters<typeof placeHider>[1]): string => placeHider(label, options)(text);

describe('the city, with what stands behind it', () => {
  it.each([
    [CURITIBA, 'September in Curitiba, Paraná, Brazil: steady.', 'September in […]: steady.'],
    [CURITIBA, 'In Curitiba, Venus is strong.', 'In […], Venus is strong.'],
    [CURITIBA, 'Curitiba, Brazil and Curitiba (Brazil)', '[…], […] and […] ([…])'],
    [CURITIBA, 'Curitiba/PR, Curitiba - PR, Curitiba (PR).', '[…]/[…], […] - […], […] ([…]).'],
    [MUMBAI, 'From Mumbai, MH, India.', 'From […], […], […].'],
    [CURITIBA, "Curitiba's winters", "[…]'s winters"],
    ['Novato, California, United States', 'Novato, CA and Novato CA, USA', '[…], […] and […] […], […]'],
    ['Washington, D.C., United States', 'In Washington DC or Washington, D.C.', 'In […] […] or […], […].'],
  ])('%s: "%s"', (place, text, kept) => {
    expect(withoutPlace(text, place)).toBe(kept);
  });

  it.each([
    ['Bogotá, Colombia', 'Bogota'],
    ['Łódź, Poland', 'Lodz'],
    ['Diyarbakır, Türkiye', 'Diyarbakir'],
    ['Gießen, Hesse, Germany', 'Giessen'],
    ['Saint-Denis, Île-de-France, France', 'Saint Denis'],
    ['Donostia / San Sebastián, Basque Country, Spain', 'San Sebastian'],
    ['Zürich (Kreis 11), Zurich, Switzerland', 'Zurich'],
    ['Marseille 13, Provence-Alpes-Côte d\'Azur, France', 'Marseille'],
  ])('%s is also the %s that people write', (place, written) => {
    expect(withoutPlace(`In ${written} the Moon rests.`, place)).toBe('In […] the Moon rests.');
  });

  it('every city of the list, as the app writes it and by its first name alone', () => {
    const left = cities.flatMap((row) => {
      const label = cityDisplayName(row);
      const city = row.n.replace(/\s*(?:[(,/].*|\d+)$/u, '');
      const hide = placeHider(label);
      // Signs at the edge of a name (the first one of 'Aïn Arnat) tell nothing.
      return [label, city].map((name) => hide(name).replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean);
    });
    // These eight are also words of every reading (a planet, a sign, a lunar mansion, a month), so
    // alone they stay. With the state or country behind them they are the city, and go.
    expect([...new Set(left)].sort()).toEqual(['Dasha', 'Jupiter', 'Léo', 'March', 'Marte', 'Mula', 'Rohini', 'Tula']);
  });
});

describe('its state or country alone', () => {
  it.each([
    [CURITIBA, 'Life in Brazil and in Paraná, Brazil', 'Life in […] and in […], […]'],
    [CURITIBA, 'Mora no Brasil. Vive en Brasil. ब्राज़ील में', 'Mora no […]. Vive en […]. […] में'],
    ['Novato, California, United States', 'in the USA, the UK and the US', 'in the […], the UK and the […]'],
    ['Leeds, England, United Kingdom', 'in the USA and the UK', 'in the USA and the […]'],
  ])('%s: "%s"', (place, text, kept) => {
    expect(withoutPlace(text, place)).toBe(kept);
  });

  it("stays at the end of another city's name, where a gap would tell the country", () => {
    expect(withoutPlace('May 2019 in Vadodara, Gujarat, India. Life in India.', MUMBAI)).toBe('May 2019 in Vadodara, Gujarat, India. Life in […].');
  });

  it('is a whole word', () => {
    expect(withoutPlace('Curitibano, Paranaense, Brazilian, Indiana', CURITIBA)).toBe('Curitibano, Paranaense, Brazilian, Indiana');
  });
});

describe('small letters', () => {
  it('count only where people type: an AI writes a name with its capital', () => {
    const text = 'your natal chart, a nice reading';
    for (const place of ['Natal, Rio Grande do Norte, Brazil', 'Nice, France', 'Reading, England, United Kingdom']) expect(withoutPlace(text, place)).toBe(text);
    expect(withoutPlace('In Natal you rest.', 'Natal, Rio Grande do Norte, Brazil')).toBe('In […] you rest.');
  });

  it.each([
    [CURITIBA, 'i live in curitiba, brazil and grow an orchard', 'i live in […], […] and grow an orchard'],
    ['São Paulo, Brazil', 'moro em sao paulo', 'moro em […]'],
    ['Novato, California, United States', 'novato ca usa, or just california', '[…] […] […], or just […]'],
  ])('%s, as typed: "%s"', (place, text, kept) => {
    expect(withoutPlace(text, place, { typed: true })).toBe(kept);
  });

  it('leave an everyday word alone: a gap there would give the name away', () => {
    const typed = { typed: true };
    expect(withoutPlace('meu mapa natal para este ano', 'Natal, Rio Grande do Norte, Brazil', typed)).toBe('meu mapa natal para este ano');
    expect(withoutPlace('conselhos para mim; moro em belém, pará', 'Belém, Pará, Brazil', typed)).toBe('conselhos para mim; moro em […], […]');
    expect(withoutPlace('moro em belém para estudar', 'Belém, Pará, Brazil', typed)).toBe('moro em […] para estudar');
    expect(withoutPlace('tell us about my time in the US', 'Novato, California, United States', typed)).toBe('tell us about my time in the […]');
  });
});

describe('names the AI already has', () => {
  it("a trip's city, state and country stay", () => {
    const told = 'Springfield, Illinois, United States';
    const text = 'Springfield, Illinois, United States. Springfield suits you. The United States too. Missouri.';
    expect(withoutPlace(text, 'Springfield, Missouri, United States', { told })).toBe(text.replace('Missouri', '[…]'));
  });
});

describe('withoutTimeZones', () => {
  it('leaves no time zone name', () => {
    const zones = [...Intl.supportedValuesOf('timeZone'), 'Asia/Calcutta', 'America/Argentina/Buenos_Aires', 'America/Port-au-Prince', 'Etc/GMT+3'];
    expect(zones.filter((zone) => withoutTimeZones(`02:30 did not exist in ${zone}: the clocks`) !== '02:30 did not exist in […]: the clocks')).toEqual([]);
  });

  it('keeps every other text', () => {
    const text = 'Sun/Moon, Asia, America and Europe; 3/4; https://example.org/Moon/Phases';
    expect(withoutTimeZones(text)).toBe(text);
  });
});
