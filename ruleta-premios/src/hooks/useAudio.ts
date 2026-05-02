import { useRef, useEffect, useCallback } from 'react';

const SPIN_DURATION_SEC = 10;

// ── Reverb ────────────────────────────────────────────────────────────────────
function makeReverb(ctx: AudioContext, decaySec = 1.6): ConvolverNode {
  const len = Math.ceil(ctx.sampleRate * decaySec);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-5 * i / len);
  }
  const conv = ctx.createConvolver();
  conv.buffer = buf;
  return conv;
}

// ── Click noise buffer ────────────────────────────────────────────────────────
function makeClickNoiseBuf(ctx: AudioContext): AudioBuffer {
  const len = Math.ceil(ctx.sampleRate * 0.015);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d   = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

// ── Single mechanical click ───────────────────────────────────────────────────
function scheduleClick(
  ctx: AudioContext, nominalAt: number,
  dry: GainNode, wet: GainNode,
  noiseBuf: AudioBuffer, intensity: number,
) {
  const at = Math.max(ctx.currentTime + 0.001, nominalAt + (Math.random() - 0.5) * 0.008);

  const thud = ctx.createOscillator(); const tG = ctx.createGain();
  thud.type = 'sine';
  thud.frequency.setValueAtTime(65 + Math.random() * 45, at);
  thud.frequency.exponentialRampToValueAtTime(38, at + 0.10);
  tG.gain.setValueAtTime(0, at);
  tG.gain.linearRampToValueAtTime(intensity * 0.6, at + 0.004);
  tG.gain.exponentialRampToValueAtTime(0.001, at + 0.10);
  thud.connect(tG); tG.connect(dry); tG.connect(wet);
  thud.start(at); thud.stop(at + 0.11);

  const tick = ctx.createOscillator(); const kG = ctx.createGain();
  tick.type = 'sine'; tick.frequency.value = 800 + Math.random() * 700;
  kG.gain.setValueAtTime(0, at);
  kG.gain.linearRampToValueAtTime(intensity * 0.28, at + 0.002);
  kG.gain.exponentialRampToValueAtTime(0.001, at + 0.018);
  tick.connect(kG); kG.connect(dry); kG.connect(wet);
  tick.start(at); tick.stop(at + 0.02);

  const nSrc = ctx.createBufferSource(); const hpf = ctx.createBiquadFilter(); const nG = ctx.createGain();
  nSrc.buffer = noiseBuf; hpf.type = 'highpass'; hpf.frequency.value = 3500;
  nG.gain.setValueAtTime(intensity * 0.18, at);
  nG.gain.exponentialRampToValueAtTime(0.001, at + 0.015);
  nSrc.connect(hpf); hpf.connect(nG); nG.connect(dry); nG.connect(wet);
  nSrc.start(at); nSrc.stop(at + 0.016);
}

// ── Extract a single tick sample from a decoded AudioBuffer ──────────────────
// Finds the first transient onset, takes 100 ms from there, and fades it out.
function extractTickFromBuffer(ctx: AudioContext, buffer: AudioBuffer): AudioBuffer {
  const sampleRate = buffer.sampleRate;
  const ch0 = buffer.getChannelData(0);
  const searchLen = Math.min(ch0.length, sampleRate); // look only within first 1 s

  let maxAmp = 0;
  for (let i = 0; i < searchLen; i++) maxAmp = Math.max(maxAmp, Math.abs(ch0[i]));

  // Walk forward until the signal crosses 15 % of peak (onset)
  const threshold = maxAmp * 0.15;
  let onset = 0;
  for (let i = 0; i < searchLen; i++) {
    if (Math.abs(ch0[i]) > threshold) {
      onset = Math.max(0, i - Math.floor(sampleRate * 0.003)); // 3 ms pre-roll
      break;
    }
  }

  const tickLen  = Math.ceil(sampleRate * 0.10); // 100 ms slice
  const fadeStart = Math.floor(tickLen * 0.60);
  const tickBuf  = ctx.createBuffer(buffer.numberOfChannels, tickLen, sampleRate);

  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const src = buffer.getChannelData(ch);
    const dst = tickBuf.getChannelData(ch);
    for (let i = 0; i < tickLen; i++) {
      const raw  = (onset + i < src.length) ? src[onset + i] : 0;
      const fade = i >= fadeStart ? 1 - (i - fadeStart) / (tickLen - fadeStart) : 1;
      dst[i] = raw * fade;
    }
  }

  return tickBuf;
}

