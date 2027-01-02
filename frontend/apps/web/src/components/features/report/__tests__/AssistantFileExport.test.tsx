/**
 * The control a person uses to make the PDF for their own AI assistant. The real
 * hook, builder and file name run; only the PDF renderer and the browser's own
 * save are replaced, so what is checked here is what would be drawn and saved.
 */
import type { SiderealChart } from '@almamesh/browser/types';
import type { ProcessedBirthData, RectificationRecord } from '@almamesh/shared-types';
import {
  predictiveRequestKey,
  useChartLibraryStore,
  usePredictiveStore,
  useProfilesStore,
  useRectificationRecordsStore,
  type StoredChart,
} from '@almamesh/store';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../i18n/config';
import { useChartReanchorStatus } from '../../../../lib/chartReanchorStatus';
import { buildEnsurePredictiveInput } from '../../../../lib/predictive';
import { NATAL_CHART, SKY_FACTS, assistantFileText } from '../../../../test/assistantFixtures';

vi.mock('../../../assistant-pdf', async () => ({
  ...(await import('../../../assistant-pdf/assistantFile')),
  registerReportFonts: vi.fn(),
  renderAssistantPdf: vi.fn(),
}));
vi.mock('../../../../lib/saveBlob', () => ({ saveBlob: vi.fn() }));
vi.mock('../../../../providers/chartEngineContext', () => ({ useOptionalChartEngine: vi.fn() }));

import { saveBlob } from '../../../../lib/saveBlob';
import { useOptionalChartEngine, type ChartEngineContextValue } from '../../../../providers/chartEngineContext';
import { renderAssistantPdf } from '../../../assistant-pdf';
import { AssistantFileExport } from '../AssistantFileExport';

const DELHI = {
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
} as ProcessedBirthData;

const LIMA = {
  birth_datetime_utc: '1957-08-03T05:41:00Z',
  birth_datetime_local: '1957-08-03T00:41:00',
  birth_time_confidence: 'approximate',
  birth_location_details: {
    city: 'Lima',
    state: '',
    country: 'Peru',
    latitude: -12.0464,
    longitude: -77.0428,
    timezone: 'America/Lima',
  },
} as ProcessedBirthData;

/** A person's chart on this device. Everyone here has the same planets, so files can only differ by what is passed in. */
function storedFor(id: string, name: string, birth: ProcessedBirthData, sidereal: Partial<SiderealChart> = {}): StoredChart {
  const snapshot = { ...NATAL_CHART.snapshot!, birth_utc: birth.birth_datetime_utc };
  return {
    chart_id: `chart-${id}`,
    profile_id: `profile-${id}`,
    person_name: name,
    is_primary: true,
    birth_data: birth,
    sidereal_chart: { ...NATAL_CHART, snapshot, ...sidereal },
    astronomical_calculations: {},
  } as unknown as StoredChart;
}

const STORED = storedFor('1', 'Reference Native', DELHI);
const PAGE_BUTTON = 'Download for an AI assistant';
const FILE_NAME = 'almamesh-for-ai-gemini-rising-leo-moon-2026-06-09.pdf';

/** The stored chart as it is after the app has brought it up to this moment. */
function refreshedTo(referenceInstant: string): StoredChart {
  return storedFor('1', 'Reference Native', DELHI, { snapshot: { ...NATAL_CHART.snapshot!, reference_date: referenceInstant } });
}

function store(...charts: readonly StoredChart[]): void {
  useChartLibraryStore.setState({ charts: Object.fromEntries(charts.map((chart) => [chart.chart_id, chart])) });
}

/** The birth-time wizard chose the time this chart uses. */
function storeWizardRecord(): void {
  const record = { profileId: 'profile-1', rectifiedTime: '17:30' } as RectificationRecord;
  useRectificationRecordsStore.setState({ recordsByProfile: { 'profile-1': record } });
}

/** Let everything that can go on without more input do so. */
const settle = (): Promise<void> => act(async () => new Promise((resolve) => setTimeout(resolve)));

/** The engine has calculated the sky facts of this stored chart. */
function skyFactsReadyFor(chart: StoredChart): void {
  const instant = chart.sidereal_chart!.snapshot!.reference_date;
  const input = buildEnsurePredictiveInput('profile-1', DELHI, instant, {}, 'LAHIRI')!;
  usePredictiveStore.setState({ status: 'ready', requestKey: predictiveRequestKey(input), rawContexts: SKY_FACTS as never });
}

const open = (): void => void fireEvent.click(screen.getByRole('button', { name: PAGE_BUTTON }));

function openDialog(): void {
  render(<AssistantFileExport />);
  open();
}

