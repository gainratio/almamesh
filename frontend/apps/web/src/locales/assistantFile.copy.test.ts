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
    revealsBirth: /can (?:still )?reveal when you were born/,
    companySees: /(?:will see|sees) everything/,
    nothingSent: /does not send it anywhere/,
    attach: /attach the PDF.*paper clip or a plus sign/,
    firstPage: /first page of the PDF/,
  },
  {
    language: 'es',
    copy: esReport.assistant_file,
    policy: esLegal.privacy.s3_li4,
    revealsBirth: /pueden revelar cuándo naciste/,
    companySees: /(?:verá|ve) todo/,
    nothingSent: /no lo envía a ningún sitio/,
    attach: /adjunta el PDF.*clip o un signo más/,
    firstPage: /primera página del PDF/,
  },
  {
    language: 'pt',
    copy: ptReport.assistant_file,
    policy: ptLegal.privacy.s3_li4,
    revealsBirth: /podem revelar quando você nasceu/,
    companySees: /(?:verá|vê) tudo/,
    nothingSent: /não o envia a lugar nenhum/,
    attach: /anexe o PDF.*clipe ou um sinal de mais/,
    firstPage: /primeira página do PDF/,
  },
  {
    language: 'hi',
    copy: hiReport.assistant_file,
    policy: hiLegal.privacy.s3_li4,
    revealsBirth: /आपका जन्म कब हुआ/,
    companySees: /सब कुछ/,
    nothingSent: /कहीं नहीं भेजता/,
    attach: /PDF जोड़ें.*पेपर क्लिप या प्लस/,
    firstPage: /PDF के पहले पन्ने/,
  },
] as const;

const ASSISTANTS = ['ChatGPT', 'Claude', 'Gemini', 'Grok', 'Muse', 'Codex'];

describe.each(CATALOGS)('assistant file copy in $language', (catalog) => {
  const { copy, policy, revealsBirth, companySees, nothingSent, attach, firstPage } = catalog;

  it('names the assistants a person can upload the file to', () => {
    for (const assistant of ASSISTANTS) expect(copy.hint).toContain(assistant);
  });

  it('tells someone who has never given a file to an assistant how to attach it', () => {
    expect(Object.keys(copy.steps)).toEqual(['download', 'attach', 'ask']);
    expect(copy.steps.attach).toMatch(attach);
    expect(copy.steps.attach).toMatch(/ChatGPT.*Claude/);
    expect(copy.steps.ask).toMatch(firstPage);
  });

  it('says what the company sees and what the chart can reveal, in all three places', () => {
    for (const text of [copy.privacy, copy.contents_private, policy]) {
      expect(text).toMatch(companySees);
      expect(text).toMatch(revealsBirth);
    }
    expect(copy.contents_identified).toMatch(companySees);
  });

  it('says AlmaMesh itself sends nothing, next to the control and in the policy', () => {
    expect(copy.privacy).toMatch(nothingSent);
    expect(policy).toMatch(nothingSent);
  });
});
