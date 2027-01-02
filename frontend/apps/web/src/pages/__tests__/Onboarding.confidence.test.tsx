import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import type { ChartEngine } from '@almamesh/browser';
import { timeConfidenceMargin } from '@almamesh/constants';
import {
  registerRegenerationRunner,
  useLifeEventsStore,
  useOnboardingStore,
  useProfilesStore,
  type BirthInfoChanged,
} from '@almamesh/store';
import '../../i18n/config';

// --- module mocks (declared before importing the page) ---
const navigateSpy = vi.fn();
const structureLifeEventsSpy = vi.hoisted(() => vi.fn());
const structurerAvailability = vi.hoisted(() => ({ enabled: true }));
vi.mock('react-router-dom', async (orig) => {
  const actual = await orig<typeof import('react-router-dom')>();
  return { ...actual, useNavigate: () => navigateSpy };
});

vi.mock('../../lib/resetAppData', () => ({
  resetAppData: () => Promise.resolve(),
}));

vi.mock('@almamesh/llm', async (orig) => {
  const actual = await orig<typeof import('@almamesh/llm')>();
  return { ...actual, structureLifeEvents: structureLifeEventsSpy };
});

vi.mock('../../components/features/rectify/rectifyLlmConfig', () => ({
  isAiUsable: () => structurerAvailability.enabled,
  resolveConfig: () => ({
    engine: 'openai-http',
    endpoint: 'https://example.invalid/v1',
    apiKey: 'synthetic-test-key',
    model: 'synthetic/test-model',
    privacyMode: 'pii_redacted',
  }),
  toPromptLanguage: () => 'en',
}));

const fakeEngine = { generateChart: vi.fn() } as unknown as ChartEngine;
type EngineValue = {
  engine: ChartEngine | null;
  error: Error | null;
  stage: null;
  meta: null;
  reboot: () => Promise<ChartEngine>;
  whenReady: () => Promise<ChartEngine>;
  startBootstrap: () => void;
};
let engineValue: EngineValue;
vi.mock('../../providers/AlmaMeshRuntimeProvider', () => ({
  useChartEngine: () => engineValue,
}));

import OnboardingPage from '../Onboarding';

function readyEngine(): void {
  engineValue = {
    engine: fakeEngine,
    error: null,
    stage: null,
    meta: null,
    reboot: vi.fn().mockResolvedValue(fakeEngine),
    whenReady: vi.fn().mockResolvedValue(fakeEngine),
    startBootstrap: vi.fn(),
  };
}

function seedAt(step: number, partial: Partial<ReturnType<typeof useOnboardingStore.getState>['data']> = {}): void {
  useOnboardingStore.setState({
    currentStep: step,
    data: {
      name: 'Asha',
      birthDate: { day: '15', month: '1', year: '1990' },
      birthTime: '12:00',
      timeConfidence: 'approximate',
      city: 'Pune',
      state: '',
      country: 'India',
      latitude: 18.52,
      longitude: 73.85,
      timezone: 'Asia/Kolkata',
      interests: [],
      needsRectification: false,
      ...partial,
    },
    isLoading: false,
    error: null,
    isSaving: false,
    lastSavedStep: 0,
  });
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/onboarding']}>
      <OnboardingPage />
    </MemoryRouter>,
  );
}

// Stands in for App.tsx's regeneration subscriber: the page now waits for the
// chart to be applied before it navigates.
const regenerationRunner = vi.fn((_event: BirthInfoChanged) => Promise.resolve());
let unregisterRunner: () => void = () => undefined;

beforeEach(() => {
  regenerationRunner.mockClear();
  unregisterRunner = registerRegenerationRunner(regenerationRunner);
  navigateSpy.mockClear();
  readyEngine();
  useOnboardingStore.getState().reset();
  useProfilesStore.setState({ profiles: {}, activeProfileId: null });
  useLifeEventsStore.setState({ eventsByProfile: {} });
  structurerAvailability.enabled = true;
  structureLifeEventsSpy.mockReset();
  structureLifeEventsSpy.mockResolvedValue({
    status: 'ok',
    events: [
      { date: '2015-01-01', category: 'marriage', precision: 'year', summary: 'Got married' },
      { date: '2020-01-01', category: 'career_change', precision: 'year', summary: 'Changed careers' },
    ],
  });
});

