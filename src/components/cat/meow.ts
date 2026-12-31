const SOUNDS = ["/sounds/meow-1.wav", "/sounds/meow-2.wav", "/sounds/meow-3.wav"];

/** Call only from a click or key handler, never on its own. */
export function meow() {
  const audio = new Audio(SOUNDS[Math.floor(Math.random() * SOUNDS.length)]);
  audio.volume = 0.5;
  void audio.play().catch(() => {});
}

/** A short synthesised purr. Call only from a click or key handler. */
export function purr() {
  try {
    const audio = new AudioContext();
    const tone = audio.createOscillator();
    const flutter = audio.createOscillator();
    const depth = audio.createGain();
    const volume = audio.createGain();
    const soften = audio.createBiquadFilter();
    tone.type = "sawtooth";
    tone.frequency.value = 52;
    flutter.frequency.value = 24;
    depth.gain.value = 0.11;
    soften.type = "lowpass";
    soften.frequency.value = 260;
    const now = audio.currentTime;
    volume.gain.setValueAtTime(0, now);
    volume.gain.linearRampToValueAtTime(0.13, now + 0.2);
    volume.gain.linearRampToValueAtTime(0, now + 1.3);
    flutter.connect(depth).connect(volume.gain);
    tone.connect(soften).connect(volume).connect(audio.destination);
    tone.start();
    flutter.start();
    tone.stop(now + 1.3);
    flutter.stop(now + 1.3);
    tone.onended = () => void audio.close();
  } catch {
    // No Web Audio: the cat purrs quietly.
  }
}
