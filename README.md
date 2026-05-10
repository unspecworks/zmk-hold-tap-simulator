# ZMK Hold-Tap Simulator

An in-browser simulator for ZMK's hold-tap behavior. Configure your home-row mods or layer-taps, type test scenarios on your physical keyboard, and watch the engine resolve hold/tap decisions in real time.

## Quick start

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. The app needs a desktop browser and a physical keyboard.

## GitHub Pages deployment

This repository includes a GitHub Actions pipeline at `.github/workflows/deploy-pages.yml`.

1. In GitHub, go to **Settings -> Pages**.
2. Set **Build and deployment** to **GitHub Actions**.
3. Push to the `main` branch, or run **Deploy to GitHub Pages** manually from the Actions tab.

The workflow installs dependencies with `npm ci`, runs `npm test`, builds the Vite app, and publishes `dist` to GitHub Pages. During the build it automatically sets Vite's `base` path for either a project page (`/<repository-name>/`) or a user/organization page (`/`).

## Usage

1. **Set up Hold-Taps.** Click `+ 추가` in the left sidebar to create a Hold-Tap definition. Edit its flavor, `tapping-term-ms`, and other options.
2. **Assign positions on the keyboard.** Click any key in the virtual keyboard to bind it (regular keypress, hold-tap reference, layer activation, etc.).
3. **Pick a scenario.** Choose from the built-in list (Apple, 안녕하세요, Cmd+S, …).
4. **Type.** Capture is always on once a scenario is selected — physically type the prompt text on your keyboard. The prompt highlights each character live: green = correct, red = wrong, blue underline = current cursor. The right-side dashboard updates in real time — active HT countdown, capture queue, HID output, and trace.
5. **Tune live.** Edit any HT option while typing; the simulator instantly rebuilds with the new config and clears the prompt so you can re-type and see how the change affects the output.
6. **Reset** at any time with the `⟲ 리셋` button.

> Note: character-by-character verification is currently English-only. Korean and shortcut scenarios still show the prompt and full HID trace, but per-character status is not computed.
7. **Export** your settings via `⬇ Export / Import` — a DTS snippet to paste into your ZMK config, or a JSON backup of all your settings (config + custom scenarios).

## Engine accuracy

The simulation engine is verified against ZMK's own snapshot fixtures (`zmk-main/app/tests/hold-tap/`). 45 of 56 scenarios match byte-for-byte; the 11 skipped fixtures depend on features out of v1 scope (sticky-key, combos, multiple distinct HT defs in one keymap, modifier-release capture).

## Limitations (v1)

- No combos / sticky keys / tap dance.
- `event.code` parsing means certain non-letter physical positions (function rows beyond F12, multimedia keys, etc.) may not map.
- No session recording or replay — measurement is real-time only. Editing config during measurement automatically resets the engine; re-type to see the new behavior.

## License

MIT License. Copyright (c) 2026 unspecworks.
