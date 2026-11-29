// Warm, cozy SNES / SPC700-inspired Web Audio API soundtrack & SFX engine
// for "Kip's Sunburst Isles" — pure ES Module, zero external assets, 100% headless/Node safe.

const NOTE_OFFSETS = {
  C: 0, 'C#': 1, Db: 1,
  D: 2, 'D#': 3, Eb: 3,
  E: 4,
  F: 5, 'F#': 6, Gb: 6,
  G: 7, 'G#': 8, Ab: 8,
  A: 9, 'A#': 10, Bb: 10,
  B: 11,
};

const freqCache = new Map();

function noteToFreq(note) {
  if (typeof note === 'number') return note;
  if (!note || note === '-' || note === '.') return 0;
  let cached = freqCache.get(note);
  if (cached !== undefined) return cached;
  const match = /^([A-G][#b]?)(-?\d)$/.exec(note);
  if (!match) return 0;
  const semitone = NOTE_OFFSETS[match[1]];
  const octave = parseInt(match[2], 10);
  const midi = (octave + 1) * 12 + semitone;
  cached = 440 * Math.pow(2, (midi - 69) / 12);
  freqCache.set(note, cached);
  return cached;
}

// Parse compact step pattern strings into arrays of tokens (null = rest)
function parseSteps(str) {
  return str.trim().split(/\s+/).map((tok) => (tok === '.' || tok === '-' ? null : tok));
}

// Warm mid-register Rhodes & velvet pad voicings (G2..E4 — never clashes with melody!)
const CHORDS = {
  C: ['C3', 'E3', 'G3'],
  C6: ['C3', 'E3', 'G3', 'A3'],
  Cmaj7: ['C3', 'E3', 'G3', 'B3'],
  Cmaj9: ['C3', 'E3', 'B3', 'D4'],
  C7: ['C3', 'E3', 'G3', 'Bb3'],
  C9: ['C3', 'E3', 'Bb3', 'D4'],
  Cm7: ['C3', 'Eb3', 'G3', 'Bb3'],
  D6: ['D3', 'F#3', 'A3', 'B3'],
  D7: ['D3', 'F#3', 'A3', 'C4'],
  Dm7: ['D3', 'F3', 'A3', 'C4'],
  Dm9: ['D3', 'F3', 'A3', 'E4'],
  Dmaj7: ['D3', 'F#3', 'A3', 'C#4'],
  Em: ['E3', 'G3', 'B3'],
  Em7: ['E3', 'G3', 'B3', 'D4'],
  Em9: ['E3', 'G3', 'B3', 'F#4'],
  F: ['F3', 'A3', 'C4'],
  F6: ['F3', 'A3', 'C4', 'D4'],
  Fmaj7: ['F3', 'A3', 'C4', 'E4'],
  Fmaj9: ['F3', 'A3', 'E4', 'G4'],
  Fm7: ['F3', 'Ab3', 'C4', 'Eb4'],
  G: ['G2', 'B2', 'D3'],
  G6: ['G2', 'B2', 'D3', 'E3'],
  Gmaj7: ['G2', 'B2', 'D3', 'F#3'],
  G7: ['G2', 'B2', 'D3', 'F3'],
  G9: ['G2', 'B2', 'F3', 'A3'],
  Gm7: ['G2', 'Bb2', 'D3', 'F3'],
  Am7: ['A2', 'C3', 'E3', 'G3'],
  Am9: ['A2', 'C3', 'G3', 'B3'],
  A7: ['A2', 'C#3', 'E3', 'G3'],
  Bb: ['Bb2', 'D3', 'F3'],
  Bbmaj7: ['Bb2', 'D3', 'F3', 'A3'],
  Bm7: ['B2', 'D3', 'F#3', 'A3'],
  B7: ['B2', 'D#3', 'F#3', 'A3'],
  Abmaj7: ['Ab2', 'C3', 'Eb3', 'G3'],
};

// ============================================================================
// COZY, MELODIC, NON-FATIGUING SNES SOUNDTRACK FOR "KIP'S SUNBURST ISLES"
// Melodies live in the warm singing register (C4–G5) with real phrasing & rests
// ============================================================================
const TRACKS = {
  // Title Screen: breezy island marimba & warm Rhodes (F major, 112 BPM, 128 steps = 8 bars)
  title: {
    bpm: 112,
    swing: 0.14,
    loop: true,
    steps: 128,
    leadVoice: 'marimba',
    harmonyVoice: 'ocarina',
    bassVoice: 'bass',
    chordVoice: 'rhodes',
    padVoice: 'pad',
    lead: parseSteps(`
      A4 .  .  C5 .  .  D5 .   C5 .  A4 .  .  .  .  .
      G4 .  .  A4 .  .  Bb4 .  A4 .  G4 .  .  .  .  .
      F4 .  .  A4 .  .  C5 .   D5 .  C5 A4 G4 .  .  .
      A4 .  .  G4 .  .  E4 .   F4 .  .  .  .  .  .  .
      C5 .  .  D5 .  .  E5 .   D5 .  C5 .  A4 .  .  .
      Bb4 . .  C5 .  .  D5 .   C5 .  A4 .  G4 .  .  .
      A4 .  .  C5 .  .  F5 .   E5 .  D5 .  C5 .  A4 .
      G4 .  .  A4 .  .  G4 .   F4 .  .  .  .  .  .  .
    `),
    harmony: parseSteps(`
      .  .  .  .  .  .  .  .   .  .  .  .  F4 .  A4 .
      .  .  .  .  .  .  .  .   .  .  .  .  E4 .  G4 .
      .  .  .  .  .  .  .  .   .  .  .  .  .  .  E4 .
      .  .  .  .  .  .  .  .   .  .  A4 .  C5 .  .  .
      .  .  .  .  .  .  C5 .   .  .  .  .  F4 .  .  .
      .  .  .  .  .  .  Bb4 .  .  .  .  .  E4 .  .  .
      .  .  .  .  .  .  C5 .   .  .  Bb4 . A4 .  .  .
      E4 .  .  .  .  .  E4 .   C4 .  .  .  .  .  .  .
    `),
    bass: parseSteps(`
      F2 .  .  .  .  .  C2 .   F2 .  .  .  D2 .  .  .
      Bb1 . .  .  .  .  F2 .   C2 .  .  .  G2 .  .  .
      F2 .  .  .  .  .  C2 .   D2 .  .  .  A2 .  .  .
      G2 .  .  .  C2 .  .  .   F2 .  .  .  C2 .  .  .
      F2 .  .  .  .  .  C2 .   A1 .  .  .  D2 .  .  .
      Bb1 . .  .  .  .  F2 .   C2 .  .  .  G2 .  .  .
      F2 .  .  .  A1 .  .  .   Bb1 . .  .  C2 .  .  .
      G2 .  .  .  C2 .  .  .   F2 .  .  .  .  .  .  .
    `),
    chords: parseSteps(`
      Fmaj7 . . . . . . .   . . Dm7 . . . . .
      Bbmaj7 . . . . . . .  . . C9 . . . . .
      Fmaj7 . . . . . . .   . . Dm7 . . . . .
      Gm7 . . . C9 . . .    Fmaj7 . . . . . . .
      Fmaj7 . . . . . . .   . . Dm7 . . . . .
      Bbmaj7 . . . . . . .  . . C9 . . . . .
      Fmaj7 . . . . . . .   Bbmaj7 . . . F6 . . .
      Gm7 . . . C9 . . .    Fmaj7 . . . . . . .
    `),
    pad: parseSteps(`
      Fmaj7 . . . . . . .   . . . . . . . .
      Bbmaj7 . . . . . . .  C9 . . . . . . .
      Fmaj7 . . . . . . .   Dm7 . . . . . . .
      Gm7 . . . C9 . . .    Fmaj7 . . . . . . .
      Fmaj7 . . . . . . .   Dm7 . . . . . . .
      Bbmaj7 . . . . . . .  C9 . . . . . . .
      Fmaj7 . . . . . . .   Bbmaj7 . . . . . . .
      Gm7 . . . C9 . . .    Fmaj7 . . . . . . .
    `),
    drums: parseSteps(`
      K  .  .  S  .  .  B  .   K  .  .  S  .  .  B  .
      K  .  .  S  .  .  B  .   K  .  .  S  .  .  .  .
      K  .  .  S  .  .  B  .   K  .  .  S  .  .  B  .
      K  .  .  S  .  .  B  .   K  .  .  .  .  .  S  .
      K  .  .  S  .  .  B  .   K  .  .  S  .  .  B  .
      K  .  .  S  .  .  B  .   K  .  .  S  .  .  .  .
      K  .  .  S  .  .  B  .   K  .  .  S  .  .  B  .
      K  .  .  S  .  .  B  .   K  .  .  .  .  .  .  .
    `),
  },

  // Overworld Map: cozy Yoshi's Island / SMW sunny calypso stroll (G major, 116 BPM, 128 steps = 8 bars)
  overworld: {
    bpm: 116,
    swing: 0.16,
    loop: true,
    steps: 128,
    leadVoice: 'marimba',
    harmonyVoice: 'ocarina',
    bassVoice: 'bass',
    chordVoice: 'rhodes',
    padVoice: 'pad',
    lead: parseSteps(`
      B4 .  .  D5 .  .  E5 .   D5 .  B4 .  G4 .  .  .
      A4 .  .  B4 .  .  C5 .   B4 .  A4 .  .  .  .  .
      G4 .  .  B4 .  .  D5 .   E5 .  D5 B4 A4 .  .  .
      B4 .  .  A4 .  .  F#4 .  G4 .  .  .  .  .  .  .
      E5 .  .  D5 .  .  B4 .   C5 .  B4 .  G4 .  .  .
      A4 .  .  C5 .  .  E5 .   D5 .  .  .  .  .  .  .
      B4 .  .  D5 .  .  G5 .   E5 .  D5 .  B4 .  G4 .
      A4 .  .  B4 .  .  A4 .   G4 .  .  .  .  .  .  .
    `),
    harmony: parseSteps(`
      .  .  .  .  .  .  .  .   .  .  .  .  .  .  B4 .
      .  .  .  .  .  .  .  .   .  .  .  .  F#4 . A4 .
      .  .  .  .  .  .  .  .   .  .  .  .  .  .  F#4 .
      .  .  .  .  .  .  .  .   .  .  B4 .  D5 .  .  .
      G4 .  .  .  .  .  G4 .   E4 .  .  .  .  .  .  .
      .  .  .  .  .  .  C5 .   A4 .  .  .  F#4 . .  .
      .  .  .  .  .  .  D5 .   C5 .  .  .  G4 .  .  .
      F#4 . .  .  .  .  F#4 .  D4 .  .  .  .  .  .  .
    `),
    bass: parseSteps(`
      G2 .  .  .  D2 .  .  .   E2 .  .  .  B1 .  .  .
      C2 .  .  .  G2 .  .  .   D2 .  .  .  A1 .  .  .
      G2 .  .  .  B1 .  .  .   C2 .  .  .  A1 .  .  .
      D2 .  .  .  A1 .  .  .   G2 .  .  .  D2 .  .  .
      C2 .  .  .  G2 .  .  .   G2 .  .  .  E2 .  .  .
      A1 .  .  .  E2 .  .  .   D2 .  .  .  A1 .  .  .
      G2 .  .  .  B1 .  .  .   C2 .  .  .  G2 .  .  .
      D2 .  .  .  A1 .  .  .   G2 .  .  .  .  .  .  .
    `),
    chords: parseSteps(`
      .  .  G6 .  .  .  G6 .   .  .  Em7 . .  .  Em7 .
      .  .  Cmaj7 . . . Cmaj7 . . .  D7 .  .  .  D7 .
      .  .  G6 .  .  .  Bm7 .  .  .  Cmaj7 . . . Am7 .
      .  .  D7 .  .  .  D7 .   G6 .  .  .  .  .  .  .
      .  .  Cmaj7 . . . Cmaj7 . . .  G6 .  .  .  Em7 .
      .  .  Am7 . .  .  Am7 .  .  .  D7 .  .  .  D7 .
      .  .  G6 .  .  .  Gmaj7 . . .  Cmaj7 . . . G6 .
      .  .  Am7 . .  .  D7 .   G6 .  .  .  .  .  .  .
    `),
    pad: parseSteps(`
      Gmaj7 . . . . . . .   Em7 . . . . . . .
      Cmaj7 . . . . . . .   D7 . . . . . . .
      Gmaj7 . . . . . . .   Cmaj7 . . . . . . .
      D7 . . . . . . .      G6 . . . . . . .
      Cmaj7 . . . . . . .   G6 . . . . . . .
      Am7 . . . . . . .     D7 . . . . . . .
      Gmaj7 . . . . . . .   Cmaj7 . . . . . . .
      D7 . . . . . . .      G6 . . . . . . .
    `),
    drums: parseSteps(`
      K  .  .  S  B  .  .  S   K  .  .  S  B  .  .  .
      K  .  .  S  B  .  .  S   K  .  .  S  N  .  .  .
      K  .  .  S  B  .  .  S   K  .  .  S  B  .  .  .
      K  .  .  S  B  .  N  .   K  .  .  S  .  .  .  .
      K  .  .  S  B  .  .  S   K  .  .  S  B  .  .  .
      K  .  .  S  B  .  .  S   K  .  .  S  N  .  .  .
      K  .  .  S  B  .  .  S   K  .  .  S  B  .  .  .
      K  .  .  S  B  .  N  .   K  .  .  .  .  .  .  .
    `),
  },

  // Stage 1-1 Sunlit Meadow: joyful, laid-back sunny adventure groove (C major, 124 BPM, 128 steps = 8 bars)
  meadow: {
    bpm: 124,
    swing: 0.12,
    loop: true,
    steps: 128,
    leadVoice: 'ocarina',
    harmonyVoice: 'marimba',
    bassVoice: 'bass',
    chordVoice: 'rhodes',
    padVoice: 'pad',
    lead: parseSteps(`
      E4 .  .  G4 .  .  A4 .   C5 .  .  A4 G4 .  .  .
      F4 .  .  A4 .  .  G4 .   E4 .  .  .  .  .  .  .
      E4 .  .  G4 .  .  C5 .   D5 .  .  C5 A4 .  G4 .
      A4 .  .  G4 .  .  E4 .   D4 .  .  .  .  .  .  .
      A4 .  .  C5 .  .  D5 .   E5 .  .  D5 C5 .  A4 .
      G4 .  .  A4 .  .  C5 .   B4 .  .  .  .  .  .  .
      C5 .  .  A4 .  .  G4 .   F4 .  .  A4 G4 .  E4 .
      D4 .  .  E4 .  .  G4 .   C4 .  .  .  .  .  .  .
    `),
    harmony: parseSteps(`
      .  .  .  .  .  .  .  .   .  .  .  .  .  .  E4 G4
      .  .  .  .  .  .  .  .   .  .  C4 .  G4 .  .  .
      .  .  .  .  .  .  .  .   .  .  .  .  .  .  .  .
      .  .  .  .  .  .  .  .   .  .  G4 .  B4 .  .  .
      .  .  .  .  .  .  .  .   .  .  .  .  .  .  .  .
      .  .  .  .  .  .  .  .   .  .  G4 .  D5 .  .  .
      .  .  .  .  .  .  .  .   .  .  .  .  .  .  .  .
      .  .  .  .  .  .  .  .   .  .  E4 .  G4 .  .  .
    `),
    bass: parseSteps(`
      C2 .  .  .  G2 .  .  .   A1 .  .  .  E2 .  .  .
      F2 .  .  .  G2 .  .  .   C2 .  .  .  G2 .  .  .
      C2 .  .  .  E2 .  .  .   F2 .  .  .  C2 .  .  .
      D2 .  .  .  A1 .  .  .   G2 .  .  .  D2 .  .  .
      F2 .  .  .  C2 .  .  .   E2 .  .  .  A1 .  .  .
      D2 .  .  .  A1 .  .  .   G2 .  .  .  D2 .  .  .
      A1 .  .  .  E2 .  .  .   F2 .  .  .  C2 .  .  .
      D2 .  .  .  G2 .  .  .   C2 .  .  .  G2 .  .  .
    `),
    chords: parseSteps(`
      Cmaj7 . . . . . Cmaj7 .   Am7 . . . . . Am7 .
      Fmaj7 . . . G6 . . .      Cmaj7 . . . . . . .
      Cmaj7 . . . Em7 . . .     Fmaj7 . . . C6 . . .
      Dm7 . . . . . Dm7 .       G9 . . . . . G7 .
      Fmaj7 . . . . . Fmaj7 .   Em7 . . . Am7 . . .
      Dm7 . . . . . Dm7 .       G9 . . . . . G7 .
      Am7 . . . Em7 . . .       Fmaj7 . . . Cmaj7 . . .
      Dm7 . . . G9 . . .        Cmaj7 . . . . . . .
    `),
    pad: parseSteps(`
      Cmaj7 . . . . . . .   Am7 . . . . . . .
      Fmaj7 . . . G6 . . .  Cmaj7 . . . . . . .
      Cmaj7 . . . . . . .   Fmaj7 . . . . . . .
      Dm7 . . . . . . .     G9 . . . . . . .
      Fmaj7 . . . . . . .   Em7 . . . . . . .
      Dm7 . . . . . . .     G9 . . . . . . .
      Am7 . . . . . . .     Fmaj7 . . . . . . .
      Dm7 . . . G9 . . .    Cmaj7 . . . . . . .
    `),
    drums: parseSteps(`
      K  .  .  S  N  .  .  S   K  .  .  S  N  .  B  .
      K  .  .  S  N  .  .  S   K  .  .  S  N  .  .  .
      K  .  .  S  N  .  .  S   K  .  .  S  N  .  B  .
      K  .  .  S  N  .  .  S   K  .  B  .  N  .  .  .
      K  .  .  S  N  .  .  S   K  .  .  S  N  .  B  .
      K  .  .  S  N  .  .  S   K  .  .  S  N  .  .  .
      K  .  .  S  N  .  .  S   K  .  .  S  N  .  B  .
      K  .  .  S  N  .  B  .   K  .  .  .  .  .  S  .
    `),
  },

  // Stage 1-2 Canopy Bridges: dreamy golden-hour sunset groove — DKC vibes (G major, 112 BPM, 128 steps = 8 bars)
  canopy: {
    bpm: 112,
    swing: 0.08,
    loop: true,
    steps: 128,
    leadVoice: 'ocarina',
    harmonyVoice: 'marimba',
    bassVoice: 'bass',
    chordVoice: 'rhodes',
    padVoice: 'pad',
    lead: parseSteps(`
      B4 .  .  .  A4 .  G4 .   F#4 . .  .  D4 .  .  .
      E4 .  .  .  G4 .  B4 .   A4 .  .  .  .  .  .  .
      C5 .  .  .  B4 .  A4 .   G4 .  .  .  E4 .  .  .
      F#4 . .  .  A4 .  B4 .   A4 .  .  .  .  .  .  .
      D5 .  .  .  B4 .  G4 .   E5 .  .  .  B4 .  .  .
      C5 .  .  .  A4 .  F#4 .  B4 .  .  .  G4 .  .  .
      A4 .  .  .  G4 .  F#4 .  E4 .  .  .  G4 .  A4 .
      B4 .  .  .  A4 .  F#4 .  G4 .  .  .  .  .  .  .
    `),
    harmony: parseSteps(`
      .  .  D4 .  .  .  F#4 .  .  .  B4 .  .  .  F#4 .
      .  .  B3 .  .  .  E4 .   .  .  G4 .  .  .  E4 .
      .  .  E4 .  .  .  G4 .   .  .  B4 .  .  .  G4 .
      .  .  D4 .  .  .  F#4 .  .  .  A4 .  .  .  F#4 .
      .  .  D4 .  .  .  F#4 .  .  .  B4 .  .  .  G4 .
      .  .  C4 .  .  .  E4 .   .  .  G4 .  .  .  D4 .
      .  .  E4 .  .  .  G4 .   .  .  C4 .  .  .  E4 .
      .  .  D4 .  .  .  F#4 .  .  .  B4 .  .  .  .  .
    `),
    bass: parseSteps(`
      G2 .  .  .  .  .  D2 .   G2 .  .  .  .  .  .  .
      E2 .  .  .  .  .  B1 .   E2 .  .  .  .  .  .  .
      C2 .  .  .  .  .  G2 .   C2 .  .  .  .  .  .  .
      D2 .  .  .  .  .  A1 .   D2 .  .  .  .  .  .  .
      B1 .  .  .  .  .  F#2 .  E2 .  .  .  .  .  B1 .
      A1 .  .  .  .  .  E2 .   G2 .  .  .  .  .  D2 .
      C2 .  .  .  .  .  G2 .   D2 .  .  .  .  .  A1 .
      D2 .  .  .  .  .  A1 .   G2 .  .  .  .  .  .  .
    `),
    chords: parseSteps(`
      Gmaj7 . . . . . . .   . . . . Gmaj7 . . .
      Em9   . . . . . . .   . . . . Em7   . . .
      Cmaj9 . . . . . . .   . . . . Cmaj7 . . .
      D6    . . . . . . .   . . . . D7    . . .
      Bm7   . . . . . . .   Em9 . . . . . . .
      Am9   . . . . . . .   Gmaj7 . . . . . . .
      Cmaj9 . . . . . . .   D6 . . . . . . .
      D7    . . . . . . .   Gmaj7 . . . . . . .
    `),
    pad: parseSteps(`
      Gmaj7 . . . . . . .   . . . . . . . .
      Em9   . . . . . . .   . . . . . . . .
      Cmaj9 . . . . . . .   . . . . . . . .
      D6    . . . . . . .   . . . . . . . .
      Bm7   . . . . . . .   Em9 . . . . . . .
      Am9   . . . . . . .   Gmaj7 . . . . . . .
      Cmaj9 . . . . . . .   D6 . . . . . . .
      D7    . . . . . . .   Gmaj7 . . . . . . .
    `),
    drums: parseSteps(`
      K  .  .  .  S  .  .  .   .  .  B  .  S  .  .  .
      K  .  .  .  S  .  .  .   .  .  .  .  S  .  .  .
      K  .  .  .  S  .  .  .   .  .  B  .  S  .  .  .
      K  .  .  .  S  .  .  .   .  .  .  .  B  .  .  .
      K  .  .  .  S  .  .  .   .  .  B  .  S  .  .  .
      K  .  .  .  S  .  .  .   .  .  .  .  S  .  .  .
      K  .  .  .  S  .  .  .   .  .  B  .  S  .  .  .
      K  .  .  .  S  .  .  .   K  .  .  .  .  .  .  .
    `),
  },

  // Stage 1-3 Ember Ruins: atmospheric, hypnotic mysterious cavern groove (D Dorian/minor, 116 BPM, 128 steps = 8 bars)
  ruins: {
    bpm: 116,
    swing: 0.04,
    loop: true,
    steps: 128,
    leadVoice: 'rhodes',
    harmonyVoice: 'ocarina',
    bassVoice: 'bass',
    chordVoice: 'rhodes',
    padVoice: 'pad',
    lead: parseSteps(`
      A4 .  .  .  F4 .  .  .   E4 .  .  .  D4 .  .  .
      .  .  F4 .  A4 .  G4 .   E4 .  .  .  .  .  .  .
      Bb4 . .  .  A4 .  .  .   G4 .  .  .  F4 .  .  .
      E4 .  .  .  C#4 . .  .   A3 .  .  .  .  .  .  .
      D5 .  .  .  C5 .  .  .   A4 .  .  .  G4 .  .  .
      F4 .  .  .  G4 .  A4 .   E4 .  .  .  .  .  .  .
      F4 .  .  .  A4 .  .  .   G4 .  .  .  F4 .  E4 .
      C#4 . .  .  E4 .  .  .   D4 .  .  .  .  .  .  .
    `),
    harmony: parseSteps(`
      .  .  .  .  .  .  .  .   .  .  .  .  .  .  F4 .
      D4 .  .  .  .  .  .  .   .  .  A3 .  C#4 . .  .
      .  .  .  .  .  .  .  .   .  .  .  .  .  .  D4 .
      .  .  .  .  .  .  .  .   .  .  E4 .  G4 .  .  .
      .  .  .  .  .  .  .  .   .  .  .  .  .  .  E4 .
      .  .  .  .  .  .  .  .   .  .  C#4 . E4 .  .  .
      .  .  .  .  .  .  .  .   .  .  .  .  .  .  .  .
      .  .  .  .  .  .  .  .   A3 .  .  .  .  .  .  .
    `),
    bass: parseSteps(`
      D2 .  .  .  .  .  A1 .   D2 .  .  .  F2 .  .  .
      D2 .  .  .  .  .  A1 .   C2 .  .  .  A1 .  .  .
      Bb1 . .  .  .  .  F2 .   G1 .  .  .  D2 .  .  .
      A1 .  .  .  .  .  E2 .   A1 .  .  .  E2 .  .  .
      D2 .  .  .  .  .  A1 .   C2 .  .  .  G1 .  .  .
      Bb1 . .  .  .  .  F2 .   A1 .  .  .  E2 .  .  .
      D2 .  .  .  F2 .  .  .   G1 .  .  .  Bb1 . .  .
      A1 .  .  .  E2 .  .  .   D2 .  .  .  .  .  .  .
    `),
    chords: parseSteps(`
      Dm9 . . . . . . .     . . . . Dm7 . . .
      Dm9 . . . . . . .     . . . . A7  . . .
      Bbmaj7 . . . . . . .  Gm7 . . . . . . .
      A7  . . . . . . .     . . . . A7  . . .
      Dm9 . . . . . . .     C6  . . . . . . .
      Bbmaj7 . . . . . . .  A7  . . . . . . .
      Dm7 . . . . . . .     Gm7 . . . . . . .
      A7  . . . . . . .     Dm9 . . . . . . .
    `),
    pad: parseSteps(`
      Dm9 . . . . . . .     . . . . . . . .
      Dm9 . . . . . . .     A7  . . . . . . .
      Bbmaj7 . . . . . . .  Gm7 . . . . . . .
      A7  . . . . . . .     . . . . . . . .
      Dm9 . . . . . . .     C6  . . . . . . .
      Bbmaj7 . . . . . . .  A7  . . . . . . .
      Dm7 . . . . . . .     Gm7 . . . . . . .
      A7  . . . . . . .     Dm9 . . . . . . .
    `),
    drums: parseSteps(`
      K  .  .  .  B  .  .  S   K  .  .  .  N  .  .  .
      K  .  .  .  B  .  .  S   K  .  .  .  N  .  B  .
      K  .  .  .  B  .  .  S   K  .  .  .  N  .  .  .
      K  .  .  .  B  .  .  .   K  .  B  .  N  .  .  .
      K  .  .  .  B  .  .  S   K  .  .  .  N  .  .  .
      K  .  .  .  B  .  .  S   K  .  .  .  N  .  B  .
      K  .  .  .  B  .  .  S   K  .  .  .  N  .  .  .
      K  .  .  .  B  .  .  .   K  .  .  .  .  .  .  .
    `),
  },

  // Stage 1-4 Prism Vortex: funky, cosmic chill-wave Star Road groove (C Lydian, 126 BPM, 128 steps = 8 bars)
  vortex: {
    bpm: 126,
    swing: 0.1,
    loop: true,
    steps: 128,
    leadVoice: 'rhodes',
    harmonyVoice: 'marimba',
    bassVoice: 'bass',
    chordVoice: 'rhodes',
    padVoice: 'pad',
    lead: parseSteps(`
      E4 .  .  G4 .  B4 .  .   F#4 . .  A4 .  B4 .  .
      G4 .  .  B4 .  D5 .  .   B4 .  .  .  .  .  .  .
      E5 .  .  D5 .  B4 .  G4  A4 .  .  F#4 . D4 .  .
      G4 .  .  B4 .  A4 .  F#4 E4 .  .  .  .  .  .  .
      C5 .  .  B4 .  A4 .  G4  E4 .  .  G4 .  B4 .  .
      A4 .  .  G4 .  F4 .  E4  G4 .  .  .  .  .  .  .
      E5 .  .  D5 .  C5 .  B4  A4 .  .  B4 .  D5 .  .
      B4 .  .  A4 .  F#4 . .   G4 .  .  .  .  .  .  .
    `),
    harmony: parseSteps(`
      .  .  .  .  .  .  G4 .   .  .  .  .  .  .  F#4 .
      .  .  .  .  .  .  B4 .   .  .  G4 .  E4 .  .  .
      .  .  .  .  .  .  .  .   .  .  .  .  .  .  F#4 .
      .  .  .  .  .  .  .  .   .  .  B4 .  G4 .  .  .
      .  .  .  .  .  .  .  .   .  .  .  .  .  .  G4 .
      .  .  .  .  .  .  .  .   .  .  D4 .  G4 .  .  .
      .  .  .  .  .  .  .  .   .  .  .  .  .  .  A4 .
      .  .  .  .  .  .  .  .   .  .  D4 .  G4 .  .  .
    `),
    bass: parseSteps(`
      C2 .  C3 .  .  G2 .  .   D2 .  D3 .  .  A2 .  .
      E2 .  E3 .  .  B2 .  .   B1 .  B2 .  .  F#2 . .
      C2 .  C3 .  .  G2 .  B2  D2 .  D3 .  .  A2 .  .
      E2 .  E3 .  .  B2 .  .   B1 .  B2 .  .  D2 .  .
      F2 .  F3 .  .  C2 .  .   E2 .  E3 .  .  B1 .  .
      D2 .  D3 .  .  A1 .  .   G2 .  G3 .  .  D2 .  .
      C2 .  C3 .  .  G2 .  .   D2 .  D3 .  .  A2 .  .
      E2 .  E3 .  .  B2 .  .   D2 .  .  .  G2 .  .  .
    `),
    chords: parseSteps(`
      Cmaj9 . . . . . Cmaj7 .   D6 . . . . . D6 .
      Em9   . . . . . Em9   .   Bm7 . . . . . Bm7 .
      Cmaj9 . . . . . Cmaj7 .   D6 . . . . . D6 .
      Em9   . . . . . Em9   .   Bm7 . . . . . D6 .
      Fmaj7 . . . . . Fmaj7 .   Em7 . . . . . Em7 .
      Dm9   . . . . . Dm7   .   G9 . . . . . G7 .
      Cmaj9 . . . . . Cmaj7 .   D6 . . . . . D6 .
      Em9   . . . . . Em9   .   D6 . . . . . . .
    `),
    pad: parseSteps(`
      Cmaj9 . . . . . . .   D6 . . . . . . .
      Em9   . . . . . . .   Bm7 . . . . . . .
      Cmaj9 . . . . . . .   D6 . . . . . . .
      Em9   . . . . . . .   Bm7 . . . . . . .
      Fmaj7 . . . . . . .   Em7 . . . . . . .
      Dm9   . . . . . . .   G9  . . . . . . .
      Cmaj9 . . . . . . .   D6 . . . . . . .
      Em9   . . . . . . .   D6 . . . . . . .
    `),
    drums: parseSteps(`
      K  .  .  S  N  .  .  S   .  .  K  S  N  .  B  .
      K  .  .  S  N  .  .  S   .  .  B  S  N  .  .  .
      K  .  .  S  N  .  .  S   .  .  K  S  N  .  B  .
      K  .  .  S  N  .  B  .   .  .  K  .  N  .  S  .
      K  .  .  S  N  .  .  S   .  .  K  S  N  .  B  .
      K  .  .  S  N  .  .  S   .  .  K  S  N  .  B  .
      K  .  .  S  N  .  .  S   .  .  K  S  N  .  B  .
      K  .  .  S  N  .  B  .   K  .  .  .  N  .  .  .
    `),
  },

  // King Clackback Boss Theme: driving, heroic smooth low-brass & dramatic velvet strings (E minor, 136 BPM, 128 steps = 8 bars)
  boss: {
    bpm: 136,
    swing: 0.0,
    loop: true,
    steps: 128,
    leadVoice: 'brass',
    harmonyVoice: 'ocarina',
    bassVoice: 'bass',
    chordVoice: 'rhodes',
    padVoice: 'pad',
    lead: parseSteps(`
      E4 .  .  G4 B4 .  .  A4  G4 .  F#4 . E4 .  B3 .
      C4 .  .  E4 G4 .  .  F#4 D#4 . .  .  B3 .  .  .
      E4 .  .  G4 B4 .  .  C5  A4 .  G4 .  F#4 . E4 .
      F4 .  .  A4 G4 .  .  F4  D#4 . .  .  .  .  .  .
      B4 .  .  A4 G4 .  .  E4  C5 .  .  B4 A4 .  G4 .
      A4 .  .  G4 F#4 . .  E4  B4 .  .  .  F#4 . .  .
      E4 .  G4 B4 D5 .  .  C5  B4 .  A4 .  G4 .  F#4 .
      G4 .  .  A4 B4 .  .  D#4 E4 .  .  .  .  .  .  .
    `),
    harmony: parseSteps(`
      .  .  .  .  G4 .  .  .   .  .  .  .  B3 .  .  .
      .  .  .  .  E4 .  .  .   .  .  F#4 . B4 .  .  .
      .  .  .  .  G4 .  .  .   E4 .  .  .  D4 .  .  .
      .  .  .  .  C4 .  .  .   B3 .  .  .  F#4 . .  .
      G4 .  .  .  E4 .  .  .   A4 .  .  .  E4 .  .  .
      F#4 . .  .  D4 .  .  .   F#4 . .  .  D#4 . .  .
      .  .  .  .  B4 .  .  A4  G4 .  F#4 . E4 .  D4 .
      E4 .  .  F#4 F#4 . . .   B3 .  .  .  .  .  .  .
    `),
    bass: parseSteps(`
      E2 .  E2 .  B1 .  E2 .   E2 .  G2 .  B2 .  G2 .
      C2 .  C2 .  G1 .  C2 .   B1 .  F#2 . B1 .  D#2 .
      E2 .  E2 .  B1 .  E2 .   A1 .  E2 .  A1 .  G2 .
      F2 .  F2 .  C2 .  F2 .   B1 .  F#2 . B2 .  F#2 .
      E2 .  B1 .  E2 .  G2 .   C2 .  G1 .  C2 .  E2 .
      A1 .  E2 .  A1 .  C2 .   B1 .  F#2 . B1 .  D#2 .
      E2 .  G2 .  B2 .  A2 .   C2 .  E2 .  A1 .  G1 .
      B1 .  D#2 . F#2 . B1 .   E2 .  B1 .  E2 .  .  .
    `),
    chords: parseSteps(`
      Em . . . . . Em .     . . . . Em . . .
      Cmaj7 . . . . . Cmaj7 . B7 . . . . . B7 .
      Em . . . . . Em .     Am7 . . . . . Am7 .
      Fmaj7 . . . . . Fmaj7 . B7 . . . . . B7 .
      Em7 . . . . . Em7 .   Cmaj7 . . . . . Cmaj7 .
      Am7 . . . . . Am7 .   B7 . . . . . B7 .
      Em . . . . . Em .     Cmaj7 . . . Am7 . . .
      B7 . . . . . B7 .     Em . . . . . . .
    `),
    pad: parseSteps(`
      Em . . . . . . .      . . . . . . . .
      Cmaj7 . . . . . . .   B7 . . . . . . .
      Em . . . . . . .      Am7 . . . . . . .
      Fmaj7 . . . . . . .   B7 . . . . . . .
      Em7 . . . . . . .     Cmaj7 . . . . . . .
      Am7 . . . . . . .     B7 . . . . . . .
      Em . . . . . . .      Cmaj7 . . . . . . .
      B7 . . . . . . .      Em . . . . . . .
    `),
    drums: parseSteps(`
      K  .  S  .  N  .  K  .   K  .  S  .  N  .  B  .
      K  .  S  .  N  .  K  .   K  .  B  .  N  .  B  .
      K  .  S  .  N  .  K  .   K  .  S  .  N  .  K  .
      K  .  S  .  N  .  K  .   K  .  B  .  N  .  N  .
      K  .  S  .  N  .  K  .   K  .  S  .  N  .  B  .
      K  .  S  .  N  .  K  .   K  .  B  .  N  .  B  .
      K  .  S  .  N  .  K  .   K  .  S  .  N  .  K  .
      K  .  B  .  N  .  B  .   K  .  .  .  .  .  .  .
    `),
  },

  // Stage Clear: warm celebratory brass & Rhodes fanfare (one-shot, C major, 132 BPM, 32 steps)
  clear: {
    bpm: 132,
    swing: 0.04,
    loop: false,
    steps: 32,
    leadVoice: 'brass',
    harmonyVoice: 'marimba',
    bassVoice: 'bass',
    chordVoice: 'rhodes',
    padVoice: 'pad',
    lead: parseSteps(`
      C4 E4 G4 C5 .  G4 C5 .   F4 A4 C5 D5 .  .  C5 B4
      C5 .  D5 .  E5 .  D5 .   C5 .  .  .  .  .  .  .
    `),
    harmony: parseSteps(`
      .  .  .  G4 .  .  G4 .   .  .  .  A4 .  .  G4 F4
      G4 .  A4 .  G4 .  F4 .   E4 .  G4 .  C5 .  .  .
    `),
    bass: parseSteps(`
      C2 .  G2 .  C3 .  G2 .   F2 .  C3 .  F2 .  G2 .
      C2 .  F2 .  G2 .  G2 .   C2 .  .  .  .  .  .  .
    `),
    chords: parseSteps(`
      Cmaj7 . . . Cmaj7 . . .  Fmaj7 . . . Fmaj7 . G6 .
      Cmaj7 . F6 . G9 . G7 .   Cmaj9 . . . . . . .
    `),
    pad: parseSteps(`
      Cmaj7 . . . . . . .      Fmaj7 . . . . . . .
      Cmaj7 . . . G9 . . .     Cmaj9 . . . . . . .
    `),
    drums: parseSteps(`
      K  .  S  .  N  .  S  .   K  .  B  .  N  .  B  .
      K  .  B  .  K  .  N  .   K  .  .  .  .  .  .  .
    `),
  },

  // Grand Victory Fanfare: warm island brass, ocarina & Rhodes celebration (one-shot, F major, 126 BPM, 48 steps)
  victory: {
    bpm: 126,
    swing: 0.08,
    loop: false,
    steps: 48,
    leadVoice: 'brass',
    harmonyVoice: 'ocarina',
    bassVoice: 'bass',
    chordVoice: 'rhodes',
    padVoice: 'pad',
    lead: parseSteps(`
      F4 .  A4 C5 F5 .  E5 D5  C5 .  A4 .  G4 A4 Bb4 .
      A4 .  G4 F4 E4 .  G4 C5  D5 .  C5 Bb4 A4 . G4 .
      F4 A4 C5 F5 .  .  E5 D5  E5 .  D5 C5 F5 .  .  .
    `),
    harmony: parseSteps(`
      C4 .  F4 A4 C5 .  .  .   A4 .  F4 .  E4 .  G4 .
      F4 .  E4 D4 C4 .  E4 G4  Bb4 . A4 G4 F4 .  E4 .
      C4 .  F4 A4 C5 .  .  .   Bb4 . A4 G4 A4 .  C5 .
    `),
    bass: parseSteps(`
      F2 .  C2 .  F2 .  C2 .   A1 .  F2 .  G2 .  C2 .
      F2 .  D2 .  C2 .  E2 .   Bb1 . F2 .  C2 .  C2 .
      F2 .  C2 .  D2 .  A1 .   Bb1 . C2 .  F2 .  .  .
    `),
    chords: parseSteps(`
      Fmaj7 . . . Fmaj7 . . .  Dm7 . . .   Gm7 . C9 .
      F6 .  Dm7 . C6 .  C9 .   Bbmaj7 . . . C9 . C7 .
      Fmaj7 . . . Dm7 . . .    Bbmaj7 . C9 . Fmaj9 . . .
    `),
    pad: parseSteps(`
      Fmaj7 . . . . . . .      Dm7 . . . Gm7 . C9 .
      Fmaj7 . . . C6 . . .     Bbmaj7 . . . C9 . . .
      Fmaj7 . . . Dm7 . . .    Bbmaj7 . C9 . Fmaj9 . . .
    `),
    drums: parseSteps(`
      K  .  S  .  N  .  S  .   K  .  S  .  N  .  B  .
      K  .  S  .  N  .  S  .   K  .  B  .  N  .  B  .
      K  .  S  .  N  .  S  .   K  .  N  .  K  .  .  .
    `),
  },

  // Game Over: warm, sympathetic descending Rhodes & ocarina cadence (one-shot, C minor, 102 BPM, 24 steps)
  gameover: {
    bpm: 102,
    swing: 0.0,
    loop: false,
    steps: 24,
    leadVoice: 'ocarina',
    harmonyVoice: 'rhodes',
    bassVoice: 'bass',
    chordVoice: 'rhodes',
    padVoice: 'pad',
    lead: parseSteps(`
      G4 .  F#4 . F4 .  E4 .   Eb4 . D4 .  C4 .  .  .
      G3 .  B3 .  C4 .  .  .
    `),
    harmony: parseSteps(`
      Eb4 . D4 .  C4 .  B3 .   C4 .  B3 .  G3 .  .  .
      .  .  F3 .  Eb3 . .  .
    `),
    bass: parseSteps(`
      C2 .  .  .  G1 .  .  .   Ab1 . .  .  G1 .  .  .
      G1 .  G1 .  C2 .  .  .
    `),
    chords: parseSteps(`
      Cm7 . . .   G7 .  .  .   Abmaj7 . . . G7 . . .
      G7  . . .   Cm7 . .  .
    `),
    pad: parseSteps(`
      Cm7 . . .   G7 .  .  .   Abmaj7 . . . G7 . . .
      G7  . . .   Cm7 . .  .
    `),
    drums: parseSteps(`
      K  .  .  .  .  .  .  .   K  .  .  .  .  .  .  .
      .  .  .  .  K  .  .  .
    `),
  },
};

const STOMP_SCALE = [0, 2, 4, 5, 7, 9, 11, 12];
const VALID_TRIPPY_MODES = new Set(['none', 'dizzy', 'moonbounce', 'hyper', 'elastic']);

function getAudioContextCtor() {
  if (typeof globalThis === 'undefined') return null;
  return globalThis.AudioContext || globalThis.webkitAudioContext || null;
}

export function createAudioEngine() {
  let ctx = null;
  let masterGain = null;
  let musicBus = null;
  let musicFilter = null;
  let musicTrackGain = null;
  let echoDelay = null;
  let echoWet = null;
  let echoFeedback = null;
  let trippyDetuneLfo = null;
  let trippyDetuneGain = null;
  let trippyFilterLfo = null;
  let trippyFilterLfoGain = null;
  let sfxBus = null;
  let noiseBuffer = null;
  let softNoiseBuffer = null;

  let muted = false;
  let suspendedByBackground = false;
  let currentTrack = null;
  let isPlaying = false;
  let schedulerId = null;
  let stepIndex = 0;
  let nextStepTime = 0;
  let lastSkidTime = -1;

  // Trippy / Dream Surge modulation state
  let trippyMode = 'none';
  let trippyIntensity = 0;
  let tempoScale = 1.0;

  // Relaxed, cozy musical bed (~0.24) so SFX always pop clearly above warm music
  const MASTER_LEVEL = 0.56;
  const MUSIC_BUS_LEVEL = 0.24;
  const SFX_BUS_LEVEL = 0.88;
  const BASE_MUSIC_CUTOFF = 1850;
  const BASE_MUSIC_Q = 0.55;
  const LOOKAHEAD_MS = 25;
  const SCHEDULE_AHEAD_SEC = 0.12;

  function rampParam(param, value, timeSec = 0.14) {
    if (!ctx || !param) return;
    const now = ctx.currentTime;
    try {
      param.cancelScheduledValues(now);
      param.setValueAtTime(param.value, now);
      param.linearRampToValueAtTime(value, now + timeSec);
    } catch {
      param.value = value;
    }
  }

  function applyTrippyAudioParams() {
    const t = trippyMode === 'none' ? 0 : trippyIntensity;

    // Smooth tempo scaling (applies immediately in scheduler even without AudioContext)
    if (trippyMode === 'hyper' && t > 0) {
      tempoScale = 1 + 0.18 * t;
    } else if (trippyMode === 'dizzy' && t > 0) {
      tempoScale = 1 - 0.04 * t;
    } else if (trippyMode === 'moonbounce' && t > 0) {
      tempoScale = 1 - 0.03 * t;
    } else {
      tempoScale = 1.0;
    }

    if (!ctx || !musicFilter) return;

    // Cozy warm SPC700 defaults
    let filterFreq = BASE_MUSIC_CUTOFF;
    let filterQ = BASE_MUSIC_Q;
    let filterLfoFreq = 0.75;
    let filterLfoDepth = 0;
    let detuneLfoFreq = 1.85;
    let detuneDepth = 0;
    let wet = 0.16;
    let feedback = 0.24;
    let delayTime = 0.195;

    if (t > 0) {
      switch (trippyMode) {
        case 'dizzy':
          // Playful gentle woozy vibrato (±32 cents) + warm lowpass sweep — never ear-piercing
          detuneLfoFreq = 1.85;
          detuneDepth = 32 * t;
          filterFreq = BASE_MUSIC_CUTOFF - 750 * t;
          filterQ = BASE_MUSIC_Q + 0.95 * t;
          filterLfoFreq = 0.75;
          filterLfoDepth = 420 * t;
          wet = 0.16 + 0.11 * t;
          feedback = 0.24 + 0.14 * t;
          delayTime = 0.215;
          break;
        case 'moonbounce':
          // Lush, airy DKC-style chamber echo + gentle shimmer detune
          detuneLfoFreq = 0.65;
          detuneDepth = 12 * t;
          filterFreq = BASE_MUSIC_CUTOFF + 550 * t;
          filterQ = 0.7;
          filterLfoFreq = 0.4;
          filterLfoDepth = 240 * t;
          wet = 0.16 + 0.2 * t;
          feedback = 0.24 + 0.26 * t;
          delayTime = 0.195 + 0.065 * t;
          break;
        case 'hyper':
          // Smooth exciting fever rush with bright-warm presence
          detuneLfoFreq = 3.6;
          detuneDepth = 5 * t;
          filterFreq = BASE_MUSIC_CUTOFF + 750 * t;
          filterQ = 0.85;
          filterLfoFreq = 2.4;
          filterLfoDepth = 160 * t;
          wet = 0.13;
          feedback = 0.18;
          delayTime = 0.14;
          break;
        case 'chrono':
        case 'elastic':
          // Dreamy crystalline bullet-time resonance — distinct from Moonbounce & Hyper
          detuneLfoFreq = 1.1;
          detuneDepth = 18 * t;
          filterFreq = 1380;
          filterQ = BASE_MUSIC_Q + 3.2 * t;
          filterLfoFreq = 0.85;
          filterLfoDepth = 520 * t;
          wet = 0.24 + 0.16 * t;
          feedback = 0.34 + 0.16 * t;
          delayTime = 0.245;
          break;
        default:
          break;
      }
    }

    rampParam(musicFilter.frequency, filterFreq, 0.16);
    rampParam(musicFilter.Q, filterQ, 0.16);
    if (trippyFilterLfo) rampParam(trippyFilterLfo.frequency, filterLfoFreq, 0.16);
    if (trippyFilterLfoGain) rampParam(trippyFilterLfoGain.gain, filterLfoDepth, 0.16);
    if (trippyDetuneLfo) rampParam(trippyDetuneLfo.frequency, detuneLfoFreq, 0.16);
    if (trippyDetuneGain) rampParam(trippyDetuneGain.gain, detuneDepth, 0.16);
    if (echoWet) rampParam(echoWet.gain, wet, 0.2);
    if (echoFeedback) rampParam(echoFeedback.gain, feedback, 0.2);
    if (echoDelay) rampParam(echoDelay.delayTime, delayTime, 0.24);
  }

  function attachTrippyDetune(osc) {
    if (!trippyDetuneGain || !osc || !osc.detune) return;
    try {
      trippyDetuneGain.connect(osc.detune);
      osc.onended = () => {
        try {
          if (typeof trippyDetuneGain.disconnect === 'function') {
            trippyDetuneGain.disconnect(osc.detune);
          }
        } catch {
          // Safe in minimal mocks
        }
      };
    } catch {
      // Safe if mock connect ignores AudioParam
    }
  }

  function createNoiseBuffers(audioCtx) {
    try {
      const length = Math.floor(audioCtx.sampleRate * 1.2);
      const white = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
      const pink = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
      const wData = white.getChannelData(0);
      const pData = pink.getChannelData(0);

      let seed = 0x51a7c3d1;
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < length; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const w = (seed / 0xffffffff) * 2 - 1;
        wData[i] = w;
        // Soft 1/f pink-ish noise for warm brushed percussion (zero static hiss!)
        b0 = 0.99765 * b0 + w * 0.099046;
        b1 = 0.96300 * b1 + w * 0.2965164;
        b2 = 0.57000 * b2 + w * 1.0526913;
        pData[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.1848) * 0.22));
      }
      noiseBuffer = white;
      softNoiseBuffer = pink;
    } catch {
      noiseBuffer = null;
      softNoiseBuffer = null;
    }
  }

  function ensureContext() {
    if (ctx) return ctx;
    const Ctor = getAudioContextCtor();
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
    } catch {
      ctx = null;
      return null;
    }

    // Master output bus
    masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(muted ? 0 : MASTER_LEVEL, ctx.currentTime);
    masterGain.connect(ctx.destination);

    // Warm, cozy SPC700-inspired music bus with gentle 1850 Hz lowpass roll-off
    musicFilter = ctx.createBiquadFilter();
    musicFilter.type = 'lowpass';
    musicFilter.frequency.setValueAtTime(BASE_MUSIC_CUTOFF, ctx.currentTime);
    musicFilter.Q.setValueAtTime(BASE_MUSIC_Q, ctx.currentTime);

    musicBus = ctx.createGain();
    musicBus.gain.setValueAtTime(MUSIC_BUS_LEVEL, ctx.currentTime);
    musicBus.connect(musicFilter);
    musicFilter.connect(masterGain);

    // Smooth trippy LFOs for gentle dizzy pitch wobble and warm filter sweep
    try {
      trippyDetuneLfo = ctx.createOscillator();
      trippyDetuneLfo.type = 'sine';
      trippyDetuneLfo.frequency.setValueAtTime(1.85, ctx.currentTime);
      trippyDetuneGain = ctx.createGain();
      trippyDetuneGain.gain.setValueAtTime(0, ctx.currentTime);
      trippyDetuneLfo.connect(trippyDetuneGain);
      trippyDetuneLfo.start(ctx.currentTime);

      trippyFilterLfo = ctx.createOscillator();
      trippyFilterLfo.type = 'sine';
      trippyFilterLfo.frequency.setValueAtTime(0.75, ctx.currentTime);
      trippyFilterLfoGain = ctx.createGain();
      trippyFilterLfoGain.gain.setValueAtTime(0, ctx.currentTime);
      trippyFilterLfo.connect(trippyFilterLfoGain);
      trippyFilterLfoGain.connect(musicFilter.frequency);
      trippyFilterLfo.start(ctx.currentTime);
    } catch {
      trippyDetuneLfo = null;
      trippyDetuneGain = null;
      trippyFilterLfo = null;
      trippyFilterLfoGain = null;
    }

    // Lush DKC / SPC700 velvety hall echo (warmly filtered at 1150 Hz)
    if (typeof ctx.createDelay === 'function') {
      try {
        echoDelay = ctx.createDelay(0.6);
        echoDelay.delayTime.setValueAtTime(0.195, ctx.currentTime);
        const echoFilter = ctx.createBiquadFilter();
        echoFilter.type = 'lowpass';
        echoFilter.frequency.setValueAtTime(1150, ctx.currentTime);
        echoWet = ctx.createGain();
        echoWet.gain.setValueAtTime(0.16, ctx.currentTime);
        echoFeedback = ctx.createGain();
        echoFeedback.gain.setValueAtTime(0.24, ctx.currentTime);

        musicBus.connect(echoDelay);
        echoDelay.connect(echoFilter);
        echoFilter.connect(echoWet);
        echoWet.connect(masterGain);
        echoFilter.connect(echoFeedback);
        echoFeedback.connect(echoDelay);
      } catch {
        echoDelay = null;
        echoWet = null;
        echoFeedback = null;
      }
    }

    // Crisp, clear SFX bus (pops gently above the warm music bed)
    const sfxFilter = ctx.createBiquadFilter();
    sfxFilter.type = 'lowpass';
    sfxFilter.frequency.setValueAtTime(6800, ctx.currentTime);
    sfxFilter.Q.setValueAtTime(0.5, ctx.currentTime);

    sfxBus = ctx.createGain();
    sfxBus.gain.setValueAtTime(SFX_BUS_LEVEL, ctx.currentTime);
    sfxBus.connect(sfxFilter);
    sfxFilter.connect(masterGain);

    musicTrackGain = createTrackGain();
    createNoiseBuffers(ctx);
    applyTrippyAudioParams();
    return ctx;
  }

  function createTrackGain() {
    if (!ctx || !musicBus) return null;
    const g = ctx.createGain();
    g.gain.setValueAtTime(1, ctx.currentTime);
    g.connect(musicBus);
    return g;
  }

  function applyGainMute(instant = false) {
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime;
    const target = muted || suspendedByBackground ? 0 : MASTER_LEVEL;
    try {
      masterGain.gain.cancelScheduledValues(now);
      if (instant) {
        masterGain.gain.setValueAtTime(target, now);
      } else {
        masterGain.gain.setValueAtTime(masterGain.gain.value, now);
        masterGain.gain.linearRampToValueAtTime(target, now + 0.03);
      }
    } catch {
      masterGain.gain.value = target;
    }
  }

  // ============================================================================
  // WARM, COZY SPC700-INSPIRED SYNTHESIZER VOICES (ZERO HARSH BUZZ OR CLICKS)
  // ============================================================================
  function playVoice(voice, freq, time, dur, dest, vol = 0.22) {
    if (!ctx || !dest || !freq || freq <= 0) return;

    if (voice === 'marimba') {
      // Wooden Marimba / Kalimba: pure sine fundamental + gentle short 2nd harmonic, soft 8ms attack
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const g2 = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq * 2, time);
      attachTrippyDetune(osc1);
      attachTrippyDetune(osc2);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(1850, freq * 3.4), time);

      const decay = Math.max(0.24, Math.min(0.65, dur * 1.45));
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol * 0.92, time + 0.009);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + decay);

      g2.gain.setValueAtTime(0.0001, time);
      g2.gain.linearRampToValueAtTime(vol * 0.2, time + 0.008);
      g2.gain.exponentialRampToValueAtTime(0.0001, time + Math.min(0.11, decay * 0.35));

      osc1.connect(gain);
      osc2.connect(g2);
      g2.connect(filter);
      gain.connect(filter);
      filter.connect(dest);

      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + decay + 0.03);
      osc2.stop(time + Math.min(0.14, decay * 0.45) + 0.03);
      return;
    }

    if (voice === 'rhodes') {
      // Warm Electric Piano / Rhodes: smooth sine + mellow triangle + whisper-soft bell tine
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const tine = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g1 = ctx.createGain();
      const g2 = ctx.createGain();
      const gTine = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';
      tine.type = 'sine';
      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq, time);
      osc2.detune.setValueAtTime(3.5, time);
      tine.frequency.setValueAtTime(freq * 3, time);
      attachTrippyDetune(osc1);
      attachTrippyDetune(osc2);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(1900, freq * 4.2), time);
      filter.frequency.exponentialRampToValueAtTime(Math.max(520, freq * 2.0), time + Math.min(0.35, dur + 0.1));

      const rel = Math.max(0.16, Math.min(0.38, dur * 0.65));
      const peak = vol * 0.72;
      const sustain = peak * 0.48;

      g1.gain.setValueAtTime(0.0001, time);
      g1.gain.linearRampToValueAtTime(peak, time + 0.011);
      g1.gain.exponentialRampToValueAtTime(Math.max(0.0001, sustain), time + Math.min(0.18, dur * 0.7 + 0.05));
      g1.gain.exponentialRampToValueAtTime(0.0001, time + dur + rel);

      g2.gain.setValueAtTime(0.0001, time);
      g2.gain.linearRampToValueAtTime(peak * 0.32, time + 0.012);
      g2.gain.exponentialRampToValueAtTime(0.0001, time + dur + rel * 0.85);

      gTine.gain.setValueAtTime(0.0001, time);
      gTine.gain.linearRampToValueAtTime(peak * 0.06, time + 0.006);
      gTine.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);

      osc1.connect(g1);
      osc2.connect(g2);
      tine.connect(gTine);
      g1.connect(filter);
      g2.connect(filter);
      gTine.connect(filter);
      filter.connect(dest);

      osc1.start(time);
      osc2.start(time);
      tine.start(time);
      osc1.stop(time + dur + rel + 0.03);
      osc2.stop(time + dur + rel + 0.03);
      tine.stop(time + 0.075);
      return;
    }

    if (voice === 'ocarina') {
      // Soft Ocarina / Flute Lead: pure sine + faint breathy triangle with gentle delayed vibrato
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const vib = ctx.createOscillator();
      const vibGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const g2 = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq, time);
      osc2.detune.setValueAtTime(-2.5, time);
      attachTrippyDetune(osc1);
      attachTrippyDetune(osc2);

      // Gentle expressive vibrato fading in on sustained notes
      vib.type = 'sine';
      vib.frequency.setValueAtTime(4.8, time);
      vibGain.gain.setValueAtTime(0.0001, time);
      vibGain.gain.linearRampToValueAtTime(dur > 0.25 ? 9 : 3, time + Math.min(0.18, dur * 0.6));
      vib.connect(vibGain);
      vibGain.connect(osc1.detune);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(1850, freq * 3.1), time);

      const attack = 0.024;
      const rel = 0.14;
      const peak = vol * 0.86;
      const sustain = peak * 0.72;

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(peak, time + attack);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, sustain), time + Math.max(attack + 0.04, dur * 0.6));
      gain.gain.setValueAtTime(Math.max(0.0001, sustain), time + dur);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + rel);

      g2.gain.setValueAtTime(0.18, time);

      osc1.connect(filter);
      osc2.connect(g2);
      g2.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      osc1.start(time);
      osc2.start(time);
      vib.start(time);
      const end = time + dur + rel + 0.03;
      osc1.stop(end);
      osc2.stop(end);
      vib.stop(end);
      return;
    }

    if (voice === 'bass') {
      // Mellow Fingered / Upright Bass: deep warm triangle + pure sine sub-body
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g2 = ctx.createGain();
      const gain = ctx.createGain();

      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(freq * 1.012, time);
      osc1.frequency.exponentialRampToValueAtTime(freq, time + 0.02);
      osc2.frequency.setValueAtTime(freq, time);
      attachTrippyDetune(osc1);
      attachTrippyDetune(osc2);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(480, time);
      filter.frequency.exponentialRampToValueAtTime(220, time + Math.min(0.2, dur));
      filter.Q.setValueAtTime(0.7, time);

      g2.gain.setValueAtTime(0.6, time);

      const rel = 0.085;
      const peak = vol * 1.1;
      const sustain = peak * 0.65;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(peak, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, sustain), time + Math.min(0.11, dur * 0.6 + 0.02));
      gain.gain.setValueAtTime(Math.max(0.0001, sustain), time + dur);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + rel);

      osc1.connect(filter);
      osc2.connect(g2);
      g2.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      osc1.start(time);
      osc2.start(time);
      const end = time + dur + rel + 0.03;
      osc1.stop(end);
      osc2.stop(end);
      return;
    }

    if (voice === 'brass') {
      // Smooth Heroic Low-Brass (French horn / warm trombone — zero harsh buzz)
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g2 = ctx.createGain();
      const gain = ctx.createGain();

      osc1.type = 'triangle';
      osc2.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq, time);
      osc1.detune.setValueAtTime(-3.5, time);
      osc2.detune.setValueAtTime(3.5, time);
      attachTrippyDetune(osc1);
      attachTrippyDetune(osc2);

      // Deep mellow low-pass keeps brass velvety and heroic, never shrill
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(1250, freq * 3.0), time);
      filter.frequency.exponentialRampToValueAtTime(Math.max(460, freq * 1.65), time + Math.min(0.28, dur));
      filter.Q.setValueAtTime(0.75, time);

      g2.gain.setValueAtTime(0.24, time);

      const attack = 0.022;
      const rel = 0.12;
      const peak = vol * 0.82;
      const sustain = peak * 0.72;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(peak, time + attack);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, sustain), time + Math.max(attack + 0.05, dur * 0.55));
      gain.gain.setValueAtTime(Math.max(0.0001, sustain), time + dur);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + rel);

      osc1.connect(filter);
      osc2.connect(g2);
      g2.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      osc1.start(time);
      osc2.start(time);
      const end = time + dur + rel + 0.03;
      osc1.stop(end);
      osc2.stop(end);
      return;
    }

    // Soft Velvet String Pad (slow-attack warm harmonic bed)
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq, time);
    osc1.detune.setValueAtTime(-4, time);
    osc2.detune.setValueAtTime(4, time);
    attachTrippyDetune(osc1);
    attachTrippyDetune(osc2);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, time);
    filter.Q.setValueAtTime(0.5, time);

    const attack = Math.min(0.11, dur * 0.35);
    const rel = 0.24;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + attack);
    gain.gain.setValueAtTime(vol * 0.88, time + dur);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + rel);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.42, time);

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc1.start(time);
    osc2.start(time);
    const end = time + dur + rel + 0.03;
    osc1.stop(end);
    osc2.stop(end);
  }

  function playChord(chordName, voice, time, dur, dest, vol = 0.11) {
    const notes = CHORDS[chordName];
    if (!notes) return;
    const perNoteVol = vol / Math.sqrt(notes.length);
    const strum = voice === 'pad' ? 0.0 : 0.009;
    for (let i = 0; i < notes.length; i++) {
      playVoice(voice, noteToFreq(notes[i]), time + i * strum, dur, dest, perNoteVol);
    }
  }

  function playDrum(kind, time, dest, vol = 0.17) {
    if (!ctx || !dest || !kind) return;

    if (kind === 'K') {
      // Soft, warm thumpy kick (pure sine, zero click!)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(108, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.09);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol * 1.15, time + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.125);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(time);
      osc.stop(time + 0.14);
      return;
    }

    if (kind === 'B') {
      // Warm woody bongo / rim tap (cozy island groove)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, time);
      osc.frequency.exponentialRampToValueAtTime(155, time + 0.06);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol * 0.52, time + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.075);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(time);
      osc.stop(time + 0.085);
      return;
    }

    if (kind === 'N') {
      // Gentle jazz-brushed snare (soft pink noise + warm low body — ZERO static blast!)
      const buf = softNoiseBuffer || noiseBuffer;
      if (buf) {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(980, time);
        filter.Q.setValueAtTime(1.1, time);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.linearRampToValueAtTime(vol * 0.45, time + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.075);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        src.start(time);
        src.stop(time + 0.085);
      }
      const body = ctx.createOscillator();
      const bGain = ctx.createGain();
      body.type = 'sine';
      body.frequency.setValueAtTime(165, time);
      body.frequency.exponentialRampToValueAtTime(112, time + 0.05);
      bGain.gain.setValueAtTime(0.0001, time);
      bGain.gain.linearRampToValueAtTime(vol * 0.34, time + 0.005);
      bGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.06);
      body.connect(bGain);
      bGain.connect(dest);
      body.start(time);
      body.stop(time + 0.07);
      return;
    }

    if (kind === 'S') {
      // Soft velvet brush / muted shaker (pink noise bandpassed warmly at 2600 Hz)
      const buf = softNoiseBuffer || noiseBuffer;
      if (!buf) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2600, time);
      filter.Q.setValueAtTime(1.4, time);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol * 0.22, time + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.036);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      src.start(time);
      src.stop(time + 0.045);
    }
  }

  // ============================================================================
  // LOOKAHEAD MUSIC SCHEDULER
  // ============================================================================
  function clearScheduler() {
    if (schedulerId !== null) {
      clearInterval(schedulerId);
      schedulerId = null;
    }
  }

  function stepDurationFor(track) {
    return 60 / (track.bpm * tempoScale) / 4; // 16th-note grid scaled smoothly by trippy tempo
  }

  function computeNoteSteps(arr, idx, maxHold = 4) {
    let hold = 1;
    for (let i = 1; i < maxHold; i++) {
      const nextIdx = idx + i;
      if (nextIdx >= arr.length) break;
      if (arr[nextIdx] !== null) break;
      hold++;
    }
    return hold;
  }

  function scheduleStep(track, idx, time, baseStepDur, dest) {
    const swingOffset = (idx % 2 === 1 && track.swing) ? baseStepDur * track.swing : 0;
    const t = time + swingOffset;

    if (track.lead && track.lead[idx]) {
      const hold = computeNoteSteps(track.lead, idx, 5);
      const dur = baseStepDur * hold * 0.9;
      playVoice(track.leadVoice || 'ocarina', noteToFreq(track.lead[idx]), t, dur, dest, 0.28);
    }

    if (track.harmony && track.harmony[idx]) {
      const hold = computeNoteSteps(track.harmony, idx, 4);
      const dur = baseStepDur * hold * 0.86;
      playVoice(track.harmonyVoice || 'marimba', noteToFreq(track.harmony[idx]), t, dur, dest, 0.15);
    }

    if (track.bass && track.bass[idx]) {
      const hold = computeNoteSteps(track.bass, idx, 4);
      const dur = baseStepDur * hold * 0.85;
      playVoice(track.bassVoice || 'bass', noteToFreq(track.bass[idx]), t, dur, dest, 0.27);
    }

    if (track.chords && track.chords[idx]) {
      const hold = computeNoteSteps(track.chords, idx, 4);
      const dur = baseStepDur * Math.max(1.8, hold * 0.72);
      playChord(track.chords[idx], track.chordVoice || 'rhodes', t, dur, dest, 0.13);
    }

    if (track.pad && track.pad[idx]) {
      const hold = computeNoteSteps(track.pad, idx, 8);
      const dur = baseStepDur * hold * 0.94;
      playChord(track.pad[idx], track.padVoice || 'pad', t, dur, dest, 0.085);
    }

    if (track.drums && track.drums[idx]) {
      playDrum(track.drums[idx], t, dest, 0.16);
    }
  }

  function schedulerTick() {
    if (!isPlaying || suspendedByBackground || !ctx || !currentTrack) return;
    const track = TRACKS[currentTrack];
    if (!track) return;

    const baseStepDur = stepDurationFor(track);
    const now = ctx.currentTime;

    if (nextStepTime < now - 0.25) {
      nextStepTime = now + 0.03;
    }

    while (nextStepTime < now + SCHEDULE_AHEAD_SEC) {
      if (stepIndex >= track.steps) {
        if (track.loop) {
          stepIndex = 0;
        } else {
          isPlaying = false;
          clearScheduler();
          return;
        }
      }

      scheduleStep(track, stepIndex, nextStepTime, baseStepDur, musicTrackGain);
      nextStepTime += baseStepDur;
      stepIndex++;
    }
  }

  function fadeOutCurrentTrackGain() {
    if (!ctx || !musicTrackGain) return;
    const oldGain = musicTrackGain;
    const now = ctx.currentTime;
    try {
      oldGain.gain.cancelScheduledValues(now);
      oldGain.gain.setValueAtTime(oldGain.gain.value, now);
      oldGain.gain.linearRampToValueAtTime(0.0001, now + 0.05);
    } catch {
      oldGain.gain.value = 0;
    }
    musicTrackGain = createTrackGain();
  }

  function startPlayback() {
    if (suspendedByBackground || !currentTrack || !TRACKS[currentTrack]) return;
    if (!ctx) return;

    clearScheduler();
    stepIndex = 0;
    nextStepTime = ctx.currentTime + 0.04;
    isPlaying = true;
    schedulerTick();
    schedulerId = setInterval(schedulerTick, LOOKAHEAD_MS);
  }

  // ============================================================================
  // CRISP, WARM SOUND EFFECTS (ALL 24 SFX)
  // ============================================================================
  function sfxTone({
    type = 'triangle',
    freqStart,
    freqEnd = freqStart,
    startOffset = 0,
    duration = 0.12,
    attack = 0.006,
    volume = 0.22,
    cutoff = 3800,
    detune = 0,
  }) {
    if (!ctx || !sfxBus) return;
    const t = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), t);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);
    }
    if (detune) osc.detune.setValueAtTime(detune, t);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + Math.min(attack, duration * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(sfxBus);

    osc.start(t);
    osc.stop(t + duration + 0.015);
  }

  function sfxNoise({
    startOffset = 0,
    duration = 0.08,
    volume = 0.2,
    filterType = 'bandpass',
    freqStart = 1800,
    freqEnd = freqStart,
    q = 1.0,
  }) {
    if (!ctx || !sfxBus || !noiseBuffer) return;
    const t = ctx.currentTime + startOffset;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(40, freqStart), t);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + duration);
    }
    filter.Q.setValueAtTime(q, t);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(sfxBus);

    src.start(t);
    src.stop(t + duration + 0.015);
  }

  function triggerSfx(name, opts = {}) {
    if (!ctx || !sfxBus) return;
    const now = ctx.currentTime;

    switch (name) {
      case 'jump': {
        sfxTone({ type: 'square', freqStart: 220, freqEnd: 560, duration: 0.14, volume: 0.13, cutoff: 2600 });
        sfxTone({ type: 'triangle', freqStart: 220, freqEnd: 590, duration: 0.15, volume: 0.22, cutoff: 3800 });
        break;
      }

      case 'spinJump': {
        const osc = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(310, now);
        osc.frequency.exponentialRampToValueAtTime(820, now + 0.19);

        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(34, now);
        lfoGain.gain.setValueAtTime(85, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(3600, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.26, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(sfxBus);

        osc.start(now);
        lfo.start(now);
        osc.stop(now + 0.22);
        lfo.stop(now + 0.22);

        sfxTone({ type: 'sine', freqStart: 460, freqEnd: 1040, duration: 0.12, volume: 0.1, cutoff: 3200 });
        break;
      }

      case 'coin': {
        const b5 = noteToFreq('B5');
        const e6 = noteToFreq('E6');
        sfxTone({ type: 'triangle', freqStart: b5, duration: 0.068, volume: 0.2, cutoff: 4600 });
        sfxTone({ type: 'sine', freqStart: b5, duration: 0.07, volume: 0.14, cutoff: 5200 });
        sfxTone({ type: 'triangle', freqStart: e6, startOffset: 0.062, duration: 0.25, volume: 0.2, cutoff: 4800 });
        sfxTone({ type: 'sine', freqStart: e6, startOffset: 0.062, duration: 0.27, volume: 0.15, cutoff: 5400 });
        break;
      }

      case 'medallion': {
        const notes = ['C6', 'E6', 'G6', 'C7'];
        notes.forEach((n, i) => {
          const f = noteToFreq(n);
          const offset = i * 0.065;
          const dur = i === notes.length - 1 ? 0.36 : 0.16;
          sfxTone({ type: 'triangle', freqStart: f, startOffset: offset, duration: dur, volume: 0.2, cutoff: 5600 });
          sfxTone({ type: 'sine', freqStart: f * 2, startOffset: offset, duration: dur * 0.6, volume: 0.06, cutoff: 6400 });
        });
        break;
      }

      case 'powerupAppear': {
        const notes = ['C4', 'E4', 'G4', 'B4', 'D5', 'G5'];
        notes.forEach((n, i) => {
          const f = noteToFreq(n);
          sfxTone({ type: 'triangle', freqStart: f, startOffset: i * 0.048, duration: 0.09, volume: 0.17, cutoff: 3200 });
          sfxTone({ type: 'sine', freqStart: f * 2, startOffset: i * 0.048, duration: 0.08, volume: 0.08, cutoff: 4200 });
        });
        break;
      }

      case 'powerup': {
        const run = ['C5', 'E5', 'G5', 'D5', 'F#5', 'A5', 'E5', 'G#5', 'B5', 'C6'];
        run.forEach((n, i) => {
          const f = noteToFreq(n);
          const isLast = i === run.length - 1;
          const offset = i * 0.046;
          const dur = isLast ? 0.32 : 0.085;
          sfxTone({ type: 'triangle', freqStart: f, startOffset: offset, duration: dur, volume: 0.18, cutoff: 4200 });
          sfxTone({ type: 'sine', freqStart: f, startOffset: offset, duration: dur, volume: 0.14, cutoff: 4800 });
        });
        sfxTone({ type: 'triangle', freqStart: noteToFreq('E6'), startOffset: 0.414, duration: 0.3, volume: 0.13, cutoff: 5200 });
        sfxTone({ type: 'sine', freqStart: noteToFreq('G6'), startOffset: 0.414, duration: 0.3, volume: 0.11, cutoff: 5200 });
        break;
      }

      case 'reserve': {
        const g5 = noteToFreq('G5');
        const c6 = noteToFreq('C6');
        sfxTone({ type: 'triangle', freqStart: g5, duration: 0.11, volume: 0.21, cutoff: 4600 });
        sfxTone({ type: 'sine', freqStart: g5 * 2, duration: 0.08, volume: 0.06, cutoff: 5400 });
        sfxTone({ type: 'triangle', freqStart: c6, startOffset: 0.075, duration: 0.22, volume: 0.22, cutoff: 5000 });
        sfxTone({ type: 'sine', freqStart: c6 * 2, startOffset: 0.075, duration: 0.16, volume: 0.07, cutoff: 5600 });
        break;
      }

      case 'stomp': {
        const rawCombo = Number.isFinite(opts.combo) ? opts.combo : 0;
        const combo = Math.max(0, Math.min(7, Math.floor(rawCombo)));
        const pitchMult = Math.pow(2, STOMP_SCALE[combo] / 12);

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(175 * pitchMult, now);
        osc.frequency.exponentialRampToValueAtTime(420 * pitchMult, now + 0.032);
        osc.frequency.exponentialRampToValueAtTime(135 * pitchMult, now + 0.105);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.3, now + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.115);

        osc.connect(gain);
        gain.connect(sfxBus);
        osc.start(now);
        osc.stop(now + 0.125);

        sfxNoise({ duration: 0.03, volume: 0.14, filterType: 'bandpass', freqStart: 1200 * pitchMult, q: 1.2 });
        if (combo >= 2) {
          sfxTone({
            type: 'sine',
            freqStart: 523.25 * pitchMult,
            startOffset: 0.02,
            duration: 0.12,
            volume: 0.12,
            cutoff: 5200,
          });
        }
        break;
      }

      case 'kick': {
        sfxTone({ type: 'triangle', freqStart: 400, freqEnd: 125, duration: 0.075, volume: 0.28, cutoff: 3000 });
        sfxTone({ type: 'square', freqStart: 240, freqEnd: 95, duration: 0.055, volume: 0.12, cutoff: 1800 });
        sfxNoise({ duration: 0.045, volume: 0.22, filterType: 'bandpass', freqStart: 1800, freqEnd: 850, q: 1.0 });
        break;
      }

      case 'bump': {
        sfxTone({ type: 'triangle', freqStart: 145, freqEnd: 62, duration: 0.095, volume: 0.3, cutoff: 620 });
        sfxTone({ type: 'sine', freqStart: 110, freqEnd: 50, duration: 0.1, volume: 0.24, cutoff: 480 });
        break;
      }

      case 'break': {
        sfxNoise({ duration: 0.14, volume: 0.28, filterType: 'bandpass', freqStart: 2000, freqEnd: 600, q: 0.7 });
        sfxNoise({ startOffset: 0.045, duration: 0.12, volume: 0.2, filterType: 'highpass', freqStart: 1200, freqEnd: 480, q: 0.8 });
        sfxTone({ type: 'square', freqStart: 300, freqEnd: 92, duration: 0.085, volume: 0.14, cutoff: 1600 });
        sfxTone({ type: 'triangle', freqStart: 225, freqEnd: 68, startOffset: 0.035, duration: 0.11, volume: 0.2, cutoff: 1300 });
        break;
      }

      case 'bounce': {
        const osc = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(165, now);
        osc.frequency.exponentialRampToValueAtTime(640, now + 0.22);

        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(24, now);
        lfoGain.gain.setValueAtTime(55, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.3, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

        osc.connect(gain);
        gain.connect(sfxBus);

        osc.start(now);
        lfo.start(now);
        osc.stop(now + 0.26);
        lfo.stop(now + 0.26);

        sfxTone({ type: 'sine', freqStart: 330, freqEnd: 920, duration: 0.18, volume: 0.1, cutoff: 4200 });
        break;
      }

      case 'checkpoint': {
        const notes = ['E5', 'G#5', 'B5'];
        notes.forEach((n, i) => {
          const f = noteToFreq(n);
          const off = i * 0.085;
          const dur = i === 2 ? 0.34 : 0.16;
          sfxTone({ type: 'triangle', freqStart: f, startOffset: off, duration: dur, volume: 0.19, cutoff: 4600 });
          sfxTone({ type: 'sine', freqStart: f, startOffset: off, duration: dur, volume: 0.13, cutoff: 5200 });
        });
        sfxTone({ type: 'sine', freqStart: noteToFreq('E6'), startOffset: 0.17, duration: 0.34, volume: 0.13, cutoff: 5800 });
        break;
      }

      case 'hurt': {
        sfxTone({ type: 'triangle', freqStart: 480, freqEnd: 290, startOffset: 0.0, duration: 0.095, volume: 0.2, cutoff: 2000 });
        sfxTone({ type: 'triangle', freqStart: 360, freqEnd: 210, startOffset: 0.085, duration: 0.095, volume: 0.2, cutoff: 1700 });
        sfxTone({ type: 'sine', freqStart: 260, freqEnd: 115, startOffset: 0.17, duration: 0.16, volume: 0.24, cutoff: 1400 });
        break;
      }

      case 'oneUp': {
        const notes = ['E5', 'G5', 'E6', 'C6', 'D6', 'G6'];
        notes.forEach((n, i) => {
          const f = noteToFreq(n);
          const off = i * 0.085;
          const dur = i === notes.length - 1 ? 0.3 : 0.11;
          sfxTone({ type: 'triangle', freqStart: f, startOffset: off, duration: dur, volume: 0.18, cutoff: 4800 });
          sfxTone({ type: 'sine', freqStart: f, startOffset: off, duration: dur, volume: 0.14, cutoff: 5400 });
        });
        break;
      }

      case 'bossHit': {
        sfxTone({ type: 'sine', freqStart: 155, freqEnd: 38, duration: 0.24, volume: 0.36, cutoff: 460 });
        sfxNoise({ duration: 0.22, volume: 0.28, filterType: 'lowpass', freqStart: 1600, freqEnd: 260, q: 1.4 });
        sfxTone({ type: 'sawtooth', freqStart: 250, freqEnd: 70, startOffset: 0.04, duration: 0.36, volume: 0.18, cutoff: 1100 });
        sfxTone({ type: 'triangle', freqStart: 242, freqEnd: 66, startOffset: 0.04, duration: 0.36, volume: 0.18, cutoff: 950, detune: -10 });
        break;
      }

      case 'goal': {
        sfxNoise({ duration: 0.11, volume: 0.16, filterType: 'bandpass', freqStart: 1200, freqEnd: 4000, q: 1.1 });
        const notes = ['C6', 'E6', 'G6', 'C7'];
        notes.forEach((n, i) => {
          const f = noteToFreq(n);
          sfxTone({ type: 'triangle', freqStart: f, startOffset: i * 0.045, duration: 0.24, volume: 0.19, cutoff: 5400 });
          sfxTone({ type: 'sine', freqStart: f, startOffset: i * 0.045, duration: 0.2, volume: 0.11, cutoff: 6000 });
        });
        break;
      }

      case 'skid': {
        if (lastSkidTime >= 0 && now - lastSkidTime < 0.075) return;
        lastSkidTime = now;
        sfxNoise({ duration: 0.055, volume: 0.13, filterType: 'bandpass', freqStart: 2200, freqEnd: 3400, q: 2.0 });
        break;
      }

      case 'select': {
        sfxTone({ type: 'triangle', freqStart: noteToFreq('A5'), duration: 0.04, volume: 0.18, cutoff: 4400 });
        sfxTone({ type: 'sine', freqStart: noteToFreq('D6'), startOffset: 0.032, duration: 0.055, volume: 0.15, cutoff: 4800 });
        break;
      }

      case 'pause': {
        const notes = ['E6', 'C6', 'E6', 'C6'];
        notes.forEach((n, i) => {
          const f = noteToFreq(n);
          sfxTone({ type: 'triangle', freqStart: f, startOffset: i * 0.055, duration: 0.052, volume: 0.15, cutoff: 4200 });
          sfxTone({ type: 'sine', freqStart: f, startOffset: i * 0.055, duration: 0.055, volume: 0.13, cutoff: 4800 });
        });
        break;
      }

      case 'prismBloom': {
        // Sparkling 6-note psychedelic rising arpeggio + warm chord shimmer
        const arp = ['C5', 'E5', 'G5', 'B5', 'D6', 'G6'];
        arp.forEach((n, i) => {
          const f = noteToFreq(n);
          const off = i * 0.052;
          const dur = i === arp.length - 1 ? 0.42 : 0.18;
          sfxTone({ type: 'triangle', freqStart: f, startOffset: off, duration: dur, volume: 0.18, cutoff: 5800, detune: 4 });
          sfxTone({ type: 'sine', freqStart: f * 2, startOffset: off, duration: dur * 0.68, volume: 0.06, cutoff: 6600, detune: -4 });
        });
        ['C5', 'G5', 'B5', 'E6'].forEach((n, idx) => {
          sfxTone({
            type: 'sine',
            freqStart: noteToFreq(n),
            startOffset: 0.24 + idx * 0.012,
            duration: 0.44,
            attack: 0.035,
            volume: 0.09,
            cutoff: 4800,
            detune: (idx % 2 === 0 ? 1 : -1) * 6,
          });
        });
        break;
      }

      case 'dizzy': {
        // Goofy wobbly pitch-bent boing warble
        const osc = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(245, now + 0.12);
        osc.frequency.exponentialRampToValueAtTime(380, now + 0.24);
        osc.frequency.exponentialRampToValueAtTime(190, now + 0.42);

        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(17, now);
        lfoGain.gain.setValueAtTime(68, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2100, now);
        filter.Q.setValueAtTime(1.6, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.25, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(sfxBus);

        osc.start(now);
        lfo.start(now);
        osc.stop(now + 0.46);
        lfo.stop(now + 0.46);
        break;
      }

      case 'wallKick': {
        sfxNoise({ duration: 0.036, volume: 0.18, filterType: 'bandpass', freqStart: 2100, freqEnd: 1050, q: 1.4 });
        sfxTone({ type: 'triangle', freqStart: 220, freqEnd: 510, duration: 0.075, volume: 0.23, cutoff: 3800 });
        sfxTone({ type: 'sine', freqStart: 300, freqEnd: 600, duration: 0.055, volume: 0.12, cutoff: 3400 });
        break;
      }

      case 'solarShot': {
        // Snappy sunlit prism bolt launch: warm golden chime + crisp plasma spark
        sfxNoise({ duration: 0.04, volume: 0.14, filterType: 'bandpass', freqStart: 3200, freqEnd: 1400, q: 2.0 });
        sfxTone({ type: 'triangle', freqStart: 780, freqEnd: 340, duration: 0.09, volume: 0.22, cutoff: 4600 });
        sfxTone({ type: 'sine', freqStart: 1180, freqEnd: 1560, startOffset: 0.015, duration: 0.08, volume: 0.14, cutoff: 5400 });
        break;
      }

      case 'phase': {
        sfxNoise({ duration: 0.22, volume: 0.14, filterType: 'bandpass', freqStart: 950, freqEnd: 3800, q: 2.6 });
        const shimmerNotes = ['E6', 'B6', 'F#7'];
        shimmerNotes.forEach((n, i) => {
          const f = noteToFreq(n);
          sfxTone({
            type: 'sine',
            freqStart: f * 0.96,
            freqEnd: f * 1.04,
            startOffset: i * 0.032,
            duration: 0.26,
            attack: 0.02,
            volume: 0.095 - i * 0.018,
            cutoff: 6400,
            detune: (i % 2 === 0 ? 7 : -7),
          });
        });
        break;
      }

      default:
        break;
    }
  }

  // ============================================================================
  // PUBLIC API (100% BACKWARDS-COMPATIBLE & HEADLESS SAFE)
  // ============================================================================
  function unlock() {
    try {
      const audioCtx = ensureContext();
      if (!audioCtx) return false;
      if (suspendedByBackground) {
        suspendedByBackground = false;
        applyGainMute();
      }
      if (audioCtx.state !== 'running' && typeof audioCtx.resume === 'function') {
        const res = audioCtx.resume();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      }
      if (currentTrack && TRACKS[currentTrack] && !isPlaying && schedulerId === null) {
        startPlayback();
      }
      return true;
    } catch {
      return false;
    }
  }

  function suspendForBackground() {
    suspendedByBackground = true;
    clearScheduler();
    isPlaying = false;
    try {
      applyGainMute(true);
      fadeOutCurrentTrackGain();
      if (ctx && ctx.state === 'running' && typeof ctx.suspend === 'function') {
        const res = ctx.suspend();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      }
    } catch {
      // Headless safe
    }
  }

  function resumeFromBackground() {
    const wasSuspended = suspendedByBackground;
    suspendedByBackground = false;
    try {
      if (ctx) {
        applyGainMute();
        if (ctx.state !== 'running' && typeof ctx.resume === 'function') {
          const res = ctx.resume();
          if (res && typeof res.catch === 'function') {
            res.catch(() => {});
          }
        }
        if (
          (wasSuspended || !isPlaying) &&
          currentTrack &&
          TRACKS[currentTrack]?.loop &&
          schedulerId === null
        ) {
          startPlayback();
        }
      }
    } catch {
      // Headless safe
    }
  }

  function stopMusic() {
    clearScheduler();
    isPlaying = false;
    currentTrack = null;
    stepIndex = 0;
    try {
      fadeOutCurrentTrackGain();
    } catch {
      // Headless safe
    }
  }

  function playMusic(trackName) {
    if (trackName === null || trackName === undefined) {
      stopMusic();
      return;
    }
    if (!TRACKS[trackName]) return;

    if (currentTrack === trackName) {
      if (ctx && !isPlaying && schedulerId === null && TRACKS[trackName].loop) {
        startPlayback();
      }
      return;
    }

    clearScheduler();
    isPlaying = false;
    currentTrack = trackName;
    stepIndex = 0;

    try {
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      fadeOutCurrentTrackGain();
      startPlayback();
    } catch {
      // Headless safe
    }
  }

  function playSfx(name, opts = {}) {
    if (!name || muted || suspendedByBackground) return;
    try {
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      if (audioCtx.state !== 'running' && typeof audioCtx.resume === 'function') {
        const res = audioCtx.resume();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      }
      triggerSfx(name, opts || {});
    } catch {
      // Headless safe
    }
  }

  function toggleMute() {
    muted = !muted;
    try {
      applyGainMute();
    } catch {
      // Headless safe
    }
    return muted;
  }

  function isMuted() {
    return muted;
  }

  function setTrippyMode(mode = 'none', intensity = 0) {
    const nextMode = VALID_TRIPPY_MODES.has(mode) ? mode : 'none';
    const rawIntensity = Number.isFinite(intensity) ? intensity : 0;
    const nextIntensity = nextMode === 'none' ? 0 : Math.max(0, Math.min(1, rawIntensity));

    if (nextMode === trippyMode && Math.abs(nextIntensity - trippyIntensity) < 0.005) {
      return;
    }

    trippyMode = nextMode;
    trippyIntensity = nextIntensity;
    try {
      applyTrippyAudioParams();
    } catch {
      // Headless safe
    }
  }

  return {
    unlock,
    suspendForBackground,
    resumeFromBackground,
    toggleMute,
    isMuted,
    playMusic,
    stopMusic,
    playSfx,
    setTrippyMode,
  };
}

export const audio = createAudioEngine();
export default audio;
