# AlmaMesh docs

This page lists what AlmaMesh can do, and which document answers which question. If you only want to
see your chart, open [almamesh.com](https://almamesh.com). You need none of this.

## Where to start

| If you want to | Read |
|---|---|
| run your own copy, or print a chart in the terminal | [Quickstart](QUICKSTART.md) |
| change the code | [Getting started for developers](GETTING_STARTED.md), then [how to contribute](../CONTRIBUTING.md) |
| understand how it works | [How AlmaMesh works](ARCHITECTURE.md) |
| know what goes over the internet | [Every request the app makes](ARCHITECTURE.md#what-goes-over-the-internet) |
| know whether the timing comes true | [The test we ran](eval/README.md). It did no better than chance |
| report a security problem | [Security](../SECURITY.md) |
| see it before you try it | [A 16-second video](https://open-source.gainratio.com/almamesh/) |

## What AlmaMesh can do

**Your chart**

- Your kundli in the North Indian or South Indian style, with the degree, nakshatra (birth star) and
  pada (quarter of a nakshatra) of every planet.
- You can type the birthplace by an old name, or in Hindi, Spanish or Portuguese. Bombay and मुंबई both
  find Mumbai.
- The 16 divisional charts, D1 to D60, each drawn as a kundli.
- A 3D picture of your planets, with your dashas around it.
- Yogas (named planet combinations), and ashtakavarga, a traditional measure of a planet's strength.
- Lahiri is the ayanamsa (the starting point of the star zodiac) unless you choose True Chitra, KP,
  Raman or Fagan-Bradley under Settings, Preferences. Each house is one whole sign. Rahu and Ketu use
  the mean node.

**Timing**

- Your dasha (planetary period): every mahadasha and antardasha with its dates, and the
  pratyantardashas inside the antardasha that is running now.
- Gochar, where the planets are now against your birth chart, and Sade Sati, Saturn's years around
  your Moon sign.
- A chart for each solar year (varshaphala).
- Eight areas of life, such as work and family, each on its own page with its dates.
- Time travel: pick a day, a month or a year and see the dasha and the planets for it.

**People**

- Several people on one device. There are no passwords.
- Comparing two people. For a spouse or partner you get guna milan (the 36-point match) and Mangal
  dosha. For a parent, child, brother or sister, friend or business partner it starts with Graha
  Maitri, the friendship between the two Moon signs.
- A birth time you are not sure of. Enter dates you remember, and AlmaMesh shows which birth times
  fit them best.

**Keeping and moving your charts**

- A PDF report, made without AI. Export the same chart twice and the two files are identical.
- A second PDF, made for ChatGPT, Claude or another AI assistant: upload it there and ask about your
  chart. Your name and birth details are left out unless you tick a box.
- One `.almamesh` file with everything in it, locked with a password of at least 12 characters. Open
  it in another browser or on another device.
- Install it like an app. After the first chart it works without internet.
- English, Hindi, Spanish and Portuguese.

**AI, only if you turn it on**

- A written reading, in everyday words or in an astrologer's, and a chat about your chart. It uses
  your own OpenRouter account, or a model that runs on your own computer.

**For developers**

- `almamesh-chart` prints a chart as JSON in the terminal. `almamesh-bundle` packs and signs the
  files the browser downloads.

### What it does not do yet

- We check in a real browser that charts, timing and Moon positions come out exactly as they do in
  Python. Comparing two people and the birth-time check are tested in Python only.
- `almamesh-chart` always uses today's date for the "current period" fields. You can't give it
  another one.
- If your rising sign is close to the edge of a sign, the app says so. It doesn't yet work out both
  charts side by side.
- An AI model on another computer in your network can't be used. The browser lets AlmaMesh talk to
  OpenRouter and to your own computer only.
- Backup to Google Drive is built, but it is switched off on almamesh.com.

## Every document

**How it works**

- [ARCHITECTURE.md](ARCHITECTURE.md): where your chart is worked out, what is sent, how we check the
  numbers, and how the parts fit together.
- [architecture/](architecture/index.html): the same as an interactive map. Download this file, then
  open it in your browser. It is made from
  [runtime.architecture.json](architecture/runtime.architecture.json).
- [tech-stack.md](tech-stack.md): the libraries and tools, and why each one.
- [edgeproc-browser.md](edgeproc-browser.md): the library that downloads and checks the chart
  program, and how it is upgraded.
- [eval/](eval/README.md): the test of the timing against real events in people's lives, and how to
  repeat it.

**Working on the code**

- [QUICKSTART.md](QUICKSTART.md): from a fresh copy to a chart on your own computer.
- [GETTING_STARTED.md](GETTING_STARTED.md): tools, known traps, settings, the full check, a map of
  the code and a first change.
- [../CONTRIBUTING.md](../CONTRIBUTING.md): the rules, and what a pull request needs.
- [code-guidelines.md](code-guidelines.md): how we write code here.
- [dependency-policy.md](dependency-policy.md): which libraries we hold back on purpose, and why.
- [CLEVERNESS-DEBT.md](CLEVERNESS-DEBT.md): unusual solutions we kept, removed or plan to revisit.
- [../frontend/README.md](../frontend/README.md): the frontend packages and every command.

**Running the site**

- [deploy/almamesh-com.md](deploy/almamesh-com.md): how almamesh.com is published on Cloudflare
  Pages.
- [deploy/GO-LIVE-almamesh-com.md](deploy/GO-LIVE-almamesh-com.md): the checklist that switched on
  automatic publishing.
- [feedback-setup.md](feedback-setup.md): how the feedback box is set up.
- [../SECURITY.md](../SECURITY.md): what is protected, what is not, and how to report a problem.

**What changed, and plans**

- [../CHANGELOG.md](../CHANGELOG.md): every change, release by release.
- [releases/](releases/v0.4.0.md): release notes for [v0.4.0](releases/v0.4.0.md) and
  [v0.3.0](releases/v0.3.0.md), and the test records behind them.
- [rigor-upgrade-spec.md](rigor-upgrade-spec.md): the plan for readings that show their reasons. Part
  of it is built.
- [specs/](specs/): plans for single features, finished and unfinished. Some are history.
- [design/](design/): the first design of the home page (history).
- [superpowers/](superpowers/): design notes and step-by-step plans for larger changes (history).
- [../backend/docs/predictive-engine-plan.md](../backend/docs/predictive-engine-plan.md): the design
  of the timing part of the chart program.

**House rules and licenses**

- [../CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md): how we expect people to treat each other.
- [../THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md): licenses of the work of others that
  AlmaMesh includes.

AlmaMesh once had a server, accounts and an API. They were removed in v0.2.0, and so were their
documents. You can still find them in the git history.
