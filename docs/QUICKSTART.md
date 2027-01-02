# Quickstart

Run AlmaMesh on your own computer and make a chart. You need [uv](https://docs.astral.sh/uv/),
[Bun](https://bun.sh/) and [Node 22](https://nodejs.org/). You don't need an account or an API key.

If you only want a chart, open [almamesh.com](https://almamesh.com). It is the same app.

## Run the app

```bash
git clone https://github.com/gainratio/almamesh.git && cd almamesh
make demo
```

The first run takes a few minutes. It installs the packages, downloads the Python runtime and a small
language model, and builds the app. Then your browser opens http://localhost:4173.

1. Click **Make my free chart**.
2. Enter a name and a birth date. Any name will do.
3. Type a city and pick it from the list.
4. Enter the birth time and say how sure you are of it.
5. When the chart is ready, choose **See my chart**.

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

`lagna` is the rising sign. A `nakshatra` is one of 27 parts of the Moon's path through the sky, and
each has four quarters, called `pada`. Further down come the planets, the houses and the dashas
(planetary periods).

The three values you pass decide the whole chart, except for the parts that depend on today:

- `current_maha`, `current_antar` and `current_pratyantar`: the periods that are running now
- `pratyantar_sequence`: the short periods inside the running `antar`
- `dasha_activation`: how each yoga (a named planet combination) is linked to the running periods
- `snapshot`: when the chart was made, and with what

[`examples/run_chart.sh`](../examples/run_chart.sh) does the same with your own values.

## Where to go next

- [Getting started for developers](GETTING_STARTED.md): run the tests and change the code.
- [How AlmaMesh works](ARCHITECTURE.md): where the chart is worked out, and what goes over the
  internet.
- [All the docs](README.md)