// ── Real WAV click train ──────────────────────────────────────────────────────
// Plays the extracted tick sample as individual one-shot events at increasing
// intervals. Each event runs at playbackRate=1.0 → original pitch, original
// timbre. Only the gap between events grows (natural deceleration).
function startRealClickTrain(
  ctx: AudioContext,
  buffer: AudioBuffer,
  duration: number,
  volume: number,
): () => void {
  const t0 = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(volume, t0);
  master.gain.setValueAtTime(volume, t0 + duration - 1.0);
  master.gain.linearRampToValueAtTime(0, t0 + duration);
  master.connect(ctx.destination);

  let elapsed = 0; let count = 0;
  while (elapsed < duration - 0.5 && count < 300) {
    const progress = elapsed / duration;
    const tickRate = 11 * Math.pow(0.6 / 11, progress); // clicks/s: 11 → 0.6
    const interval = 1 / tickRate;
    const at = t0 + elapsed;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = 1.0; // always original speed → original pitch
    src.connect(master);
    src.start(at);
    src.stop(at + Math.min(buffer.duration, interval * 0.92));
    elapsed += interval; count++;
  }

  return () => {
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0, now + 0.25);
  };
}

// ── Synth fallback spin sound ─────────────────────────────────────────────────
function startSpinSynth(ctx: AudioContext, duration: number, volume: number): () => void {
  const t0 = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(volume, t0);
  master.gain.setValueAtTime(volume, t0 + duration - 1.0);
  master.gain.linearRampToValueAtTime(0, t0 + duration);
  master.connect(ctx.destination);

  const reverb = makeReverb(ctx, 1.5); const reverbGain = ctx.createGain();
  reverbGain.gain.value = 0.20; reverb.connect(reverbGain); reverbGain.connect(ctx.destination);
  const wet = ctx.createGain(); wet.gain.value = 1; wet.connect(reverb);

  const noiseLen = Math.ceil(ctx.sampleRate * duration);
  const nBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
  const nd = nBuf.getChannelData(0); for (let i = 0; i < noiseLen; i++) nd[i] = Math.random() * 2 - 1;
  const noiseSrc = ctx.createBufferSource(); noiseSrc.buffer = nBuf;
  const bpf = ctx.createBiquadFilter(); bpf.type = 'bandpass'; bpf.Q.value = 0.9;
  bpf.frequency.setValueAtTime(540, t0); bpf.frequency.exponentialRampToValueAtTime(80, t0 + duration);
  const lfo = ctx.createOscillator(); const lfoAmt = ctx.createGain();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(6, t0); lfo.frequency.linearRampToValueAtTime(1.5, t0 + duration);
  lfoAmt.gain.setValueAtTime(60, t0); lfoAmt.gain.linearRampToValueAtTime(15, t0 + duration);
  lfo.connect(lfoAmt); lfoAmt.connect(bpf.frequency);
  lfo.start(t0); lfo.stop(t0 + duration);
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.07, t0);
  noiseGain.gain.setValueAtTime(0.07, t0 + duration - 1.2);
  noiseGain.gain.linearRampToValueAtTime(0, t0 + duration);
  noiseSrc.connect(bpf); bpf.connect(noiseGain);
  noiseGain.connect(master); noiseGain.connect(wet);
  noiseSrc.start(t0); noiseSrc.stop(t0 + duration);

  const clickNoiseBuf = makeClickNoiseBuf(ctx);
  let elapsed = 0; let count = 0;
  while (elapsed < duration - 0.5 && count < 200) {
    const progress = elapsed / duration;
    const rate = 11 * Math.pow(0.6 / 11, progress);
    scheduleClick(ctx, t0 + elapsed, master, wet, clickNoiseBuf, 0.5 + (1 - progress) * 0.4);
    elapsed += 1 / rate; count++;
  }

  return () => {
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0, now + 0.20);
    try { lfo.stop(now + 0.05); } catch { /* already stopped */ }
    setTimeout(() => { try { noiseSrc.stop(); } catch { /* ended */ } }, 280);
  };
}

