# Systems Design 150

A standalone interview-prep site for OS, runtime, and systems engineering. The
question bank covers design, mechanism traces, coding, and debugging across
12 tracks. Start in Learn mode with one worked answer for every Core 30
question plus 20 additional questions. The **Worked lessons** path collects
all 50; the other 100 prompts still have scoring guidance but no worked
solution. Diagrams, pseudocode, and replayable traces illustrate selected
lessons. Practice notes and timed mocks are optional. Choose **More filters**
to narrow a study path by track, round, level, time, or platform.
**Next question** skips ahead within those results without marking the prompt
complete or changing study mode. At the end, **First question** starts the list again.

## Open or host

The site starts in **Light** mode. Choose **Dark** or **System** in the header
to switch themes or follow your device. Your choice is saved in this browser.

Open `index.html` directly in a modern browser or serve the repository root as
static files. For example:

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8000/`. No build, backend, account, or external scripts
are required. Progress and practice notes are stored in the current browser;
they are not sent anywhere or shared across origins or devices. The site does not
run submitted code.

For GitHub Pages, use **Settings → Pages → Deploy from a branch** and select
`main` and `/ (root)`. There is no build output to generate.

## Contribute a question

Add original wording to the matching track in `catalog.js`: round, title,
brief, changed constraint, scoring anchors, and optionally a source URL and
provenance marker. Use `reported` only for an adaptation of a public candidate
account. Cite a related exercise without `reported` when it is a coding
reference, not evidence of a past interview. Avoid reproducing question
statements or implying company endorsement. A technical reference validates the
mechanism, not the story behind the prompt.

Keep titles unique; they are used for shareable links and local progress keys.
The first two questions in each track plus the six named in `extraCore` form
Core 30, so append new questions unless intentionally changing that path.
Place related variants in the changed constraint rather than counting them as
new questions. Add a worked lesson to `answers.js` under the question's link
slug. Map the same slug in `readings.js` to the relevant book chapter or
documentation section. Explain a defensible approach, work through a concrete example, and
answer the changed constraint. Use a diagram or pseudocode where it makes the
mechanism easier to follow. A nested array in a diagram groups alternative
outcomes rather than sequential steps. Give interactive traces in `labs.js` at least two
replayable scenarios and check that the text trace agrees with every step.
Prefer portable contracts; name the platform when relying on Linux, POSIX, or
RTOS behavior. For example, Linux `epoll` and PSI are not portable APIs;
macOS/BSD `kqueue` and Windows I/O completion ports have different contracts.

Published interview leads include the November 2023 Linux OS/kernel discussion,
the August 2022 Apple embedded discussion (a commenter describing a CPU tracer),
and the October 2024 Microsoft local filesystem account. These are anecdotal
and their follow-ups here are authored for practice.
