/**
 * The privacy and data-deletion pages describe the app people can use today:
 * Google Drive only when this build offers it, and everything the AI chat sends.
 */
import type { ComponentType } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import i18n from '../../i18n/config';
import { isDriveBackupEnabled } from '../../lib/drive/providerConfig';
import DataDeletion from './DataDeletion';
import PrivacyPolicy from './PrivacyPolicy';

const LANGUAGES = ['en', 'es', 'pt', 'hi'] as const;
type Language = (typeof LANGUAGES)[number];

/** "Cloudflare" is not a cloud backup. */
const CLOUD_BACKUP = /drive|ड्राइव|cloud(?!flare)|en la nube|na nuvem|क्लाउड/i;

/** What each chat question carries: the talk so far, the saved reading, the date, the zone, the home city. */
const SENT_WITH_A_QUESTION: Record<Language, readonly string[]> = {
  en: ['the conversation so far', 'your saved reading', "today's date", 'your time zone', 'the city you live in'],
  es: ['la conversación hasta ese momento', 'tu lectura guardada', 'la fecha de hoy', 'tu zona horaria', 'la ciudad donde vives'],
  pt: ['a conversa até ali', 'a sua leitura salva', 'a data de hoje', 'o seu fuso horário', 'a cidade onde mora'],
  hi: ['अब तक की बातचीत', 'आपका सहेजा हुआ पठन', 'आज की तारीख', 'आपका समय क्षेत्र', 'अपना मौजूदा शहर'],
};

async function textOf(Page: ComponentType, language: Language): Promise<string> {
  await i18n.changeLanguage(language);
  return render(<Page />, { wrapper: MemoryRouter }).container.textContent ?? '';
}

function offerDriveBackup(): void {
  vi.stubEnv('VITE_DRIVE_BACKUP', '1');
  vi.stubEnv('VITE_EXIT_GATE_HOOKS', '1');
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID_OVERRIDE', 'test.apps.googleusercontent.com');
  expect(isDriveBackupEnabled('http://localhost:4173')).toBe(true);
  vi.stubGlobal('location', new URL('http://localhost:4173/privacy'));
}

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  await i18n.changeLanguage('en');
});

describe.each(LANGUAGES)('privacy pages in %s', (language) => {
  it('say nothing about a cloud backup while the app does not offer one', async () => {
    expect(isDriveBackupEnabled()).toBe(false);
    expect(await textOf(PrivacyPolicy, language)).not.toMatch(CLOUD_BACKUP);
    expect(await textOf(DataDeletion, language)).not.toMatch(CLOUD_BACKUP);
  });

  it('explain the Google Drive backup as soon as the app offers it', async () => {
    offerDriveBackup();
    const { privacy, data_deletion } = i18n.getResourceBundle(language, 'legal');
    const policy = await textOf(PrivacyPolicy, language);
    for (const sentence of [privacy.s1_sub2_li3_text, privacy.s2_li8, privacy.s6_li3]) expect(policy).toContain(sentence);
    expect(await textOf(DataDeletion, language)).toContain(data_deletion.deleted_drive);
  });

  it('show every paragraph of the policy, so none can be written and then left off the page', async () => {
    offerDriveBackup();
    const { privacy } = i18n.getResourceBundle(language, 'legal');
    const policy = await textOf(PrivacyPolicy, language);
    expect(Object.entries<string>(privacy).filter(([, text]) => !policy.includes(text))).toEqual([]);
  });

  it('name everything a chat question takes along', async () => {
    const policy = await textOf(PrivacyPolicy, language);
    for (const phrase of SENT_WITH_A_QUESTION[language]) expect(policy).toContain(phrase);
  });
});
