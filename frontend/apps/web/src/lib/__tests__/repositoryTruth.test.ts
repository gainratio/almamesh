import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GOOGLE_CLIENT_ID } from '../drive/providerConfig';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../../../..');
// Our own libraries ship from npm and track their newest release: a caret range,
// never a Git commit alias and never the retired `@edgeproc/` scope.
const OWN_LIBRARY_SCOPE = '@gainratio/';
// One source of truth for the range: the Dagger pin check (BROWSER_LEGO_SPEC),
// which a contract test already ties to the manifests. A literal here drifted
// on every bump (0.3.0 -> 0.3.1 failed this test while the pin moved).
const BROWSER_LEGO_RANGE = (() => {
  const spec = readFileSync(resolve(root, 'dagger/src/index.ts'), 'utf8').match(
    /const BROWSER_LEGO_SPEC = '"@gainratio\/browser": "(\^\d+\.\d+\.\d+)"'/,
  )?.[1];
  if (spec === undefined) throw new Error('BROWSER_LEGO_SPEC not found in dagger/src/index.ts');
  return spec;
})();
const DEPENDENCY_FIELDS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
  'overrides',
  'resolutions',
] as const;
type DependencyMap = Record<string, unknown>;
const manifestFiles = (directory: string): string[] =>
  readdirSync(directory).flatMap((entry) => {
    if (['node_modules', 'dist', 'site-packages'].includes(entry) || entry.startsWith('.')) return [];
    const path = resolve(directory, entry);
    if (statSync(path).isDirectory()) return manifestFiles(path);
    return entry === 'package.json' ? [path] : [];
  });
const ownLibraryViolations = (relativePath: string, manifestText: string): string[] => {
  const manifest = JSON.parse(manifestText) as Partial<Record<string, DependencyMap>>;
  return DEPENDENCY_FIELDS.flatMap((field) =>
    Object.entries(manifest[field] ?? {}).flatMap(([name, spec]) => {
      const value = typeof spec === 'string' ? spec : JSON.stringify(spec);
      const where = `${relativePath} ${field}.${name} = ${value}`;
      if (name.startsWith('@edgeproc/') || value.includes('@edgeproc/')) return [`retired scope: ${where}`];
      const ownGitAlias = /^(github:|git\+|git:|https:\/\/github\.com\/)/.test(value) && /(hseshadr|gainratio)\//.test(value);
      if (ownGitAlias || (name.startsWith(OWN_LIBRARY_SCOPE) && /^(github:|git)/.test(value))) {
        return [`git dependency on own library: ${where}`];
      }
      return [];
    }),
  );
};
const readRoot = (path: string): string => readFileSync(resolve(root, path), 'utf8');
// The page that carries the network table, the reproducibility promise and the code map.
const HOW_IT_WORKS = 'docs/ARCHITECTURE.md';
const oneLine = (text: string): string => text.replace(/\s+/g, ' ');
const readSection = (document: string, heading: string): string => {
  const start = document.indexOf(heading);
  if (start < 0) throw new Error(`Missing section: ${heading}`);
  const end = document.indexOf('\n## ', start + heading.length);
  return document.slice(start, end < 0 ? undefined : end);
};

const sourceFiles = (directory: string): string[] =>
  readdirSync(directory).flatMap((entry) => {
    const path = resolve(directory, entry);
    if (entry === '__tests__' || entry.includes('.test.') || entry.includes('.spec.')) return [];
    return statSync(path).isDirectory() ? sourceFiles(path) : /\.[cm]?[jt]sx?$/.test(entry) ? [path] : [];
  });

