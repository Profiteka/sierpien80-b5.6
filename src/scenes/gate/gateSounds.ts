import scena2 from '../../../content/scena2.json' with { type: 'json' };
import { AmbientLoop } from '../../audio/ambientLoop.ts';
import type { AudioOutput } from '../../audio/audioOutput.ts';
import { createMegaphone } from '../../audio/megaphone.ts';
import type { Recordings } from '../../audio/recordings.ts';
import { createRustle } from '../../audio/synthesis.ts';
import type { BackgroundRecording } from '../../content/scenes.ts';
import { SeededRandom } from '../../random.ts';
import type { Point3 } from '../solidBuilder.ts';
import { HORNS } from './gateSpace.ts';

const { nagrania: RECORDINGS, szmer: MURMUR, dalekie_glosy: FAR_VOICES } = scena2.dzwieki;

const EARS_M = 1.5;
const FADE_IN_S = 3;
/** Krótkie wejście i wyjście wyciętego fragmentu nagrania. */
const EDGE_S = 0.5;
const RUSTLE_LEVEL = 0.5;
/** Tyle głosu z megafonu wraca jako odbicie od murów i hal. */
const MEGAPHONE_ECHO = 0.9;

/** Dźwięki pod bramą: szmer tłumu, dalekie głośniki, szelest papieru oraz miejsca, z których mówią ludzie i megafon. */
export class GateSounds {
  private readonly audio: AudioOutput;
  private readonly recordings: Recordings;
  private readonly random = new SeededRandom(9);
  private readonly murmur: AmbientLoop;
  private readonly rustling: AudioBuffer;
  private readonly megaphone: AudioNode;
  /** Węzły podłączone do wspólnych torów dźwięku. Scena odłącza je, gdy się kończy. */
  private readonly outlets: AudioNode[] = [];
  private silentS = 0;
  private pauseS: number = FAR_VOICES.pierwszy_po_s;

  constructor(audio: AudioOutput, recordings: Recordings) {
    this.audio = audio;
    this.recordings = recordings;
    this.rustling = createRustle(audio.context);
    this.murmur = this.createMurmur();
    this.megaphone = this.installMegaphone();
  }

  /** Miejsce, z którego mówi człowiek. Podaj je do odtwarzacza kwestii. */
  voiceAt(place: Point3): AudioNode {
    return this.at(place, this.audio.speech);
  }

  /** Wejście megafonu. Głos wychodzi z obu tub na słupie i odbija się od hal. */
  get loudspeakers(): AudioNode {
    return this.megaphone;
  }

  /** Szelest papieru, gdy paczka albo kartki zmieniają właściciela. */
  rustle(place: Point3): void {
    const { context } = this.audio;
    const source = new AudioBufferSourceNode(context, { buffer: this.rustling });
    source.connect(new GainNode(context, { gain: RUSTLE_LEVEL })).connect(this.at(place, this.audio.effects));
    source.start();
  }

  /** @param isWaiting czy scena czeka na gracza. Tylko wtedy odzywają się dalekie głosy, żeby nie wejść w żadną kwestię. */
  update(deltaS: number, isWaiting: boolean): void {
    this.silentS = isWaiting ? this.silentS + deltaS : 0;
    if (this.silentS > this.pauseS) {
      this.silentS = 0;
      this.pauseS = this.random.between(FAR_VOICES.przerwa_s[0], FAR_VOICES.przerwa_s[1]);
      this.playFarVoices();
    }
  }

  dispose(): void {
    this.murmur.dispose();
    this.outlets.forEach((outlet) => outlet.disconnect());
  }

  private createMurmur(): AmbientLoop {
    const { audio, recordings } = this;
    const recording: BackgroundRecording = RECORDINGS.szmer;
    const channels = new ChannelSplitterNode(audio.context, { numberOfOutputs: 2 });
    [MURMUR.z_lewej, MURMUR.z_prawej].forEach(([x, z], channel) => channels.connect(this.at([x, EARS_M, z], audio.effects), channel));
    const loop = new AmbientLoop(audio, recording.wzmocnienie, channels);
    void recordings.load(recording.plik).then(() => loop.start(recordings.get(recording.plik), recording));
    loop.fadeTo(1, FADE_IN_S);
    return loop;
  }

  private installMegaphone(): AudioNode {
    const { context, speech, echo } = this.audio;
    const { input, output } = createMegaphone(context);
    HORNS.forEach(({ place }) => output.connect(this.at(place, speech)));
    output.connect(new GainNode(context, { gain: MEGAPHONE_ECHO })).connect(echo);
    this.outlets.push(output);
    return input;
  }

  private playFarVoices(): void {
    const { context, echo, effects } = this.audio;
    const { plik, wzmocnienie, od_s: fromS = 0, do_s }: BackgroundRecording = RECORDINGS.glos_z_glosnikow;
    const buffer = this.recordings.get(plik);
    if (!buffer) {
      return;
    }
    const lengthS = (do_s ?? buffer.duration) - fromS;
    const now = context.currentTime;
    const volume = new GainNode(context, { gain: 0 });
    volume.gain.setValueAtTime(0, now);
    volume.gain.linearRampToValueAtTime(wzmocnienie, now + EDGE_S);
    volume.gain.setValueAtTime(wzmocnienie, now + lengthS - EDGE_S);
    volume.gain.linearRampToValueAtTime(0, now + lengthS);
    volume.connect(this.at([FAR_VOICES.x_m, FAR_VOICES.y_m, FAR_VOICES.z_m], effects));
    volume.connect(echo);
    this.outlets.push(volume);
    const source = new AudioBufferSourceNode(context, { buffer });
    source.connect(volume);
    source.start(now, fromS, lengthS);
  }

  private at(place: Point3, track: AudioNode): PannerNode {
    const panner = this.audio.at(place, track);
    this.outlets.push(panner);
    return panner;
  }
}
