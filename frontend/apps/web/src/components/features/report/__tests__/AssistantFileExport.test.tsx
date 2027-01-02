/**
 * The control a person uses to make the PDF for their own AI assistant. The real
 * hook runs; only the lazily loaded renderer is replaced, so what is checked here
 * is what would be drawn: no birth details unless the box was ticked, no AI
 * needed, and an error the person can act on.
 */
import { predictiveRequestKey, useChartLibraryStore, usePredictiveStore, useProfilesStore, type StoredChart } from '@almamesh/store';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../i18n/config';
import { buildEnsurePredictiveInput } from '../../../../lib/predictive';
import { ASSISTANT_CHART, assistantFileText } from '../../../../test/assistantFixtures';
import { buildAssistantFile } from '../../../assistant-pdf/assistantFile';

vi.mock('../../../../lib/downloadAssistantPdf', () => ({ downloadAssistantPdf: vi.fn(async () => undefined) }));
vi.mock('../../../../providers/chartEngineContext', () => ({ useOptionalChartEngine: vi.fn() }));

import { downloadAssistantPdf } from '../../../../lib/downloadAssistantPdf';
import { useOptionalChartEngine, type ChartEngineContextValue } from '../../../../providers/chartEngineContext';
import { AssistantFileExport } from '../AssistantFileExport';

const {
  transit_context,
  varga_context_full,
  strength_context,
  domains_context,
  period_reading: _periodReading,
  ...NATAL
} = ASSISTANT_CHART;

const STORED = {
  chart_id: 'chart-1',
  profile_id: 'profile-1',
  person_name: 'Reference Native',
  is_primary: true,
  birth_data: {
    birth_datetime_utc: '1990-01-15T12:00:00Z',
    birth_datetime_local: '1990-01-15T17:30:00',
    birth_time_confidence: 'approximate',
    birth_location_details: {
      city: 'Delhi',
      state: '',
      country: 'India',
      latitude: 28.6139,
      longitude: 77.209,
      timezone: 'Asia/Kolkata',
    },
  },
  sidereal_chart: NATAL,
  astronomical_calculations: {},
} as unknown as StoredChart;

const BIRTH = STORED.birth_data as NonNullable<Parameters<typeof buildEnsurePredictiveInput>[1]>;

function openDialog(): void {
  render(<AssistantFileExport />);
  fireEvent.click(screen.getByRole('button', { name: 'Download for an AI assistant' }));
}

const download = (): void => void fireEvent.click(screen.getByRole('button', { name: 'Download the PDF' }));

/** The text of the file the control asked for. */
async function requestedFile(): Promise<string> {
  await waitFor(() => expect(downloadAssistantPdf).toHaveBeenCalledTimes(1));
  return assistantFileText(buildAssistantFile(vi.mocked(downloadAssistantPdf).mock.calls[0]![0]));
}