// ── Win chime ─────────────────────────────────────────────────────────────────
function playWinSynth(ctx: AudioContext, volume: number): void {
  const reverb = makeReverb(ctx, 2.0); const reverbGain = ctx.createGain();
  reverbGain.gain.value = 0.4; reverb.connect(reverbGain); reverbGain.connect(ctx.destination);
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    const osc = ctx.createOscillator(); const gain = ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = freq;
    const t = ctx.currentTime + i * 0.14;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume * 0.5, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    osc.connect(gain); gain.connect(ctx.destination); gain.connect(reverb);
    osc.start(t); osc.stop(t + 0.95);
  });
}

// ── Hook ──────────────────────────────────────────────────────────────────────
export function useAudio(volumenOn: boolean) {
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Raw ArrayBuffers fetched on mount — format-agnostic, no MIME type issues
  const spinRawRef = useRef<ArrayBuffer | null>(null);
  const winRawRef  = useRef<ArrayBuffer | null>(null);

  // Decoded AudioBuffers — created on first play (inside user-gesture context)
  const spinBufRef = useRef<AudioBuffer | null>(null);
  const winBufRef  = useRef<AudioBuffer | null>(null);

  // Active spin playback nodes (Web Audio path)
  const spinSourceRef  = useRef<AudioBufferSourceNode | null>(null);
  const spinGainRef    = useRef<GainNode | null>(null);

  // HTMLAudioElement fallback (used when decodeAudioData fails, e.g. shortcuts)
  const spinHtmlRef = useRef<HTMLAudioElement | null>(null);

  // Synth stop function (last resort)
  const stopSynthRef = useRef<(() => void) | null>(null);

  // Fetch raw bytes on mount — no AudioContext needed, no MIME type decoding
  useEffect(() => {
    fetch('/sfx/spin-wheel.wav')
      .then(r => {
        console.log('[Audio] spin-wheel.wav fetch status:', r.status, r.ok ? 'OK' : 'NOT FOUND');
        return r.ok ? r.arrayBuffer() : null;
      })
      .then(buf => {
        if (buf) { spinRawRef.current = buf; console.log('[Audio] spin-wheel.wav raw bytes loaded:', buf.byteLength); }
        else { console.warn('[Audio] spin-wheel.wav not found — synth will be used'); }
      })
      .catch(e => console.error('[Audio] spin-wheel.wav fetch error:', e));

    fetch('/sfx/win.mp3')
      .then(r => { console.log('[Audio] win.mp3 fetch status:', r.status, r.ok ? 'OK' : 'NOT FOUND'); return r.ok ? r.arrayBuffer() : null; })
      .then(buf => { if (buf) winRawRef.current = buf; })
      .catch(() => {});
  }, []);

  const getCtx = useCallback((): AudioContext => {
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new AudioContext();
    }
    if (audioCtxRef.current.state === 'suspended') audioCtxRef.current.resume();
    return audioCtxRef.current;
  }, []);

  // Decode the raw bytes into an AudioBuffer (once per file, after user gesture)
  const decodeSpinBuf = useCallback(async (ctx: AudioContext): Promise<AudioBuffer | null> => {
    if (spinBufRef.current) return spinBufRef.current;
    const raw = spinRawRef.current;
    if (!raw) { console.warn('[Audio] No raw spin buffer — file was not fetched'); return null; }
    if (raw.byteLength < 10_000) {
      console.error(`[Audio] spin file only ${raw.byteLength} bytes — likely a Windows shortcut, not the actual audio file. Copy the real WAV into ruleta-premios/public/sfx/`);
      return null;
    }
    try {
      spinBufRef.current = await ctx.decodeAudioData(raw.slice(0));
      console.log('[Audio] spin.mp3 decoded OK, duration:', spinBufRef.current.duration.toFixed(2), 's');
      return spinBufRef.current;
    } catch (e) {
      console.error('[Audio] spin.mp3 decodeAudioData failed:', e);
      return null;
    }
  }, []);

  const decodeWinBuf = useCallback(async (ctx: AudioContext): Promise<AudioBuffer | null> => {
    if (winBufRef.current) return winBufRef.current;
    const raw = winRawRef.current;
    if (!raw) return null;
    try {
      winBufRef.current = await ctx.decodeAudioData(raw.slice(0));
      return winBufRef.current;
    } catch {
      return null;
    }
  }, []);

  const playSpin = useCallback(async () => {
    if (!volumenOn) return;
    const ctx = getCtx();

    const buffer = await decodeSpinBuf(ctx);

    if (buffer) {
      // Extract a single tick from the WAV, then repeat it with decreasing frequency.
      // Each repeat plays at rate=1.0 (original pitch); only the interval grows.
      const tickSample = extractTickFromBuffer(ctx, buffer);
      stopSynthRef.current = startRealClickTrain(ctx, tickSample, SPIN_DURATION_SEC, 0.75);
      console.log('[Audio] playing spin via extracted WAV tick sample');
      return;
    }

    // Path B — HTMLAudioElement (fallback, constant rate)
    console.warn('[Audio] Web Audio decode failed — trying HTMLAudioElement fallback');
    const html = new Audio('/sfx/spin-wheel.wav');
    html.loop = true;
    html.volume = 0.75;
    html.playbackRate = 1.0;
    try {
      await html.play();
      spinHtmlRef.current = html;
      console.log('[Audio] playing spin via HTMLAudioElement');
      return;
    } catch (e) {
      console.error('[Audio] HTMLAudioElement also failed:', e);
    }

    // Path C — Synth (no usable audio file)
    console.warn('[Audio] using synth fallback');
    stopSynthRef.current = startSpinSynth(ctx, SPIN_DURATION_SEC, 0.65);
  }, [volumenOn, getCtx, decodeSpinBuf]);

  const stopSpin = useCallback(() => {
    // Path A — Web Audio
    const source = spinSourceRef.current;
    const gain   = spinGainRef.current;
    const ctx    = audioCtxRef.current;
    if (source && gain && ctx) {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.25);
      source.stop(now + 0.3);
      spinSourceRef.current = null;
      spinGainRef.current   = null;
    }
    // Path B — HTMLAudioElement
    if (spinHtmlRef.current) {
      spinHtmlRef.current.pause();
      spinHtmlRef.current.currentTime = 0;
      spinHtmlRef.current = null;
    }
    // Always stop click train / synth (may run alongside Path A or B)
    if (stopSynthRef.current) {
      stopSynthRef.current();
      stopSynthRef.current = null;
    }
  }, []);

  const playWin = useCallback(async () => {
    if (!volumenOn) return;
    const ctx = getCtx();
    const buffer = await decodeWinBuf(ctx);
    if (buffer) {
      const gain = ctx.createGain();
      gain.gain.value = 0.8;
      gain.connect(ctx.destination);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(gain);
      source.start();
      return;
    }
    playWinSynth(ctx, 0.8);
  }, [volumenOn, getCtx, decodeWinBuf]);

  const setSpinRate = useCallback((_t: number) => {
    // Audio plays at constant rate; click train is pre-scheduled and self-decelerating
  }, []);

  return { playSpin, playWin, stopSpin, setSpinRate };
}
