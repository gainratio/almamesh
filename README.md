# AlmaMesh

A free web app that makes your Vedic birth chart (kundli), the kind used in Indian astrology. No sign-up.

[![CI](https://github.com/gainratio/almamesh/actions/workflows/dagger.yml/badge.svg)](https://github.com/gainratio/almamesh/actions/workflows/dagger.yml)
[![Version](https://img.shields.io/github/v/tag/gainratio/almamesh?label=version)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/github/license/gainratio/almamesh)](LICENSE)

**[Open AlmaMesh](https://almamesh.com)** · [How it works](docs/ARCHITECTURE.md) · [All the docs](docs/README.md)

A birth chart is a map of the sky at the moment and place you were born. Your nakshatra (birth star) is
the part of the sky the Moon was in, one of 27. A dasha is a stretch of years that belongs to one
planet.

To show you these, many websites want your phone number first, and keep your birth details. AlmaMesh
works them out in your own browser.

![The example chart on the home page, for a made-up person: the rising sign, Moon sign and birth star, the kundli, and the period that is running now](docs/assets/example-chart.png)

## Try it

Open **[almamesh.com](https://almamesh.com)** and click **Make my free chart**. It works in Chrome, Edge,
Firefox and Safari. The first time, your browser downloads about 36 MB. That takes about a minute, or
three on a weak phone line. After that a new chart takes seconds and works without internet.

If you write code and want your own copy, install [uv](https://docs.astral.sh/uv/),
[Bun](https://bun.sh/) and [Node 22](https://nodejs.org/), then run:

```bash
git clone https://github.com/gainratio/almamesh.git && cd almamesh && make demo
```

The first run takes a few minutes. Then your browser opens http://localhost:4173. The
[quickstart](docs/QUICKSTART.md) has more.

## What you can do with it

- See your kundli in the North or South Indian style, with the exact degree of every planet.
- See which mahadasha, antardasha and pratyantardasha you are in, with their dates, and where the
  planets are today.
- Compare two charts for marriage (guna milan). The score is a tradition, not a verdict.
- Narrow down an uncertain birth time with dates you remember.
- Save your chart as a PDF, or as one made for ChatGPT, Claude and other AI assistants.
- Turn on an AI, if you want, and ask it about your chart.

It works in English, Hindi, Spanish and Portuguese. See [more of what it
does](docs/README.md#what-almamesh-can-do).

## What leaves your device

Your birth date, birth time and chart stay in your browser unless you turn on the optional AI. These
go over the internet:

- **The birthplace you type** goes to Open-Meteo, a free place search, which also sees your IP address.
- **If you turn on the AI**, the AI service you choose gets your chart, what you write to it, and the
  city you live in or ask about. AlmaMesh leaves out your name and birth date, but the planet
  positions can still give away your birth date and rough birth time.
- **If you upload your PDF to an AI assistant**, its company sees everything in it.
- **If you send feedback**, we get your message, your thumbs up or down, and the page you were on.

See [every request the app makes](docs/ARCHITECTURE.md#what-goes-over-the-internet).

## When to use it

Use AlmaMesh to see a chart without giving a website your birth date and time, or to study jyotish
with exact degrees and code you can check.

Use something else to talk to an astrologer, or for the techniques of desktop software such as
Jagannatha Hora.

## What it does not do

- **It can't tell you what will happen.** We tested the timing against real events in people's lives,
  and [it did no better than chance](https://almamesh.com/how-we-test). The planet positions are
  accurate: in eight test births since 1972 they [match a separate astronomy
  library](docs/ARCHITECTURE.md#how-we-check-the-calculations) to about 0.05 arcseconds (a degree has
  3,600). Older births are less exact.
- **It doesn't sync your devices.** To move your charts, save everything to one file, locked with a
  password, and open it on the other device. Nobody can open it without the password.
- **It isn't finished.** It is in beta. See [what is new](CHANGELOG.md).

## Learn more

- [How it works](docs/ARCHITECTURE.md)
- [All the docs](docs/README.md)
- [Change the code](docs/GETTING_STARTED.md)
- [Security](SECURITY.md)
- [Ask a question or report a bug](https://github.com/gainratio/almamesh/issues)
- [MIT license](LICENSE)
