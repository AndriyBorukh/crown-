import type { KingdomId } from '../types/game';

function midi(n: number): number {
  return 440 * Math.pow(2, (n - 69) / 12);
}

type PluckStyle = 'harp' | 'oud' | 'harpsichord' | 'chime_arp';
type LeadStyle = 'flute' | 'pan_flute' | 'reed' | 'horn' | 'oboe' | 'celestial_horn';
type PercStyle = 'folk' | 'darbuka' | 'war' | 'anvil' | 'bell' | 'none';

interface MelodyNote {
  step: number;
  note: number;
  dur: number;
  vel: number;
}

interface KingdomTheme {
  id: KingdomId;
  title: string;
  bpm: number;
  stepsPerBar: number;
  chords: number[][];
  arpPattern: number[];
  pluckStyle: PluckStyle;
  leadStyle: LeadStyle;
  percStyle: PercStyle;
  padCutoff: number;
  climaxFromBar: number;
  melody: MelodyNote[];
}

function nList(rows: [number, number, number, number][]): MelodyNote[] {
  return rows.map(([step, note, dur, vel]) => ({ step, note, dur, vel }));
}

// 1. АУРЕЛІЯ — D Dorian, 82 BPM, 4/4 (8 steps/bar, 16 bars = 128 steps)
const AURELIA_THEME: KingdomTheme = {
  id: 'aurelia',
  title: 'Балада Смарагдової Корони',
  bpm: 82,
  stepsPerBar: 8,
  padCutoff: 620,
  climaxFromBar: 8,
  pluckStyle: 'harp',
  leadStyle: 'flute',
  percStyle: 'folk',
  arpPattern: [0, 1, 2, 3, 2, 1, 3, 2],
  chords: [
    [50, 57, 62, 65], [48, 55, 60, 64], [53, 57, 60, 65], [52, 55, 59, 62],
    [50, 57, 62, 65], [57, 60, 64, 67], [48, 55, 60, 64], [50, 57, 62, 65],
    [53, 57, 60, 69], [55, 59, 62, 67], [57, 60, 64, 69], [50, 57, 62, 65],
    [55, 59, 62, 67], [53, 57, 60, 65], [48, 55, 62, 64], [50, 57, 62, 65],
  ],
  melody: nList([
    [12, 74, 4, 0.55], [16, 77, 3, 0.62], [19, 76, 1, 0.5], [20, 74, 4, 0.58], [24, 71, 6, 0.6],
    [42, 72, 2, 0.52], [44, 74, 4, 0.62], [48, 76, 3, 0.65], [51, 74, 1, 0.5], [52, 72, 2, 0.55],
    [54, 69, 2, 0.5], [56, 74, 7, 0.58],
    [64, 77, 4, 0.72], [68, 79, 2, 0.68], [70, 81, 2, 0.75], [72, 83, 6, 0.78], [78, 81, 2, 0.65],
    [80, 79, 3, 0.7], [83, 76, 1, 0.58], [84, 77, 4, 0.68], [88, 74, 6, 0.65],
    [96, 79, 4, 0.7], [100, 77, 2, 0.64], [102, 76, 2, 0.62], [104, 77, 4, 0.66], [108, 74, 4, 0.6],
    [112, 72, 3, 0.58], [115, 74, 1, 0.52], [116, 76, 4, 0.56], [120, 74, 7, 0.6],
  ]),
};

// 2. ВЕЛЬМОРА — E Dorian, 96 BPM, 6/8 forest lilt (6 steps/bar, 16 bars = 96 steps)
const VELMORA_THEME: KingdomTheme = {
  id: 'velmora',
  title: 'Шепіт Віковічних Пущ',
  bpm: 96,
  stepsPerBar: 6,
  padCutoff: 740,
  climaxFromBar: 6,
  pluckStyle: 'harp',
  leadStyle: 'pan_flute',
  percStyle: 'folk',
  arpPattern: [0, 1, 2, 3, 2, 1],
  chords: [
    [52, 59, 64, 67], [50, 57, 62, 66], [48, 55, 60, 64], [52, 59, 64, 67],
    [55, 62, 67, 71], [54, 61, 66, 69], [50, 57, 62, 66], [52, 59, 64, 67],
    [57, 64, 69, 72], [55, 62, 67, 71], [54, 61, 66, 69], [52, 59, 64, 67],
    [48, 55, 60, 64], [50, 57, 62, 66], [54, 59, 64, 66], [52, 59, 64, 67],
  ],
  melody: nList([
    [6, 76, 2, 0.55], [8, 79, 2, 0.62], [10, 78, 2, 0.58], [12, 76, 3, 0.64], [15, 74, 3, 0.55],
    [18, 71, 4, 0.6], [24, 74, 2, 0.58], [26, 76, 2, 0.62], [28, 78, 2, 0.65], [30, 79, 4, 0.7],
    [36, 81, 2, 0.72], [38, 79, 2, 0.65], [40, 78, 2, 0.62], [42, 76, 4, 0.68],
    [48, 83, 3, 0.75], [51, 81, 1, 0.62], [52, 79, 2, 0.66], [54, 78, 2, 0.64], [56, 79, 2, 0.68], [58, 76, 2, 0.6],
    [60, 74, 3, 0.64], [63, 76, 3, 0.66], [66, 78, 2, 0.68], [68, 76, 2, 0.62], [70, 74, 2, 0.58],
    [72, 72, 3, 0.6], [75, 74, 3, 0.64], [78, 76, 2, 0.66], [80, 78, 2, 0.65], [82, 74, 2, 0.58],
    [84, 76, 4, 0.66], [90, 76, 5, 0.62],
  ]),
};

