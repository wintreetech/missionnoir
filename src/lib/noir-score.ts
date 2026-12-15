/*
 * Mission Noir opening score: a 15-second rainy night-city cue made entirely
 * with the Web Audio API, so the page downloads no audio file.
 *
 * Layers: rain (filtered noise plus droplets), distant thunder, a low noir
 * drone, a slow harmonic-minor melody with a soft bell tone, and a heartbeat
 * bass pulse. Everything goes through a generated reverb and a compressor.
 */

export const SCORE_SECONDS = 15;
const VOLUME = 0.8; // master level; the compressor and limiter keep peaks from clipping

type Ctx = AudioContext;

function noiseBuffer(ctx: Ctx, seconds: number, brown = false) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * white) / 1.02; data[i] = last * 3.5; }
      else data[i] = white;
    }
  }
  return buffer;
}

function reverbImpulse(ctx: Ctx, seconds: number, decay: number) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
  }
  return buffer;
}

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

export type ScoreHandle = { stop: (fadeSeconds?: number) => void; done: Promise<void> };

/** Starts the cue on a running AudioContext and returns a handle to stop it early. */
export function playNoirScore(ctx: Ctx): ScoreHandle {
  const t0 = ctx.currentTime + 0.05;
  const end = t0 + SCORE_SECONDS;
  const sources: AudioScheduledSourceNode[] = [];

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -20; compressor.knee.value = 6; compressor.ratio.value = 12;
  compressor.attack.value = 0.003; compressor.release.value = 0.2;
  const output = ctx.createGain(); output.gain.value = 1.3; // loud, with headroom left after compression
  const master = ctx.createGain();
  master.gain.setValueAtTime(0, t0);
  master.gain.linearRampToValueAtTime(VOLUME, t0 + 0.7);
  master.gain.setValueAtTime(VOLUME, end - 2.2);
  master.gain.linearRampToValueAtTime(0, end);
  master.connect(compressor).connect(output).connect(ctx.destination);

  const reverb = ctx.createConvolver();
  reverb.buffer = reverbImpulse(ctx, 3.2, 2.6);
  const wet = ctx.createGain(); wet.gain.value = 0.55;
  reverb.connect(wet).connect(master);

  const start = <T extends AudioScheduledSourceNode>(node: T, at: number, stopAt = end + 0.1) => {
    node.start(at); node.stop(stopAt); sources.push(node); return node;
  };

  /* Rain bed: two bands of noise that swell gently */
  const rain = noiseBuffer(ctx, 3);
  for (const [type, freq, q, level] of [["highpass", 1800, 0.4, 0.2], ["bandpass", 700, 0.6, 0.12]] as const) {
    const source = ctx.createBufferSource(); source.buffer = rain; source.loop = true;
    source.playbackRate.value = type === "highpass" ? 1 : 0.85;
    const filter = ctx.createBiquadFilter(); filter.type = type; filter.frequency.value = freq; filter.Q.value = q;
    const gain = ctx.createGain(); gain.gain.value = level;
    const swell = ctx.createOscillator(); swell.frequency.value = 0.13;
    const swellDepth = ctx.createGain(); swellDepth.gain.value = level * 0.35;
    swell.connect(swellDepth).connect(gain.gain);
    source.connect(filter).connect(gain).connect(master);
    start(source, t0); start(swell, t0);
  }

  /* Droplets on metal and glass: short bright ticks scattered in time */
  const tick = noiseBuffer(ctx, 0.05);
  const dropBus = ctx.createGain(); dropBus.gain.value = 0.32;
  const dropFilter = ctx.createBiquadFilter(); dropFilter.type = "bandpass"; dropFilter.frequency.value = 3200; dropFilter.Q.value = 3;
  dropBus.connect(dropFilter).connect(master); dropFilter.connect(reverb);
  for (let at = t0 + 0.2; at < end - 0.4; at += 0.035 + Math.random() * 0.11) {
    const drop = ctx.createBufferSource(); drop.buffer = tick; drop.playbackRate.value = 0.6 + Math.random() * 1.4;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(0.25 + Math.random() * 0.75, at + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, at + 0.04);
    const pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - 0.8;
    drop.connect(env).connect(pan).connect(dropBus);
    start(drop, at, at + 0.06);
  }

  /* Distant thunder */
  const rumble = noiseBuffer(ctx, 5, true);
  for (const [at, level] of [[0.6, 1.1], [8.4, 0.8]] as const) {
    const source = ctx.createBufferSource(); source.buffer = rumble;
    const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 160;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0 + at);
    env.gain.exponentialRampToValueAtTime(level, t0 + at + 0.5);
    env.gain.exponentialRampToValueAtTime(level * 0.45, t0 + at + 1.4);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 4.6);
    source.connect(filter).connect(env).connect(master); env.connect(reverb);
    start(source, t0 + at, t0 + at + 5);
  }

  /* Drone: A1 and E2, slightly detuned saws under a slow-moving lowpass */
  const droneFilter = ctx.createBiquadFilter(); droneFilter.type = "lowpass"; droneFilter.frequency.value = 260; droneFilter.Q.value = 6;
  const sweep = ctx.createOscillator(); sweep.frequency.value = 0.09;
  const sweepDepth = ctx.createGain(); sweepDepth.gain.value = 140;
  sweep.connect(sweepDepth).connect(droneFilter.frequency);
  const droneGain = ctx.createGain();
  droneGain.gain.setValueAtTime(0.0001, t0);
  droneGain.gain.exponentialRampToValueAtTime(0.16, t0 + 3);
  droneFilter.connect(droneGain).connect(master); droneGain.connect(reverb);
  start(sweep, t0);
  for (const [note, detune] of [[33, -7], [33, 6], [40, 3], [45, -4]] as const) {
    const osc = ctx.createOscillator(); osc.type = "sawtooth"; osc.frequency.value = hz(note); osc.detune.value = detune;
    osc.connect(droneFilter); start(osc, t0);
  }

  /* Heartbeat pulse from 5 seconds: a soft double thump on low A */
  for (let at = 5; at < SCORE_SECONDS - 1.5; at += 1.6) {
    for (const [offset, level] of [[0, 0.55], [0.26, 0.35]] as const) {
      const when = t0 + at + offset;
      const osc = ctx.createOscillator(); osc.type = "sine";
      osc.frequency.setValueAtTime(hz(45) * 1.6, when);
      osc.frequency.exponentialRampToValueAtTime(hz(33), when + 0.18);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, when);
      env.gain.exponentialRampToValueAtTime(level, when + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, when + 0.45);
      osc.connect(env).connect(master);
      start(osc, when, when + 0.5);
    }
  }

  /* Melody: slow A harmonic minor phrase with a bell-like tone and an echo */
  const echo = ctx.createDelay(); echo.delayTime.value = 0.42;
  const feedback = ctx.createGain(); feedback.gain.value = 0.38;
  const echoTone = ctx.createBiquadFilter(); echoTone.type = "lowpass"; echoTone.frequency.value = 2200;
  echo.connect(echoTone).connect(feedback).connect(echo);
  const melodyBus = ctx.createGain(); melodyBus.gain.value = 0.34;
  melodyBus.connect(master); melodyBus.connect(reverb); melodyBus.connect(echo); echoTone.connect(master);
  const phrase: [number, number, number][] = [ // [seconds from start, midi note, length]
    [2.2, 57, 1.4], [2.9, 60, 1.2], [3.6, 64, 1.6], [4.6, 68, 0.9], [5.3, 65, 2.2],
    [7.4, 64, 1.0], [8.0, 62, 1.0], [8.6, 60, 1.2], [9.3, 59, 1.4], [10.2, 56, 1.8],
    [11.6, 57, 3.2], [11.6, 64, 3.2],
  ];
  for (const [at, note, length] of phrase) {
    const when = t0 + at;
    for (const [ratio, type, level] of [[1, "triangle", 0.5], [2, "sine", 0.22], [3.01, "sine", 0.08]] as const) {
      const osc = ctx.createOscillator(); osc.type = type; osc.frequency.value = hz(note) * ratio;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, when);
      env.gain.exponentialRampToValueAtTime(level, when + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, when + length + 0.8);
      osc.connect(env).connect(melodyBus);
      start(osc, when, when + length + 1);
    }
  }

  let resolveDone: () => void = () => {};
  const done = new Promise<void>(resolve => { resolveDone = resolve; });
  const timer = setTimeout(() => { cleanup(); }, (SCORE_SECONDS + 0.4) * 1000);
  let finished = false;
  function cleanup() {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    for (const node of sources) { try { node.stop(); } catch { /* already stopped */ } }
    master.disconnect();
    resolveDone();
  }

  return {
    done,
    stop(fadeSeconds = 0.6) {
      if (finished) return;
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
      master.gain.exponentialRampToValueAtTime(0.0001, now + fadeSeconds);
      setTimeout(cleanup, fadeSeconds * 1000 + 50);
    },
  };
}
