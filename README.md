# AlmaMesh

A free web app that makes your Vedic birth chart (kundli), the kind used in Indian astrology. No sign-up.

[![CI](https://github.com/gainratio/almamesh/actions/workflows/dagger.yml/badge.svg)](https://github.com/gainratio/almamesh/actions/workflows/dagger.yml)
[![Version](https://img.shields.io/github/v/tag/gainratio/almamesh?label=version)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/github/license/gainratio/almamesh)](LICENSE)

**[Open AlmaMesh](https://almamesh.com)** · [How it works](docs/ARCHITECTURE.md) · [All the docs](docs/README.md)

You want to see your kundli, or your child's, but the website asks for your phone number first and
keeps the birth details. AlmaMesh makes the chart in your own browser. Enter a birth date, time and
city, and you see the kundli, the nakshatra (birth star) and the dasha (planetary period) that is
running now.

![The example chart on the home page, for a made-up person: the rising sign, Moon sign and birth star, the kundli, and the period that is running now](docs/assets/example-chart.png)

## Try it

Open **[almamesh.com](https://almamesh.com)** and click **Make my free chart**. The first chart takes
up to a minute, because your browser downloads the program that works it out. After that a new chart
takes seconds and works without internet.

To run your own copy, install [uv](https://docs.astral.sh/uv/) and [Bun](https://bun.sh/), then run:

```bash
git clone https://github.com/gainratio/almamesh.git && cd almamesh && make demo
```

The first run takes a few minutes. Then your browser opens http://localhost:4173. The
[quickstart](docs/QUICKSTART.md) has more.

## What you can do with it

- See your kundli in the North or South Indian style, with the exact degree of every planet.
- Look up your mahadasha, antardasha and pratyantardasha with their dates, and where the planets are
  today.
- Compare two charts for marriage (guna milan).
- Narrow down a birth time you are not sure of, using dates you remember.
- Save your chart as a PDF. A second one is made for ChatGPT, Claude and other AI assistants to read.
- If you want, turn on an AI that explains your chart and answers your questions.

It works in English, Hindi, Spanish and Portuguese. Here is [everything it
does](docs/README.md#what-almamesh-can-do).

## What leaves your device

Your birth date, birth time and chart stay in your browser unless you turn on the optional AI. These
things do go over the internet:

- **The birthplace you type** goes to Open-Meteo, a free place-search service. It also sees your IP
  address.
- **If you turn on the AI**, the AI service you choose gets your chart, what you write to it, and the
  city you live in or ask about. AlmaMesh leaves out your name and birth date, but the planet
  positions can still give away your birth date and rough birth time.
- **If you upload your PDF to an AI assistant**, the company behind it sees everything in the file.
- **If you send feedback**, we get your message, your thumbs up or down, and the page you were on.

One table lists [every request the app makes](docs/ARCHITECTURE.md#what-goes-over-the-internet).

## When to use it

Use AlmaMesh if you want to see a chart without giving a website your birth date and time. It also
suits you if you study jyotish and want the degree of every planet, with code you can check.

Use something else if you want to talk to an astrologer, or need the many techniques of desktop
software such as Jagannatha Hora.

## What it does not do

- **It can't tell you what will happen.** The planet positions are accurate. They match a separate
  astronomy library to about 0.05 arcseconds (a degree is 3,600 arcseconds). The timing is another
  matter: we tested it against the dates of real events in people's lives, and [it did no better
  than chance](docs/eval/README.md).
- **It doesn't sync your devices.** There is no account. To move your charts, save everything to one
  file, locked with a password, and open it on the other device. If you forget the password, nobody
  can open the file.
- **It isn't finished.** AlmaMesh is in beta. Here is [what is new](CHANGELOG.md).

## Learn more

- [How it works](docs/ARCHITECTURE.md), and [how we check the
  calculations](docs/ARCHITECTURE.md#how-we-check-the-calculations)
- [All the docs](docs/README.md)
- [Change the code](docs/GETTING_STARTED.md)
- [Security](SECURITY.md), and how to report a problem privately
- [Ask a question or report a bug](https://github.com/gainratio/almamesh/issues)
- [MIT license](LICENSE)
