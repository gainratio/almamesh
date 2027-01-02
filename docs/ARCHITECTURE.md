# How AlmaMesh works

This page explains where your chart is worked out, what goes over the internet, and how we check the
numbers. From [Technical details](#technical-details) on, it is for people who want to change the
code.

## In short

The part that works out a chart is a Python program. The first time you make a chart, your browser
downloads that program, checks that it is the one we signed, and runs it on your own device. What you
type goes from the form straight to the program, and the finished chart is saved in your browser.
There is no AlmaMesh server that gets your birth details or your charts.

```mermaid
flowchart LR
    A["You enter a birth date, time and place"] --> B["The chart program, running in your own browser"]
    B --> C["Your chart, saved in this browser"]
    D["The chart program, downloaded once from almamesh.com"] -.->|"checked before it runs"| B
    A -.->|"only the place name"| E["Open-Meteo place search"]

    classDef blue fill:#e8f4f8,stroke:#7aa7b8,color:#171717
    classDef green fill:#e8f8e8,stroke:#7ab87a,color:#171717
    classDef orange fill:#f8f0e8,stroke:#b8987a,color:#171717
    classDef purple fill:#f0e8f8,stroke:#9a7ab8,color:#171717
    class A blue
    class B,C green
    class D orange
    class E purple
```

There is also an [interactive map](architecture/index.html) of all the parts. Download this file, then
open it in your browser.

## What goes over the internet

Working out a chart sends nothing. This table lists every request the app makes.

| When | Where it goes | What is sent | What is not sent |
|---|---|---|---|
| You open the site, or it updates | `almamesh.com` | Ordinary requests for the app's own files, the chart program and the small model that searches your chats | Names, birth details, charts, life events |
| You search for a birthplace while online | Open-Meteo, a free place search | The place name you type and the language of the page. Like any website, it also sees your IP address. Without internet, AlmaMesh uses its own list of cities. Old and foreign names, such as Bombay or मुंबई, are looked up on your device | Name, birth date, birth time, chart |
| You ask the AI for a reading, or chat with it | The AI service you choose: OpenRouter, or a model on your own computer | The planet positions, and the dates your periods begin and end, some of them to the day. Chat also sends the conversation so far, your saved reading, notes the app kept, earlier messages it looks up, today's date, your time zone, the name and time zone of the city you live in or ask about, and a short note if your birth time was corrected | Your name, the birth date and time you typed, coordinates. The planet positions and dates can still give away your birth date and rough birth time |
| You ask the AI about two people | The same AI service | How the two charts compare, with roles such as "partner" instead of names | Names, birth dates and times |
| You ask the AI to sort your life story into dates | The same AI service | The story exactly as you wrote it, after the app has told you so | Birth details, chart |
| You tell the AI about events in your life, to narrow down a birth time | The same AI service | Every message exactly as you wrote it, and the date and kind of each event you entered | Birth details, chart |
| You save your AI settings, or look at your credit or the list of models | OpenRouter, or the model on your own computer | Your API key and a one-line test message. The list of models needs no key | Charts, birth details, chats, life events |
| You open the feedback box, if the robot check is set up | Cloudflare Turnstile, which checks that you are not a robot | What a browser normally sends, and a check token | Charts, birth details |
| You send feedback | `almamesh.com/api/feedback` | Thumbs up or down, your message as written, the page you were on, the app version and the check token. We add the time. We store no name and no IP address | Charts and birth details, unless you write them in the message |
| You back up to Google Drive. **This is built, but switched off on almamesh.com** | Your own Google Drive | The backup file, locked with your password, and a file name with the time, your browser, your system and a random device code | Readable data, your password, names, birth details |

**A PDF you download stays on your device.** AlmaMesh sends neither the report nor the file for an AI
assistant anywhere. If you upload one to ChatGPT, Claude or another assistant yourself, the company
behind it sees everything in the file. Your name, birth date, time and place are in the file for an AI
assistant only if you tick a box. Even without them, anyone who knows astrology can work out from the
planets when and where you were born.

**Your browser enforces this list.** The site tells your browser which addresses the app may talk to:
the site itself, OpenRouter, Open-Meteo, Cloudflare's robot check, two Google addresses for the Drive
backup, and your own computer. The browser blocks requests, pictures and forms to any other address.
(The rules are in [`frontend/apps/web/public/_headers`](../frontend/apps/web/public/_headers), under
`Content-Security-Policy`.) They have two gaps. They can't stop a page from opening another website, in
a new window or in its own place. AlmaMesh does that only when you click a link. And they can't stop
direct connections to another computer (WebRTC), which AlmaMesh never uses. The rules also mean that
you can't use an AI model on another computer in your network.

If you set the AI to "local only" and the address is not on your own computer, nothing is sent. The
browser log carries fixed codes only. It never contains your questions, your life story, a city, a
chart or a name.

## How we check the calculations

**Against another program.** For eight made-up births between 1972 and 2010 we compare every planet
and the rising sign with [astropy](https://www.astropy.org/), a separate astronomy library. The
largest difference for a planet is 0.046 arcseconds (a degree is 3,600 arcseconds). The rising sign
differs by up to 26 arcseconds. Both programs read the same NASA table of planet positions (DE421),
so this checks our arithmetic and not the table. One position of the Sun was also compared once, by
hand, with NASA's own service, JPL Horizons.

Births before 1972 are less exact, because the program applies clock rules that only began in 1972.
It is as if the clock were wrong by 13 seconds for a birth in 1950, and by 45 seconds for one in 1900.
That moves the Moon by less than 0.01 degrees. It moves the rising sign by about 0.06 degrees in 1950
and 0.2 degrees in 1900.

The tests fail when a planet is off by more than 18 arcseconds, the rising sign by more than 180, or
a present-day planet position by more than 1. They also fail when any nakshatra or pada is
different. The values to compare with are in the repository, so you can run this without internet:

```bash
cd backend && uv sync --extra dev
uv run pytest tests/validation/test_ground_truth.py tests/test_transit_reference.py -q --no-cov
```

You should see `37 passed`. (`--no-cov` switches off a rule that is meant for the whole test suite.)

**The browser against Python.** The program in your browser has to give the same chart as the same
program in ordinary Python. On every pull request we start the real app in Chromium, work out seven
charts, three sets of periods and transits, and three Moon positions, and compare them with the
Python results. Every number has to match to six decimals. We also work out one chart for another
date, which has to come out different. That proves the comparison can fail. To run it yourself:

```bash
cd frontend && bun install && bash apps/web/scripts/setup-dev-assets.sh && cd apps/web
bunx playwright install chromium                       # one time
VITE_API_URL= VITE_EXIT_GATE_HOOKS=1 ./node_modules/.bin/vite build --outDir dist-verify
VITE_API_URL= ./node_modules/.bin/vite preview --outDir dist-verify --port 4199 --strictPort &
node scripts/verify-browser-parity.mjs http://localhost:4199 \
  --reference-date=2025-01-01T00:00:00+00:00
```

Comparing two people and the birth-time check are tested in Python only.

**The same birth, the same chart.** A chart depends on four things: the moment of birth, the
latitude, the longitude, and the moment the chart was made. The last one decides which period is the
"current" one, and the app saves it with the chart. The chart program never looks at the clock. The
same four things always give the same chart. The terminal command is the exception. It has no option
for the moment the chart was made, so its "current period" fields use today.

**The same chart, the same PDF.** The report is available without AI. Export the same chart twice
and the two files are byte-for-byte identical. `frontend/apps/web/e2e/report-pdf.e2e.spec.ts` checks
that.

**What this does not prove.** Correct planet positions say nothing about whether astrology predicts
anything. We tested that separately, and [it did no better than chance](eval/README.md). The
strength percentages follow traditional rules and are not chances that something will happen. The
birth-time check tells you which time fits your dates best, not how likely that time is to be right.

## Technical details

### Where things are

| Path | What it is |
|---|---|
| `backend/src/almamesh/` | The chart program (Python, Skyfield and the DE421 table): `calculations.py`, `dasha/`, `yogas/`, `transits/`, `strength/`, `vargas/`, `mesh/` (two charts), `rectification/` (the birth-time check) |
| `backend/src/almamesh/edge/` | The part the browser calls (`chart_runtime.py`), and the two commands `almamesh-chart` and `almamesh-bundle` |
| `frontend/apps/web` | The app: React, Vite and Tailwind |
| `frontend/packages/browser` | Downloads and checks the chart program, and runs it in a Web Worker |
| `frontend/packages/store` | Saved data, and the code that reshapes the program's output for the screen |
| `frontend/packages/llm` | The optional AI reading and chat |
| `frontend/packages/memory` | The search through your old chats |
| `frontend/packages/shared-types` | The types the screens use |
| `frontend/packages/constants` | Colours, fonts and other design values |
| `dagger/src/index.ts` | The checks and the publishing to Cloudflare Pages. The GitHub workflows only start it |
| `docs/specs/` | Plans for single features |

Two libraries come from outside this repository. [`edge-proc`](https://pypi.org/project/edge-proc/)
signs the download (`>=0.5.0` in `backend/pyproject.toml`: 0.3.0 was the first version that refuses
an older download put in place of a newer one, and 0.5.0 adds the signed `key_id` and `expires_at`
fields that `release_guard` checks the way a device would).
[`@gainratio/browser`](https://www.npmjs.com/package/@gainratio/browser) checks and stores it in the
browser. [edgeproc-browser.md](edgeproc-browser.md) has more. The full list of packages, rules and
checks is in [CLAUDE.md](../CLAUDE.md).

### From our build to your browser

```mermaid
flowchart LR
  subgraph publisher["Build time (publisher / CI)"]
    wheel["almamesh wheel<br/>(unchanged Python engine)"]
    assets["de421.bsp + skyfield,<br/>jplephem and sgp4 wheels"]
    cli["almamesh-bundle CLI<br/>ed25519-sign, content-address"]
    wheel --> cli
    assets --> cli
  end

  subgraph cdn["Static hosting (Cloudflare Pages)"]
    bundle["Signed bundle<br/>(manifest + chunks)"]
    key["/public.key<br/>(pinned verify key)"]
    python["/pyodide<br/>(Python for the browser,<br/>not signed)"]
  end

  subgraph browser["Your own browser"]
    sync["@almamesh/browser<br/>checks ed25519 + sha256,<br/>refuses on a mismatch"]
    opfs[("OPFS SQLite Cache<br/>SqliteCacheStore (cacheFallback: 'none')")]
    subgraph worker["Pyodide Web Worker"]
      pyodide["Pyodide (Python-in-WASM)<br/>boots unchanged wheel"]
      engine["almamesh engine<br/>same result as CPython"]
      pyodide --> engine
    end
    ui["React PWA<br/>charts, dasha, mesh, report"]
    state[("OPFS SQLite State<br/>almamesh-user-state")]

    sync -->|store verified chunks| opfs
    opfs -->|load wheels + ephemeris| pyodide
    engine -->|SiderealChart JSON| ui
    ui <-->|CAS transactions| state
  end

  cli -->|publish| bundle
  bundle -->|one-way delivery| sync
  key -->|pin| sync
  python -->|not checked| pyodide
```

1. **Build.** `almamesh-bundle` packs the Python program, the DE421 table and the packages Skyfield,
   jplephem and sgp4 into a bundle, and signs it with an ed25519 key. The private key never enters the
   repository, and CI searches every change for secrets.
2. **Delivery.** The bundle is a set of plain files on Cloudflare Pages. Nothing flows back. The key
   to check it with comes from the same address, as `/public.key`. The service worker keeps a copy of
   the key for offline starts, and an online visit fetches it again, so a new key and a bundle signed
   with it can arrive together.
3. **In your browser.** `@almamesh/browser` checks the signature and every file in the bundle, and
   refuses the bundle if anything is off. It saves the checked files in a private SQLite database
   (`edgeproc-browser-chunks`) in the browser's own file system (OPFS). Then it starts the unchanged
   Python program under Pyodide, which is Python compiled to WebAssembly, in a Web Worker. Pyodide and
   its own packages, such as NumPy, are not in the bundle. They are ordinary files under `/pyodide` on
   the same site, and no signature covers them.
4. **On the screen.** React reshapes `SiderealChart` into `ChartData` and draws it. TypeScript never
   does astrology.

The same database holds the manifests, the pointer to the active version, and the highest version
number seen so far, so that an older bundle can't replace a newer one. Older IndexedDB copies are
moved over once, and nothing is written to IndexedDB after that. Reads and downloads take turns under
Web Locks, so cleaning up can't pull a file away from a running chart. If the storage quota runs out,
the app can't open until there is space. What you saved stays. By default the app refuses to run from a
temporary cache (`cacheFallback: 'none'`). The exception is a browser that refuses OPFS but allows
site storage: see [Your saved data](#your-saved-data).

### Your saved data

Profiles, charts, life events, period results, chats, readings, preferences and the optional AI key
live in one SQLite database, `almamesh-user-state`, in the browser's own file system. There is no
second copy in localStorage or IndexedDB. The database is not encrypted, so anyone who can open your
browser profile can read it.

**Writing.** `@almamesh/store` keeps each Zustand store as one versioned row. Those rows and the
record of deletions are saved together in compare-and-swap transactions. A generation number stops an
old tab from writing over a restore or a deletion. Two tabs on the same generation merge their
changes: separate records and list items survive, a deletion always wins, and only a real conflict on
one field goes to the tab that writes last. Readings about two people are merged pair by pair, so a
reading you paid for in one tab is not lost in another.

**Moving older data.** On the first start that needs it, old idb-keyval records and localStorage
preferences are copied, checked, and only then deleted. A crash in between leaves a spare copy, and
the move starts again.

**A saved reading that can't be read** is set aside in a quarantine table inside that same SQLite file
for up to 30 days. It is never in a backup or a restore. Deleting a profile removes the set-aside
rows of that profile. A row that matches no profile stays until "start fresh", "Reset & reload",
clearing site data, or the 30-day expiry. The app shows a notice when it starts. Rows are filed as
`<profile>/<sha256>` in the `quarantine` namespace. The `almamesh-interpretations.quarantine` key an
older version kept in localStorage is copied in one batch, checked, and only then removed. If stored
data can't be loaded, the start-up step ends as `failed` and the page still opens.

**Backup.** Settings exports one `.almamesh` file with the time in its name. It is a standard age v1
file (scrypt, work factor 17, 128 MiB) that locks the exact SQLite database with your password of at
least 12 characters, so `age -d` opens it too. The age code comes from `@gainratio/browser/seal`, is
imported in one place (`packages/store/src/passphraseSeal.ts`) and runs in a Worker. The AI settings
and the API key are in the database, so they travel too. Importing checks the file in a separate
in-memory database first, and then replaces everything in one step. Older backups still open: raw
SQLite, `.almamesh` v3 and v2, and JSON. Test files written by the old code guard that. The password
protects the file only. After the import the browser holds ordinary SQLite, so later starts don't ask
for it. The chat search index, its model and the chart program are not in the file. They are rebuilt
or downloaded again. This is how a chart gets from Chrome on a computer to Safari on an iPhone.

**When a browser refuses storage.** AlmaMesh keeps data in SQLite on OPFS. When a browser refuses
OPFS but allows site storage (Safari Private Browsing, older iOS, some WebViews), the same SQLite
database runs in memory for that tab, the engine's bundle cache does too, and a notice says plainly
that nothing is kept after the tab closes or reloads, with a link to export a backup. It never falls
back to IndexedDB or localStorage.

When the browser blocks site storage entirely (Safari "Block all cookies") or the OPFS probe never
answers, the public pages still open: the home page, the calculator pages and the legal pages need no
storage. Any page that needs a chart shows a storage block screen instead, with the steps for that
browser, an "Allow storage" button (`navigator.storage.persist()`) and "Check again". That probes
OPFS once more. If OPFS still refuses, it loads the page again, because Chromium applies a changed
setting only to a newly loaded page. The address then carries the chosen language (`?lang=`), since
nothing else can keep it.

When storage is allowed but the saved database can't be opened, the public pages open too, and the
home page says so and offers "Refresh Page". In both cases the home page can't know who has a chart,
so it greets everyone as new and tells people who saved a chart here before why AlmaMesh can't open
it. `/onboarding` opens the saved chart of anyone who has one, never the setup form.

### The search through your old chats

The optional chat can look up what you talked about before. All of it happens on your own device, in
two ways.

**By words, on every device.** SQLite keeps an index of the words in your last 2,000 messages (the
first 4,000 characters of each) in a second database, `almamesh-derived`. The index holds words and
ids, never the messages themselves.

**By meaning, on devices with enough memory.** `@almamesh/memory` cuts messages into pieces, and a
small language model (MiniLM, served from our own site, in its own Worker) turns each piece into 384
numbers. A second Worker, `@gainratio/browser/vector/sqlite`, keeps them in SQLite and finds the
closest pieces by exact cosine distance, for the right person and conversation. The search box merges
both lists, and the titles of your conversations, by rank. This needs a browser that reports at least
8 GB of memory, and more than two processor cores. iPhones, iPads, and browsers that report less or
nothing search by words only and never download the model.

The chats in the main database are what counts. Both indexes can be rebuilt from them after a restore.
Ids carry the generation number, and deletions are checked against the record of deletions, so a late
write can't bring back something you deleted. Each index forgets a person, a conversation or
everything in one SQLite transaction.

The search by meaning needs OPFS. If the browser doesn't have it, or offers it and then refuses, that
search is switched off, with no slower substitute in JavaScript or in IndexedDB.
The COOP and COEP headers make the page cross-origin isolated, which the SQLite Worker needs
(`SharedArrayBuffer` and `Atomics.waitAsync`). CI checks that in Chromium and WebKit, including an
offline reload. It also checks writing, searching, closing and reopening with real SQLite in Chromium,
and a clean refusal in WebKit, whose test version has no working OPFS.

### Rules that must not break

- **The same four inputs give the same chart**, in Python and in the browser: `datetimeUtc`,
  `latitude`, `longitude` and `referenceDate`. `BirthInput.referenceDate` is required, and the Worker
  raises an error instead of using the clock (`chartWorker.ts`, `_almamesh_generate_chart`). The app
  sets it once per chart in `packages/store/src/chartReferenceInstant.ts` and saves it as
  `calculation_timestamp`, so the date printed on a chart is the one that reproduces it.
  `backend/tests/test_chart_worker_glue.py` guards this by running the code that ships, taken from
  the TypeScript file, against the saved Python results.
- **Working out a chart sends nothing.** Anything that does go out is in
  [the table above](#what-goes-over-the-internet), and a new request has to be added there and to
  the browser's list.
- **Saved data has to stay readable.** File formats, cache names and the key that checks the download
  are used by real people's browsers. Don't change them casually.