async function closeDialog(): Promise<void> {
  fireEvent.keyDown(document, { key: 'Escape' });
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

const download = (): void => void fireEvent.click(screen.getByRole('button', { name: 'Download the PDF' }));
const status = (): HTMLElement => within(screen.getByRole('dialog')).getByRole('status');

/** The text of the one file that was saved. */
async function savedText(): Promise<string> {
  await waitFor(() => expect(saveBlob).toHaveBeenCalledTimes(1));
  return assistantFileText(vi.mocked(renderAssistantPdf).mock.calls.at(-1)![0].file);
}

describe('AssistantFileExport', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-06-09T18:00:00Z') });
    vi.clearAllMocks();
    vi.mocked(renderAssistantPdf).mockResolvedValue(new Blob(['%PDF']));
    vi.mocked(useOptionalChartEngine).mockReturnValue(null);
    useProfilesStore.setState({ activeProfileId: 'profile-1' });
    useChartLibraryStore.setState({ hydrated: true });
    store(STORED);
    useRectificationRecordsStore.setState({ recordsByProfile: {} });
    useChartReanchorStatus.setState({ pendingAttempts: new Map() });
    usePredictiveStore.getState().reset();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('says under the button what the file is for, before anyone clicks', () => {
    render(<AssistantFileExport />);
    const hint = screen.getByText(
      'Upload this file to ChatGPT, Claude, Gemini, Grok, Muse or Codex and ask about your chart.',
    );
    const button = screen.getByRole('button', { name: PAGE_BUTTON });
    expect(button.nextElementSibling).toBe(hint);
    expect(button.getAttribute('aria-describedby')).toBe(hint.id);
  });

  it('says what the file gives away before anything is downloaded', () => {
    openDialog();
    expect(screen.getByText(/does not send it anywhere.*can work out when and where you were born/)).toBeTruthy();
    expect(saveBlob).not.toHaveBeenCalled();
  });

  it('puts the download first and what to do with the file after it, so a small phone shows the button', () => {
    openDialog();
    const button = screen.getByRole('button', { name: 'Download the PDF' });
    const next = screen.getByRole('heading', { name: 'What to do next' });
    expect(button.compareDocumentPosition(next)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.getByText(/start a new chat and attach the PDF.*paper clip or a plus sign/)).toBeTruthy();
    expect(screen.getByText('Ask your question in your own words, or copy one of these:')).toBeTruthy();
  });

  it("copies any of the file's own questions, ready to paste", async () => {
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal('navigator', Object.create(navigator, { clipboard: { value: { writeText } } }));
    openDialog();
    const questions = screen.getAllByRole('button', { name: 'Copy' });
    expect(questions).toHaveLength(5);
    for (const button of questions) fireEvent.click(button);
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(5));
    download();
    const text = await savedText();
    writeText.mock.calls.forEach(([question]: readonly string[], index) => {
      expect(text).toContain(`\n${index + 1}. ${question}\n`);
    });
  });

  it('leaves the birth details out unless the box is ticked', async () => {
    openDialog();
    expect(screen.getByRole<HTMLInputElement>('checkbox').checked).toBe(false);
    download();
    const text = await savedText();
    for (const detail of ['Reference Native', '1990', '17:30', 'Delhi', 'Kolkata']) expect(text).not.toContain(detail);
    expect(text).toContain('- moon: Leo 23.78°');
  });

  it('is the same file for two people with the same planets, so nothing in it comes from a birth detail', async () => {
    const files: { readonly name: string; readonly text: string }[] = [];
    for (const person of [STORED, storedFor('1', 'Someone Else', LIMA)]) {
      store(person);
      openDialog();
      download();
      const text = await savedText();
      files.push({ name: vi.mocked(saveBlob).mock.calls[0]![1], text });
      cleanup();
      vi.mocked(saveBlob).mockClear();
    }
    expect(files[1]).toEqual(files[0]);
  });

  it('is the file of the person on screen when two are stored, also after switching from one to the other', async () => {
    store(storedFor('2', 'Someone Else', LIMA, { lagna: { ...NATAL_CHART.lagna, sign: 'Pisces' } }), STORED);
    openDialog();
    download();
    expect(await savedText()).toContain('Ascendant: Gemini 28.82°');
    await waitFor(() => expect(status().textContent).toContain('Saved as'));
    await closeDialog();
    vi.mocked(saveBlob).mockClear();
    await act(async () => useProfilesStore.setState({ activeProfileId: 'profile-2' }));
    open();
    download();
    expect(await savedText()).toContain('Ascendant: Pisces 28.82°');
  });

  it('adds them when the person ticks the box, and the file name says so', async () => {
    openDialog();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Add my name, birth date, time and place' }));
    download();
    const text = await savedText();
    expect(text).toContain('Name: Reference Native');
    expect(text).toContain('Birth date: 1990-01-15');
    expect(text).toContain('Birth time: 17:30');
    expect(text).toContain('Time zone: Asia/Kolkata');
    expect(text).toContain('Birth place: Delhi, India');
    expect(status().textContent).toContain(FILE_NAME.replace('.pdf', '-with-birth-details.pdf'));
  });

  it('forgets the tick when the dialog closes, so the next file is private again', async () => {
    openDialog();
    fireEvent.click(screen.getByRole('checkbox'));
    await closeDialog();
    open();
    expect(screen.getByRole<HTMLInputElement>('checkbox').checked).toBe(false);
  });

  it('stays open once the file is saved, and says its name and where to look', async () => {
    skyFactsReadyFor(STORED);
    openDialog();
    download();
    await waitFor(() => expect(status().textContent).toBe(`Saved as ${FILE_NAME}. Look in Downloads or Files.`));
    expect(vi.mocked(saveBlob).mock.calls).toEqual([[expect.any(Blob), FILE_NAME]]);
    expect(screen.getByRole('heading', { name: 'What to do next' })).toBeTruthy();
  });

  it('is named by the day printed in it, even when UTC is already a day ahead', async () => {
    vi.stubEnv('TZ', 'America/Los_Angeles');
    store(refreshedTo('2026-06-10T03:00:00Z'));
    openDialog();
    download();
    expect(await savedText()).toContain('As-of date: 2026-06-09.');
    expect(vi.mocked(saveBlob).mock.calls[0]![1]).toBe(FILE_NAME);
  });

  it('asks the person to stay on the page while the file is being made', async () => {
    let finish = (_blob: Blob): void => undefined;
    vi.mocked(renderAssistantPdf).mockReturnValue(new Promise((resolve) => void (finish = resolve)));
    openDialog();
    expect(status().textContent).toBe('');
    download();
    expect(status().textContent).toMatch(/Stay on this page until the file is saved\.$/);
    expect(within(screen.getByRole('dialog')).getByRole<HTMLButtonElement>('button', { name: 'Making the file…' }).disabled).toBe(true);
    await waitFor(() => expect(renderAssistantPdf).toHaveBeenCalled());
    await act(async () => finish(new Blob()));
    expect(status().textContent).toContain('Saved as');
  });

  it('still saves the file when only the box is closed, and says so when it is opened again', async () => {
    useChartReanchorStatus.getState().begin('chart-1', 'today');
    openDialog();
    download();
    await closeDialog();
    expect(screen.getByRole('button', { name: 'Making the file…' })).toBeTruthy();
    await act(async () => useChartReanchorStatus.getState().settle('chart-1', 'today'));
    await savedText();
    await waitFor(open);
    expect(status().textContent).toContain(`Saved as ${FILE_NAME}`);
  });

  it('starts afresh the next time the box is opened after a file was saved', async () => {
    openDialog();
    download();
    await waitFor(() => expect(status().textContent).toContain('Saved as'));
    await closeDialog();
    open();
    expect(status().textContent).toBe('');
  });

  it('saves nothing once the person has left the page', async () => {
    useChartReanchorStatus.getState().begin('chart-1', 'today');
    const page = render(<AssistantFileExport />);
    open();
    download();
    page.unmount();
    useChartReanchorStatus.getState().settle('chart-1', 'today');
    await settle();
    expect(renderAssistantPdf).not.toHaveBeenCalled();
  });

  it('waits until the app has brought an old chart up to today', async () => {
    store(refreshedTo('2026-01-01T12:00:00Z'));
    useChartReanchorStatus.getState().begin('chart-1', 'today');
    openDialog();
    download();
    await settle();
    expect(renderAssistantPdf).not.toHaveBeenCalled();

    await act(async () => {
      store(refreshedTo('2026-06-09T17:59:00Z'));
      useChartReanchorStatus.getState().settle('chart-1', 'today');
    });
    expect(await savedText()).toContain('As-of date: 2026-06-09.');
    expect(status().textContent).not.toContain('could not bring the chart up to today');
  });

  /** An engine whose first calculation of the sky facts also lets `happens` happen. */
  const whileSkyFactsAreCalculated = (happens: () => void): void => {
    const ensurePredictive = vi.fn(async () => {
      if (ensurePredictive.mock.calls.length === 1) happens();
    });
    usePredictiveStore.setState({ ensurePredictive } as never);
    vi.mocked(useOptionalChartEngine).mockReturnValue({ engine: {} } as ChartEngineContextValue);
  };
  const broughtUpToToday = (): void => {
    const today = refreshedTo('2026-06-09T17:59:00Z');
    store(today);
    skyFactsReadyFor(today);
  };

  it('starts over when the chart is brought up to today while its sky facts are being calculated', async () => {
    store(refreshedTo('2026-01-01T12:00:00Z'));
    whileSkyFactsAreCalculated(broughtUpToToday);
    openDialog();
    download();
    const text = await savedText();
    expect(text).toContain('As-of date: 2026-06-09.');
    expect(text).toContain('Current transits (Gochara):');
  });

  it('also waits for a refresh that a slow device begins only while the sky facts are being calculated', async () => {
    store(refreshedTo('2026-01-01T12:00:00Z'));
    whileSkyFactsAreCalculated(() => useChartReanchorStatus.getState().begin('chart-1', 'late'));
    openDialog();
    download();
    await settle();
    expect(renderAssistantPdf).not.toHaveBeenCalled();

    await act(async () => {
      broughtUpToToday();
      useChartReanchorStatus.getState().settle('chart-1', 'late');
    });
    expect(await savedText()).toContain('As-of date: 2026-06-09.');
  });

  it('says how old the file is when the chart could not be brought up to today', async () => {
    store(refreshedTo('2026-01-01T12:00:00Z'));
    openDialog();
    download();
    await waitFor(() =>
      expect(status().textContent).toContain(
        'AlmaMesh could not bring the chart up to today, so this file is as of 2026-01-01. Reload the page and make the file again.',
      ),
    );
  });

  it('still makes the file when the sky and strength facts are not calculated, and says so on the page and in it', async () => {
    const MISSING = 'Missing from this file: where the planets are today, how strong each one is,';
    openDialog();
    download();
    const text = await savedText();
    expect(text).toContain('Not in this file: current transits');
    expect(text).toContain(MISSING);
    expect(status().textContent).toContain(MISSING);
  });

  it('includes those facts once this chart has them, without starting the engine again', async () => {
    const startBootstrap = vi.fn();
    const engine: Partial<ChartEngineContextValue> = { startBootstrap, whenReady: () => Promise.reject(new Error('not needed')) };
    vi.mocked(useOptionalChartEngine).mockReturnValue(engine as ChartEngineContextValue);
    skyFactsReadyFor(STORED);
    openDialog();
    download();
    const text = await savedText();
    expect(text).toContain('Current transits (Gochara):');
    expect(text).toContain('Sarvashtakavarga bindus:');
    expect(startBootstrap).not.toHaveBeenCalled();
  });

  it("never borrows another chart's facts", async () => {
    usePredictiveStore.setState({ status: 'ready', requestKey: 'another chart', rawContexts: SKY_FACTS as never });
    openDialog();
    download();
    expect(await savedText()).toContain('Not in this file: current transits');
  });

  it('knows a birth time that the wizard chose, also when its record is still being read from storage', async () => {
    const { persist } = useRectificationRecordsStore;
    let finishReading = (): void => undefined;
    vi.spyOn(persist, 'hasHydrated').mockReturnValue(false);
    vi.spyOn(persist, 'onFinishHydration').mockImplementation((listener) => {
      finishReading = () => listener(useRectificationRecordsStore.getState());
      return () => undefined;
    });
    openDialog();
    download();
    await settle();
    expect(renderAssistantPdf).not.toHaveBeenCalled();
    storeWizardRecord();
    finishReading();
    expect(await savedText()).toContain('Birth time: chosen in AlmaMesh as the best fit to dated life events.');
  });

  it('says so, and stays open to retry, when the file cannot be made', async () => {
    vi.mocked(renderAssistantPdf).mockRejectedValueOnce(new Error('render failed'));
    openDialog();
    download();
    expect((await screen.findByRole('alert')).textContent).toBe('The file could not be made. Please try again.');
    download();
    await waitFor(() => expect(status().textContent).toContain('Saved as'));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says so when the chart is deleted while the file is being made', async () => {
    useChartReanchorStatus.getState().begin('chart-1', 'today');
    openDialog();
    download();
    await act(async () => {
      useChartLibraryStore.setState({ charts: {} });
      useChartReanchorStatus.getState().settle('chart-1', 'today');
    });
    expect((await screen.findByRole('alert')).textContent).toBe('The file could not be made. Please try again.');
  });

  it('is off when there is no chart to export', () => {
    useChartLibraryStore.setState({ charts: {} });
    render(<AssistantFileExport />);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: PAGE_BUTTON }).disabled).toBe(true);
  });
});
