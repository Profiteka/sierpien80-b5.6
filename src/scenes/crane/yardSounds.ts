import scena1 from '../../../content/scena1.json' with { type: 'json' };
import { AmbientLoop } from '../../audio/ambientLoop.ts';
import type { AudioOutput } from '../../audio/audioOutput.ts';
import type { Recordings } from '../../audio/recordings.ts';
import { prolong } from '../../audio/splicing.ts';
import { createStrike } from '../../audio/struckObject.ts';
import { createWind } from '../../audio/synthesis.ts';
import type { BackgroundRecording } from '../../content/scenes.ts';
import { SeededRandom } from '../../random.ts';
import type { Point3 } from '../solidBuilder.ts';
import { SPACE } from './craneState.ts';
import type { Worker } from './people/choreography.ts';
import { around, inPlayerSpace } from './yard/polar.ts';

const { nagrania: RECORDINGS, praca: WORK, pochod: PROCESSION, mloty: STEEL } = scena1.dzwieki;
const { zuraw_z_syrena: SIREN, glosnik: HORN } = SPACE;

type Cue = 'syrena' | 'glos_z_glosnikow';

const CUE_PLACES: Record<Cue, Point3> = {
  syrena: around(SIREN.promien_m, SIREN.kat_deg, SIREN.wysokosc_syreny_m),
  glos_z_glosnikow: [HORN.x_m, HORN.wysokosc_m, HORN.z_m],
};

const WIND_LEVEL = 0.16;
const FADE_IN_S = 3;
/** Krótkie wejście i wyjście wyciętego fragmentu nagrania. */
const EDGE_S = 0.4;
/** Odbicie syreny i głośnika jest słabsze niż innych odgłosów, bo rozmywa kierunek, z którego dobiegają. */
const CUE_ECHO = 0.4;
/** Tyle przenikają się powtórzenia w przedłużonym nagraniu. */
const REPEAT_OVERLAP_S = 0.35;

/** Młot słychać tym słabiej i tym głuszej, im dalej jest od kabiny. */
const HAMMER = { level: 0.13, muffleHz: 3000, atM: 50 } as const;
/** Każda stal ma kilka brzmień, bo młot za każdym razem trafia w inne miejsce. */
const STRIKES_PER_STEEL = 5;

/** Młot jednej osoby: skąd go słychać i jak brzmi. */
interface Hammer {
  outlet: AudioNode;
  strikes: readonly AudioBuffer[];
  lastStrike: number;
}

/**
 * Odgłosy stoczni: praca, która cichnie, wiatr, syrena, głos z głośników i kroki pochodu. Każdy dobiega
 * ze swojego miejsca, a uderzenia młotów padają wtedy, kiedy je widać, i różnią się między sobą.
 */
export class YardSounds {
  private readonly audio: AudioOutput;
  private readonly random = new SeededRandom(6);
  private readonly work: AmbientLoop;
  private readonly procession: AmbientLoop;
  private readonly wind: AmbientLoop;
  private readonly hammers: ReadonlyMap<Worker, Hammer>;
  private readonly cues = new Map<string, AudioBuffer>();
  /** Węzły podłączone do wspólnych torów dźwięku. Scena odłącza je, gdy się kończy. */
  private readonly outlets: AudioNode[] = [];

  constructor(audio: AudioOutput, recordings: Recordings, hammers: readonly Worker[]) {
    const { context } = audio;
    this.audio = audio;
    this.work = this.loop(recordings, RECORDINGS.praca, WORK);
    this.procession = this.loop(recordings, RECORDINGS.pochod, PROCESSION);
    this.wind = new AmbientLoop(audio, WIND_LEVEL, audio.effects);
    this.wind.start(createWind(context));
    this.wind.fadeTo(1, FADE_IN_S);
    const strikes = this.createStrikes();
    this.hammers = new Map(
      hammers.map((worker) => [
        worker,
        { outlet: this.outletFor(worker), strikes: strikes.get(worker.struck!)!, lastStrike: -1 },
      ]),
    );
    (Object.keys(CUE_PLACES) as Cue[]).forEach((cue) => void this.prepare(recordings, cue));
  }

  beginStage(stage: string): void {
    switch (stage) {
      case 'S1-1':
      case 'S1-2':
        this.work.fadeTo(1, FADE_IN_S);
        break;
      case 'S1-3':
        this.work.fadeTo(0, WORK.cichnie_przez_s);
        break;
      case 'S1-4':
        this.procession.fadeTo(1, PROCESSION.narasta_przez_s);
        break;
      case 'S1-5':
        this.procession.fadeTo(PROCESSION.przy_planszy, FADE_IN_S);
    }
  }

