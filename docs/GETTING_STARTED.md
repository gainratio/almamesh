# Getting started for developers

This page takes you from a fresh copy of the code to a running app, a full check that passes, and a
first change. If you only want to see the app run, the [quickstart](QUICKSTART.md) is shorter.

The short version: install uv, Bun and Node 22, clone the repository, run `uv sync --extra dev` in `backend/`
and `bun install` in `frontend/`, then run `make gate`. CI runs the same check.

Times on this page are from an Apple Silicon Mac.

## 1. What you need

| Tool | Version | How to get it |
|------|---------|---------------|
| [uv](https://docs.astral.sh/uv/) | any recent one (CI uses 0.12.1) | `curl -LsSf https://astral.sh/uv/install.sh \| sh` |
| Python | 3.13 or newer | uv downloads it if you don't have it |
| [Bun](https://bun.sh/) | 1.3.5, set in `frontend/.bun-version` | `curl -fsSL https://bun.sh/install \| bash -s bun-v1.3.5` |
| [Node](https://nodejs.org/) | 22 | builds the app, and runs the web tests, the linter and the scripts in `frontend/apps/web/scripts/` |
| poppler | any | only for the PDF tests: `brew install poppler` or `sudo apt-get install -y poppler-utils` |
| Playwright browsers | set by the lockfile | only for the browser tests: `cd frontend/apps/web && bunx playwright install chromium webkit` |
| [Dagger](https://dagger.io/) | 0.21.8, set in `dagger.json` | only to run [everything CI runs](#3-the-full-check) yourself. Needs Docker |

You don't need a token, a private package or a second repository. Everything comes from public
sources, in the versions the lockfiles name.

Things that go wrong:

- **Run `uv sync --extra dev` in `backend/` first.** `make gate` does not install the developer
  tools. Without them it stops with `ruff: command not found`, or, if you have some of them
  elsewhere, with `Library stubs not installed for "yaml"`.
- **Run `bun install` in `frontend/` first.** The check doesn't do that either.
- **One backend test file on its own fails on coverage.** `pytest` always asks for 90% coverage, and
  one file can't reach it. Add `--no-cov`.
- **`vite dev` has no offline mode or network rules.** It makes charts and is fine for changing a page.
  To see what people get, use a production build: `bun run build && bun run preview`, or `make demo`.
- **Port 4173 is taken.** Vite picks the next free port and says so. Read the `Local:` line.
- **"Found another Vite preview process for this project".** One copy of the code can only serve one
  preview at a time. Stop the first one with Ctrl+C.
- **Use Node 22 if you can.** On Node 26 the tests pass, but Vitest sometimes reports
  `requestAnimationFrame is not defined` after a test has finished, and then the check fails. Run it
  again.

## 2. Get it and run it

```bash
git clone https://github.com/gainratio/almamesh.git && cd almamesh
(cd backend && uv sync --extra dev)
(cd frontend && bun install)
make demo
```

`make demo` takes about 2 minutes the first time. It downloads the Python runtime and a small language
model, signs a test copy of the chart program, and builds the app. It works when you see
`➜  Local:   http://localhost:4173/` and your browser opens the AlmaMesh home page. Click **Make my
free chart**, enter a name, a birth date, a city and a time, and a chart appears. Stop the server with
Ctrl+C.

`make demo-fresh` does the same, but signs a new test copy first. To do the steps one by one:

```bash
cd frontend && bun install
cd apps/web && ./scripts/setup-dev-assets.sh   # one time: everything the chart program needs
bun run build && bun run preview
```

To run only the chart program, without a browser:

```bash
cd backend
uv run almamesh-chart "1990-01-15T12:00:00+00:00" 40.7128 -74.0060
```

It prints a chart as JSON that starts with `"ayanamsa_value": 23.7174`.

## 3. The full check

```bash
make gate
```

It takes about 6 minutes the first time and 2 to 3 after that. For the backend it runs `ruff`, the
format check, `mypy`, `xenon` (which refuses code that is too complicated) and `pytest` with at least
90% coverage. For the frontend it runs the type check, the linter, `knip` (which finds unused files),
the unit tests and the production build. CI runs the same commands.

CI also opens the app in Chromium and WebKit, goes through setup, works offline, compares the
browser's charts with Python's, deletes data, and reads the PDF. GitHub does all of that for every pull
request. To do it on your own computer you need Docker and Dagger:

```bash
dagger call ci --commit-sha="$(git rev-parse HEAD)" --repository=gainratio/almamesh
```

The commit has to be on GitHub already, in this repository or in an open pull request. Use a fresh
clone: the check refuses a folder with the test keys that `make demo` makes. The first run is slow.

In a linked `git worktree`, run this first. Dagger can't ask Git which docs are public there, so the
command writes the list down:

```bash
python3 scripts/public_docs_manifest.py --repo-root . --output .almamesh-public-docs.json
```

## 4. Where the code is

| Path | What it is |
|------|------------|
| `backend/src/almamesh/calculations.py` | Planet positions and the chart (Skyfield and the DE421 table) |
| `backend/src/almamesh/dasha/`, `yogas/`, `transits/`, `strength/`, `vargas/` | Periods, yogas, where the planets are now, strength, divisional charts |
| `backend/src/almamesh/mesh/`, `rectification/` | Comparing two people, and the birth-time check |
| `backend/src/almamesh/edge/` | The part the browser calls, and the commands `almamesh-chart` and `almamesh-bundle` |
| `backend/tests/` | The Python tests, with saved results to compare against |
| `frontend/apps/web/` | The app (React and Vite) |
| `frontend/apps/web/src/locales/{en,es,pt,hi}/` | The text on the screens, in four languages |
| `frontend/packages/browser/` | Downloads and checks the chart program, and runs it in the browser |
| `frontend/packages/store/` | Saved data, and the code that reshapes the program's output for the screen |
| `frontend/packages/llm/` | The optional AI reading and chat |
| `frontend/packages/memory/` | The search through old chats |
| `frontend/packages/shared-types/`, `constants/` | The types the screens use, and the colours and fonts |
| `dagger/src/index.ts` | What CI runs. `.github/workflows/dagger.yml` only starts it |
| `examples/` | A script that prints a chart, and the files for repeating [the test against real events](eval/README.md) |

[How AlmaMesh works](ARCHITECTURE.md) explains how these fit together.
[frontend/README.md](../frontend/README.md) lists every frontend command.

## 5. Make a first change

Add a line of text to the Settings screen:

1. Add a key, for example `demoNewKey`, to `frontend/apps/web/src/locales/en/settings.json`.
2. Run the test that compares the languages. It fails, because the other three don't have the key:

   ```bash
   cd frontend/apps/web
   bunx vitest run src/locales/settings.parity.test.ts
   ```

   ```text
   -   "demoNewKey",
         Tests  3 failed | 1 passed (4)
   ```
3. Add the key to `es/`, `pt/` and `hi/settings.json` and run the test again. It passes.
4. Show the text. In `frontend/apps/web/src/pages/settings/PreferencesSettings.tsx`, add
   `<p>{t('demoNewKey')}</p>` under the line with `t('preferences.description')`.
5. Run `make gate`, then `make demo`. Your text is under Settings, Preferences.

For a change to the chart program, write a failing test in `backend/tests/` first, and run only that
file:

```bash
cd backend
uv run pytest tests/test_navamsa.py -q --no-cov     # 13 passed
```

Two rules matter most:

- Astrology is worked out in Python only. TypeScript reshapes the result and never works out its own.
- The same input gives the same chart in Python and in the browser.

## 6. Open a pull request

- Name your branch after the kind of change: `feat/…`, `fix/…`, `docs/…` or `ci/…`.
- Put the tests in the same pull request as the code. A bug fix starts with a test that fails.
- CI has to be green before we merge.
- Say how you checked the change in the running app, if a person can see it.
- A new request to another site needs a good reason. Every one of them is in
  [this table](ARCHITECTURE.md#what-goes-over-the-internet).

[CONTRIBUTING.md](../CONTRIBUTING.md) has all the rules.

## Settings

You don't have to set anything to make a chart.

**When you build the app**, these are read from the environment or from a `.env` file.
[`frontend/apps/web/.env.example`](../frontend/apps/web/.env.example) explains them. Everything that
starts with `VITE_` ends up in the JavaScript that people download, so never put a real API key in a
build you publish.

| Name | What it does |
|---|---|
| `VITE_BUNDLE_BASE_URL` | Where the browser gets the chart program. Normally `/bundle` on the same site |
| `VITE_TURNSTILE_SITE_KEY` | Turns on the robot check in the feedback box |
| `VITE_LLM_API_BASE`, `VITE_LLM_MODEL`, `VITE_LLM_API_KEY`, `VITE_LLM_PRIVACY_MODE` | Fill in the AI settings ahead of time |
| `VITE_DRIVE_BACKUP=1` | Allows the Google Drive backup. It also needs a Google client ID in the code, and there is none yet, so almamesh.com does not show it |
| `VITE_EXIT_GATE_HOOKS=1` | For test builds only. Never publish a build made with it |

**When you download the chart program's files** (`setup-dev-assets.sh`): `PYODIDE_VERSION` picks a
version, `PYODIDE_DIST` uses a folder you already have instead of downloading, and
`DEV_BUNDLE_SEQUENCE` sets the version number of the test copy.

**The Python side** reads `EPHEMERIS_FILE` (`de421.bsp` unless you change it) from `backend/.env`.

## Sign the chart program yourself

The browser only runs a chart program that is signed with a key it knows.
`setup-dev-assets.sh` makes a test key and signs a copy for you. By hand it is:

```bash
cd backend
uv build --wheel                       # packs the Python program
uv run almamesh-bundle keygen ./keys   # after `make demo`, skip this line: you have a key
uv run almamesh-bundle bundle ./origin ./keys/private.key --version v1 \
  --sequence "$(date +%s)" --offline --skyfield-data .
```

`./origin` is then a folder of about 17 MB that any web server can serve. `public.key` belongs next to
it. The sequence has to grow with every new copy, because a browser refuses one with a lower number
than the last it got.

Your test key never matches `https://almamesh.com/public.key`. The real key is in the CI secrets and
was never in the repository. `private.key` files are ignored by Git. To check what almamesh.com
serves, [use the key from almamesh.com](../SECURITY.md#check-a-release-yourself).

## Version numbers

The tag, for example v0.4.0, is the version of the app. The packages in `backend/` and `frontend/`
have version numbers of their own, which don't have to match it.

## Get help

- A bug or an idea: [open an issue](https://github.com/gainratio/almamesh/issues).
- A quick word about a screen: the feedback box in the app. It sends
  [these things](ARCHITECTURE.md#what-goes-over-the-internet).
- A security problem: write to us privately, as [SECURITY.md](../SECURITY.md) explains.
