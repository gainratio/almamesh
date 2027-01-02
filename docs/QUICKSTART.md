# Quickstart

Run AlmaMesh on your own computer and make a chart. You need
[uv](https://docs.astral.sh/uv/) and [Bun](https://bun.sh/). You don't need an account or an API key.

If you only want a chart, open [almamesh.com](https://almamesh.com). It is the same app.

## Run the app

```bash
git clone https://github.com/gainratio/almamesh.git && cd almamesh
make demo
```

The first run takes a few minutes. It installs the packages, downloads the Python runtime and the
table of planet positions, and builds the app. Then your browser opens http://localhost:4173.

1. Click **Make my free chart**.
2. Enter a name, a birth date and a time. Any name will do.
3. Type a city and pick it from the list.
4. Click through the last steps and choose **See my chart**.

The first chart takes up to a minute, because the browser downloads the chart program. Your browser
keeps it, so the next chart takes seconds and works without internet. Stop the server with Ctrl+C.

## Print a chart in the terminal

No browser, and no internet once the packages are installed:

```bash
cd backend && uv sync --extra dev
uv run almamesh-chart "1990-01-15T12:00:00+00:00" 40.7128 -74.0060   # New York, 15 January 1990, 12:00 UTC
```

The output is JSON, about 50 KB. It starts like this:

```text
{
  "ayanamsa_value": 23.7174,
  "lagna": {
    "longitude": 264.9083218673543,
    "sign": "Sagittarius",
    "sign_degrees": 24.90832186735429,
    "sign_lord": "jupiter",
    "nakshatra": "Purva Ashadha",
    "nakshatra_pada": 4,
```

`lagna` is the rising sign. A `nakshatra` is one of the 27 star groups the Moon passes through, and
each has four quarters, called `pada`. Further down come the planets, the houses and the dashas
(planetary periods).

The three values you pass decide the whole chart, except for `current_maha`, `current_antar` and
`current_pratyantar`. Those are the periods that are running today.

[`examples/run_chart.sh`](../examples/run_chart.sh) does the same with your own values.

## Where to go next

- [Getting started for developers](GETTING_STARTED.md): run the tests and change the code.
- [How AlmaMesh works](ARCHITECTURE.md): where the chart is worked out, and what goes over the
  internet.
- [All the docs](README.md)
