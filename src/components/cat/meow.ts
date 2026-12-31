const SOUNDS = ["/sounds/meow-1.wav", "/sounds/meow-2.wav", "/sounds/meow-3.wav"];

/** Call only from a click or key handler, never on its own. */
export function meow() {
  const audio = new Audio(SOUNDS[Math.floor(Math.random() * SOUNDS.length)]);
  audio.volume = 0.5;
  void audio.play().catch(() => {});
}