describe('repository truth', () => {
  it('names only folders that exist in the map of the code', () => {
    const map = readSection(readRoot(HOW_IT_WORKS), '## Technical details');
    const paths = [
      'frontend/apps/web',
      'frontend/packages/browser',
      'frontend/packages/store',
      'frontend/packages/llm',
      'frontend/packages/shared-types',
      'frontend/packages/constants',
      'frontend/packages/memory',
      'backend/src/almamesh',
    ];
    for (const path of paths) {
      expect(map).toContain(path);
      expect(existsSync(resolve(root, path))).toBe(true);
    }
  });

  it('describes PDF and network behavior without contradictions', () => {
    const page = oneLine(readRoot(HOW_IT_WORKS));
    expect(page).toContain('The report is available without AI');
    // "Deterministic" used to be an unqualified adjective, and it was false:
    // two exports of one chart differed at 37 places. The page has to say what
    // it means, so a reader can check it, and so can this test.
    expect(page).toContain(
      'Export the same chart twice and the two files are byte-for-byte identical',
    );
    expect(page).toContain('| You search for a birthplace while online | Open-Meteo');
    expect(page).toContain('Without internet, AlmaMesh uses its own list of cities');
    // The same lesson for the CHART: the program once read the clock, so one
    // birth gave a different chart on another day. The page names the four
    // things a chart depends on, which a reader can check.
    expect(page).toContain('Working out a chart sends nothing');
    expect(page).toContain('The chart program never looks at the clock');
    expect(page).toContain(
      'A chart depends on four things: the moment of birth, the latitude, the longitude, and the moment the chart was made',
    );
  });

  it.each(['README.md', HOW_IT_WORKS])('%s makes none of the old false network claims', (path) => {
    const page = readRoot(path);
    expect(page).not.toContain('It stays disabled until a real interpretation has completed');
    expect(page).not.toContain('birth location with zero network');
    expect(page).not.toMatch(/exactly two (?:runtime |disclosed )?(?:opt-in )?(?:egresses|network|outbound)/i);
  });

  it('puts the interpretation quarantine in SQLite and says what profile delete leaves', () => {
    // SQLite is the only store for app data (#240). The docs used to say the
    // set-aside rows lived in localStorage; they must match the shipped code.
    const page = oneLine(readRoot(HOW_IT_WORKS));
    expect(page).toContain('in a quarantine table inside that same SQLite file for up to 30 days');
    expect(page).toContain(
      'A row that matches no profile stays until "start fresh", "Reset & reload", clearing site data, or the 30-day expiry',
    );
    expect(page).not.toMatch(/set aside in localStorage/);
  });

  it('lists every request the shipped code makes in one table', () => {
    const table = oneLine(readSection(readRoot(HOW_IT_WORKS), '## What goes over the internet'));
    const evidence = [
      ['frontend/apps/web/src/lib/geo/onlineGeocoder.ts', 'geocoding-api.open-meteo.com', 'Open-Meteo'],
      ['frontend/packages/llm/src/client.ts', '/chat/completions', 'The AI service you choose'],
      ['frontend/packages/llm/src/client.ts', '/models', 'the list of models'],
      ['frontend/packages/llm/src/client.ts', '/credits', 'look at your credit'],
      ['frontend/apps/web/src/components/features/feedback/FeedbackWidget.tsx', 'challenges.cloudflare.com', 'Cloudflare Turnstile'],
      ['frontend/apps/web/src/lib/submitFeedback.ts', '/api/feedback', '/api/feedback'],
      ['frontend/apps/web/src/lib/drive/googleDrive.ts', 'www.googleapis.com', 'Google Drive'],
    ] as const;
    for (const [path, implementationNeedle, documentationNeedle] of evidence) {
      expect(readRoot(path), path).toContain(implementationNeedle);
      expect(table, documentationNeedle).toContain(documentationNeedle);
    }
    for (const limit of [
      'The story exactly as you wrote it',
      'your message as written',
      'the city you live in or ask about',
      'can still give away your birth date and rough birth time',
      'fixed codes only',
    ]) expect(table).toContain(limit);
  });

  it('says in the README what leaves the device, and links the full table', () => {
    const section = oneLine(readSection(readRoot('README.md'), '## What leaves your device'));
    for (const fact of [
      'Your birth date, birth time and chart stay in your browser unless you turn on the optional AI',
      'goes to Open-Meteo, a free place search, which also sees your IP address',
      'the city you live in or ask about',
      'can still give away your birth date and rough birth time',
      'we get your message, your thumbs up or down, and the page you were on',
      '(docs/ARCHITECTURE.md#what-goes-over-the-internet)',
    ]) expect(section).toContain(fact);
  });

  it('gives developers commands that exist, with everything they need', () => {
    const page = readRoot('docs/GETTING_STARTED.md');
    // `dagger check` runs nothing here and still ends green.
    expect(page).not.toContain('dagger check');
    expect(readRoot('dagger/src/index.ts')).toContain('async ci(commitSha: string, repository: string)');
    expect(page).toContain('dagger call ci --commit-sha="$(git rev-parse HEAD)" --repository=gainratio/almamesh');
    // Without the wheel and --offline the signed copy holds no chart program.
    expect(page).toMatch(/uv build --wheel[^`]+`make demo`[^`]+almamesh-bundle bundle [^`]+--offline --skyfield-data \./);
  });

  it.each([HOW_IT_WORKS, 'docs/README.md'])('%s calls the Drive backup switched off until it has a Google client ID', (path) => {
    expect(oneLine(readRoot(path)).includes('switched off on almamesh.com')).toBe(GOOGLE_CLIENT_ID === '');
  });

  it('routes production warnings and errors through the code-only diagnostic boundary', () => {
    const roots = [
      'frontend/apps/web/src',
      'frontend/apps/web/functions',
      'frontend/packages/browser/src',
      'frontend/packages/llm/src',
      'frontend/packages/memory/src',
      'frontend/packages/store/src',
    ].flatMap((path) => sourceFiles(resolve(root, path)));
    const violations = roots.filter((path) => {
      if (path.endsWith('/safeDiagnostics.ts')) return false;
      return /\bconsole\.(?:error|warn)\s*\(/.test(readFileSync(path, 'utf8'));
    });
    expect(violations.map((path) => path.replace(`${root}/`, ''))).toEqual([]);
  });

  it('publishes every production bundle with a signed monotonic sequence', () => {
    const build = readRoot('frontend/apps/web/scripts/build-prod.sh');
    expect(build).toContain('BUNDLE_SEQUENCE');
    expect(build).toContain('rev-list --count HEAD');
    expect(build).toContain('--sequence "${BUNDLE_SEQUENCE}"');
    expect(build).toContain('almamesh.edge.release_guard');
    expect(build).toContain('BUNDLE_LIVE_URL');
    const delivery = readRoot('dagger/src/index.ts');
    const proof = readRoot('dagger/src/deployment.ts');
    expect(delivery).toContain('export BUNDLE_LIVE_URL="${LIVE_ORIGIN}/bundle/latest"');
    expect(delivery).toContain('return releaseLiveVerificationScript(');
    expect(proof).toContain('Live app, bundle, and feedback route identity verified');
    expect(proof).toContain('expected_bundle=');
    expect(proof).toContain('AbortSignal.timeout(20_000)');
    expect(proof).not.toContain('curl');
    expect(`${delivery}\n${proof}`).not.toContain('wrangler pages deploy');
    expect(`${delivery}\n${proof}`).not.toContain('verify-pages-source.mjs');
  });

  it('re-signs the local dev bundle at a strictly increasing sequence (no self-inflicted rollback)', () => {
    // setup-dev-assets.sh regenerates the dev key and re-signs every run. A fixed
    // sequence would make an already-synced browser refuse the re-signed pointer
    // as a rollback against its durable OPFS floor. Epoch seconds only move forward.
    const setup = readRoot('frontend/apps/web/scripts/setup-dev-assets.sh');
    expect(setup).toContain('DEV_BUNDLE_SEQUENCE="${DEV_BUNDLE_SEQUENCE:-$(date +%s)}"');
    expect(setup).toContain('--version dev --sequence "${DEV_BUNDLE_SEQUENCE}" --offline');
  });

  it('requires the live-like WebKit gate: OPFS refused runs on in-memory SQLite with the notice, never the block screen', () => {
    const workflow = readRoot('dagger/src/index.ts');
    const gate = readRoot('frontend/apps/web/scripts/verify-webkit-engine.mjs');
    const frontendPackage = readRoot('frontend/package.json');

    expect(workflow).toContain('["chromium", "webkit"]');
    expect(workflow).toContain('"playwright", "install", "--with-deps", ...browsers');
    expect(frontendPackage).not.toContain('@gainratio/browser test:coverage');
    expect(workflow).toContain(
      'node scripts/verify-webkit-engine.mjs http://127.0.0.1:4200',
    );
    // The offline first-session pass needs working OPFS; Linux Playwright
    // WebKit has none, so it runs on macOS and the script refuses Linux
    // rather than pass vacuously.
    expect(workflow).not.toContain('verify-webkit-engine.mjs http://127.0.0.1:4200 --first-session');
    expect(gate).toContain("process.platform !== 'linux'");
    expect(workflow).toContain(
      './node_modules/.bin/vite preview --outDir dist-verify --host 127.0.0.1 --port 4200 --strictPort',
    );
    expect(workflow).not.toContain('python3 -m http.server 4200');
    expect(workflow).toContain(
      'node scripts/verify-cross-origin-isolation.mjs http://127.0.0.1:4199 --browser=chromium',
    );
    expect(workflow).toContain(
      'node scripts/verify-cross-origin-isolation.mjs http://127.0.0.1:4200 --browser=webkit',
    );
    expect(gate).toContain('webkit.launch({ headless: true })');
    // CONTRACT REVERSED THREE TIMES. The gate first forced an IndexedDB
    // engine cache, then required in-memory SQLite plus a "not saving" note,
    // then (2026-10-05) the block screen. Rule 2026-10-11 (AGENTS.md): OPFS
    // refused -> in-memory SQLite with an honest notice. The gate requires the
    // notice, no block screen, 'memory' persistence, the engine on its
    // in-memory cache, the reference chart, and zero IndexedDB databases.
    expect(gate).not.toContain('force-indexeddb-engine-cache');
    expect(gate).not.toContain("storage.selectedCache === 'indexeddb'");
    expect(gate).not.toContain("reason === 'storage-blocked'");
    expect(gate).toContain("getByTestId('in-memory-storage-notice')");
    expect(gate).toContain("storage.statePersistence === 'memory'");
    expect(gate).toContain("storage.selectedCache === 'sqlite-memory'");
    expect(gate).toContain('storage.databases.length === 0');
    expect(gate).toContain("chart.lagna === 'gemini'");
    expect(gate).toContain("serviceWorkers: 'allow'");
    expect(gate).toContain('initialDocumentControlled: !uncontrolled');
    expect(gate).toContain('offlineDocumentControlled: controlled');
    expect(gate).toContain("proxy.state.rejected.includes('/public.key')");
    expect(gate).toContain('keyRequestsAfterRotation > keyRequestsBeforeRotation');
    expect(gate).toContain('assertSingleSyncWorker');
    expect(gate).not.toContain("window.dispatchEvent(new Event('online'))");
    const provider = readRoot(
      'frontend/apps/web/src/providers/AlmaMeshRuntimeProvider.tsx',
    );
    expect(provider).toContain(
      "if (typeof window !== 'undefined' && EXIT_GATE_HOOKS)",
    );
    const worker = readRoot('frontend/packages/browser/src/edgeproc.worker.ts');
    expect(worker.trim()).toBe('import "@gainratio/browser/worker";');
    const adapter = readRoot('frontend/packages/browser/src/edgeprocClient.ts');
    expect(adapter).toContain('database: "edgeproc-browser-cache"');
    expect(adapter).toContain('store: "content-addressed-cache"');
    expect(adapter).not.toContain('storageBackend');
    const chromium = readRoot('frontend/apps/web/scripts/verify-browser-parity.mjs');
    expect(chromium).toContain('exactly one consumer-owned edgeproc Worker asset');
  });

  it('runs the blocked-storage probe in PR CI, in WebKit and Chromium', () => {
    // Safari "Block all cookies" made a module-init localStorage read throw and
    // blanked every app route (2026-10-01). WebKit allows storage by default,
    // so only an explicit blocked-storage probe catches that class of bug.
    const workflow = readRoot('dagger/src/index.ts');
    const probe = readRoot('frontend/apps/web/scripts/verify-storage-blocked.mjs');

    expect(workflow).toContain(
      'node scripts/verify-storage-blocked.mjs http://127.0.0.1:4200 --browser=webkit',
    );
    expect(workflow).toContain(
      'node scripts/verify-storage-blocked.mjs http://127.0.0.1:4199 --browser=chromium --journey',
    );
    expect(probe).toContain("throw refuse('The operation is insecure.')");
    expect(probe).toContain("getByTestId('storage-blocked-notice')");
  });

  it('consumes the standalone browser Lego from npm at its latest release, never a Git alias', () => {
    for (const path of [
      'frontend/packages/browser/package.json',
      'frontend/packages/memory/package.json',
      'frontend/packages/store/package.json',
    ]) {
      const manifest = JSON.parse(readRoot(path)) as { dependencies: Record<string, string> };
      expect(manifest.dependencies['@gainratio/browser'], path).toBe(BROWSER_LEGO_RANGE);
    }
    const frontendPackage = JSON.parse(readRoot('frontend/package.json')) as {
      trustedDependencies?: string[];
    };
    expect(frontendPackage.trustedDependencies ?? []).not.toContain('@gainratio/browser');
    const lock = readRoot('frontend/bun.lock');
    expect(lock).toMatch(/"@gainratio\/browser": \["@gainratio\/browser@0\.\d+\.\d+", ""/);
    expect(lock).not.toContain('github:hseshadr/');
    expect(lock).not.toContain('github:gainratio/');
    expect(existsSync(resolve(root, 'frontend/packages/edgeproc-browser/package.json'))).toBe(false);
    expect(readRoot('frontend/apps/web/vite.config.ts')).not.toMatch(
      /vendored at packages\/edgeproc-browser|vendored packages\/edgeproc-browser/,
    );
    expect(readRoot('dagger/src/index.ts')).not.toContain('EDGEPROC_BROWSER_SHA');
  });

  it('has no package.json that references @edgeproc/ or a github: dependency on our own libraries', () => {
    const manifests = manifestFiles(root);
    expect(manifests.map((path) => path.slice(root.length + 1))).toEqual(
      expect.arrayContaining([
        'dagger/package.json',
        'frontend/package.json',
        'frontend/apps/web/package.json',
        'frontend/packages/browser/package.json',
        'frontend/packages/memory/package.json',
        'frontend/packages/store/package.json',
      ]),
    );
    const violations = manifests.flatMap((path) =>
      ownLibraryViolations(path.slice(root.length + 1), readFileSync(path, 'utf8')),
    );
    expect(violations).toEqual([]);
  });

  it('flags each forbidden own-library dependency form', () => {
    const check = (dependencies: Record<string, string>): string[] =>
      ownLibraryViolations('x/package.json', JSON.stringify({ dependencies }));
    expect(check({ '@gainratio/browser': '^0.2.0', react: '^19.0.0' })).toEqual([]);
    expect(check({ '@edgeproc/browser': '^0.1.0' })).toHaveLength(1);
    expect(check({ x: 'npm:@edgeproc/avow@0.1.1' })).toHaveLength(1);
    expect(check({ '@gainratio/browser': 'github:hseshadr/edgeproc-browser#edd9971' })).toHaveLength(1);
    expect(check({ other: 'git+https://github.com/hseshadr/errors.git' })).toHaveLength(1);
    expect(check({ '@gainratio/browser': 'github:gainratio/edgeproc-browser#edd9971' })).toHaveLength(1);
    expect(check({ other: 'git+https://github.com/gainratio/errors.git' })).toHaveLength(1);
    expect(check({ '@gainratio/avow': 'git+ssh://git@example.com/fork.git' })).toHaveLength(1);
  });

  it('keeps live semantic search entirely on SQLite + sqlite-vector in an OPFS Worker', () => {
    const store = readRoot('frontend/packages/memory/src/vectorStore.ts');
    const memoryIndex = readRoot('frontend/packages/memory/src/index.ts');
    const memoryPackage = readRoot('frontend/packages/memory/package.json');
    const appFactory = readRoot('frontend/apps/web/src/lib/chatMemory.ts');

    expect(store).toContain('createSqliteVectorIndex');
    expect(store).toContain('persistence: "opfs"');
    expect(store).toContain('.deleteWhere({ profile_id: profileId })');
    expect(store).toContain('.deleteWhere({ thread_id: threadId })');
    expect(store).not.toContain('new Map');
    expect(store).not.toContain('cosineSimilarity');
    expect(memoryIndex).not.toContain('./cosine');
    expect(memoryPackage).not.toContain('idb-keyval');
    expect(existsSync(resolve(root, 'frontend/packages/memory/src/cosine.ts'))).toBe(false);
    expect(appFactory).toContain('readDeletionTombstones');
    expect(appFactory).not.toContain('createGenerationAwareVectorStore();\n}');
    const browserProof = readRoot('frontend/apps/web/scripts/verify-sqlite-memory.mjs');
    expect(browserProof).toContain('window.__almameshVerifySqliteMemory()');
    expect(browserProof).toContain('twoWorkerLifecycles');
    expect(browserProof).toContain('oneEmittedWorkerAsset');
    expect(browserProof).toContain('zeroThirdPartyEgress');
    expect(browserProof).toContain('chromium, webkit');
    expect(readRoot('dagger/src/index.ts')).toContain(
      'node scripts/verify-sqlite-memory.mjs http://127.0.0.1:4199 --browser=chromium',
    );
    expect(readRoot('dagger/src/index.ts')).toContain(
      'node scripts/verify-sqlite-memory.mjs http://127.0.0.1:4200 --browser=webkit',
    );
  });

  it('attributes Workers to the memory proof only after boot storage settles', () => {
    // Boot's canonical-state SQLite Worker once started inside the proof window
    // on loaded CI runners and failed WebKit with noFallbackWorker (run 37219036375).
    const browserProof = readRoot('frontend/apps/web/scripts/verify-sqlite-memory.mjs');
    const provider = readRoot('frontend/apps/web/src/providers/AlmaMeshRuntimeProvider.tsx');
    const dagger = readRoot('dagger/src/index.ts');
    expect(provider).toContain('window.__almameshPortableStatePersistence = portableStatePersistence');
    expect(browserProof).toContain("persistence() !== 'pending'");
    expect(browserProof.indexOf("persistence() !== 'pending'")).toBeLessThan(
      browserProof.indexOf('const workerStart = workers.length'),
    );
    for (const command of [
      'node scripts/verify-sqlite-memory.mjs http://127.0.0.1:4199 --browser=chromium --slow-boot-storage-ms=1500',
      'node scripts/verify-sqlite-memory.mjs http://127.0.0.1:4200 --browser=webkit --slow-boot-storage-ms=1500',
    ]) {
      expect(dagger).toContain(command);
    }
  });

  it('proves destructive reset through durable storage and landing-page postconditions', () => {
    const proof = readRoot('frontend/apps/web/scripts/verify-privacy-reset.mjs');
    const dagger = readRoot('dagger/src/index.ts');
    // Exports are age files, opened by an independent age implementation.
    expect(proof).toContain('AGE_SCRYPT_WORK_FACTOR = 17');
    expect(proof).toContain("import { Decrypter } from 'age-encryption';");
    expect(proof).toContain('application/vnd.almamesh.backup');
    expect(proof).toContain('plaintext is exactly the');
    expect(proof).toContain('canonical SQLite file, with no second settings payload');
    expect(proof).toContain('exported.hasPrivateCredential !== expectCredential');
    expect(proof).toContain('exported.fileHasPlaintextCredential');
    expect(proof).not.toContain('carriesCredentialSealed');
    expect(proof).toContain("localStorage.setItem('almamesh-chart', '1')");
    expect(proof).toContain("putIdbValue('almamesh-chart-library'");
    expect(proof).toContain("getByTestId('landing-nav-cta')");
    expect(proof).toContain("localStorage.getItem('almamesh-chart') === null");
    expect(proof).toContain("getIdbValue('almamesh-chart-library')");
    expect(proof).not.toContain('waitForURL');
    expect(proof).toContain('Reset postcondition failed');
    expect(dagger).toContain(
      'node scripts/verify-privacy-reset.mjs http://127.0.0.1:4199',
    );
    expect(dagger).not.toContain('http://privacy:4173');
  });

  it('keeps ordinary builds keyless while production and engine gates fail closed on trust assets', () => {
    const config = readRoot('frontend/apps/web/vite.config.ts');
    const testWorkflow = readRoot('dagger/src/index.ts');
    const productionBuild = readRoot('frontend/apps/web/scripts/build-prod.sh');

    expect(config).toContain('existsSync(TRUST_KEY_PATH)');
    expect(config).not.toContain('ALMAMESH_TRUST_KEY_PATH');
    expect(config).toContain("return { name: 'trust-key-config-unconfigured' }");
    expect(config).toMatch(/importScripts: \[\s*\.\.\.\(TRUST_KEY_CONFIG === null \? \[\] :/);
    expect(config).not.toContain('precache-isolation-heal');
    expect(config).toContain('manifest: keyPrecacheByResponseHeaders(entries, PRECACHE_HEADERS_KEY)');
    expect(config).toContain('precacheHeadersKeyedExtrasPlugin(),');

    const generateAssets = testWorkflow.indexOf('["bash", "apps/web/scripts/setup-dev-assets.sh"]');
    const buildExitGate = testWorkflow.indexOf('private builtBrowser(');
    expect(generateAssets).toBeGreaterThan(-1);
    expect(buildExitGate).toBeGreaterThan(generateAssets);

    const restoreProductionKey = testWorkflow.indexOf('withSecretVariable("BUNDLE_PRIVATE_KEY_B64"');
    const buildProduction = testWorkflow.indexOf('this.productionBuildScript()');
    expect(restoreProductionKey).toBeGreaterThan(-1);
    expect(buildProduction).toBeGreaterThan(restoreProductionKey);

    expect(productionBuild).toContain(
      'if [[ ! -f "${KEYS_DIR}/private.key" || ! -f "${KEYS_DIR}/public.key" ]]',
    );
    expect(productionBuild).toContain(
      'cp "${KEYS_DIR}/public.key" "${PUBLIC_DIR}/public.key"',
    );
    expect(productionBuild).toContain('for must in index.html sw.js manifest.webmanifest');
    expect(productionBuild).toContain('dist/public.key is not the production key');
    expect(productionBuild).toContain('engine-trust-config-${TRUST_KEY_HASH}.js');
    expect(productionBuild).toContain('__ALMAMESH_TRUST_KEY_B64__=\\"${TRUST_KEY_B64}\\"');
    expect(productionBuild).toContain(
      'importScripts(\\"${TRUST_KEY_CONFIG}\\",\\"engine-trust-install.js\\")',
    );
  });

  it('keeps the production private key outside the checkout and shreds it after deploy', () => {
    const build = readRoot('frontend/apps/web/scripts/build-prod.sh');
    const delivery = readRoot('dagger/src/index.ts');

    expect(build).toContain('PRODUCTION_KEYS_DIR');
    expect(build).toContain('bundle ./origin-prod "${KEYS_DIR}/private.key"');
    expect(build).toContain('--public-key "${KEYS_DIR}/public.key"');
    expect(build).toContain('cp "${KEYS_DIR}/public.key" "${PUBLIC_DIR}/public.key"');
    expect(delivery).toContain('.withMountedTemp(KEYS)');
    expect(delivery).toContain('export BUILD_COMMIT="$EXPECTED_SHA" PRODUCTION_KEYS_DIR="${KEYS}"');
    expect(delivery).not.toContain('mkdir -p keys-prod');
    expect(delivery).not.toContain('> keys-prod/private.key');
    expect(delivery).toContain('shred -f -n 3 -z --remove');
    expect(delivery).toContain('rm -rf "${KEYS}/"*');
    expect(delivery).toContain('.withoutSecretVariable("BUNDLE_PRIVATE_KEY_B64")');
  });

  it('records the complete PR 62 artifact and provenance behavior', () => {
    const unreleased = readSection(readRoot('CHANGELOG.md'), '## [Unreleased]');
    for (const claim of [
      'maha, antar, and pratyantar',
      'predictive cache identity',
      'interpretation provenance',
      'conservative life-event structuring',
      'semantic, geometric, and browser PDF gates',
    ]) expect(unreleased).toContain(claim);
  });

  it('dates the report baseline to v0.4.0 and all-table completion to PR 62', () => {
    const spec = readRoot('docs/specs/062-robust-rectifier-comprehensive-report.md');
    expect(spec).toContain(
      '**Status:** The v0.4.0 baseline is shipped; complete all-table report export is Unreleased in PR #62.',
    );
    expect(spec).not.toContain('**Status:** Shipped in v0.4.0');
  });

  it('uses the Vite 8 JSX config without deprecated transform keys', () => {
    const config = readRoot('frontend/apps/web/vitest.config.ts');
    expect(config).toContain('oxc:');
    expect(config).toContain('rolldownOptions:');
    expect(config).not.toContain("import react from '@vitejs/plugin-react'");
    expect(config).not.toContain('react()');
    expect(config).not.toContain('esbuild:');
    expect(config).not.toContain('esbuildOptions:');
  });

  it('publishes the categorized cleverness-debt ledger', () => {
    const path = 'docs/CLEVERNESS-DEBT.md';
    expect(existsSync(resolve(root, path))).toBe(true);
    const ledger = readRoot(path);
    for (const heading of [
      '## Remove now',
      '## Redesign only with a named consumer',
      '## Accepted boundary',
    ]) expect(ledger).toContain(heading);
    for (const boundary of [
      'Skyfield type edge',
      'PEP 562 lazy import',
      'Shadbala classical-argument shape',
      'JSON metadata',
      'Downstream raw Skyfield position mappings',
      'worker singletons',
      'lazy-load cache',
      'chat cache',
      'geocoder cache',
      'mutable store counters',
    ]) expect(ledger).toContain(boundary);
    for (const evidence of [
      'transits/positions.py',
      'transits/aspects.py',
      'transits/gochara.py',
      'Before adding another consumer of `get_planetary_positions()`',
    ]) expect(ledger).toContain(evidence);
  });

  it('records rigor stages 1-3 as shipped and Stage 4 as partial without overstating validity', () => {
    const rigor = readRoot('docs/rigor-upgrade-spec.md');
    for (const evidence of [
      '**Lifecycle:** PARTIAL',
      'Stages 1–3 shipped',
      'Stage 4 is PARTIAL',
      'assumptions panel and conservative web cusp proxy are shipped',
      'exact dual-lagna production wiring and PDF stability markers remain roadmap',
      'PR #56',
      'PR #58',
      'PR #57',
      'PR #59',
      'historical design and acceptance rationale',
      'not empirically validated life outcomes',
      'backend/tests/test_domain_strength_pct.py',
      'Exalted Jupiter in a kendra: net +2 / range −3..+3 → **83.33%**',
      'Debilitated Sun in a dusthana: net −2 / range −2..+2 → **0%**',
      'margin 0.42): **42%, consistent**',
      'Percentage and qualitative band are parallel explainable outputs',
      'Yoga grade remains `net ≥ 2` strong · `net ≤ −1` weak · otherwise moderate',
      'Domain band remains both signals strong → strong · both weak → weak · otherwise moderate',
      'Saturn-career 95% ∧ SAV 61% → **61%, strong**',
      'combust debilitated dusthana Mars',
      'non-combust debilitated dusthana Sun',
    ]) expect(rigor).toContain(evidence);
    for (const impossibleOrStaleClaim of [
      'Stages 1–4 shipped',
      'stages 1–4 complete',
      'Very strong — 92%',
      'net +4 of max +4',
      'Weak — 8%',
      'margin 0.42): **43%, consistent**',
      'margin-0.42 case → "43%, consistent"',
      '| %→band |',
      '≥75% strong · 40–75% moderate · <40% weak',
      '≥80% strong · 50–80% moderate · <50% weak',
      '**61%, moderate–strong**',
      'debil-combust-dusthana Sun',
    ]) expect(rigor).not.toContain(impossibleOrStaleClaim);
    for (const path of [
      'backend/tests/test_domain_strength_pct.py',
      'backend/tests/test_stability.py',
      'frontend/apps/web/src/components/features/report/__tests__/ReportAssumptions.test.tsx',
    ]) expect(existsSync(resolve(root, path))).toBe(true);

    const reportView = readRoot('frontend/apps/web/src/pages/ReportView.tsx');
    expect(reportView).toContain('reportStabilityMarkers(stabilityClaims, nearCusp)');
    expect(reportView).not.toContain('diffMarkers(');

    const rectificationPdfTypes = readRoot(
      'frontend/apps/web/src/components/report-pdf/types.ts',
    );
    expect(rectificationPdfTypes).toContain('aggregate calibrated event-fit confidence percentage');
    expect(rectificationPdfTypes).toContain('Per-event evidence');
    expect(rectificationPdfTypes).not.toContain('QUALITATIVE ONLY by contract');
    expect(rectificationPdfTypes).not.toContain('never a percentage, margin number, or fit score');

    const yogaFactors = readRoot('backend/src/almamesh/yogas/factors.py');
    expect(yogaFactors).toContain('calibrated structural percentages');
    expect(yogaFactors).toContain('not empirically validated life outcomes');
    expect(yogaFactors).not.toContain('real factors, no percentages');

    const rectificationPdf = readRoot(
      'frontend/apps/web/src/components/report-pdf/sections/ReportPdfRectification.tsx',
    );
    expect(rectificationPdf).toContain('aggregate calibrated confidence percentage');
    expect(rectificationPdf).toContain('not a probability that the time is correct');
    expect(rectificationPdf).not.toContain('carries NO percentage');
  });

  it('allows only the gated aggregate rectification percentage across shipped truth surfaces', () => {
    const rectificationTruthSurfaces = [
      'docs/specs/059-event-based-rectification.md',
      'docs/specs/060-conversational-rectification-elicitation.md',
      'frontend/apps/web/src/components/features/report/__tests__/ReportRectification.test.tsx',
      'frontend/apps/web/src/pages/__tests__/ReportView.test.tsx',
      'frontend/apps/web/src/components/report-pdf/__tests__/comprehensiveSections.test.ts',
    ].map(readRoot).join('\n');
    for (const staleAbsolute of [
      'never a single percentage',
      'Never a headline %',
      '"no headline %" all continue to hold',
      'evidence and a margin — never a percentage',
      'No headline confidence %, ever',
      'no headline % appears anywhere',
      'ANTI-SCAM HARD LINE: no percentage',
      'NEVER a number or percentage',
      'no margin, no percentage anywhere in the slice',
    ]) expect(rectificationTruthSurfaces).not.toContain(staleAbsolute);
    expect(rectificationTruthSurfaces).toContain('calibrated aggregate percentage');
    expect(rectificationTruthSurfaces).toContain('provenance and its supporting ledger');
  });

  it.each([
    ['docs/specs/054-karma-action-classification.md', 'ROADMAP'],
    ['docs/specs/057-karma-gamification-ui.md', 'ROADMAP'],
    ['docs/specs/058-dasha-modifier-config.md', 'ROADMAP'],
    ['docs/specs/059-event-based-rectification.md', 'SHIPPED'],
    ['docs/specs/059-event-based-rectification-plan.md', 'SHIPPED'],
    ['docs/specs/060-conversational-rectification-elicitation.md', 'SHIPPED'],
    ['docs/specs/061-backup-restore-your-data.md', 'SHIPPED'],
    ['docs/specs/062-robust-rectifier-comprehensive-report.md', 'SHIPPED'],
    ['docs/specs/063-ai-tiers-ondevice-optin.md', 'SUPERSEDED'],
    ['docs/specs/064-seo-prerender-public-routes.md', 'SHIPPED'],
    ['docs/specs/SPEC-COMPLETION-TRACKING.md', 'SUPERSEDED'],
    ['docs/rigor-upgrade-spec.md', 'PARTIAL'],
  ])('%s has an explicit lifecycle', (path, lifecycle) => {
    const [title, separator, banner] = readRoot(path).split('\n');
    expect(title).toMatch(/^# /);
    expect(separator).toBe('');
    expect(banner).toBe(`**Lifecycle:** ${lifecycle}`);
  });
});
