# Bass Note Trainer

A browser app for learning the bass fretboard and reading notes, built on the same idea as
Lichess's coordinate trainer: short rounds, instant feedback and a score. With a few hours of
practice you should know which fret makes which note without having to think about it.

You plug the bass into a USB-C audio interface (or play near a microphone). The app hears
the note you play, works out where it is on the fretboard, and shows it there.

Instruments (picker in the top bar):
- **4-string bass, standard tuning (E1 A1 D2 G2)**, bass clef
- **6-string guitar, standard tuning (E2 A2 D3 G3 B3 E4)**, treble clef

Both are notated an octave above sounding pitch, as usual. Other tunings come later.

---

## Core UI

The main screen is a **fretboard**: 4 strings, frets 0–12 at first, extendable to 24.

- **Live note dot**: when you play, the fret being played lights up and the note name is shown.
- **Note labels toggle**: show or hide the note name on every fret position. Use it on to
  learn, off to test yourself.
- **Score and timer bar** at the top when a quiz mode is running.
- **Settings panel** for the mode, the training area (see below), the labels toggle, the round
  length and the input device.

### Feedback

| Event | What you see |
|---|---|
| Correct note | **Green** dot on the target position, +1 point, a short success sound or flash |
| Wrong note | **Red** dot on the position you actually played, labeled with the note you played. The target stays highlighted (or is revealed) so you can compare |
| Near miss (same note, other string or octave) | Configurable: count it as correct, or show it in **yellow** as "right note, wrong place" |

---

## Modes

Ordered from easiest to hardest.

### 1. Free play / Explore
No quiz. Play anything and the fretboard shows where you are and which note it is.
You can turn note labels on or off. This is good for warming up and for linking sound,
finger position and name.

### 2. Play the note
The app asks for a note, either as a name ("C") or as a name plus string ("C on the A string").
Play it and get green or red feedback as described above. The round is timed (30 / 60 / 120 s)
or a fixed number of notes. This is the core "coordinates" mode.

### 3. Name the fret (no instrument needed)
A dot appears on the fretboard and you **type or click** the note name. This is the closest to
Lichess coordinates and works on the go without a bass.

### 4. Read the staff → play
A note appears on the **bass clef** staff and you play it. This is for sight-reading.
Note: bass is written an octave higher than it sounds (written E2 sounds as E1).

### 5. Ear training (hard, optional)
The app plays a note and you **type** its name. Optionally the octave or fret must match too.

---

## Training areas: learn section by section

You don't learn the whole neck at once. Pick an area, master it, then add more. Notes outside
the selected area are never asked and are dimmed on the fretboard.

### By fret range
- Choose a range like **0–2**, **3–5**, **5–7**, **7–9** or **10–12**, or any custom from–to.
- Choose strings: all of them, or only E, A, D or G.
- **Naturals only** toggle (no sharps or flats) for the first sessions.

### By scale or pattern
Choose a **key** (C, G, D, A, E, F, B♭, …) and a **scale**. Only the notes of that scale inside
the fret range are used.

Useful scales for playing actual music:
- Major (Ionian)
- Natural minor (Aeolian)
- Major pentatonic
- Minor pentatonic
- Blues (minor pentatonic + ♭5)
- Mixolydian (dominant / funk / rock)
- Dorian (minor funk / jazz)
- Chord tones: root, 3rd, 5th and octave of a chosen chord (maj, min, 7, m7)
- Octave shapes: the same note on different strings, to learn how positions connect

### Suggested progression (built-in presets)
1. Open strings + frets 0–3, naturals only
2. Frets 0–5, all notes
3. Frets 5–7 (the "second position" area) and the dot markers 3/5/7/9/12
4. Frets 7–12
5. The whole neck
6. Scale presets in common keys (E, A, G, C, D)

---

## Progress and stats

- Accuracy and reaction time **per fret position**, shown as a heatmap on the fretboard.
- **Weak spots** are weighted to come up more often (spaced repetition, light version).
- High score per mode and area, so you can race your own best like in Lichess coordinates.
- Everything is stored locally (localStorage). No account.

