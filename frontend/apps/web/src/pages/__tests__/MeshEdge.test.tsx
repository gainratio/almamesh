/**
 * MeshEdgePage — `/mesh/:memberId`, the relationship edge view.
 *
 * The engine is absent in these tests (no runtime provider), so the page's
 * `ensureMeshEdge` effect is a no-op and every state is seeded directly into
 * `useMeshStore` — exactly the store contract the live engine drives. Asserts
 * the relationship CURATION rule (marriage tables only for spouse/partner),
 * verbatim engine numbers, honest pending/error states, and the integrity foot.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  pairKeyOf,
  useChartLibraryStore,
  useLanguageStore,
  useMeshStore,
  useProfilesStore,
  type Profile,
  type StoredChart,
} from '@almamesh/store';
import type { MeshEdgeCtx } from '@almamesh/shared-types';
import { openRouterPreset, writeLlmSettings } from '@almamesh/llm';

import '../../i18n/config';
import MeshEdgePage from '../MeshEdge';
import { MESH_EDGE_FRIEND, MESH_EDGE_SPOUSE } from '../../test/meshFixtures';
import { __resetMemoryForTest, __setMemoryForTest } from '../../lib/chatMemory';
import { ChartEngineContext, type ChartEngineContextValue } from '../../providers/chartEngineContext';

// The chat panel is a lazy chunk (AI SDK + zod). Its first import in a test file can
// take over findBy's 1 s default under full-suite load (seen in 1 of 4 full gate
// runs here); the wait is for the import, not for app behavior.
const LAZY_CHAT = { timeout: 10_000 } as const;

const llmMocks = vi.hoisted(() => ({ streamChartChat: vi.fn(), runToolTurn: vi.fn() }));

vi.mock('@almamesh/llm', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@almamesh/llm')>()),
  streamChartChat: llmMocks.streamChartChat,
}));

// The real chat turn (lib/chatTurn.ts) runs; only the tool loop is replaced, so its options are visible.
vi.mock('@almamesh/llm/toolLoop', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@almamesh/llm/toolLoop')>()),
  runToolTurn: llmMocks.runToolTurn,
}));

// The chat turn's context budget: a fixed small window, and no catalog read from a unit test.
const budgetMocks = vi.hoisted(() => ({ onRound: vi.fn(), onToolCall: vi.fn() }));
vi.mock('../../lib/chatContextBudget', async () => {
  const { chatPromptBudgetFor } = await vi.importActual<typeof import('@almamesh/llm')>('@almamesh/llm');
  return { chatContextFor: vi.fn(async () => ({ promptBudget: chatPromptBudgetFor(8_192), telemetry: budgetMocks })) };
});

// Pin the viewer's zone so the NOW line is the viewer's day on a runner in any TZ.
vi.mock('../../lib/analysisInstant', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../lib/analysisInstant')>()),
  viewerTimeZone: () => 'America/Los_Angeles',
}));

const ANCHOR: Profile = {
  id: 'p-anchor',
  name: 'Asha Rao',
  createdAt: '2026-01-01T00:00:00Z',
  avatarTint: '#C9A24B',
  relationship: 'self',
};

const SPOUSE: Profile = {
  id: 'p-spouse',
  name: 'Dev Rao',
  createdAt: '2026-01-02T00:00:00Z',
  avatarTint: '#3A4FB0',
  relationship: 'spouse',
  relatedTo: 'p-anchor',
};

const FRIEND: Profile = {
  id: 'p-friend',
  name: 'Mira Sen',
  createdAt: '2026-01-03T00:00:00Z',
  avatarTint: '#7A4FB0',
  relationship: 'friend',
  relatedTo: 'p-anchor',
};

function chartFor(profileId: string): StoredChart {
  return {
    chart_id: `chart-${profileId}`,
    person_name: 'Someone',
    is_primary: true,
    profile_id: profileId,
    birth_data: {
      birth_datetime_utc: '1990-01-15T12:00:00+00:00',
      birth_datetime_local: '1990-01-15T17:30:00',
      birth_location_details: {
        city: 'Delhi',
        latitude: 28.6139,
        longitude: 77.209,
        timezone: 'Asia/Kolkata',
      },
    },
    astronomical_calculations: {
      sidereal_ctx: { lagna: { sign: 'Aquarius', longitude: 328.84 } },
      calculation_timestamp: '2026-01-01T12:00:00.000Z',
    },
    sidereal_chart: {
      ayanamsa_value: 23.86,
      lagna: { sign: 'Aquarius', sign_degrees: 28.84 },
      planets: {},
      houses: {},
      yogas: [],
    },
  } as unknown as StoredChart;
}

function seedPeople(member: Profile): void {
  useProfilesStore.setState({
    profiles: { [ANCHOR.id]: ANCHOR, [member.id]: member },
    activeProfileId: ANCHOR.id,
    hydrated: true,
  });
}

function seedCharts(member: Profile): void {
  useChartLibraryStore.setState({
    charts: {
      [`chart-${ANCHOR.id}`]: chartFor(ANCHOR.id),
      [`chart-${member.id}`]: chartFor(member.id),
    },
    hydrated: true,
  });
}

function seedEdge(member: Profile, edge: MeshEdgeCtx): void {
  useMeshStore.setState({
    edges: {
      [pairKeyOf(ANCHOR.id, member.id)]: { status: 'ready', edge, requestKey: 'seeded' },
    },
  });
}

function renderAt(path: string, engine: ChartEngineContextValue | null = null): ReturnType<typeof render> {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ChartEngineContext.Provider value={engine}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/mesh" element={<div data-testid="mesh-stub" />} />
            <Route path="/mesh/:memberId" element={<MeshEdgePage />} />
            <Route path="/onboarding" element={<div data-testid="onboarding-stub" />} />
          </Routes>
        </MemoryRouter>
      </ChartEngineContext.Provider>
    </QueryClientProvider>,
  );
}

describe('MeshEdgePage', () => {
  beforeEach(() => {
    localStorage.clear();
    llmMocks.runToolTurn.mockReset();
    llmMocks.streamChartChat.mockReset();
    useLanguageStore.setState({ language: 'en' });
    useProfilesStore.setState({ profiles: {}, activeProfileId: null, hydrated: true });
    useChartLibraryStore.setState({ charts: {}, hydrated: true });
    useMeshStore.getState().reset();
  });

  afterEach(() => {
    __resetMemoryForTest();
    localStorage.clear();
  });

  it('redirects an unknown or relationship-less member back to the mesh', () => {
    seedPeople(SPOUSE);
    renderAt('/mesh/nobody');
    expect(screen.getByTestId('mesh-stub')).toBeTruthy();
    expect(screen.queryByTestId('mesh-edge-page')).toBeNull();
  });

  it('gates honestly when the member has no generated chart, offering the onboarding flow', () => {
    seedPeople(FRIEND);
    useChartLibraryStore.setState({
      charts: { [`chart-${ANCHOR.id}`]: chartFor(ANCHOR.id) },
      hydrated: true,
    });
    renderAt('/mesh/p-friend');

    expect(screen.getByTestId('mesh-edge-needs-chart')).toBeTruthy();
    fireEvent.click(screen.getByTestId('mesh-edge-generate-p-friend'));
    expect(useProfilesStore.getState().activeProfileId).toBe(FRIEND.id);
    expect(screen.getByTestId('onboarding-stub')).toBeTruthy();
  });

  it('shows the honest seconds-scale pending state while the edge is loading', () => {
    seedPeople(SPOUSE);
    seedCharts(SPOUSE);
    useMeshStore.setState({
      edges: { [pairKeyOf(ANCHOR.id, SPOUSE.id)]: { status: 'loading', requestKey: 'k' } },
    });
    renderAt('/mesh/p-spouse');
    expect(screen.getByTestId('mesh-edge-pending')).toBeTruthy();
  });

  it('never says the engine is still starting after its boot failed: it shows the failure and a Retry that reboots', () => {
    seedPeople(SPOUSE);
    seedCharts(SPOUSE);
    const reboot = vi.fn(() => new Promise<never>(() => {}));
    renderAt('/mesh/p-spouse', {
      engine: null,
      stage: null,
      error: new Error('chart worker request 1 (boot) timed out after 60000ms without progress'),
      meta: null,
      reboot,
      whenReady: () => new Promise<never>(() => {}),
      startBootstrap: () => {},
    });
    expect(screen.queryByTestId('mesh-edge-pending')).toBeNull();
    expect(screen.getByTestId('mesh-edge-error').textContent).toContain('timed out after 60000ms');
    fireEvent.click(screen.getByTestId('mesh-edge-retry'));
    expect(reboot).toHaveBeenCalledTimes(1);
  });

  it('surfaces an engine failure with a retry affordance', () => {
    seedPeople(SPOUSE);
    seedCharts(SPOUSE);
    useMeshStore.setState({
      edges: {
        [pairKeyOf(ANCHOR.id, SPOUSE.id)]: {
          status: 'error',
          error: 'role_a and role_b must differ',
          requestKey: 'k',
        },
      },
    });
    renderAt('/mesh/p-spouse');
    expect(screen.getByTestId('mesh-edge-error').textContent).toContain(
      'role_a and role_b must differ',
    );
    expect(screen.getByTestId('mesh-edge-retry')).toBeTruthy();
  });

  it('renders the full spouse edge: marriage tables, both overlays, synchrony, corroboration, integrity', () => {
    seedPeople(SPOUSE);
    seedCharts(SPOUSE);
    seedEdge(SPOUSE, MESH_EDGE_SPOUSE);
    const { container } = renderAt('/mesh/p-spouse');

    // Compatibility — 8 koota rows, verbatim total, convention-labeled band.
    expect(screen.getByTestId('mesh-compatibility')).toBeTruthy();
    expect(container.querySelectorAll('[data-testid^="mesh-koota-"]')).toHaveLength(8);
    expect(screen.getByTestId('mesh-guna-total').textContent).toContain('24.5');
    expect(screen.getByTestId('mesh-guna-total').textContent).toContain('Good');
    expect(screen.getByTestId('mesh-guna-total').textContent).toContain(
      'a label, not a verdict',
    );

    // Doshas in calm words with cancellation status.
    expect(screen.getByTestId('mesh-dosha-bhakoot_dosha').textContent).toContain(
      'present — cancelled',
    );
    expect(screen.getByTestId('mesh-dosha-nadi_dosha').textContent).toContain('not present');

    // Role seat: plain-language, both seats addressable.
    expect(screen.getByTestId('mesh-role-anchor').getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByTestId('mesh-role-member'));
    expect(screen.getByTestId('mesh-role-member').getAttribute('aria-pressed')).toBe('true');

    // Mangal — both charts + the mutual cancellation line.
    expect(screen.getByTestId('mesh-mangal')).toBeTruthy();
    expect(screen.getByTestId('mesh-mangal-mutual')).toBeTruthy();

    // Connection — both directions, orb shown, heuristic footnote names the convention.
    expect(screen.getByTestId('mesh-overlay-b-in-a').textContent).toContain('2.1° orb');
    expect(screen.getByTestId('mesh-overlay-a-in-b')).toBeTruthy();
    expect(screen.getByTestId('mesh-heuristic-note').textContent).toContain('whole-sign');

    // Synchrony — both tracks per segment, the shared-lord window highlighted.
    expect(screen.getAllByTestId('mesh-synchrony-segment')).toHaveLength(2);
    expect(screen.getByTestId('mesh-shared-window').textContent).toContain('Venus');
    expect(screen.getByTestId('mesh-synchrony').textContent).toContain('Gregorian year');

    // Corroboration — your 7th and its lord next to theirs.
    expect(screen.getByTestId('mesh-significators-anchor').textContent).toContain('House 7 — Leo');
    expect(screen.getByTestId('mesh-significators-member').textContent).toContain(
      'House 7 — Aquarius',
    );
    expect(screen.getByTestId('mesh-significators-member').textContent).toContain('retrograde');

    // AI is unconfigured in tests → the honest CTA, never a spinner.
    expect(screen.getByTestId('mesh-reading-cta')).toBeTruthy();
    expect(screen.queryByTestId('mesh-discuss-chat')).toBeNull();
    // Its button opens the shared AI setup panel in place.
    fireEvent.click(screen.getByTestId('mesh-reading-connect'));
    expect(screen.getByRole('dialog', { name: 'Connect AI' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });

    // The engine's read-only promise, verbatim, at the foot.
    expect(screen.getByTestId('mesh-integrity-note').textContent).toContain(
      'neither chart is recomputed',
    );
  });

  it('curates by relationship: a friend edge leads with Graha Maitri and hides the marriage tables', () => {
    seedPeople(FRIEND);
    seedCharts(FRIEND);
    seedEdge(FRIEND, MESH_EDGE_FRIEND);
    renderAt('/mesh/p-friend');

    expect(screen.queryByTestId('mesh-compatibility')).toBeNull();
    expect(screen.queryByTestId('mesh-mangal')).toBeNull();
    const maitri = screen.getByTestId('mesh-maitri');
    expect(maitri.textContent).toContain('Graha Maitri');
    expect(maitri.textContent).toContain('4');

    // The shared, relationship-agnostic sections still render.
    expect(screen.getByTestId('mesh-connection')).toBeTruthy();
    expect(screen.getByTestId('mesh-synchrony')).toBeTruthy();
    expect(screen.getByTestId('mesh-significators-anchor').textContent).toContain('House 11');
  });

  it('offers the synchrony window control with the 2-year default selected', () => {
    seedPeople(SPOUSE);
    seedCharts(SPOUSE);
    seedEdge(SPOUSE, MESH_EDGE_SPOUSE);
    renderAt('/mesh/p-spouse');

    expect(screen.getByTestId('mesh-window-2y').getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByTestId('mesh-window-5y'));
    expect(screen.getByTestId('mesh-window-5y').getAttribute('aria-pressed')).toBe('true');
  });

  it('keeps relationship chat inside the tool loop with sanitized mesh grounding', async () => {
    writeLlmSettings(openRouterPreset('sk-or-v1-0000-synthetic-test-key', 'test-org/test-model'));
    __setMemoryForTest({
      indexMessage: vi.fn().mockResolvedValue(undefined),
      retrieve: vi.fn().mockResolvedValue([]),
      deleteForProfile: vi.fn().mockResolvedValue(undefined),
      deleteForThread: vi.fn().mockResolvedValue(undefined),
      clear: vi.fn().mockResolvedValue(undefined),
    });
    llmMocks.runToolTurn.mockImplementation(async function* (options) {
      options.onStatus?.({ phase: 'deciding', round: 1 });
      options.onStatus?.({ phase: 'answering' });
      yield 'The relationship timing is grounded in both charts.';
      options.onStatus?.({ phase: 'complete' });
      return { answer: undefined };
    });

    seedPeople(SPOUSE);
    seedCharts(SPOUSE);
    seedEdge(SPOUSE, MESH_EDGE_SPOUSE);
    renderAt('/mesh/p-spouse');

    fireEvent.click(screen.getByTestId('mesh-discuss-chat'));
    fireEvent.change(await screen.findByTestId('chat-input', {}, LAZY_CHAT), {
      target: { value: 'How are our charts working together?' },
    });
    fireEvent.click(screen.getByTestId('chat-send-button'));

    await waitFor(() => expect(llmMocks.runToolTurn).toHaveBeenCalledTimes(1));
    expect(llmMocks.streamChartChat).not.toHaveBeenCalled();
    const options = llmMocks.runToolTurn.mock.calls[0][0];
    expect(options.tools.map((tool: { name: string }) => tool.name)).toEqual(['read_period', 'travel']);
    expect(options.readFirst).toBe(false);
    // The turn's rounds and every tool call reach its dev telemetry (window.__almameshAgentRounds/Calls).
    expect(options.onRound).toBe(budgetMocks.onRound);
    const call = { round: 1, toolCallId: 'c1', toolName: 'read_period', args: {}, result: {}, status: 'complete' as const, validFirstTry: true };
    options.onToolCall?.(call);
    expect(budgetMocks.onToolCall).toHaveBeenCalledWith(call);
    const sent = JSON.stringify(options.messages);
    expect(sent).toContain('ENGINE RELATIONSHIP CONTEXT');
    expect(sent).not.toContain(ANCHOR.name);
    expect(sent).not.toContain(SPOUSE.name);
    // Contract reversed 2027-01-01: NOW is the viewer's day, without the time zone that tells where they live.
    expect(sent).toMatch(/NOW: today is \w+ \d{1,2} \w+ \d{4}\./);
    expect(sent).not.toMatch(/America\/Los_Angeles|Asia\/Kolkata/);
    await waitFor(() =>
      expect(screen.getByTestId('chat-panel').textContent).toContain(
        'relationship timing is grounded',
      ),
    );
  });

  // Northstar on PR #366: "take me to May 2019" -> asked where -> "Delhi" names no move. Re-grade
  // (2026-10-15): this test asserted the defect, a pending request read from the user's text that let
  // the next turn travel anywhere ({to:"today"} queued). Contract reversed: pending is the saved
  // needs_place travel call, and it finishes only that call's `to`, with a place.
  const discussTwoTurns = async (firstTurn: (options: { tools: { name: string; execute: (args: unknown, context: unknown) => Promise<unknown> }[]; onToolCall?: (row: unknown) => void }) => Promise<void>) => {
    writeLlmSettings(openRouterPreset('sk-or-v1-0000-synthetic-test-key', 'test-org/test-model'));
    __setMemoryForTest({
      indexMessage: vi.fn().mockResolvedValue(undefined),
      retrieve: vi.fn().mockResolvedValue([]),
      deleteForProfile: vi.fn().mockResolvedValue(undefined),
      deleteForThread: vi.fn().mockResolvedValue(undefined),
      clear: vi.fn().mockResolvedValue(undefined),
    });
    llmMocks.runToolTurn.mockImplementationOnce(async function* (options) {
      await firstTurn(options);
      yield 'Where did you live then?';
      return { answer: undefined };
    });
    llmMocks.runToolTurn.mockImplementationOnce(async function* () {
      yield 'Noted.';
      return { answer: undefined };
    });
    seedPeople(SPOUSE);
    seedCharts(SPOUSE);
    seedEdge(SPOUSE, MESH_EDGE_SPOUSE);
    renderAt('/mesh/p-spouse');
    fireEvent.click(screen.getByTestId('mesh-discuss-chat'));
    const send = async (question: string) => {
      fireEvent.change(await screen.findByTestId('chat-input'), { target: { value: question } });
      fireEvent.click(screen.getByTestId('chat-send-button'));
    };
    await send('take me to May 2019');
    await waitFor(() => expect(llmMocks.runToolTurn).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByTestId('chat-panel').textContent).toContain('Where did you live then?'));
    await send('Delhi');
    await waitFor(() => expect(llmMocks.runToolTurn).toHaveBeenCalledTimes(2));
    const travel = llmMocks.runToolTurn.mock.calls[1][0].tools.find((tool: { name: string }) => tool.name === 'travel');
    return (args: unknown) => travel.execute(args, { now: new Date(), signal: new AbortController().signal });
  };

  // CONTRACT REVERSED (travel-confirm PR, 2026-10-16): a call the phrase gate closed used to come back
  // `refused`/`not_asked`. The page now offers it as a "Move to…?" button, so the result is
  // `needs_confirmation`. What this test guards is unchanged: the reply "Delhi" grants no move, so
  // nothing is queued (a queued result, or one that is not an offer, fails it).
  it('relationship chat: "where?" asked with no travel call grants the reply nothing: the call is only offered', async () => {
    const travel = await discussTwoTurns(async () => undefined);
    const result = await travel({ to: 'today', place: null });
    expect(result).toMatchObject({ status: 'needs_confirmation', action: 'back_to_today', to: 'today' });
    expect(result).not.toMatchObject({ status: 'queued' });
  });

  it('relationship chat: after a travel call that needed a place, the reply may finish only that move', async () => {
    const travel = await discussTwoTurns(async (options) => {
      const tool = options.tools.find((candidate) => candidate.name === 'travel');
      const args = { to: '2019-05', place: null };
      const result = await tool?.execute(args, { now: new Date(), signal: new AbortController().signal });
      expect(result).toEqual({ status: 'needs_place', ask: 'Ask where the user lived (or will be) then.' });
      options.onToolCall?.({ round: 1, toolCallId: 't1', toolName: 'travel', args, result, status: 'complete', validFirstTry: true });
    });
    expect(await travel({ to: 'today', place: null })).toMatchObject({ status: 'refused', reason: 'not_pending_move' });
    expect(await travel({ to: '1990', place: 'Lisbon' })).toMatchObject({ status: 'refused', reason: 'not_pending_move' });
    expect(await travel({ to: '2019-05', place: null })).toMatchObject({ status: 'refused', reason: 'not_pending_move' });
  });

  // Contract reversed (chat tool layer redesign, Task 6, 2026-10-14): this chat used to be refused,
  // because get_current_datetime could answer "in the chart's zone". That tool is gone and today is
  // the viewer's day, so no part of a chat turn reads the birth zone.
  it('answers relationship chat when the anchor chart has no birthplace timezone (no tool reads it)', async () => {
    writeLlmSettings(openRouterPreset('sk-or-v1-0000-synthetic-test-key', 'test-org/test-model'));
    __setMemoryForTest({
      indexMessage: vi.fn().mockResolvedValue(undefined),
      retrieve: vi.fn().mockResolvedValue([]),
      deleteForProfile: vi.fn().mockResolvedValue(undefined),
      deleteForThread: vi.fn().mockResolvedValue(undefined),
      clear: vi.fn().mockResolvedValue(undefined),
    });
    llmMocks.runToolTurn.mockImplementation(async function* () {
      yield 'Both charts lean on Venus now.';
      return { answer: undefined };
    });
    seedPeople(SPOUSE);
    seedCharts(SPOUSE);
    const anchor = chartFor(ANCHOR.id);
    const details = anchor.birth_data!.birth_location_details;
    useChartLibraryStore.setState((state) => ({
      charts: {
        ...state.charts,
        [`chart-${ANCHOR.id}`]: {
          ...anchor,
          birth_data: { ...anchor.birth_data!, birth_location_details: { ...details, timezone: '' } },
        },
      },
    }));
    seedEdge(SPOUSE, MESH_EDGE_SPOUSE);
    renderAt('/mesh/p-spouse');

    fireEvent.click(screen.getByTestId('mesh-discuss-chat'));
    fireEvent.change(await screen.findByTestId('chat-input', {}, LAZY_CHAT), {
      target: { value: 'How are our charts working together?' },
    });
    fireEvent.click(screen.getByTestId('chat-send-button'));

    await waitFor(() => expect(screen.getByTestId('chat-panel').textContent).toContain('Both charts lean on Venus now.'));
    expect(llmMocks.runToolTurn).toHaveBeenCalledTimes(1);
  });
  // Task 11 (2026-10-14): the anchor's "Where do you live now?" is this today thread's place. Contract
  // reversed 2027-01-01: its label and zone went to the model; now only that a city is saved.
  it('relationship chat says that the app knows where the anchor lives now, never the city', async () => {
    writeLlmSettings(openRouterPreset('sk-or-v1-0000-synthetic-test-key', 'test-org/test-model'));
    __setMemoryForTest({
      indexMessage: vi.fn().mockResolvedValue(undefined),
      retrieve: vi.fn().mockResolvedValue([]),
      deleteForProfile: vi.fn().mockResolvedValue(undefined),
      deleteForThread: vi.fn().mockResolvedValue(undefined),
      clear: vi.fn().mockResolvedValue(undefined),
    });
    llmMocks.runToolTurn.mockImplementation(async function* () {
      yield 'Both charts lean on Venus now.';
      return { answer: undefined };
    });
    seedPeople(SPOUSE);
    useProfilesStore.setState((state) => ({
      profiles: { ...state.profiles, [ANCHOR.id]: { ...ANCHOR, currentPlace: { label: 'Novato, California, United States', timezone: 'America/Los_Angeles', latitude: 38.1074, longitude: -122.5697 } } },
    }));
    seedCharts(SPOUSE);
    seedEdge(SPOUSE, MESH_EDGE_SPOUSE);
    renderAt('/mesh/p-spouse');

    fireEvent.click(screen.getByTestId('mesh-discuss-chat'));
    fireEvent.change(await screen.findByTestId('chat-input', {}, LAZY_CHAT), { target: { value: 'How are we this month?' } });
    fireEvent.click(screen.getByTestId('chat-send-button'));

    await waitFor(() => expect(llmMocks.runToolTurn).toHaveBeenCalledTimes(1));
    const sent = JSON.stringify(llmMocks.runToolTurn.mock.calls[0][0].messages);
    expect(sent).toContain('THIS THREAD: today, in the city where the user lives now.');
    expect(sent).not.toMatch(/Novato|California|Los_Angeles|38\.10|122\.56/);
  });
});
