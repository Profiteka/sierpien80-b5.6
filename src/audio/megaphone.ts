/** Wzmocnienie przed przesterem i po nim. Z obu tub razem głos ma być tylko trochę głośniejszy niż lektor. */
const DRIVE = 5;
const LEVEL = 0.24;
const CURVE_POINTS = 1025;

/** Tor, po którym zwykły głos brzmi jak z tuby głośnika: wąskie pasmo, lekki przester i nosowy środek. */
export function createMegaphone(context: BaseAudioContext): { input: AudioNode; output: AudioNode } {
  const input = new GainNode(context, { gain: DRIVE });
  const output = new GainNode(context, { gain: LEVEL });
  input
    .connect(new BiquadFilterNode(context, { type: 'highpass', frequency: 460, Q: 0.8 }))
    .connect(new WaveShaperNode(context, { curve: softClip(), oversample: '2x' }))
    .connect(new BiquadFilterNode(context, { type: 'peaking', frequency: 1500, Q: 1.1, gain: 7 }))
    .connect(new BiquadFilterNode(context, { type: 'lowpass', frequency: 3000, Q: 0.9 }))
    .connect(output);
  return { input, output };
}

/** Łagodne ograniczenie: ciche dźwięki przechodzą bez zmian, a głośne się spłaszczają. */
function softClip(): Float32Array<ArrayBuffer> {
  return Float32Array.from({ length: CURVE_POINTS }, (_, i) => Math.tanh((2 * i) / (CURVE_POINTS - 1) - 1));
}