// 3. ЗАРХАД — D Hijaz (Phrygian Dominant), 98 BPM, 4/4 (8 steps/bar, 16 bars = 128 steps)
const ZARHAD_THEME: KingdomTheme = {
  id: 'zarhad',
  title: 'Міраж Барханів',
  bpm: 98,
  stepsPerBar: 8,
  padCutoff: 780,
  climaxFromBar: 4,
  pluckStyle: 'oud',
  leadStyle: 'reed',
  percStyle: 'darbuka',
  arpPattern: [0, 2, 1, 3, 2, 0, 3, 1],
  chords: [
    [50, 57, 62, 66], [51, 58, 63, 67], [50, 57, 62, 66], [55, 58, 62, 67],
    [50, 57, 62, 66], [51, 58, 63, 67], [53, 57, 60, 65], [50, 57, 62, 66],
    [55, 58, 62, 67], [51, 58, 63, 67], [50, 57, 62, 66], [57, 60, 63, 69],
    [55, 58, 62, 67], [51, 58, 63, 67], [50, 54, 57, 62], [50, 57, 62, 66],
  ],
  melody: nList([
    [8, 74, 2, 0.62], [10, 75, 2, 0.68], [12, 78, 3, 0.72], [15, 75, 1, 0.56], [16, 74, 4, 0.65],
    [24, 79, 2, 0.7], [26, 78, 2, 0.66], [28, 75, 2, 0.62], [30, 74, 2, 0.58],
    [32, 78, 3, 0.72], [35, 79, 1, 0.62], [36, 81, 4, 0.76], [42, 79, 2, 0.68], [44, 78, 2, 0.64], [46, 75, 2, 0.6],
    [48, 74, 3, 0.66], [51, 75, 1, 0.55], [52, 78, 2, 0.68], [54, 75, 2, 0.62], [56, 74, 6, 0.66],
    [64, 79, 3, 0.74], [67, 81, 1, 0.68], [68, 82, 4, 0.78], [72, 81, 2, 0.72], [74, 79, 2, 0.68], [76, 78, 4, 0.7],
    [80, 75, 2, 0.64], [82, 78, 2, 0.68], [84, 79, 2, 0.7], [86, 78, 2, 0.65], [88, 75, 3, 0.62], [91, 74, 1, 0.56], [92, 72, 4, 0.6],
    [96, 74, 2, 0.66], [98, 78, 2, 0.7], [100, 79, 2, 0.72], [102, 78, 2, 0.68], [104, 75, 4, 0.65],
    [112, 78, 2, 0.7], [114, 75, 2, 0.64], [116, 74, 3, 0.68], [120, 74, 6, 0.64],
  ]),
};