describe('AssistantFileExport', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useOptionalChartEngine).mockReturnValue(null);
    useProfilesStore.setState({ activeProfileId: 'profile-1' });
    useChartLibraryStore.setState({ charts: { 'chart-1': STORED }, hydrated: true });
    usePredictiveStore.getState().reset();
  });

  afterEach(() => void vi.unstubAllEnvs());

  it('says under the button what the file is for, before anyone clicks', () => {
    render(<AssistantFileExport />);
    const hint = screen.getByText(
      'Upload this file to ChatGPT, Claude, Gemini, Grok, Muse or Codex and ask about your chart.',
    );
    const button = screen.getByRole('button', { name: 'Download for an AI assistant' });
    expect(button.nextElementSibling).toBe(hint);
    expect(button.getAttribute('aria-describedby')).toBe(hint.id);
  });

  it('walks a first-time user through it: download, attach, ask', () => {
    openDialog();
    const steps = within(screen.getByRole('dialog')).getAllByRole('listitem');
    expect(steps.map((step) => step.textContent)).toEqual([
      'Download the PDF with the button below.',
      'Open ChatGPT, Claude or another AI assistant, start a new chat and attach the PDF. In most apps you do this with a paper clip or a plus sign next to the box where you type.',
      'Ask your question in your own words. The first page of the PDF has questions you can copy.',
    ]);
  });

  it('says what the file can reveal before anything is downloaded', () => {
    openDialog();
    expect(screen.getByText(/does not send it anywhere.*can reveal when you were born/)).toBeTruthy();
    expect(downloadAssistantPdf).not.toHaveBeenCalled();
  });

  it('leaves the birth details out unless the box is ticked', async () => {
    openDialog();
    expect(screen.getByRole<HTMLInputElement>('checkbox').checked).toBe(false);
    download();
    const text = await requestedFile();
    for (const detail of ['Reference Native', '1990', '17:30', 'Delhi', 'Kolkata']) expect(text).not.toContain(detail);
    expect(text).toContain('- moon: Leo 23.78°');
  });

  it('adds them when the person ticks the box', async () => {
    openDialog();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Add my name, birth date, time and place' }));
    download();
    const text = await requestedFile();
    expect(text).toContain('Name: Reference Native');
    expect(text).toContain('Birth date: 1990-01-15');
    expect(text).toContain('Birth time: 17:30');
    expect(text).toContain('Time zone: Asia/Kolkata');
    expect(text).toContain('Birth place: Delhi, India');
  });

  it('forgets the tick when the dialog closes, so the next file is private again', async () => {
    openDialog();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: 'Download for an AI assistant' }));
    expect(screen.getByRole<HTMLInputElement>('checkbox').checked).toBe(false);
  });

  it('names the file by the day printed in it, never by the person, even when UTC is already a day ahead', async () => {
    vi.stubEnv('TZ', 'America/Los_Angeles');
    const snapshot = { ...NATAL.snapshot!, reference_date: '2026-06-10T03:00:00Z' };
    useChartLibraryStore.setState({ charts: { 'chart-1': { ...STORED, sidereal_chart: { ...NATAL, snapshot } } } });
    openDialog();
    download();
    expect(await requestedFile()).toContain('As-of date: 2026-06-09.');
    expect(vi.mocked(downloadAssistantPdf).mock.calls[0]![0].fileBaseName).toBe('almamesh-chart-for-ai-2026-06-09');
  });

  it('still makes the file when the sky and strength facts are not calculated, and says what is missing', async () => {
    openDialog();
    download();
    expect(await requestedFile()).toContain('Not in this file: current transits');
  });

  it('includes those facts once this chart has them, without starting the engine again', async () => {
    const startBootstrap = vi.fn();
    const engine: Partial<ChartEngineContextValue> = { startBootstrap, whenReady: () => Promise.reject(new Error('not needed')) };
    vi.mocked(useOptionalChartEngine).mockReturnValue(engine as ChartEngineContextValue);
    const input = buildEnsurePredictiveInput('profile-1', BIRTH, NATAL.snapshot!.reference_date, {}, 'LAHIRI')!;
    usePredictiveStore.setState({
      status: 'ready',
      requestKey: predictiveRequestKey(input),
      rawContexts: { transit_context, varga_context_full, strength_context, domains_context } as never,
    });
    openDialog();
    download();
    const text = await requestedFile();
    expect(text).toContain('Current transits (Gochara):');
    expect(text).toContain('Sarvashtakavarga bindus:');
    expect(startBootstrap).not.toHaveBeenCalled();
  });

  it('never borrows another chart\'s facts', async () => {
    usePredictiveStore.setState({
      status: 'ready',
      requestKey: 'another chart',
      rawContexts: { transit_context, varga_context_full, strength_context, domains_context } as never,
    });
    openDialog();
    download();
    expect(await requestedFile()).toContain('Not in this file: current transits');
  });

  it('closes when the file is saved', async () => {
    openDialog();
    download();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('says so, and stays open to retry, when the file cannot be made', async () => {
    vi.mocked(downloadAssistantPdf).mockRejectedValueOnce(new Error('render failed'));
    openDialog();
    download();
    expect((await screen.findByRole('alert')).textContent).toBe('The file could not be made. Please try again.');
    download();
    await waitFor(() => expect(downloadAssistantPdf).toHaveBeenCalledTimes(2));
  });

  it('is off when there is no chart to export', () => {
    useChartLibraryStore.setState({ charts: {} });
    render(<AssistantFileExport />);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Download for an AI assistant' }).disabled).toBe(true);
  });
});
