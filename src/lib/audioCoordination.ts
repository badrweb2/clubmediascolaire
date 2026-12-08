/**
 * Global single-audio playback coordinator.
 * Ensures that whenever any audio source starts playing (Radio live/archive/YouTube,
 * topic AudioRadioPlayer, or standalone media elements), every other active audio
 * source immediately pauses so only one audio stream plays at a time.
 */

type AudioPauseHandler = () => void;

const audioControllers = new Map<string, AudioPauseHandler>();

export function registerAudioController(sourceId: string, onPause: AudioPauseHandler): () => void {
  audioControllers.set(sourceId, onPause);
  return () => {
    const existing = audioControllers.get(sourceId);
    if (existing === onPause) {
      audioControllers.delete(sourceId);
    }
  };
}

export function claimAudioPlayback(activeSourceId: string): void {
  // 1. Pause all registered React audio controllers (Radio, AudioRadioPlayer, etc.)
  for (const [id, pauseFn] of audioControllers.entries()) {
    if (id !== activeSourceId) {
      try {
        pauseFn();
      } catch {
        // ignore individual pause handler failures
      }
    }
  }

  // 2. Safety sweep across DOM <audio> elements not belonging to activeSourceId
  if (typeof document !== 'undefined') {
    const audioEls = document.querySelectorAll('audio');
    audioEls.forEach((el) => {
      const ownerId = el.getAttribute('data-audio-source-id');
      if (ownerId !== activeSourceId && !el.paused) {
        try {
          el.pause();
        } catch {
          // ignore
        }
      }
    });
  }
}