// 4. НОРДМАРК — C Natural Minor, 66 BPM, deep fjord horn & war-drum (8 steps/bar, 16 bars = 128 steps)
const NORDMARK_THEME: KingdomTheme = {
  id: 'nordmark',
  title: 'Пісня Крижаних Фіордів',
  bpm: 66,
  stepsPerBar: 8,
  padCutoff: 480,
  climaxFromBar: 4,
  pluckStyle: 'harp',
  leadStyle: 'horn',
  percStyle: 'war',
  arpPattern: [0, 2, 3, 1, 0, 2, 3, 2],
  chords: [
    [48, 55, 60, 63], [48, 55, 60, 63], [46, 53, 58, 62], [44, 51, 56, 60],
    [48, 55, 60, 63], [43, 50, 55, 58], [44, 51, 56, 60], [43, 50, 55, 58],
    [48, 55, 60, 63], [44, 51, 56, 60], [46, 53, 58, 62], [48, 55, 60, 63],
    [41, 48, 53, 56], [43, 50, 55, 58], [44, 51, 56, 60], [48, 55, 60, 67],
  ],
  melody: nList([
    [8, 60, 6, 0.64], [14, 62, 2, 0.58], [16, 63, 4, 0.68], [20, 62, 4, 0.62], [24, 60, 6, 0.65],
    [32, 67, 6, 0.72], [38, 65, 2, 0.64], [40, 63, 4, 0.68], [44, 62, 4, 0.62], [48, 60, 8, 0.68],
    [64, 72, 4, 0.78], [68, 70, 4, 0.72], [72, 68, 6, 0.74], [78, 67, 2, 0.66],
    [80, 65, 4, 0.7], [84, 67, 4, 0.72], [88, 63, 6, 0.68], [96, 65, 4, 0.7], [100, 63, 4, 0.65],
    [104, 62, 4, 0.66], [108, 58, 4, 0.62], [112, 60, 6, 0.68], [120, 67, 7, 0.72],
  ]),
};

