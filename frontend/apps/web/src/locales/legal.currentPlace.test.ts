import { describe, expect, it } from 'vitest';
import en from './en/legal.json';
import es from './es/legal.json';
import pt from './pt/legal.json';
import hi from './hi/legal.json';
import enSettings from './en/settings.json';
import esSettings from './es/settings.json';
import ptSettings from './pt/settings.json';
import hiSettings from './hi/settings.json';
import enChat from './en/chat.json';
import esChat from './es/chat.json';
import ptChat from './pt/chat.json';
import hiChat from './hi/chat.json';

/** "Where do you live now?" is disclosed as user-entered data that stays in this browser. */
const DISCLOSURE = {
  en: ['where you live now if you add it in Profile settings', 'all stored only in this browser'],
  es: ['dónde vives ahora si lo añades en Perfil', 'todo almacenado únicamente en este navegador'],
  pt: ['onde você mora agora se você adicionar em Perfil', 'tudo armazenado apenas neste navegador'],
  hi: ['प्रोफ़ाइल सेटिंग्स में अपना वर्तमान निवास स्थान', 'केवल इसी ब्राउज़र में संग्रहीत'],
};

describe('current place privacy disclosure', () => {
  it.each([['en', en], ['es', es], ['pt', pt], ['hi', hi]] as const)('%s lists where you live now as on-device data', (language, catalog) => {
    for (const phrase of DISCLOSURE[language]) expect(catalog.privacy.s1_sub1_li2_text).toContain(phrase);
  });
});

/**
 * What the app says about cities and AI chat, where the person picks one and on the privacy page.
 * hooks/__tests__/homeCityStaysHere.test.tsx checks the requests themselves: the city the person
 * lives in now is in none of them, and a trip somewhere else sends its place.
 */
const SAYS = {
  en: {
    home: 'Stays on this device, even when you use AI chat.',
    trip: 'If you use AI chat, the AI service gets this city and its time zone, unless you saved it as where you live now.',
    privacy: ['If you time travel to another city or ask about one, its name and time zone go too.', 'If you saved the city you live in, that city is not sent.', 'What you type is sent as you wrote it.'],
  },
  es: {
    home: 'Se queda en este dispositivo, incluso cuando usas el chat con IA.',
    trip: 'Si usas el chat con IA, el servicio de IA recibe esta ciudad y su zona horaria, salvo que la hayas guardado como el lugar donde vives ahora.',
    privacy: ['Si viajas en el tiempo a otra ciudad o preguntas por una, también van su nombre y su zona horaria.', 'Si guardaste la ciudad donde vives, esa ciudad no se envía.', 'Lo que escribes se envía tal cual.'],
  },
  pt: {
    home: 'Fica neste dispositivo, mesmo quando você usa o chat com IA.',
    trip: 'Se você usar o chat com IA, o serviço de IA recebe esta cidade e o fuso horário dela, a menos que você a tenha salvado como o lugar onde mora agora.',
    privacy: ['Se você viaja no tempo para outra cidade ou pergunta sobre uma, o nome e o fuso horário dela também vão.', 'Se você salvou a cidade onde mora, essa cidade não é enviada.', 'O que você digita é enviado como você escreveu.'],
  },
  hi: {
    home: 'यह इसी डिवाइस पर रहता है, AI चैट इस्तेमाल करने पर भी।',
    trip: 'अगर आप AI चैट इस्तेमाल करते हैं, तो AI सेवा को यह शहर और इसका समय क्षेत्र भेजा जाता है, जब तक कि आपने इसे अपना मौजूदा शहर बताकर न सहेजा हो।',
    privacy: ['अगर आप समय-यात्रा में किसी और शहर जाते हैं या किसी शहर के बारे में पूछते हैं, तो उसका नाम और समय क्षेत्र भी जाते हैं।', 'अगर आपने अपना मौजूदा शहर सहेजा है, तो वह नहीं भेजा जाता।', 'आप जो लिखते हैं, वह वैसा ही भेजा जाता है।'],
  },
};
/** A time zone tells where the person is: the page may not say that it goes out with every question. */
const YOUR_TIME_ZONE = { en: 'your time zone', es: 'tu zona horaria', pt: 'o seu fuso horário', hi: 'आपका समय क्षेत्र' };
const CATALOGS = [
  ['en', { settings: enSettings, chat: enChat, legal: en }], ['es', { settings: esSettings, chat: esChat, legal: es }],
  ['pt', { settings: ptSettings, chat: ptChat, legal: pt }], ['hi', { settings: hiSettings, chat: hiChat, legal: hi }],
] as const;

// Contract reversed 2027-01-01: AI chat sent the city from Settings, and these sentences said so.
describe('what the app says about cities and AI chat', () => {
  it.each(CATALOGS)('%s: the city you live in now stays here, in Settings and in the chat', (language, { settings, chat }) => {
    expect(settings.profile.current_place_hint).toContain(SAYS[language].home);
    expect(chat.context.location_privacy_hint).toBe(SAYS[language].home);
  });

  it.each(CATALOGS)("%s: a trip's city goes to the AI, said where you pick it", (language, { chat }) => {
    expect(chat.time_travel.sheet.where_hint).toContain(SAYS[language].trip);
  });

  it.each(CATALOGS)('%s: the privacy page says both', (language, { legal }) => {
    for (const sentence of SAYS[language].privacy) expect(legal.privacy.s2_li9).toContain(sentence);
    expect(legal.privacy.s2_li9).not.toContain(YOUR_TIME_ZONE[language]);
  });
});
