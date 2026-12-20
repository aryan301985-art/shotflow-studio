# ShotFlow Studio

ShotFlow Studio is an offline, dependency-free video prompt and shot timing planner for short-form filmmakers, editors and AI video creators. It converts a structured shot list into a consistent, copy-ready generation prompt without translating or shortening dialogue.

## Features

- Unicode-aware dialogue word counting (including Hindi Devanagari and English).
- Adjustable target duration, speech rate, and action allowance per shot.
- Contiguous timecodes and an estimated timing warning when a target is too short.
- Character tags, location references, visual style, and continuity guidance.
- Add, move, remove, and duplicate shots; copy or export plain-text prompts.
- Save and import project JSON; local browser autosave where supported.
- No API key, network request, account, or generative model required.

## Quick start

Open `index.html` in a recent browser. Start with the fictional sample script or choose **New project**. The app is also deployable as a static website through GitHub Pages.

For a local web server from the repository directory:

```sh
python3 -m http.server 8000
```

Then visit http://localhost:8000 .

## Timing method

For each shot, dialogue time is estimated as word count × 60 / speech rate. A minimum duration of 0.5 seconds and the shot's specified action allowance are applied. Each minimum is rounded up to a tenth of a second. If the sum fits the target, surplus time is distributed proportionally. Otherwise, the timeline expands and flags the extra time required; it never removes dialogue.

This is a planning estimate, not recorded speech duration. Language, pauses, actor delivery, and lip-sync can change the actual duration. Rehearse and measure dialogue before shooting.

## Development & tests

No build system or third-party packages are needed. Requires Node 18 or newer for the tests.

```sh
npm test
```

- `core.js`: pure data validation, timing and prompt formatting.
- `app.js`: editor, local autosave, copy and export.
- `index.html` / `style.css`: responsive user interface.
- `tests/`: repeatable automated tests.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Suggestions, bugs, and improvements are welcome once the repository is published. Please don't include private scripts, customer reference images, or API keys in issues or commits.

## Project status

Initial version (0.1.0). Adoption and community statistics are not yet available. The application is a rule-based prompt planner; it does not generate footage or call an AI model.

## License

MIT — see [LICENSE](LICENSE).
