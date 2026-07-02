// Build JARVIS-style audio effect chain:
// Voice → low-cut → comm boost → metallic resonance → presence → doubling → compressor → output
function buildJarvisChain(audioCtx: AudioContext): { input: AudioNode; output: AudioNode } {
  // 1. Low-cut filter — remove muddiness, keep voice clean and "digital"
  const lowCut = audioCtx.createBiquadFilter();
  lowCut.type = 'highpass';
  lowCut.frequency.value = 180;
  lowCut.Q.value = 0.7;

  // 2. Comm system mid-range boost — "speaking through a HUD"
  const commFilter = audioCtx.createBiquadFilter();
  commFilter.type = 'peaking';
  commFilter.frequency.value = 900;
  commFilter.Q.value = 1.5;
  commFilter.gain.value = 5;

  // 3. Metallic resonance — sharp AI shimmer
  const metallic = audioCtx.createBiquadFilter();
  metallic.type = 'peaking';
  metallic.frequency.value = 3500;
  metallic.Q.value = 4;
  metallic.gain.value = 6;

  // 4. High-frequency digital edge
  const presence = audioCtx.createBiquadFilter();
  presence.type = 'highshelf';
  presence.frequency.value = 6000;
  presence.gain.value = 4;

  // 5. Robotic doubling — two short delays for chorus/flanger effect
  const delay1 = audioCtx.createDelay();
  delay1.delayTime.value = 0.025; // 25ms
  const delay1Gain = audioCtx.createGain();
  delay1Gain.gain.value = 0.25;

  const delay2 = audioCtx.createDelay();
  delay2.delayTime.value = 0.055; // 55ms — slight echo
  const delay2Gain = audioCtx.createGain();
  delay2Gain.gain.value = 0.12;

  // 6. Tight compressor — aggressive processing feel
  const compressor = audioCtx.createDynamicsCompressor();
  compressor.threshold.value = -25;
  compressor.knee.value = 5;
  compressor.ratio.value = 8;
  compressor.attack.value = 0.002;
  compressor.release.value = 0.1;

  // 7. Subtle ring modulator effect — very light robotic undertone
  const ringOsc = audioCtx.createOscillator();
  const ringGain = audioCtx.createGain();
  ringOsc.type = 'sine';
  ringOsc.frequency.value = 40; // very low freq — adds subtle vibrato/robotic hum
  ringGain.gain.value = 0.08;
  ringOsc.connect(ringGain);
  ringOsc.start();

  // 8. Master gain
  const masterGain = audioCtx.createGain();
  masterGain.gain.value = 1.15;

  // Chain: input → lowCut → commFilter → metallic → presence → compressor → master
  lowCut.connect(commFilter);
  commFilter.connect(metallic);
  metallic.connect(presence);
  presence.connect(compressor);
  compressor.connect(masterGain);

  // Parallel robotic doubling
  lowCut.connect(delay1);
  delay1.connect(delay1Gain);
  delay1Gain.connect(masterGain);

  lowCut.connect(delay2);
  delay2.connect(delay2Gain);
  delay2Gain.connect(masterGain);

  // Ring modulator on master volume — subtle pulsing
  ringGain.connect(masterGain.gain);

  masterGain.connect(audioCtx.destination);

  return { input: lowCut, output: masterGain };
}

// Play audio from base64-encoded data (MP3 or PCM) with JARVIS effect chain
export async function playPcmAudio(base64Data: string, onEnd?: () => void) {
  try {
    // Decode base64 to binary
    const binaryStr = atob(base64Data);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }

    // Check if it's MP3 (starts with ID3 or 0xFF 0xFB)
    const isMp3 = (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) || // ID3
                   (bytes[0] === 0xFF && (bytes[1] & 0xE0) === 0xE0); // MPEG sync

    if (isMp3) {
      const audioCtx = new AudioContext();
      await audioCtx.resume();
      audioCtx.decodeAudioData(bytes.buffer.slice(0), (audioBuffer) => {
        const chain = buildJarvisChain(audioCtx);
        const source = audioCtx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(chain.input);
        source.onended = () => {
          audioCtx.close();
          onEnd?.();
        };
        source.start();
      }, (err) => {
        console.error('Failed to decode MP3 audio:', err);
        audioCtx.close();
        onEnd?.();
      });
    } else {
      // Assume raw PCM: 24kHz, 16-bit, mono
      const sampleRate = 24000;
      const pcmBuffer = bytes.buffer.slice(0);
      const samples = new Int16Array(pcmBuffer);
      const audioCtx = new AudioContext({ sampleRate });
      await audioCtx.resume();
      const audioBuffer = audioCtx.createBuffer(1, samples.length, sampleRate);
      const channelData = audioBuffer.getChannelData(0);

      for (let i = 0; i < samples.length; i++) {
        channelData[i] = samples[i] / 32768;
      }

      const chain = buildJarvisChain(audioCtx);
      const source = audioCtx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(chain.input);
      source.onended = () => {
        audioCtx.close();
        onEnd?.();
      };
      source.start();
      console.log('[Atlas Audio] Playing JARVIS audio, duration:', audioBuffer.duration.toFixed(1) + 's');
    }
  } catch (err) {
    console.error('Failed to play audio:', err);
    onEnd?.();
  }
}

