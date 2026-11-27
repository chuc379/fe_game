/**
 * Synthesised "execution" sting — no audio assets required.
 *
 * A single AudioContext is reused for the whole session (browsers limit how
 * many can exist) and is resumed on demand because it may start suspended
 * until the page receives a user gesture.
 */

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

const getContext = (): AudioContext | null => {
  if (typeof window === 'undefined') return null;

  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;

  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }

  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
};

const getNoiseBuffer = (ctx: AudioContext): AudioBuffer => {
  if (noiseBuffer) return noiseBuffer;

  const length = Math.max(1, Math.floor(ctx.sampleRate * 1.2));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
};

interface ToneOptions {
  freq: number;
  endFreq?: number;
  type?: OscillatorType;
  start?: number;
  duration?: number;
  gain?: number;
}

const playTone = (
  ctx: AudioContext,
  destination: AudioNode,
  {
    freq,
    endFreq = freq,
    type = 'sine',
    start = 0,
    duration = 0.6,
    gain = 0.2,
  }: ToneOptions
): void => {
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(1, freq), t0);
  if (endFreq !== freq) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(1, endFreq),
      t0 + duration
    );
  }

  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  osc.connect(env);
  env.connect(destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
};

interface NoiseOptions {
  start?: number;
  duration?: number;
  gain?: number;
  filterType?: BiquadFilterType;
  freq?: number;
  endFreq?: number;
  q?: number;
}

const playNoise = (
  ctx: AudioContext,
  destination: AudioNode,
  {
    start = 0,
    duration = 0.4,
    gain = 0.15,
    filterType = 'bandpass',
    freq = 800,
    endFreq,
    q = 1,
  }: NoiseOptions
): void => {
  const t0 = ctx.currentTime + start;
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const env = ctx.createGain();

  source.buffer = getNoiseBuffer(ctx);

  filter.type = filterType;
  filter.frequency.setValueAtTime(Math.max(1, freq), t0);
  if (endFreq && endFreq !== freq) {
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(1, endFreq),
      t0 + duration
    );
  }
  filter.Q.value = q;

  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.03);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  source.connect(filter);
  filter.connect(env);
  env.connect(destination);
  source.start(t0);
  source.stop(t0 + duration + 0.05);
};

/** Plays the execution sting: gong, creaking rope, thud and a shimmer. */
export const playExecutionSound = (): void => {
  const ctx = getContext();
  if (!ctx) return;

  try {
    const master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);

    // Deep gong with a few metallic partials.
    playTone(ctx, master, {
      freq: 98,
      type: 'sine',
      duration: 2.8,
      gain: 0.5,
    });
    playTone(ctx, master, {
      freq: 147,
      type: 'sine',
      duration: 2.4,
      gain: 0.26,
    });
    playTone(ctx, master, {
      freq: 196,
      type: 'triangle',
      duration: 2,
      gain: 0.14,
    });
    playTone(ctx, master, {
      freq: 523,
      type: 'sine',
      duration: 1.6,
      gain: 0.05,
    });
    playTone(ctx, master, {
      freq: 784,
      type: 'sine',
      duration: 1.2,
      gain: 0.035,
    });

    // Rope creaking while the figure is hoisted up.
    playNoise(ctx, master, {
      start: 0.12,
      duration: 1.05,
      gain: 0.13,
      filterType: 'bandpass',
      freq: 720,
      endFreq: 1500,
      q: 7,
    });

    // Heavy thud when the rope snaps taut at the top.
    playTone(ctx, master, {
      freq: 84,
      endFreq: 38,
      type: 'sine',
      start: 1.05,
      duration: 0.5,
      gain: 0.55,
    });
    playNoise(ctx, master, {
      start: 1.05,
      duration: 0.24,
      gain: 0.2,
      filterType: 'lowpass',
      freq: 420,
      q: 1,
    });

    // Short metallic shimmer for the "gone still" moment.
    [1046, 1568, 2093].forEach((freq, index) => {
      playTone(ctx, master, {
        freq,
        type: 'sine',
        start: 1.16 + index * 0.04,
        duration: 1.1,
        gain: 0.03,
      });
    });
  } catch {
    // Audio is a nice-to-have; never break the overlay because of it.
  }
};