afterEach(() => {
  unregisterRunner();
  useOnboardingStore.getState().reset();
});

describe('timeConfidenceMargin helper (TIME_CONFIDENCE.margin consumer path)', () => {
  it('exposes the margin for each confidence key', () => {
    expect(timeConfidenceMargin('exact')).toBe(0);
    expect(timeConfidenceMargin('approximate')).toBe(15);
    expect(timeConfidenceMargin('rough')).toBe(60);
    expect(timeConfidenceMargin('unknown')).toBeNull();
  });
});

describe('Onboarding — birth-time confidence selector', () => {
  it('persists the selected confidence onto the onboarding (profile) birth details', () => {
    seedAt(4);
    renderPage();

    fireEvent.click(screen.getByTestId('confidence-option-approximate'));
    expect(useOnboardingStore.getState().data.timeConfidence).toBe('approximate');
    expect(useOnboardingStore.getState().data.needsRectification).toBe(false);

    fireEvent.click(screen.getByTestId('confidence-option-unknown'));
    expect(useOnboardingStore.getState().data.timeConfidence).toBe('unknown');
    expect(useOnboardingStore.getState().data.needsRectification).toBe(true);
  });

  it('says how far off each answer is, and adds a note only to "I don\'t know"', () => {
    seedAt(4);
    renderPage();
    expect(screen.getByTestId('confidence-option-approximate').textContent).toBe('Within 15 minutes');
    expect(screen.getByTestId('confidence-option-rough').textContent).toBe('Within an hour');
    expect(screen.queryByTestId('confidence-unknown-note')).toBeNull();

    fireEvent.click(screen.getByTestId('confidence-option-unknown'));
    expect(screen.getByTestId('confidence-unknown-note').textContent).toContain('12 noon');
  });

  it('carries the chosen confidence into the requested birth metadata at generation', async () => {
    seedAt(5);
    renderPage();

    fireEvent.click(screen.getByTestId('skip-life-events-button'));

    await waitFor(() => expect(navigateSpy).toHaveBeenCalledWith('/onboarding/ai'));
    expect(regenerationRunner).toHaveBeenCalledOnce();
    expect(regenerationRunner.mock.calls[0]?.[0].birth.timeConfidence).toBe('approximate');
  });
});

