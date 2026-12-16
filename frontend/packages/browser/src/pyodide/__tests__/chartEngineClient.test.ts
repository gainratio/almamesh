import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ChartEngineClient } from "../chartEngineClient";
import { workerErrorFields } from "../bootFault";
import type { SiderealChart } from "../chart";
import type { MeshEdgeContext } from "../mesh";
import type { LifeDomainsContext, PredictiveContexts } from "../predictive";
import type { DomainStrengthReceipt } from "../strengthReceipt";
import type {
  BootConfig,
  BootProgress,
  BirthInput,
  ChartWorkerRequest,
  ChartWorkerResponse,
  MeshEdgeInput,
  PredictiveInput,
  RectificationInput,
  RectificationResultRaw,
  WorkerLike,
} from "../protocol";

const BIRTH: BirthInput = {
  datetimeUtc: "1990-01-15T12:00:00+00:00",
  latitude: 28.6139,
  longitude: 77.209,
  referenceDate: "2020-06-01T00:00:00+00:00",
};

const PYODIDE_INDEX_URL = "https://example.test/pyodide/";

// A fresh config per boot: `boot` TRANSFERS the asset buffers, which detaches
// them on this side, so a config cannot be booted twice (as in a real Worker).
const bootConfig = (): BootConfig => ({
  pyodideIndexUrl: PYODIDE_INDEX_URL,
  wheels: [{ filename: "almamesh-0.1.0-py3-none-any.whl", bytes: new Uint8Array([1, 2, 3]) }],
  skyfieldData: [{ filename: "de421.bsp", bytes: new Uint8Array([4, 5, 6]) }],
});

const STUB_CHART = { ayanamsa_value: 23.7 } as unknown as SiderealChart;

// A real engine-stamped chart (the committed CPython golden) and the request it answers.
const GOLDEN_PATH = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../../../../../backend/tests/fixtures/chart_golden_de421.json",
);
const STAMPED_CHART = (
  JSON.parse(readFileSync(GOLDEN_PATH, "utf8")) as Record<string, SiderealChart>
)["1990-01-15T12:00:00+00:00"]!;
const STAMPED_BIRTH: BirthInput = { ...BIRTH, referenceDate: "2025-01-01T00:00:00+00:00" };

const PREDICTIVE_INPUT: PredictiveInput = {
  datetimeUtc: "1990-01-15T12:00:00+00:00",
  latitude: 28.6139,
  longitude: 77.209,
  referenceInstant: "2026-06-09T12:00:00+00:00",
  utcOffsetMinutes: 330,
};

const STUB_PREDICTIVE = {
  transit_context: { instant: "2026-06-09T12:00:00+00:00" },
} as unknown as PredictiveContexts;

const STUB_DOMAINS = {
  instant: "2026-06-09T12:00:00+00:00",
  forecasts: {},
} as unknown as LifeDomainsContext;

const STUB_RECEIPTS = {
  career: { payload: { domain: "career" } },
} as unknown as Readonly<Record<string, DomainStrengthReceipt>>;

const RECTIFICATION_INPUT: RectificationInput = {
  datetimeUtc: "1988-08-08T01:14:00+00:00",
  latitude: 12.9716,
  longitude: 77.5946,
  utcOffsetMinutes: 330,
  events: [{ date: "2015-02-14", category: "marriage" }],
  mode: "window",
  spanMinutes: 120,
  referenceDate: "2025-01-01T00:00:00+00:00",
};

const STUB_RECTIFICATION = {
  mode: "window",
  candidates: [],
  margin: 0,
  band: "near_tie",
  discriminating_event_count: 0,
  recorded_time_sign: null,
  honesty_note_key: "rectify.honesty.near_tie",
} as unknown as RectificationResultRaw;

const MESH_INPUT: MeshEdgeInput = {
  a: { datetimeUtc: "1990-01-15T12:00:00+00:00", latitude: 28.6139, longitude: 77.209 },
  b: { datetimeUtc: "1985-07-23T04:30:00+00:00", latitude: 19.076, longitude: 72.8777 },
  relationship: "spouse",
  roleA: "bride",
  roleB: "groom",
  windowStart: "2025-01-01T00:00:00+00:00",
  windowEnd: "2027-01-01T00:00:00+00:00",
  referenceInstant: "2025-01-01T00:00:00+00:00",
};

