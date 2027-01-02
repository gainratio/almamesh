import { describe, expect, it } from 'vitest';
import en from './en/legal.json';
import es from './es/legal.json';
import pt from './pt/legal.json';
import hi from './hi/legal.json';
import enSettings from './en/settings.json';
import esSettings from './es/settings.json';
import ptSettings from './pt/settings.json';
import hiSettings from './hi/settings.json';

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
 * AI chat puts the saved city and its time zone in every question (`ThreadHome`
 * in packages/llm/src/prompt.ts), so the hint may not say the city stays here.
 */
const HINT = {
  en: { saved: 'Saved on this device', sent: 'the AI service gets this city and its time zone' },
  es: { saved: 'Se guarda en este dispositivo', sent: 'el servicio de IA recibe esta ciudad y su zona horaria' },
  pt: { saved: 'Fica salvo neste dispositivo', sent: 'o serviço de IA recebe esta cidade e o fuso horário dela' },
  hi: { saved: 'इसी डिवाइस पर सहेजा जाता है', sent: 'AI सेवा को यह शहर और इसका समय क्षेत्र भेजा जाता है' },
};

describe('current place hint in settings', () => {
  it.each([['en', enSettings], ['es', esSettings], ['pt', ptSettings], ['hi', hiSettings]] as const)('%s says where the city is saved and who gets it', (language, catalog) => {
    const { saved, sent } = HINT[language];
    expect(catalog.profile.current_place_hint).toContain(saved);
    expect(catalog.profile.current_place_hint).toContain(sent);
  });
});
