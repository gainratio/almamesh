# Security

AlmaMesh works out your chart on your own device. No server of ours holds charts, and there are no
accounts, so there is little to break into. This page says how to report a problem, what is
protected, and what is not.

## Report a problem

**Please don't open a public GitHub issue for a security problem.** Write to
[harish.seshadri@gmail.com](mailto:harish.seshadri@gmail.com) and start the subject with
`[AlmaMesh security]`.

Please include, as far as you can:

- what the problem is, and what somebody could do with it
- which part it is in: the chart program, the signed download, the app in the browser or the optional
  AI
- the steps to make it happen
- any example code, logs or screenshots

We aim to answer within **5 business days** and to keep you informed while we fix it. Please give us
reasonable time to release the fix before you publish anything. We are happy to credit you if you
would like that.

almamesh.com is built from `main`, and fixes land there first. Please check the problem on
almamesh.com or the newest `main` before you write.

## What is protected

**The chart program.** Your browser downloads it from almamesh.com and runs it on your device, so
nobody should be able to swap it for another.

- The chart program, its table of planet positions and the astronomy packages it uses are signed with
  an ed25519 key. Before the program starts, the browser checks the signature and compares each of
  these files with its SHA-256 hash.
- If one of them is wrong, the program does not start. There is no "continue anyway". The app says that
  your chart did not finish, and you can try again. "Reset & reload" deletes everything AlmaMesh has
  saved in this browser, your charts too.
- Each release carries a signed number that only goes up. So nobody can give your browser an older
  release again, not even one that we signed. If that happens, the app says so and warns you before
  you reset.
- The private key is not in this repository. It is stored in the secrets of our publishing job, and CI
  searches every change for secrets. If you ever find a private key or another secret in the code or
  in a log, that is a security problem. Please report it as above.

**Where your data can go.** The site tells your browser which addresses the app may talk to, and the
browser blocks requests, pictures and forms to any other address. It can't stop two things: a page that
opens another website, in a new window or in its own place, and direct connections to another computer
(WebRTC). AlmaMesh does the first only when you click a link, and the second never.
[This table](docs/ARCHITECTURE.md#what-goes-over-the-internet) lists every request.

**The optional AI.** It is off until you turn it on, and then it talks only to the service you
choose. AlmaMesh leaves out your name and the birth date and time you typed. If you choose "local
only" and the address is not on your own computer, nothing is sent.

**Backups.** A backup file is locked with your password. We can't open it, and we can't recover the
password.

**Wrong input.** The chart program refuses impossible coordinates instead of working out a wrong
chart.

## What is not protected

- **Your device.** Charts in the browser are not encrypted. Anyone who can use your browser profile
  can read them. A malicious browser extension or a device somebody else controls can read them too.
- **almamesh.com itself.** Only the chart program is signed. The app you see, and the Python that
  runs the chart program, are ordinary files from the same site, and so is the key. Somebody who takes
  over the site could replace all of it, and your browser would not notice.
- **What other services do with what you send them.** That means the AI service you choose, and
  Open-Meteo for place names.
- **What the AI can work out.** The planet positions it gets can give away your birth date and rough
  birth time.

## Reports we would like most

- A way to make the browser accept a chart program that is unsigned, changed, older, or signed with
  another key.
- A way to make the chart program send birth details anywhere.
- Personal details reaching an AI service you did not choose, or getting past the step that leaves
  them out.

Please report a problem in a library we use to the people who make it. We are glad to help.
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) lists what we include. Problems that need a malicious
browser extension, a device that is already taken over, or the device in hand are usually outside
what we can fix.

## Check a release yourself

**The chart program that almamesh.com serves.** These commands download it (17 MB) and check its
signature and every file in it, the way your browser does. You need
[uv](https://docs.astral.sh/uv/):

```bash
git clone https://github.com/gainratio/almamesh.git && cd almamesh/backend
curl -O https://almamesh.com/public.key
uv run edgeproc sync --http --base-url https://almamesh.com/bundle --key public.key --cache-dir check
```

If everything is right, you see the version and the number of pieces. If the key or a piece is wrong,
the command stops with `bundle.integrity_failed`.

**The calculations.** Run
[the accuracy tests and the browser comparison](docs/ARCHITECTURE.md#how-we-check-the-calculations).

**Your own copy.** [Sign one yourself](docs/GETTING_STARTED.md#sign-the-chart-program-yourself) and run
the app with it. `make demo` does this with a throwaway key. Your own key never matches the one of
almamesh.com.

Thank you for helping to keep AlmaMesh and the people who use it safe.