const STUB_MESH_EDGE = {
  relationship: "spouse",
  role_a: "bride",
  role_b: "groom",
} as unknown as MeshEdgeContext;

/**
 * A scripted worker double: each posted request is answered by `reply`, async,
 * so the client's id-correlation and promise plumbing are exercised for real.
 */
class FakeChartWorker implements WorkerLike {
	public readonly posted: ChartWorkerRequest[] = [];
	/** The transfer list of each post ([] when none): what the real Worker would detach. */
	public readonly transfers: (readonly Transferable[])[] = [];
	public terminated = false;
	#listener: ((event: MessageEvent<ChartWorkerResponse>) => void) | undefined;
	#errorListener: ((event: { message?: string }) => void) | undefined;
	#messageErrorListener: (() => void) | undefined;

  public constructor(
    private readonly reply: (req: ChartWorkerRequest) => ChartWorkerResponse | null,
  ) {}

  public postMessage(message: ChartWorkerRequest, transfer?: readonly Transferable[]): void {
    // structuredClone with a transfer list detaches the caller's buffers exactly
    // as a real Worker.postMessage does, so the tests see the real property.
    this.posted.push(transfer ? structuredClone(message, { transfer: [...transfer] }) : message);
    this.transfers.push(transfer ?? []);
    const response = this.reply(message);
    if (response !== null) {
      queueMicrotask(() => {
        this.#listener?.(new MessageEvent("message", { data: response }));
      });
    }
  }

	public addEventListener(
		type: "message" | "error" | "messageerror",
		listener:
			| ((event: MessageEvent<ChartWorkerResponse>) => void)
			| ((event: { message?: string }) => void)
			| (() => void),
	): void {
		if (type === "message") {
			this.#listener = listener as (event: MessageEvent<ChartWorkerResponse>) => void;
		} else if (type === "error") {
			this.#errorListener = listener as (event: { message?: string }) => void;
		} else {
			this.#messageErrorListener = listener as () => void;
		}
  }

	public terminate(): void {
		this.terminated = true;
	}

	public emitError(message: string): void {
		this.#errorListener?.({ message });
	}

	public emitMessageError(): void {
		this.#messageErrorListener?.();
	}

	public respond(response: ChartWorkerResponse): void {
		this.#listener?.(new MessageEvent("message", { data: response }));
	}
}