describe('Onboarding — who is asked for life events', () => {
  it('nobody whose birth time is exact: the next thing they see is the chart being made', async () => {
    seedAt(4, { timeConfidence: 'exact' });
    renderPage();

    fireEvent.click(screen.getByTestId('next-button'));

    expect(screen.queryByTestId('skip-life-events-button')).toBeNull();
    expect(screen.getByTestId('computing-chart-hint')).toBeTruthy();
    // One count for the whole setup: the waiting screen does not start another.
    expect(screen.queryByText(/^Step \d/)).toBeNull();
    await waitFor(() => expect(regenerationRunner).toHaveBeenCalledOnce());
  });

  it.each(['approximate', 'rough', 'unknown'] as const)('someone who answers "%s", with Skip before the text box', (timeConfidence) => {
    seedAt(4, { timeConfidence });
    renderPage();

    fireEvent.click(screen.getByTestId('next-button'));

    expect(screen.getByRole('heading', { name: 'Not sure of your birth time?' })).toBeTruthy();
    const skip = screen.getByTestId('skip-life-events-button');
    const textBox = screen.getByTestId('life-events-input');
    expect(skip.compareDocumentPosition(textBox) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe('Onboarding — sent back to fix the birthplace', () => {
  it('an exact birth time still goes birthplace, then birth time, then the chart', async () => {
    seedAt(4, { timeConfidence: 'exact', timezone: undefined });
    renderPage();
    fireEvent.click(screen.getByTestId('next-button'));
    expect(await screen.findByRole('heading', { name: 'Where were you born?' })).toBeTruthy();

    act(() => useOnboardingStore.getState().setLocation({ city: 'Pune', state: '', country: 'India', latitude: 18.52, longitude: 73.85, timezone: 'Asia/Kolkata' }));
    fireEvent.click(screen.getByTestId('next-button'));
    expect(screen.getByRole('heading', { name: 'What time were you born?' })).toBeTruthy();

    fireEvent.click(screen.getByTestId('next-button'));
    await waitFor(() => expect(regenerationRunner).toHaveBeenCalledOnce());
  });
});

describe('Onboarding — honest life-events copy', () => {
  it('does not claim analysis that does not happen', () => {
    seedAt(5);
    renderPage();

    // No element in the life-events step claims to "analyze" the narrative.
    expect(screen.queryByText(/analyz/i)).toBeNull();
    // The CTA is still reachable (a real button, just honestly labeled).
    expect(screen.getByTestId('extract-events-button')).toBeTruthy();
  });

  it('with AI connected, says before Save that the text goes to the AI service', () => {
    seedAt(5);
    renderPage();

    expect(screen.getByText(/what you write here goes to the AI service you connected/)).toBeTruthy();
    expect(screen.queryByText('What you write stays on this device.')).toBeNull();
  });

  it('without AI, says that the text stays on this device', () => {
    structurerAvailability.enabled = false;
    seedAt(5);
    renderPage();

    expect(screen.getByText('What you write stays on this device.')).toBeTruthy();
    expect(screen.queryByText(/goes to the AI service/)).toBeNull();
  });

  it('bounds the narrative sent to a provider or deterministic parser', () => {
    seedAt(5);
    renderPage();

    expect((screen.getByTestId('life-events-input') as HTMLTextAreaElement).maxLength).toBe(5000);
  });
});

describe('Onboarding — life events persist per profile', () => {
  it('uses configured AI to persist one typed row per event', async () => {
    seedAt(5);
    renderPage();

    fireEvent.change(screen.getByTestId('life-events-input'), {
      target: { value: 'I got married in 2015 and changed careers in 2020.' },
    });
    fireEvent.click(screen.getByTestId('extract-events-button'));

    await waitFor(() => expect(navigateSpy).toHaveBeenCalledWith('/onboarding/ai'), { timeout: 6000 });

    const profileId = useProfilesStore.getState().activeProfileId;
    expect(profileId).toBeTruthy();
    const events = useLifeEventsStore.getState().getEvents(profileId as string);
    expect(structureLifeEventsSpy).toHaveBeenCalledOnce();
    expect(events).toHaveLength(2);
    expect(events.map((event) => event.category)).toEqual(['marriage', 'career_change']);
    expect(events.map((event) => event.date)).toEqual(['2015-01-01', '2020-01-01']);
    expect(events.every((event) => event.needsStructuring !== true)).toBe(true);
  }, 8000);

  it('lists each saved event with only what is known of its date', async () => {
    seedAt(5);
    renderPage();

    fireEvent.change(screen.getByTestId('life-events-input'), {
      target: { value: 'I got married in 2015 and changed careers in 2020.' },
    });
    fireEvent.click(screen.getByTestId('extract-events-button'));

    const { children } = (await screen.findByTestId('captured-life-events')).lastElementChild!;
    expect([...children].map((chip) => chip.textContent)).toEqual(['Got married (2015)', 'Changed careers (2020)']);
    await waitFor(() => expect(navigateSpy).toHaveBeenCalledWith('/onboarding/ai'), { timeout: 6000 });
  }, 8000);

  it('deterministically separates dated events when AI is unavailable', async () => {
    structurerAvailability.enabled = false;
    seedAt(5);
    renderPage();

    fireEvent.change(screen.getByTestId('life-events-input'), {
      target: { value: 'I got married in 2015. I changed careers in 2020.' },
    });
    fireEvent.click(screen.getByTestId('extract-events-button'));

    await waitFor(() => expect(navigateSpy).toHaveBeenCalledWith('/onboarding/ai'), { timeout: 6000 });

    expect(structureLifeEventsSpy).not.toHaveBeenCalled();
    const profileId = useProfilesStore.getState().activeProfileId;
    const events = useLifeEventsStore.getState().getEvents(profileId as string);
    expect(events).toHaveLength(2);
    expect(events.map((event) => event.category)).toEqual(['marriage', 'career_change']);
    expect(events.map((event) => event.precision)).toEqual(['year', 'year']);
  }, 8000);
});