// Dark cinematic ambient — Opera GX / synthwave inspired
// Deep pulsing bass, dramatic synth sweeps, electronic atmosphere
let meditationCtx: AudioContext | null = null;
let meditationGain: GainNode | null = null;

export function startMeditationAmbient() {
  if (meditationCtx) return;

  try {
    const ctx = new AudioContext();
    meditationCtx = ctx;
    const now = ctx.currentTime;

    // Master gain — cinematic fade in
    const master = ctx.createGain();
    master.gain.setValueAtTime(0, now);
    master.gain.linearRampToValueAtTime(0.18, now + 4);
    master.connect(ctx.destination);
    meditationGain = master;

    // Reverb via convolver (synthetic impulse response)
    const convolver = ctx.createConvolver();
    const reverbLen = ctx.sampleRate * 3;
    const reverbBuf = ctx.createBuffer(2, reverbLen, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = reverbBuf.getChannelData(ch);
      for (let i = 0; i < reverbLen; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.8));
      }
    }
    convolver.buffer = reverbBuf;
    const reverbGain = ctx.createGain();
    reverbGain.gain.value = 0.3;
    convolver.connect(reverbGain);
    reverbGain.connect(master);

    // Dry bus — sends to both master and reverb
    const dryBus = ctx.createGain();
    dryBus.gain.value = 1.0;
    dryBus.connect(master);
    dryBus.connect(convolver);

    // === LAYER 1: Sub bass pulse — deep throbbing heartbeat ===
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.value = 36; // C1 — felt more than heard
    subGain.gain.value = 0.4;
    const subLfo = ctx.createOscillator();
    const subLfoGain = ctx.createGain();
    subLfo.type = 'sine';
    subLfo.frequency.value = 0.15; // slow heartbeat ~7s cycle
    subLfoGain.gain.value = 0.25;
    subLfo.connect(subLfoGain);
    subLfoGain.connect(subGain.gain);
    subLfo.start(now);
    sub.connect(subGain);
    subGain.connect(dryBus);
    sub.start(now);

    // === LAYER 2: Dark pad — sawtooth through heavy filter ===
    const pad = ctx.createOscillator();
    const padGain = ctx.createGain();
    const padFilter = ctx.createBiquadFilter();
    pad.type = 'sawtooth';
    pad.frequency.value = 73.42; // D2
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 400;
    padFilter.Q.value = 3;
    // Slow filter sweep — dramatic opening
    padFilter.frequency.setValueAtTime(200, now);
    padFilter.frequency.linearRampToValueAtTime(600, now + 20);
    padFilter.frequency.linearRampToValueAtTime(300, now + 40);
    padFilter.frequency.linearRampToValueAtTime(700, now + 60);
    padGain.gain.value = 0.12;
    pad.connect(padFilter);
    padFilter.connect(padGain);
    padGain.connect(dryBus);
    pad.start(now);

    // Detuned second pad for stereo width
    const pad2 = ctx.createOscillator();
    pad2.type = 'sawtooth';
    pad2.frequency.value = 73.42 * 1.003;
    pad2.connect(padFilter);
    pad2.start(now);

    // === LAYER 3: Cinematic fifth — power chord drone ===
    const fifth = ctx.createOscillator();
    const fifthGain = ctx.createGain();
    const fifthFilter = ctx.createBiquadFilter();
    fifth.type = 'sawtooth';
    fifth.frequency.value = 110; // A2
    fifthFilter.type = 'lowpass';
    fifthFilter.frequency.value = 500;
    fifthFilter.Q.value = 2;
    fifthGain.gain.value = 0.06;
    fifth.connect(fifthFilter);
    fifthFilter.connect(fifthGain);
    fifthGain.connect(dryBus);
    fifth.start(now);

    // === LAYER 4: High synth shimmer — pulsing harmonic notes ===
    const arpNotes = [440, 523.25, 659.25, 783.99]; // A4, C5, E5, G5
    arpNotes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      const oscFilter = ctx.createBiquadFilter();
      osc.type = 'sine';
      osc.frequency.value = freq;
      oscFilter.type = 'bandpass';
      oscFilter.frequency.value = freq;
      oscFilter.Q.value = 8;
      const noteLfo = ctx.createOscillator();
      const noteLfoGain = ctx.createGain();
      noteLfo.type = 'sine';
      noteLfo.frequency.value = 0.1 + i * 0.03;
      noteLfoGain.gain.value = 0.015;
      noteLfo.connect(noteLfoGain);
      noteLfoGain.connect(oscGain.gain);
      noteLfo.start(now);
      oscGain.gain.value = 0.02;
      osc.connect(oscFilter);
      oscFilter.connect(oscGain);
      oscGain.connect(dryBus);
      osc.start(now + i * 0.5);
    });

    // === LAYER 5: Noise sweep — cinematic atmosphere ===
    const noiseLen = ctx.sampleRate * 4;
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const noiseData = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      noiseData[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 1000;
    noiseFilter.Q.value = 0.5;
    const noiseLfo = ctx.createOscillator();
    const noiseLfoGain = ctx.createGain();
    noiseLfo.type = 'sine';
    noiseLfo.frequency.value = 0.04; // ~25s sweep
    noiseLfoGain.gain.value = 500;
    noiseLfo.connect(noiseLfoGain);
    noiseLfoGain.connect(noiseFilter.frequency);
    noiseLfo.start(now);
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.025;
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(dryBus);
    noise.start(now);

    // === LAYER 6: Deep impact hits — periodic dramatic thuds ===
    for (let t = 8; t < 600; t += 15 + Math.random() * 5) {
      const time = now + t;
      const impactOsc = ctx.createOscillator();
      const impactGain = ctx.createGain();
      impactOsc.type = 'sine';
      impactOsc.frequency.setValueAtTime(80, time);
      impactOsc.frequency.exponentialRampToValueAtTime(30, time + 0.8);
      impactGain.gain.setValueAtTime(0.3, time);
      impactGain.gain.exponentialRampToValueAtTime(0.001, time + 1.5);
      impactOsc.connect(impactGain);
      impactGain.connect(dryBus);
      impactOsc.start(time);
      impactOsc.stop(time + 1.5);
    }

    console.log('[Meditation] Dark cinematic ambient started');
  } catch (err) {
    console.error('[Meditation] Failed to start ambient:', err);
  }
}