describe("ChartEngineClient", () => {
  let worker: FakeChartWorker;

  const withReply = (reply: (req: ChartWorkerRequest) => ChartWorkerResponse | null) => {
    worker = new FakeChartWorker(reply);
    return new ChartEngineClient(worker);
  };

  beforeEach(() => {
    worker = new FakeChartWorker(() => null);
  });

  it("boots by forwarding the config and resolving on a boot-ok reply", async () => {
    const client = withReply((req) => ({ ok: true, kind: "boot", id: req.id }));

    await client.boot(bootConfig());

    expect(worker.posted[0]).toMatchObject({ kind: "boot", config: bootConfig() });
  });

  it("boot transfers the asset buffers to the Worker instead of copying them", async () => {
    const wheel = new Uint8Array([1, 2, 3]);
    const ephemeris = new Uint8Array([4, 5, 6]);
    const config: BootConfig = {
      pyodideIndexUrl: PYODIDE_INDEX_URL,
      wheels: [{ filename: "almamesh-0.1.0-py3-none-any.whl", bytes: wheel }],
      skyfieldData: [{ filename: "de421.bsp", bytes: ephemeris }],
    };
    const client = withReply((req) => ({ ok: true, kind: "boot", id: req.id }));

    await client.boot(config);

    expect(worker.transfers[0]).toHaveLength(2);
    expect(worker.transfers[0][0]).toBe(wheel.buffer);
    expect(worker.transfers[0][1]).toBe(ephemeris.buffer);
    // The main-thread copies are gone (detached), the Worker got the bytes.
    expect(wheel.byteLength).toBe(0);
    expect(ephemeris.byteLength).toBe(0);
    expect(worker.posted[0]).toMatchObject({
      kind: "boot",
      config: { wheels: [{ bytes: new Uint8Array([1, 2, 3]) }], skyfieldData: [{ bytes: new Uint8Array([4, 5, 6]) }] },
    });
  });

  it("boot transfers a buffer shared by two assets only once (a duplicate transferable throws)", async () => {
    const shared = new ArrayBuffer(6);
    const config: BootConfig = {
      pyodideIndexUrl: PYODIDE_INDEX_URL,
      wheels: [{ filename: "a.whl", bytes: new Uint8Array(shared, 0, 3) }],
      skyfieldData: [{ filename: "de421.bsp", bytes: new Uint8Array(shared, 3, 3) }],
    };
    const client = withReply((req) => ({ ok: true, kind: "boot", id: req.id }));

    await client.boot(config);

    expect(worker.transfers[0]).toEqual([shared]);
  });

  it("prewarm posts the Pyodide index URL as a one-way message", () => {
    const client = withReply(() => null);

    client.prewarm(PYODIDE_INDEX_URL);

    expect(worker.posted[0]).toMatchObject({
      kind: "prewarm",
      pyodideIndexUrl: PYODIDE_INDEX_URL,
    });
  });

  it("prewarm never arms the request timeout: a slow download must not kill the worker", async () => {
    worker = new FakeChartWorker(() => null);
    const client = new ChartEngineClient(worker, { requestTimeoutMs: 5 });

    client.prewarm(PYODIDE_INDEX_URL);
    await new Promise((resolve) => setTimeout(resolve, 25));

    expect(worker.terminated).toBe(false);
    const booting = client.boot(bootConfig());
    worker.respond({ ok: true, kind: "boot", id: (worker.posted[1] as { id: number }).id });
    await expect(booting).resolves.toBeUndefined();
  });

  it("ignores a late prewarm reply or error (boot reports any warm-up failure)", async () => {
    const client = withReply((req) =>
      req.kind === "prewarm"
        ? { ok: false, id: req.id, error: "pyodide fetch failed" }
        : { ok: true, kind: "boot", id: req.id },
    );

    client.prewarm(PYODIDE_INDEX_URL);
    await expect(client.boot(bootConfig())).resolves.toBeUndefined();
  });

  // The boot deadline is an IDLE deadline. Pyodide is ~17 MB; on slow 4G the
  // download alone outlives a 60 s wall clock, so the Worker reports progress
  // (download bytes, then each install stage) and each report re-arms it.
  it("re-arms the boot deadline on each bootProgress message and forwards it", async () => {
    vi.useFakeTimers();
    try {
      worker = new FakeChartWorker(() => null);
      const client = new ChartEngineClient(worker, { requestTimeoutMs: 50 });
      const seen: BootProgress[] = [];
      const pending = client.boot(bootConfig(), (progress) => seen.push(progress));
      let settled = false;
      pending.then(
        () => {
          settled = true;
        },
        () => {
          settled = true;
        },
      );
      const id = worker.posted[0]?.id ?? 0;
      for (let tick = 0; tick < 5; tick += 1) {
        await vi.advanceTimersByTimeAsync(40);
        worker.respond({
          ok: true,
          kind: "bootProgress",
          id,
          progress: { stage: "pyodide", bytesReceived: tick * 1_000, bytesTotal: 5_000 },
        });
      }
      // 200 ms: four deadlines' worth, but never 50 ms without progress.
      expect(settled).toBe(false);
      expect(worker.terminated).toBe(false);
      expect(seen).toHaveLength(5);
      expect(seen[4]).toEqual({ stage: "pyodide", bytesReceived: 4_000, bytesTotal: 5_000 });

      worker.respond({ ok: true, kind: "boot", id });
      await expect(pending).resolves.toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });

  describe("exit-gate boot fault switch", () => {
    const armKey = "__almameshArmBootWasmFault";
    const arm = (): void => {
      (globalThis as Record<string, unknown>)[armKey] = true;
    };
    const bootOk = (req: ChartWorkerRequest): ChartWorkerResponse => ({ ok: true, kind: "boot", id: req.id });

    afterEach(() => {
      vi.unstubAllEnvs();
      delete (globalThis as Record<string, unknown>)[armKey];
    });

    it("asks only the first boot's Worker to trap, in a hooks build with the switch armed", async () => {
      vi.stubEnv("VITE_EXIT_GATE_HOOKS", "1");
      arm();
      const first = withReply(bootOk);
      const firstWorker = worker;
      await first.boot(bootConfig());
      const second = withReply(bootOk);
      await second.boot(bootConfig());

      expect(firstWorker.posted[0]).toMatchObject({ kind: "boot", injectWasmTrap: "trap" });
      expect(worker.posted[0]).not.toHaveProperty("injectWasmTrap");
    });

    it("never asks a Worker to trap in a build without the hooks", async () => {
      vi.stubEnv("VITE_EXIT_GATE_HOOKS", "");
      arm();
      const client = withReply(bootOk);

      await client.boot(bootConfig());

      expect(worker.posted[0]).not.toHaveProperty("injectWasmTrap");
    });
  });

  it("boot rejects with the Worker's error class, so a wasm trap stays recognisable", async () => {
    const client = withReply((req) => ({
      ok: false,
      id: req.id,
      error: "Out of bounds memory access",
      errorName: "RuntimeError",
    }));

    const failure = await client.boot(bootConfig()).then(
      () => null,
      (error: unknown) => error,
    );

    expect(failure).toBeInstanceOf(Error);
    expect((failure as Error).name).toBe("RuntimeError");
    expect((failure as Error).message).toBe("Out of bounds memory access");
  });

  it("generates a chart, returning the worker's chart payload once its snapshot verifies", async () => {
    const client = withReply((req) => ({
      ok: true,
      kind: "generateChart",
      id: req.id,
      chart: STAMPED_CHART,
    }));

    const chart = await client.generateChart(STAMPED_BIRTH);

    expect(chart).toBe(STAMPED_CHART);
    expect(worker.posted[0]).toMatchObject({ kind: "generateChart", birth: STAMPED_BIRTH });
  });

  it("refuses a computed chart whose snapshot is missing (the worker boundary)", async () => {
    const client = withReply((req) => ({
      ok: true,
      kind: "generateChart",
      id: req.id,
      chart: STUB_CHART,
    }));

    await expect(client.generateChart(BIRTH)).rejects.toThrow(/chart snapshot: missing/);
  });

  it("refuses a computed chart stamped for a different analysis instant", async () => {
    const client = withReply((req) => ({
      ok: true,
      kind: "generateChart",
      id: req.id,
      chart: STAMPED_CHART,
    }));

    await expect(
      client.generateChart({ ...STAMPED_BIRTH, referenceDate: "2031-01-01T00:00:00.000Z" }),
    ).rejects.toThrow(/reference_date/);
  });

  it("computes the lazy predictive payload, forwarding the explicit reference instant", async () => {
    const client = withReply((req) => ({
      ok: true,
      kind: "computePredictive",
      id: req.id,
      predictive: STUB_PREDICTIVE,
    }));

    const predictive = await client.computePredictive(PREDICTIVE_INPUT);

    expect(predictive).toBe(STUB_PREDICTIVE);
    expect(worker.posted[0]).toMatchObject({
      kind: "computePredictive",
      input: PREDICTIVE_INPUT,
    });
  });

  it("rejects computePredictive with the worker's error message", async () => {
    const client = withReply((req) => ({ ok: false, id: req.id, error: "engine not booted" }));

    await expect(client.computePredictive(PREDICTIVE_INPUT)).rejects.toThrow("engine not booted");
  });

  it("re-seals cached domain strengths without requesting a predictive recompute", async () => {
    const client = withReply((req) => ({
      ok: true,
      kind: "sealStrengthReceipts",
      id: req.id,
      receipts: STUB_RECEIPTS,
      signerPublicKey: "fresh-worker-boot-key",
    }));

    const proof = await client.sealStrengthReceipts(STUB_DOMAINS);

    expect(proof).toEqual({ receipts: STUB_RECEIPTS, signerPublicKey: "fresh-worker-boot-key" });
    expect(worker.posted[0]).toMatchObject({
      kind: "sealStrengthReceipts",
      domains: STUB_DOMAINS,
    });
  });

  it("rejects sealStrengthReceipts with the worker's error message", async () => {
    const client = withReply((req) => ({ ok: false, id: req.id, error: "sealing unavailable" }));

    await expect(client.sealStrengthReceipts(STUB_DOMAINS)).rejects.toThrow("sealing unavailable");
  });

  it.each([
    {
      label: "the recorded JavaScriptCore trap",
      fields: workerErrorFields(new WebAssembly.RuntimeError(
        "Out of bounds memory access (evaluating '__pyproxy_apply(t,e,n,o,s)')",
      )),
    },
    {
      label: "a V8 trap identified by the Worker's reserved error marker",
      fields: workerErrorFields(new WebAssembly.RuntimeError("unreachable")),
    },
    {
      label: "an older Worker carrying distinctive trap text without a class",
      fields: { error: "memory access out of bounds" },
    },
    {
      label: "a trap wrapped inside a Python traceback",
      fields: { error: "Traceback ...\npyodide.ffi.JsException: RuntimeError: unreachable\n" },
    },
  ])("fences all engine calls after $label", async ({ fields }) => {
    vi.useFakeTimers();
    const client = withReply(() => null);
    const terminate = vi.spyOn(worker, "terminate");
    const results = Promise.allSettled([
      client.computePredictive(PREDICTIVE_INPUT),
      client.computeRectification(RECTIFICATION_INPUT),
      client.generateChart(STAMPED_BIRTH),
    ]);
    try {
      worker.respond({ ok: false, id: worker.posted[0].id, ...fields });

      expect(terminate).toHaveBeenCalledTimes(1);
      for (const result of await results) {
        expect(result.status).toBe("rejected");
        if (result.status === "rejected") expect(result.reason).toMatchObject({ message: fields.error });
      }
      expect(vi.getTimerCount(), "the trap clears every pending request's deadline").toBe(0);

      for (const call of [
        () => client.boot(bootConfig()),
        () => client.generateChart(STAMPED_BIRTH),
        () => client.computePredictive(PREDICTIVE_INPUT),
        () => client.computeMoonWindow({ placeStartUtc: "2026-06-15T00:00:00Z", placeEndUtc: "2026-06-16T00:00:00Z" }),
        () => client.computeMeshEdge(MESH_INPUT),
        () => client.computeRectification(RECTIFICATION_INPUT),
      ]) {
        await expect(call()).rejects.toMatchObject({ message: fields.error });
      }
      client.prewarm(PYODIDE_INDEX_URL);
      expect(worker.posted).toHaveLength(3);
      // A duplicate reply, later worker error, explicit close and stale timers
      // must not terminate the already-fenced Worker again.
      worker.respond({ ok: false, id: worker.posted[0].id, ...fields });
      worker.emitError("late Worker error");
      client.terminate();
      vi.advanceTimersByTime(180_001);
      expect(terminate).toHaveBeenCalledTimes(1);
    } finally {
      client.terminate();
      await results;
      vi.useRealTimers();
    }
  });

  it.each([
    "Traceback ...\nRuntimeError: boom",
    "Traceback ...\nRuntimeError: unreachable",
    "Traceback ...\nIndexError: index out of bounds on dimension 1",
    "Traceback ...\npyodide.ffi.JsException: RangeError: index out of bounds",
    "invalid place_start_utc: outside the on-device ephemeris (1900..2052)",
    "Network is unreachable",
  ])("keeps the Worker usable after the ordinary error %s", async (message) => {
    const pythonError = new Error(message);
    pythonError.name = "PythonError";
    const fields = workerErrorFields(pythonError);
    const client = withReply(() => null);
    const terminate = vi.spyOn(worker, "terminate");
    const failed = client.computePredictive(PREDICTIVE_INPUT);
    const other = client.computeMeshEdge(MESH_INPUT);
    try {
      worker.respond({ ok: false, id: worker.posted[0].id, ...fields });
      await expect(failed).rejects.toThrow(message);
      expect(terminate).not.toHaveBeenCalled();

      worker.respond({ ok: true, kind: "computeMeshEdge", id: worker.posted[1].id, meshEdge: STUB_MESH_EDGE });
      await expect(other).resolves.toBe(STUB_MESH_EDGE);

      const later = client.computePredictive(PREDICTIVE_INPUT);
      worker.respond({ ok: true, kind: "computePredictive", id: worker.posted[2].id, predictive: STUB_PREDICTIVE });
      await expect(later).resolves.toBe(STUB_PREDICTIVE);
      expect(terminate).not.toHaveBeenCalled();
    } finally {
      client.terminate();
      await Promise.allSettled([failed, other]);
    }
  });

  it("computeMoonWindow sends a computeMoonWindow request and returns the window", async () => {
    const mark = { sign: "taurus", nakshatra: "Rohini", tithi: 3, paksha: "shukla" } as const;
    const moonWindow = { at_place: { at_start: mark, at_end: mark }, event: null };
    const bounds = {
      placeStartUtc: "2026-06-15T05:00:00+00:00",
      placeEndUtc: "2026-06-16T05:00:00+00:00",
    };
    const client = withReply((req) => ({
      ok: true,
      kind: "computeMoonWindow",
      id: req.id,
      moonWindow,
    }));

    await expect(client.computeMoonWindow(bounds)).resolves.toEqual(moonWindow);
    expect(worker.posted[0]).toMatchObject({ kind: "computeMoonWindow", input: bounds });
  });

  it("computeMoonWindow surfaces a worker error", async () => {
    const client = withReply((req) => ({
      ok: false,
      id: req.id,
      error: "invalid place_start_utc: outside the on-device ephemeris (1900..2052)",
    }));

    await expect(
      client.computeMoonWindow({
        placeStartUtc: "2053-01-01T00:00:00Z",
        placeEndUtc: "2053-01-02T00:00:00Z",
      }),
    ).rejects.toThrow("invalid place_start_utc");
  });

  it("computes the mesh edge, forwarding both births + relationship/roles + the explicit window", async () => {
    const client = withReply((req) => ({
      ok: true,
      kind: "computeMeshEdge",
      id: req.id,
      meshEdge: STUB_MESH_EDGE,
    }));

    const meshEdge = await client.computeMeshEdge(MESH_INPUT);

    expect(meshEdge).toBe(STUB_MESH_EDGE);
    expect(worker.posted[0]).toMatchObject({
      kind: "computeMeshEdge",
      input: MESH_INPUT,
    });
  });

  it("rejects computeMeshEdge with the worker's error message", async () => {
    const client = withReply((req) => ({
      ok: false,
      id: req.id,
      error: "role_a and role_b must differ (one bride, one groom)",
    }));

    await expect(client.computeMeshEdge(MESH_INPUT)).rejects.toThrow(
      "role_a and role_b must differ",
    );
  });

  it("rejects with the worker's error message", async () => {
    const client = withReply((req) => ({ ok: false, id: req.id, error: "ephemeris missing" }));

    await expect(client.generateChart(BIRTH)).rejects.toThrow("ephemeris missing");
  });

  it("correlates concurrent requests by id even when replies arrive out of order", async () => {
    const client = withReply((req) => {
      if (req.kind !== "generateChart") {
        return { ok: true, kind: "boot", id: req.id };
      }
      // Answer the second request first to prove correlation is by id, not order.
      const chart = { ...STAMPED_CHART, ayanamsa_value: req.id } as SiderealChart;
      return { ok: true, kind: "generateChart", id: req.id, chart };
    });

    const [first, second] = await Promise.all([
      client.generateChart(STAMPED_BIRTH),
      client.generateChart(STAMPED_BIRTH),
    ]);

    expect(first.ayanamsa_value).not.toBe(second.ayanamsa_value);
  });

	it("terminates the underlying worker", () => {
    const client = withReply(() => null);

    client.terminate();

		expect(worker.terminated).toBe(true);
	});

  it.each(["error", "messageerror", "timeout"] as const)("exposes the exact persistent terminal error after %s", async (failure) => {
    vi.useFakeTimers();
    try {
      const client = new ChartEngineClient(worker, { predictiveRequestTimeoutMs: 5 });
      expect(client.closedError()).toBeNull();
      const result = client.computePredictive(PREDICTIVE_INPUT).catch((error: unknown) => error);
      if (failure === "error") worker.emitError("Worker process exited");
      else if (failure === "messageerror") worker.emitMessageError();
      else vi.advanceTimersByTime(6);

      const error = await result;
      expect(error).toBeInstanceOf(Error);
      expect(client.closedError()).toBe(error);
      await expect(client.computePredictive(PREDICTIVE_INPUT)).rejects.toBe(error);
      expect(worker.posted).toHaveLength(1);
      client.terminate();
      worker.emitError("a later error");
      expect(client.closedError()).toBe(error);
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps closedError null after an ordinary Python failure and a later successful computation", async () => {
    let domainFailure = true;
    const client = withReply((request) => domainFailure
      ? { ok: false, id: request.id, error: "Traceback ...\nRuntimeError: unreachable\n" }
      : { ok: true, kind: "computePredictive", id: request.id, predictive: STUB_PREDICTIVE });
    await expect(client.computePredictive(PREDICTIVE_INPUT)).rejects.toThrow("RuntimeError: unreachable");
    expect(client.closedError()).toBeNull();
    domainFailure = false;
    await expect(client.computePredictive(PREDICTIVE_INPUT)).resolves.toBe(STUB_PREDICTIVE);
    expect(client.closedError()).toBeNull();
  });

	it("rejects every pending request when the worker crashes", async () => {
		const client = withReply(() => null);
		const pending = client.generateChart(BIRTH);
		worker.emitError("Pyodide initialization failed");
		await expect(pending).rejects.toThrow(/Pyodide initialization failed/);
	});

	it("rejects pending requests when a worker reply cannot be deserialized", async () => {
		const client = withReply(() => null);
		const pending = client.computePredictive(PREDICTIVE_INPUT);
		worker.emitMessageError();
		await expect(pending).rejects.toThrow(/messageerror/);
	});

	it("bounds a silent request and terminates the worker", async () => {
		const client = new ChartEngineClient(worker, { requestTimeoutMs: 5 });
		const pending = client.generateChart(BIRTH);
		await expect(pending).rejects.toThrow(/timed out/);
		expect(worker.terminated).toBe(true);
	});

	it("does not expire a chart request while a heavy predictive request occupies the worker", async () => {
		vi.useFakeTimers();
		try {
			const client = new ChartEngineClient(worker);
			const predictive = client.computePredictive(PREDICTIVE_INPUT);
			const chart = client.generateChart(STAMPED_BIRTH);
			const [predictiveRequest, chartRequest] = worker.posted;

			vi.advanceTimersByTime(60_001);
			expect(worker.terminated).toBe(false);

			worker.respond({
				ok: true,
				kind: "computePredictive",
				id: predictiveRequest.id,
				predictive: STUB_PREDICTIVE,
			});
			worker.respond({
				ok: true,
				kind: "generateChart",
				id: chartRequest.id,
				chart: STAMPED_CHART,
			});

			await expect(predictive).resolves.toBe(STUB_PREDICTIVE);
			await expect(chart).resolves.toBe(STAMPED_CHART);
		} finally {
			vi.useRealTimers();
		}
	});

	it("does not expire a chart request while a rectification sweep occupies the worker", async () => {
		vi.useFakeTimers();
		try {
			const client = new ChartEngineClient(worker);
			const rectification = client.computeRectification(RECTIFICATION_INPUT);
			const chart = client.generateChart(STAMPED_BIRTH);
			const [rectificationRequest, chartRequest] = worker.posted;

			vi.advanceTimersByTime(60_001);
			expect(worker.terminated).toBe(false);

			worker.respond({
				ok: true,
				kind: "computeRectification",
				id: rectificationRequest.id,
				rectification: STUB_RECTIFICATION,
			});
			worker.respond({
				ok: true,
				kind: "generateChart",
				id: chartRequest.id,
				chart: STAMPED_CHART,
			});

			await expect(rectification).resolves.toBe(STUB_RECTIFICATION);
			await expect(chart).resolves.toBe(STAMPED_CHART);
		} finally {
			vi.useRealTimers();
		}
	});

	it("terminate rejects pending requests instead of leaving them hanging", async () => {
		const client = withReply(() => null);
		const pending = client.boot(bootConfig());
		client.terminate();
		await expect(pending).rejects.toThrow(/terminated/);
	});

	it("correlates computeVargaDetail requests and returns the worker payload", async () => {
		const stubDetail = {
			chart: "D60",
			lagna_sign: "Aries",
			lagna_sign_lord: "mars",
			lagna_vargottama: true,
			lagna_shashtiamsa: { number: 1, name: "Ghora", nature: "krura" as const },
			sensitivity: {
				nominal_window_minutes: 2,
				margin_prev_deg: 0.1,
				margin_next_deg: 0.4,
				approx_minutes_to_cusp: 0.4,
				high_time_sensitivity: true,
			},
			placements: {},
		};
		const client = withReply((req) =>
			req.kind === "computeVargaDetail"
				? { ok: true, kind: "computeVargaDetail", id: req.id, vargaDetail: stubDetail }
				: null,
		);
		const res = await client.computeVargaDetail({
			chart: "D60",
			lagnaLongitude: 0.1,
			planets: { sun: { longitude: 10.5 } },
		});
		expect(res).toEqual(stubDetail);
	});
});
