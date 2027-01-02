import { describe, expect, it } from 'vitest';
import enLegal from './en/legal.json';
import enReport from './en/report.json';
import esLegal from './es/legal.json';
import esReport from './es/report.json';
import hiLegal from './hi/legal.json';
import hiReport from './hi/report.json';
import ptLegal from './pt/legal.json';
import ptReport from './pt/report.json';

/**
 * The PDF for an AI assistant is the one file a person is invited to upload to a
 * company AlmaMesh does not control. Every language must say so next to the
 * control, inside the file, and in the privacy policy.
 */
const CATALOGS = [
  {
    language: 'en',
    copy: enReport.assistant_file,
    policy: enLegal.privacy.s3_li4,
    revealsBirth: /anyone who knows astrology can work out when and where you were born/,
    onlyIfTrusted: /only with people and apps you trust/,
    companySees: /(?:will see|sees) everything/,
    nothingSent: /does not send it anywhere/,
    attach: /attach the PDF.*paper clip or a plus sign/,
  },
  {
    language: 'es',
    copy: esReport.assistant_file,
    policy: esLegal.privacy.s3_li4,
    revealsBirth: /cualquiera que sepa de astrología puede averiguar cuándo y dónde naciste/,
    onlyIfTrusted: /solo con personas y aplicaciones de confianza/,
    companySees: /(?:verá|ve) todo/,
    nothingSent: /no lo envía a ningún sitio/,
    attach: /adjunta el PDF.*clip o un signo más/,
  },
  {
    language: 'pt',
    copy: ptReport.assistant_file,
    policy: ptLegal.privacy.s3_li4,
    revealsBirth: /qualquer pessoa que entenda de astrologia pode descobrir quando e onde você nasceu/,
    onlyIfTrusted: /só com pessoas e aplicativos em que você confia/,
    companySees: /(?:verá|vê) tudo/,
    nothingSent: /não o envia a lugar nenhum/,
    attach: /anexe o PDF.*clipe ou um sinal de mais/,
  },
  {
    language: 'hi',
    copy: hiReport.assistant_file,
    policy: hiLegal.privacy.s3_li4,
    revealsBirth: /ज्योतिष जानने वाला कोई भी व्यक्ति .*आपका जन्म कब और कहाँ हुआ/,
    onlyIfTrusted: /उन्हीं लोगों और ऐप को दें जिन पर आपको भरोसा है/,
    companySees: /सब कुछ/,
    nothingSent: /कहीं नहीं भेजता/,
    attach: /PDF जोड़ें.*पेपर क्लिप या प्लस/,
  },
] as const;

const ASSISTANTS = ['ChatGPT', 'Claude', 'Gemini', 'Grok', 'Muse', 'Codex'];

describe.each(CATALOGS)('assistant file copy in $language', (catalog) => {
  const { copy, policy, revealsBirth, onlyIfTrusted, companySees, nothingSent, attach } = catalog;

  it('names the assistants a person can upload the file to', () => {
    for (const assistant of ASSISTANTS) expect(copy.hint).toContain(assistant);
  });

  it('tells someone who has never given a file to an assistant how to attach it', () => {
    expect(Object.keys(copy.steps)).toEqual(['attach', 'ask']);
    expect(copy.steps.attach).toMatch(attach);
    expect(copy.steps.attach).toMatch(/ChatGPT.*Claude/);
  });

  it('says what the company sees and what the chart gives away, in all three places', () => {
    for (const text of [copy.privacy, copy.contents_private, policy]) {
      expect(text).toMatch(companySees);
      expect(text).toMatch(revealsBirth);
    }
    expect(copy.contents_identified).toMatch(companySees);
  });

  it('asks the person, before and inside the file, to share it only with those they trust', () => {
    for (const text of [copy.privacy, copy.contents_private, copy.contents_identified]) expect(text).toMatch(onlyIfTrusted);
  });

  it('says AlmaMesh itself sends nothing, next to the control and in the policy', () => {
    expect(copy.privacy).toMatch(nothingSent);
    expect(policy).toMatch(nothingSent);
  });
});