// 5. КАРАК-ДУМ — D Minor / Phrygian anvil march, 76 BPM (8 steps/bar, 16 bars = 128 steps)
const KARAK_THEME: KingdomTheme = {
  id: 'karak',
  title: 'Кузня Гранітних Бастіонів',
  bpm: 76,
  stepsPerBar: 8,
  padCutoff: 560,
  climaxFromBar: 2,
  pluckStyle: 'chime_arp',
  leadStyle: 'horn',
  percStyle: 'anvil',
  arpPattern: [0, 0, 1, 2, 0, 1, 3, 2],
  chords: [
    [50, 57, 62, 65], [50, 57, 62, 65], [48, 55, 60, 64], [45, 52, 57, 60],
    [46, 53, 58, 62], [45, 52, 57, 60], [48, 55, 60, 64], [50, 57, 62, 65],
    [50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [45, 52, 57, 60],
    [43, 50, 55, 58], [46, 53, 58, 62], [45, 52, 57, 61], [50, 57, 62, 69],
  ],
  melody: nList([
    [8, 62, 4, 0.68], [12, 65, 4, 0.72], [16, 64, 4, 0.68], [20, 60, 4, 0.64], [24, 57, 6, 0.68],
    [32, 69, 4, 0.76], [36, 67, 2, 0.7], [38, 65, 2, 0.68], [40, 64, 4, 0.72], [44, 62, 4, 0.68], [48, 60, 6, 0.66],
    [64, 62, 2, 0.7], [66, 65, 2, 0.72], [68, 69, 4, 0.78], [72, 70, 4, 0.76], [76, 69, 4, 0.72],
    [80, 67, 4, 0.7], [84, 64, 4, 0.68], [88, 69, 6, 0.74], [96, 67, 4, 0.72], [100, 65, 4, 0.68],
    [104, 62, 4, 0.68], [108, 64, 4, 0.66], [112, 61, 4, 0.68], [116, 64, 4, 0.7], [120, 62, 7, 0.76],
  ]),
};

// 6. МОРНІЯ — C# Harmonic Minor gothic nocturne, 72 BPM (8 steps/bar, 16 bars = 128 steps)
const MOURNIA_THEME: KingdomTheme = {
  id: 'mournia',
  title: 'Сутінковий Ноктюрн Морнії',
  bpm: 72,
  stepsPerBar: 8,
  padCutoff: 520,
  climaxFromBar: 6,
  pluckStyle: 'harpsichord',
  leadStyle: 'oboe',
  percStyle: 'bell',
  arpPattern: [0, 2, 1, 3, 2, 3, 1, 2],
  chords: [
    [49, 56, 61, 64], [49, 56, 61, 64], [48, 56, 60, 63], [49, 56, 61, 64],
    [45, 52, 57, 61], [44, 51, 56, 60], [42, 49, 54, 57], [44, 51, 56, 60],
    [49, 56, 61, 64], [45, 52, 57, 61], [44, 51, 56, 60], [49, 56, 61, 64],
    [42, 49, 54, 57], [44, 51, 56, 60], [48, 54, 57, 60], [49, 56, 61, 64],
  ],
  melody: nList([
    [8, 73, 4, 0.6], [12, 76, 4, 0.66], [16, 75, 4, 0.64], [20, 72, 4, 0.62], [24, 73, 6, 0.65],
    [32, 69, 4, 0.64], [36, 72, 2, 0.66], [38, 73, 2, 0.68], [40, 75, 4, 0.7], [44, 73, 2, 0.64], [46, 72, 2, 0.6],
    [48, 69, 4, 0.62], [52, 68, 4, 0.58], [56, 68, 6, 0.62],
    [64, 76, 4, 0.72], [68, 78, 2, 0.7], [70, 80, 2, 0.74], [72, 81, 4, 0.76], [76, 80, 4, 0.7],
    [80, 78, 3, 0.68], [83, 76, 1, 0.62], [84, 75, 4, 0.68], [88, 73, 6, 0.66],
    [96, 78, 4, 0.7], [100, 76, 4, 0.66], [104, 75, 4, 0.68], [108, 72, 4, 0.64],
    [112, 69, 4, 0.64], [116, 72, 4, 0.66], [120, 73, 7, 0.68],
  ]),
};

// 7. ЦЕЛЕСТІЯ — F Lydian cathedral hymn, 90 BPM (8 steps/bar, 16 bars = 128 steps)
const CELESTIA_THEME: KingdomTheme = {
  id: 'celestia',
  title: 'Гімн Світанкових Веж',
  bpm: 90,
  stepsPerBar: 8,
  padCutoff: 880,
  climaxFromBar: 4,
  pluckStyle: 'chime_arp',
  leadStyle: 'celestial_horn',
  percStyle: 'bell',
  arpPattern: [0, 1, 2, 3, 2, 3, 1, 2],
  chords: [
    [53, 60, 65, 69], [55, 59, 62, 67], [53, 60, 65, 69], [52, 59, 64, 67],
    [50, 57, 62, 65], [55, 59, 62, 67], [48, 55, 60, 64], [53, 60, 65, 69],
    [53, 60, 65, 69], [55, 59, 62, 67], [57, 60, 64, 69], [55, 59, 62, 67],
    [53, 57, 60, 65], [55, 59, 62, 67], [48, 55, 60, 64], [53, 60, 65, 72],
  ],
  melody: nList([
    [8, 77, 4, 0.64], [12, 79, 2, 0.68], [14, 81, 2, 0.72], [16, 83, 4, 0.76], [20, 81, 4, 0.7],
    [24, 79, 4, 0.68], [28, 76, 4, 0.64], [32, 74, 4, 0.66], [36, 77, 4, 0.7],
    [40, 79, 4, 0.72], [44, 83, 4, 0.76], [48, 84, 6, 0.78], [56, 81, 6, 0.72],
    [64, 84, 4, 0.8], [68, 83, 2, 0.75], [70, 81, 2, 0.72], [72, 79, 4, 0.74], [76, 81, 4, 0.76],
    [80, 83, 4, 0.78], [84, 86, 4, 0.82], [88, 84, 4, 0.78], [92, 83, 4, 0.74],
    [96, 81, 4, 0.74], [100, 79, 4, 0.7], [104, 79, 4, 0.72], [108, 83, 4, 0.75],
    [112, 84, 4, 0.78], [116, 81, 4, 0.74], [120, 77, 7, 0.78],
  ]),
};

// 8. ВАЛДАР — E Phrygian volcanic march, 108 BPM (8 steps/bar, 16 bars = 128 steps)
const VALDAR_THEME: KingdomTheme = {
  id: 'valdar',
  title: 'Марш Обсидіанової Кальдери',
  bpm: 108,
  stepsPerBar: 8,
  padCutoff: 580,
  climaxFromBar: 0,
  pluckStyle: 'oud',
  leadStyle: 'horn',
  percStyle: 'war',
  arpPattern: [0, 0, 2, 1, 0, 3, 2, 1],
  chords: [
    [40, 47, 52, 55], [41, 48, 53, 57], [40, 47, 52, 55], [43, 50, 55, 59],
    [41, 48, 53, 57], [40, 47, 52, 55], [38, 45, 50, 53], [40, 47, 52, 55],
    [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [40, 47, 52, 55],
    [41, 48, 53, 57], [38, 45, 50, 53], [41, 47, 52, 56], [40, 47, 52, 59],
  ],
  melody: nList([
    [8, 64, 3, 0.72], [11, 65, 1, 0.64], [12, 67, 4, 0.75], [16, 65, 2, 0.7], [18, 64, 2, 0.68], [20, 62, 4, 0.66],
    [24, 64, 6, 0.72], [32, 69, 3, 0.76], [35, 67, 1, 0.68], [36, 65, 4, 0.74], [40, 64, 4, 0.7],
    [48, 65, 2, 0.72], [50, 64, 2, 0.68], [52, 62, 4, 0.68], [56, 64, 6, 0.74],
    [64, 72, 4, 0.82], [68, 71, 2, 0.76], [70, 69, 2, 0.74], [72, 67, 4, 0.76], [76, 69, 4, 0.78],
    [80, 71, 4, 0.8], [84, 72, 4, 0.82], [88, 69, 4, 0.76], [92, 67, 4, 0.72],
    [96, 65, 4, 0.74], [100, 67, 4, 0.76], [104, 64, 4, 0.74], [108, 62, 4, 0.7],
    [112, 65, 3, 0.75], [115, 64, 1, 0.68], [116, 68, 4, 0.78], [120, 64, 7, 0.82],
  ]),
};

export const KINGDOM_THEMES: Record<KingdomId, KingdomTheme> = {
  aurelia: AURELIA_THEME,
  velmora: VELMORA_THEME,
  zarhad: ZARHAD_THEME,
  nordmark: NORDMARK_THEME,
  karak: KARAK_THEME,
  mournia: MOURNIA_THEME,
  celestia: CELESTIA_THEME,
  valdar: VALDAR_THEME,
};

export type PlaybackContextMode = 'map' | 'ambient' | 'silent';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private reverb: ConvolverNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private musicEnabled = true;
  private playbackMode: PlaybackContextMode = 'map';
  private kingdomId: KingdomId = 'aurelia';
  private isPlaying = false;
  private schedulerId: number | null = null;
  private switchTimerId: number | null = null;
  private currentStep = 0;
  private nextNoteTime = 0;
  private visibilityBound = false;
  private unlockBound = false;
  private melodyByStep = new Map<number, MelodyNote>();

  constructor() {
    this.rebuildMelodyMap();
  }

  private get theme(): KingdomTheme {
    return KINGDOM_THEMES[this.kingdomId] ?? AURELIA_THEME;
  }

  private get targetVolume(): number {
    return this.playbackMode === 'map' ? 0.32 : 0.17;
  }

  private rebuildMelodyMap(): void {
    this.melodyByStep.clear();
    for (const m of this.theme.melody) {
      this.melodyByStep.set(m.step, m);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const mGain = ctx.createGain();
      mGain.gain.value = 0;
      mGain.connect(ctx.destination);
      this.musicGain = mGain;

      const sGain = ctx.createGain();
      sGain.gain.value = 0.24;
      sGain.connect(ctx.destination);
      this.sfxGain = sGain;

      const rate = ctx.sampleRate;
      const len = Math.floor(rate * 2.2);
      const impulse = ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.7);
        }
      }
      const conv = ctx.createConvolver();
      conv.buffer = impulse;
      const wet = ctx.createGain();
      wet.gain.value = 0.34;
      conv.connect(wet);
      wet.connect(mGain);
      this.reverb = conv;

      const nLen = Math.floor(rate * 0.25);
      const nBuf = ctx.createBuffer(1, nLen, rate);
      const nData = nBuf.getChannelData(0);
      for (let i = 0; i < nLen; i++) nData[i] = Math.random() * 2 - 1;
      this.noiseBuffer = nBuf;
    }
    return this.ctx;
  }

  public initLifecycle(): void {
    if (typeof window === 'undefined') return;
    if (!this.visibilityBound) {
      this.visibilityBound = true;
      document.addEventListener('visibilitychange', () => this.syncPlayback());
    }
    if (!this.unlockBound) {
      this.unlockBound = true;
      const unlock = () => {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().then(() => this.syncPlayback()).catch(() => {});
        } else {
          this.syncPlayback();
        }
      };
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });
    }
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    this.syncPlayback();
  }

  public setOnMapScreen(onMap: boolean): void {
    this.setPlaybackMode(onMap ? 'map' : 'silent');
  }

  public setPlaybackMode(mode: PlaybackContextMode): void {
    const changed = this.playbackMode !== mode;
    this.playbackMode = mode;
    if (changed && this.isPlaying && this.ctx && this.musicGain && mode !== 'silent') {
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
      this.musicGain.gain.linearRampToValueAtTime(this.targetVolume, now + 0.45);
    }
    this.syncPlayback();
  }

  public setKingdom(kingdomId: KingdomId): void {
    if (this.kingdomId === kingdomId) return;
    if (this.switchTimerId !== null) {
      window.clearTimeout(this.switchTimerId);
      this.switchTimerId = null;
    }
    if (this.isPlaying && this.ctx && this.musicGain) {
      // Smoothly crossfade out current melody before starting the new kingdom theme from bar 1
      if (this.schedulerId !== null) {
        window.clearInterval(this.schedulerId);
        this.schedulerId = null;
      }
      this.isPlaying = false;
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
      this.musicGain.gain.linearRampToValueAtTime(0, now + 0.18);

      this.kingdomId = kingdomId;
      this.currentStep = 0;
      this.rebuildMelodyMap();

      this.switchTimerId = window.setTimeout(() => {
        this.switchTimerId = null;
        this.syncPlayback();
      }, 200);
      return;
    }

    this.kingdomId = kingdomId;
    this.currentStep = 0;
    this.rebuildMelodyMap();
  }

  private syncPlayback(): void {
    const shouldPlay =
      this.musicEnabled && this.playbackMode !== 'silent' && !document.hidden;
    if (shouldPlay) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().then(() => {
          if (this.musicEnabled && this.playbackMode !== 'silent' && !document.hidden) {
            this.startLoop();
          }
        }).catch(() => {});
        return;
      }
      this.startLoop();
    } else {
      this.stopLoop();
    }
  }

  private startLoop(): void {
    if (this.isPlaying || !this.ctx || !this.musicGain) return;
    this.isPlaying = true;
    const now = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
    this.musicGain.gain.linearRampToValueAtTime(this.targetVolume, now + 0.65);
    this.nextNoteTime = now + 0.08;
    this.schedulerId = window.setInterval(() => this.schedule(), 100);
  }

  private stopLoop(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    this.isPlaying = false;
    if (this.ctx && this.musicGain) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
      this.musicGain.gain.linearRampToValueAtTime(0, now + 0.3);
    }
  }

  private schedule(): void {
    if (!this.ctx || !this.isPlaying) return;
    const theme = this.theme;
    const eighthSec = 60 / theme.bpm / 2;
    const totalSteps = theme.chords.length * theme.stepsPerBar;
    const lookahead = 0.28;
    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      this.playStep(this.currentStep, this.nextNoteTime, theme, eighthSec);
      this.nextNoteTime += eighthSec;
      this.currentStep = (this.currentStep + 1) % totalSteps;
    }
  }

  private playStep(
    step: number,
    time: number,
    theme: KingdomTheme,
    eighthSec: number
  ): void {
    const bar = Math.floor(step / theme.stepsPerBar);
    const beatInBar = step % theme.stepsPerBar;
    const chord = theme.chords[bar];
    const isClimax = bar >= theme.climaxFromBar;

    if (beatInBar === 0) {
      this.triggerPad(
        chord,
        time,
        eighthSec * theme.stepsPerBar,
        isClimax ? 0.072 : 0.052,
        theme.padCutoff
      );
    }

    const arpIdx = theme.arpPattern[beatInBar % theme.arpPattern.length];
    const noteMidi = chord[arpIdx] + (beatInBar === theme.stepsPerBar - 2 && isClimax ? 12 : 0);
    if (beatInBar !== theme.stepsPerBar - 1 || isClimax) {
      this.triggerPluck(
        midi(noteMidi),
        time,
        beatInBar === 0 ? 0.12 : 0.08,
        theme.pluckStyle
      );
    }

    const lead = this.melodyByStep.get(step);
    if (lead) {
      this.triggerLead(
        midi(lead.note),
        time,
        lead.dur * eighthSec,
        lead.vel * 0.12,
        theme.leadStyle
      );
    }

    if (isClimax && theme.percStyle !== 'none') {
      this.triggerPercussion(theme.percStyle, beatInBar, theme.stepsPerBar, time);
    }
  }

  private routeMusic(node: AudioNode): void {
    if (this.musicGain) node.connect(this.musicGain);
    if (this.reverb) node.connect(this.reverb);
  }

  private triggerPad(
    chord: number[],
    time: number,
    dur: number,
    gainPeak: number,
    cutoff: number
  ): void {
    const ctx = this.ctx!;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    filter.Q.value = 0.6;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainPeak, time + Math.min(0.85, dur * 0.35));
    env.gain.setValueAtTime(gainPeak * 0.85, time + Math.max(0.4, dur - 0.5));
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.45);

    filter.connect(env);
    this.routeMusic(env);

    for (const n of chord) {
      const osc = ctx.createOscillator();
      osc.type = n < 54 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(midi(n), time);
      osc.detune.value = n % 2 === 0 ? -4 : 4;
      const v = ctx.createGain();
      v.gain.value = n < 54 ? 0.5 : 0.23;
      osc.connect(v);
      v.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.5);
    }
  }

  private triggerPluck(
    freq: number,
    time: number,
    gainPeak: number,
    style: PluckStyle
  ): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const env = ctx.createGain();

    if (style === 'oud') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      filter.frequency.setValueAtTime(2800, time);
      filter.frequency.exponentialRampToValueAtTime(420, time + 0.38);
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(gainPeak * 0.85, time + 0.007);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.55);
      osc.connect(filter);
      filter.connect(env);
      this.routeMusic(env);
      osc.start(time);
      osc.stop(time + 0.58);
      return;
    }

    if (style === 'harpsichord') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2100, time);
      filter.Q.value = 0.9;
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(gainPeak * 0.72, time + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.48);
      osc.connect(filter);
      filter.connect(env);
      this.routeMusic(env);
      osc.start(time);
      osc.stop(time + 0.52);
      return;
    }

    if (style === 'chime_arp') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      const over = ctx.createOscillator();
      over.type = 'sine';
      over.frequency.setValueAtTime(freq * 2, time);
      const overGain = ctx.createGain();
      overGain.gain.value = 0.25;
      over.connect(overGain);

      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(gainPeak * 0.9, time + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 1.05);
      osc.connect(env);
      overGain.connect(env);
      this.routeMusic(env);
      osc.start(time);
      over.start(time);
      osc.stop(time + 1.1);
      over.stop(time + 1.1);
      return;
    }

    // Default harp
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    filter.frequency.setValueAtTime(2200, time);
    filter.frequency.exponentialRampToValueAtTime(520, time + 0.85);
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainPeak, time + 0.014);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 1.15);
    osc.connect(filter);
    filter.connect(env);
    this.routeMusic(env);
    osc.start(time);
    osc.stop(time + 1.2);
  }

  private triggerLead(
    freq: number,
    time: number,
    dur: number,
    gainPeak: number,
    style: LeadStyle
  ): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const env = ctx.createGain();

    if (style === 'horn' || style === 'celestial_horn') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      lfo.frequency.value = 4.2;
      lfoGain.gain.value = freq * 0.004;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(style === 'celestial_horn' ? 1650 : 960, time);
      filter.Q.value = 1.1;

      const atk = Math.min(0.18, dur * 0.25);
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(gainPeak * 0.85, time + atk);
      env.gain.setValueAtTime(gainPeak * 0.72, time + Math.max(atk, dur - 0.14));
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.16);

      osc.connect(filter);
      filter.connect(env);
      this.routeMusic(env);

      lfo.start(time);
      osc.start(time);
      lfo.stop(time + dur + 0.2);
      osc.stop(time + dur + 0.2);
      return;
    }

    if (style === 'reed' || style === 'oboe') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      lfo.frequency.value = style === 'reed' ? 6.2 : 4.8;
      lfoGain.gain.value = freq * 0.008;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(style === 'reed' ? Math.min(2400, freq * 2.2) : Math.min(1800, freq * 1.9), time);
      filter.Q.value = style === 'reed' ? 2.1 : 1.6;

      const atk = Math.min(0.09, dur * 0.2);
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(gainPeak * 1.05, time + atk);
      env.gain.setValueAtTime(gainPeak * 0.85, time + Math.max(atk, dur - 0.1));
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.12);

      osc.connect(filter);
      filter.connect(env);
      this.routeMusic(env);

      lfo.start(time);
      osc.start(time);
      lfo.stop(time + dur + 0.16);
      osc.stop(time + dur + 0.16);
      return;
    }

    // Flute / pan_flute
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    lfo.frequency.value = style === 'pan_flute' ? 5.6 : 5.1;
    lfoGain.gain.value = freq * 0.006;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const over = ctx.createOscillator();
    over.type = 'triangle';
    over.frequency.setValueAtTime(freq * (style === 'pan_flute' ? 3 : 2), time);
    const overGain = ctx.createGain();
    overGain.gain.value = style === 'pan_flute' ? 0.05 : 0.08;
    over.connect(overGain);

    const atk = Math.min(0.14, dur * 0.25);
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainPeak, time + atk);
    env.gain.setValueAtTime(gainPeak * 0.85, time + Math.max(atk, dur - 0.12));
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.12);

    osc.connect(env);
    overGain.connect(env);
    this.routeMusic(env);

    lfo.start(time);
    osc.start(time);
    over.start(time);
    lfo.stop(time + dur + 0.16);
    osc.stop(time + dur + 0.16);
    over.stop(time + dur + 0.16);
  }

  private triggerPercussion(
    style: PercStyle,
    beatInBar: number,
    stepsPerBar: number,
    time: number
  ): void {
    if (style === 'folk') {
      if (beatInBar === 0) this.triggerDrum(time, 0.14, 118, 58);
      if (stepsPerBar === 8 && beatInBar === 4) this.triggerDrum(time, 0.09, 118, 58);
      if (stepsPerBar === 6 && beatInBar === 3) this.triggerDrum(time, 0.085, 130, 68);
      if (beatInBar === 2 || beatInBar === stepsPerBar - 2) this.triggerNoiseTap(time, 0.032, 5400, 0.11);
      return;
    }

    if (style === 'darbuka') {
      if (beatInBar === 0 || beatInBar === 3) this.triggerDrum(time, 0.14, 145, 72);
      if (beatInBar === 2 || beatInBar === 5 || beatInBar === 6) this.triggerNoiseTap(time, 0.042, 3400, 0.075);
      return;
    }

    if (style === 'war') {
      if (beatInBar === 0) this.triggerDrum(time, 0.18, 96, 44);
      if (beatInBar === 4) this.triggerDrum(time, 0.12, 108, 48);
      if (beatInBar === 6) this.triggerNoiseTap(time, 0.028, 2800, 0.1);
      return;
    }

    if (style === 'anvil') {
      if (beatInBar === 0 || beatInBar === 4) this.triggerDrum(time, 0.15, 104, 48);
      if (beatInBar === 2 || beatInBar === 6) this.triggerAnvilStrike(time, 0.048);
      return;
    }

    if (style === 'bell') {
      if (beatInBar === 0) this.triggerBellToll(time, 0.055);
      if (beatInBar === 4) this.triggerNoiseTap(time, 0.02, 4200, 0.08);
    }
  }

  private triggerDrum(time: number, gainPeak: number, fStart = 118, fEnd = 58): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(fStart, time);
    osc.frequency.exponentialRampToValueAtTime(fEnd, time + 0.15);
    const env = ctx.createGain();
    env.gain.setValueAtTime(gainPeak, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.28);
    osc.connect(env);
    if (this.musicGain) env.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.3);
  }

  private triggerNoiseTap(time: number, gainPeak: number, centerHz: number, dur: number): void {
    const ctx = this.ctx!;
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = centerHz;
    hp.Q.value = 2.2;
    const env = ctx.createGain();
    env.gain.setValueAtTime(gainPeak, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(hp);
    hp.connect(env);
    this.routeMusic(env);
    src.start(time);
    src.stop(time + dur + 0.02);
  }

  private triggerAnvilStrike(time: number, gainPeak: number): void {
    const ctx = this.ctx!;
    for (const ratio of [1, 2.41, 3.87]) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520 * ratio, time);
      const env = ctx.createGain();
      env.gain.setValueAtTime(gainPeak / ratio, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.35 / ratio);
      osc.connect(env);
      this.routeMusic(env);
      osc.start(time);
      osc.stop(time + 0.38);
    }
  }

  private triggerBellToll(time: number, gainPeak: number): void {
    const ctx = this.ctx!;
    for (const [freq, amp] of [
      [554.37, 1],
      [1108.73, 0.45],
      [1396.91, 0.25],
    ]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(gainPeak * amp, time + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 1.4);
      osc.connect(env);
      this.routeMusic(env);
      osc.start(time);
      osc.stop(time + 1.45);
    }
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || ctx.state !== 'running') return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t);
    if (freqEnd !== freqStart) osc.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vol, t + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  public playMove(): void { this.tone(240, 145, 0.075, 'triangle', 0.45); }
  public playCapture(): void { this.tone(185, 72, 0.14, 'triangle', 0.7); this.tone(320, 120, 0.09, 'sawtooth', 0.18); }
  public playRetreat(): void { this.tone(420, 560, 0.11, 'triangle', 0.45); this.tone(280, 210, 0.14, 'triangle', 0.35, 0.06); }
  public playRevive(): void { this.tone(440, 440, 0.28, 'sine', 0.35, 0); this.tone(554.37, 554.37, 0.32, 'sine', 0.32, 0.08); this.tone(659.25, 659.25, 0.42, 'sine', 0.35, 0.16); }
  public playCheck(): void { this.tone(587.33, 587.33, 0.16, 'triangle', 0.45, 0); this.tone(440, 440, 0.24, 'triangle', 0.4, 0.11); }
  public playPromote(): void { this.tone(392, 392, 0.16, 'triangle', 0.35, 0); this.tone(493.88, 493.88, 0.16, 'triangle', 0.35, 0.08); this.tone(587.33, 587.33, 0.3, 'triangle', 0.45, 0.16); }
  public playCoin(): void { this.tone(880, 880, 0.09, 'sine', 0.25, 0); this.tone(1174.66, 1174.66, 0.14, 'sine', 0.28, 0.05); }
  public playVictory(): void { [293.66, 369.99, 440, 587.33].forEach((f, i) => this.tone(f, f, 0.55, 'triangle', 0.32, i * 0.09)); }
  public playDefeat(): void { [293.66, 261.63, 220, 174.61].forEach((f, i) => this.tone(f, f, 0.5, 'triangle', 0.32, i * 0.12)); }
}

export const soundEngine = new SoundEngine();