---

## Tech notes

- **Stack:** Vite + TypeScript, fully client-side, static hosting (GitHub Pages).
- **Pitch detection:** [pitchy](https://github.com/ianprime0509/pitchy) (McLeod pitch method)
  on a Web Audio `AnalyserNode`.
- **Staff rendering:** [VexFlow](https://www.vexflow.com/).
- **Sound for ear training:** Web Audio oscillators or a sampled bass (Tone.js).

### Audio pitfalls specific to bass
- Low E is **~41 Hz**, so use a large analysis window (≥ 4096 samples at 48 kHz). Small
  windows can't detect the low strings reliably.
- Request the input with `echoCancellation`, `noiseSuppression` and `autoGainControl` all
  set to `false`. Browsers turn them on by default and they ruin pitch detection.
- Accept a note only after it holds steady for about 80–100 ms, and require a minimum level
  (noise gate).
- Open strings ringing along can confuse the detector. Mute the strings you aren't playing.
- **Pitch → fret ambiguity:** a pitch can be played in several places (A2 = A-string fret 12
  = E-string fret 17 …). In free play, show every matching position inside the active area,
  or the one closest to the previous note. In quiz modes, check the pitch against the target
  position, and the near-miss setting decides how other positions of the same pitch count.
- Allow input device selection; a USB interface may have several channels.

---

## Prior art

These were checked before starting. None combines everything above.

- [boardr](https://github.com/VannRR/boardr) ([demo](https://vannrr.github.io/boardr/)):
  staff or note display, you play the note. Uses pitchy. MIT.
- [FretEcho](https://github.com/dmb1107/fretecho): bass call-and-response trainer with a
  weak-spot heatmap. Uses pitchy. MIT.

---

## Roadmap

- [x] Fretboard rendering + note labels toggle
- [x] Instrument picker: 4-string bass, 6-string guitar
- [x] Audio input + pitch detection + free play mode
- [x] "Play the note" quiz with green/red feedback and score (hints: name / staff / sound / position)
- [ ] Training areas: fret range, strings, naturals only
- [ ] Scale / key filter + presets
- [ ] "Name the fret" mode (no instrument)
- [ ] Staff mode (VexFlow, bass clef)
- [ ] Ear training mode
- [ ] Stats heatmap + weak-spot weighting

---

## Development

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (music theory, stabilizer, pitch detection, quiz, markers)
npm run build      # typecheck + production build
```

### Deploy (GitHub Pages)

`.github/workflows/deploy.yml` tests, builds and publishes `dist/` on every push to `main` or
`master`. One-time setup: in the repo on GitHub, **Settings → Pages → Build and deployment →
Source: GitHub Actions**. The site is then at `https://<user>.github.io/<repo>/`.
`vite.config.ts` uses `base: './'`, so the repo name doesn't matter.

Stack: Vite + React + TypeScript, Zustand (state), pitchy (pitch), VexFlow (staff, lazy-loaded).

### Code layout

```
src/core/      plain TypeScript, no React, unit-tested
  music/       notes + spelling, scales, tunings, instruments, fretboard positions, training areas, presets
  audio/       AudioInput → PitchTracker → NoteStabilizer → NoteEvents; Synth; AudioEngine
  input/       NoteEvent: the one input type every source produces (mic, click, later MIDI)
  quiz/        judge, target picker, pure quiz state machine
src/state/     Zustand stores (settings are persisted), audio engine singleton + hooks, bridge
src/ui/        presentational components: Fretboard (draws markers only), Staff, meters
src/app/       screen + connected panels; markers.ts decides what the fretboard shows per mode
```

Rules of thumb:
- A target is an **exact pitch**; any string counts. Same letter in another octave = near miss.
- Spelling (B♭ vs A♯) comes from the preset's key; the staff adds the instrument's octave shift (+1 for bass and guitar).
- Everything instrument-specific (tuning, clef, pitch-detection range) lives in `core/music/instrument.ts`.
- Detector frames (~60/s) never go into React state; only stable note events do.
- New mode = a new way to prompt + a new way to answer + a target picker, plus marker layers.
