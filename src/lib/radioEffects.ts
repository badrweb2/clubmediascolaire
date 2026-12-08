import { isSafeUrl } from './mediaUtils.ts';
import { claimAudioPlayback, registerAudioController } from './audioCoordination.ts';

let radioAudioCtx: AudioContext | null = null;
let activeJingleAudioEl: HTMLAudioElement | null = null;
const JINGLE_EFFECT_SOURCE_ID = 'radio-jingle-effect';

if (typeof window !== 'undefined') {
  registerAudioController(JINGLE_EFFECT_SOURCE_ID, () => {
    if (activeJingleAudioEl) {
      try {
        activeJingleAudioEl.pause();
      } catch {
        // ignore
      }
      activeJingleAudioEl = null;
    }
  });
}

function getRadioAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!radioAudioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      radioAudioCtx = new AudioCtx();
    }
  }
  if (radioAudioCtx && radioAudioCtx.state === 'suspended') {
    radioAudioCtx.resume().catch(() => {});
  }
  return radioAudioCtx;
}

function scheduleTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  gainPeak: number,
  type: OscillatorType = 'triangle'
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

/**
 * Plays a warm broadcast welcome chord when turning the radio on.
 */
export function playRadioStationIntro(): void {
  const ctx = getRadioAudioCtx();
  if (!ctx) return;
  try {
    const notes = [392.0, 493.88, 587.33, 783.99]; // G4 B4 D5 G5
    notes.forEach((f, idx) => {
      scheduleTone(ctx, f, idx * 0.11, 0.52, 0.065, 'triangle');
      scheduleTone(ctx, f * 2, idx * 0.11, 0.35, 0.018, 'sine');
    });
  } catch {
    // ignore WebAudio autoplay lock
  }
}

/**
 * Plays a crisp 4-note radio bumper/stinger between tracks.
 * Resolves after the bumper completes (~1.1s).
 */
export function playRadioTransitionStinger(): Promise<void> {
  return new Promise((resolve) => {
    const ctx = getRadioAudioCtx();
    if (!ctx) {
      setTimeout(resolve, 250);
      return;
    }
    try {
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
      notes.forEach((f, idx) => {
        scheduleTone(ctx, f, idx * 0.13, 0.44, 0.075, 'triangle');
        scheduleTone(ctx, f * 1.5, idx * 0.13 + 0.02, 0.25, 0.015, 'sine');
      });
      setTimeout(resolve, 980);
    } catch {
      setTimeout(resolve, 250);
    }
  });
}

/**
 * Plays a short FM radio dial tuning static + frequency sweep when switching stations/tracks manually.
 */
export function playRadioTuningSweep(): Promise<void> {
  return new Promise((resolve) => {
    const ctx = getRadioAudioCtx();
    if (!ctx) {
      setTimeout(resolve, 180);
      return;
    }
    try {
      const duration = 0.42;
      const sampleRate = ctx.sampleRate;
      const frameCount = Math.floor(sampleRate * duration);
      const buffer = ctx.createBuffer(1, frameCount, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frameCount; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.28;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(5, ctx.currentTime);
      filter.frequency.setValueAtTime(650, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + duration);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.001, ctx.currentTime);
      noiseGain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.08);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start();
      noise.stop(ctx.currentTime + duration);

      // Subtle radio lock beep after sweep
      scheduleTone(ctx, 880, 0.34, 0.18, 0.05, 'sine');
      setTimeout(resolve, 520);
    } catch {
      setTimeout(resolve, 180);
    }
  });
}

/**
 * Plays a custom admin-provided MP3/WAV radio jingle if available, falling back cleanly to synth stinger.
 */
export function playCustomOrSynthJingle(jingleUrl?: string): Promise<void> {
  const cleanUrl = (jingleUrl || '').trim();
  if (!cleanUrl || !isSafeUrl(cleanUrl) || typeof Audio === 'undefined') {
    return playRadioTransitionStinger();
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    try {
      claimAudioPlayback(JINGLE_EFFECT_SOURCE_ID);
      const audio = new Audio(cleanUrl);
      activeJingleAudioEl = audio;
      audio.volume = 0.72;
      const safetyTimer = setTimeout(() => {
        try {
          audio.pause();
        } catch {
          // ignore
        }
        if (activeJingleAudioEl === audio) activeJingleAudioEl = null;
        finish();
      }, 6500);

      audio.onended = () => {
        clearTimeout(safetyTimer);
        if (activeJingleAudioEl === audio) activeJingleAudioEl = null;
        finish();
      };
      audio.onerror = () => {
        clearTimeout(safetyTimer);
        if (activeJingleAudioEl === audio) activeJingleAudioEl = null;
        if (!settled) {
          settled = true;
          playRadioTransitionStinger().then(resolve);
        }
      };
      audio.play().catch(() => {
        clearTimeout(safetyTimer);
        if (activeJingleAudioEl === audio) activeJingleAudioEl = null;
        if (!settled) {
          settled = true;
          playRadioTransitionStinger().then(resolve);
        }
      });
    } catch {
      playRadioTransitionStinger().then(resolve);
    }
  });
}

/**
 * Controls a hidden YouTube audio-only iframe via YouTube Iframe API postMessage commands.
 */
export function sendYouTubeAudioCommand(
  iframe: HTMLIFrameElement | null,
  func: 'playVideo' | 'pauseVideo' | 'mute' | 'unMute' | 'setVolume',
  args: unknown[] = []
): void {
  if (!iframe || !iframe.contentWindow) return;
  try {
    iframe.contentWindow.postMessage(
      JSON.stringify({
        event: 'command',
        func,
        args,
      }),
      '*'
    );
  } catch {
    // ignore cross-origin restrictions
  }
}