export function stopMeditationAmbient() {
  if (!meditationCtx || !meditationGain) return;
  try {
    const ctx = meditationCtx;
    const now = ctx.currentTime;
    // Fade out over 3s
    meditationGain.gain.linearRampToValueAtTime(0, now + 3);
    setTimeout(() => {
      try { ctx.close(); } catch {}
    }, 3500);
    meditationCtx = null;
    meditationGain = null;
    console.log('[Meditation] Ambient music stopped');
  } catch (err) {
    console.error('[Meditation] Failed to stop ambient:', err);
    meditationCtx = null;
    meditationGain = null;
  }
}

// Synthesized chime for timer completion (pomodoro + meditate)
// Generates a pleasant two-tone bell sound using Web Audio API
export function playTimerChime(onEnd?: () => void) {
  try {
    const ctx = new AudioContext();
    const now = ctx.currentTime;

    // Two-tone chime: C5 then E5
    const notes = [523.25, 659.25]; // Hz
    const noteDuration = 0.6;

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;

      // Bell-like envelope: quick attack, slow decay
      const start = now + i * 0.4;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.3, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + noteDuration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + noteDuration);
    });

    // A softer third harmonic ring-out
    const osc3 = ctx.createOscillator();
    const gain3 = ctx.createGain();
    osc3.type = 'sine';
    osc3.frequency.value = 783.99; // G5
    const start3 = now + 0.8;
    gain3.gain.setValueAtTime(0, start3);
    gain3.gain.linearRampToValueAtTime(0.15, start3 + 0.02);
    gain3.gain.exponentialRampToValueAtTime(0.001, start3 + 1.0);
    osc3.connect(gain3);
    gain3.connect(ctx.destination);
    osc3.start(start3);
    osc3.stop(start3 + 1.0);

    // Close context after all notes finish
    setTimeout(() => {
      ctx.close();
      onEnd?.();
    }, 2000);
  } catch (err) {
    console.error('Failed to play chime:', err);
    onEnd?.();
  }
}