  /** Zdarzenie z przebiegu etapu: dźwięk rozlega się raz, ze swojego miejsca. */
  play(cue: string): void {
    const buffer = this.cues.get(cue);
    if (!buffer) {
      return;
    }
    const { context, echo } = this.audio;
    const { od_s: fromS = 0, do_s: toS = buffer.duration, wzmocnienie: level }: BackgroundRecording = RECORDINGS[cue as Cue];
    const now = context.currentTime;
    const end = now + toS - fromS;
    const volume = new GainNode(context, { gain: 0 });
    volume.gain.setValueAtTime(0, now);
    volume.gain.linearRampToValueAtTime(level, now + EDGE_S);
    volume.gain.setValueAtTime(level, end - EDGE_S);
    volume.gain.linearRampToValueAtTime(0, end);
    volume.connect(this.at(CUE_PLACES[cue as Cue]));
    volume.connect(new GainNode(context, { gain: CUE_ECHO })).connect(echo);
    this.outlets.push(volume);
    const source = new AudioBufferSourceNode(context, { buffer });
    source.connect(volume);
    source.start(now, fromS, toS - fromS);
  }

  /** Uderzenie młota w stal. To samo brzmienie nigdy nie pada dwa razy z rzędu. */
  strike(worker: Worker): void {
    const { context } = this.audio;
    const hammer = this.hammers.get(worker)!;
    const { strikes, lastStrike } = hammer;
    hammer.lastStrike = (lastStrike + 1 + Math.floor(this.random.between(0, strikes.length - 1))) % strikes.length;
    const source = new AudioBufferSourceNode(context, {
      buffer: strikes[hammer.lastStrike],
      playbackRate: this.random.between(0.93, 1.07),
    });
    const force = new GainNode(context, { gain: this.random.between(0.4, 1) });
    source.connect(force).connect(hammer.outlet);
    source.start();
  }

  dispose(): void {
    [this.work, this.procession, this.wind].forEach((loop) => loop.dispose());
    this.outlets.forEach((outlet) => outlet.disconnect());
  }

  /** Szykuje nagranie wcześniej, żeby w chwili zdarzenia obraz nie zaciął się ani na klatkę. */
  private async prepare(recordings: Recordings, cue: Cue): Promise<void> {
    const { plik, powtorz }: BackgroundRecording = RECORDINGS[cue];
    await recordings.load(plik);
    const recording = recordings.get(plik);
    if (recording) {
      this.cues.set(cue, powtorz ? prolong(recording, powtorz, REPEAT_OVERLAP_S) : recording);
    }
  }

  /** Szerokie tło: lewy i prawy kanał nagrania dobiegają z dwóch miejsc stoczni. */
  private loop(
    recordings: Recordings,
    recording: BackgroundRecording,
    places: { z_lewej: number[]; z_prawej: number[] },
  ): AmbientLoop {
    const { audio } = this;
    const channels = new ChannelSplitterNode(audio.context, { numberOfOutputs: 2 });
    [places.z_lewej, places.z_prawej].forEach(([x, z], channel) => channels.connect(this.at([x, 0, z]), channel));
    const loop = new AmbientLoop(audio, recording.wzmocnienie, channels);
    void recordings.load(recording.plik).then(() => loop.start(recordings.get(recording.plik), recording));
    return loop;
  }

  private createStrikes(): Map<string, AudioBuffer[]> {
    return new Map(
      Object.entries(STEEL).map(([name, { od_hz, do_hz, tony, tlumienie, zetkniecie_ms }]) => {
        const steel = { lowHz: od_hz, highHz: do_hz, tones: tony, damping: tlumienie, contactMs: zetkniecie_ms };
        return [name, Array.from({ length: STRIKES_PER_STEEL }, () => createStrike(steel, this.random))];
      }),
    );
  }

  private outletFor({ journey, floorM }: Worker): AudioNode {
    const { context, echo } = this.audio;
    const [x, z] = journey.from;
    const nearness = HAMMER.atM / Math.hypot(...inPlayerSpace([x, floorM, z]));
    const muffle = new BiquadFilterNode(context, { type: 'lowpass', frequency: HAMMER.muffleHz * nearness });
    const volume = new GainNode(context, { gain: HAMMER.level * nearness });
    muffle.connect(volume).connect(this.at([x, floorM, z]));
    volume.connect(echo);
    this.outlets.push(volume);
    return muffle;
  }

  private at(place: Point3): PannerNode {
    const panner = this.audio.at(inPlayerSpace(place));
    this.outlets.push(panner);
    return panner;
  }
}
