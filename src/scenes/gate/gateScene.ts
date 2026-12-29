import { DirectionalLight, Group, HemisphereLight, Quaternion, Vector3 } from 'three';
import { radians } from '../../angles.ts';
import { TEXT_DEG } from '../../config.ts';
import { interfaceTexts } from '../../content/interface.ts';
import { getScene, type VoiceLine } from '../../content/scenes.ts';
import { addEndBoard } from '../../ui/endBoard.ts';
import { BUTTON_SECONDARY, PanelButton } from '../../ui/panelButton.ts';
import { sizeForAngle } from '../../ui/textPanel.ts';
import { pulse } from '../../xr/haptics.ts';
import { headYaw, type PlayerStart } from '../../xr/playerStart.ts';
import type { SceneContext, VrScene } from '../scene.ts';
import type { StoryEvent } from '../sceneStory.ts';
import type { Point2 } from '../solidBuilder.ts';
import { SoundSign } from '../soundSign.ts';
import { DUSK_FOG } from './dusk.ts';
import { GateSounds } from './gateSounds.ts';
import { HORNS, PLAYER_STARTS, type PlayerPlace } from './gateSpace.ts';
import { GateStory } from './gateStory.ts';
import { HandoverMark } from './handoverMark.ts';
import { Parcel } from './parcel.ts';
import { BROTHER_PLACE, canReach, HANDOVER } from './people/brother.ts';
import { GatePeople } from './people/gatePeople.ts';
import type { Addressee, Speaker } from './people/speaker.ts';
import { Pointer } from './pointer.ts';
import { SpeakerMarks } from './speakerMarks.ts';
import { SubtitleStand } from './subtitleStand.ts';
import { createSurroundings } from './surroundings.ts';

const content = getScene(2);
const { polecenia: TASKS } = interfaceTexts.brama;

const BOARD_DISTANCE_M = 1.2;
/** Zakres wysokości oczu: od niskiej osoby na krześle do wysokiej, która stoi. */
const EYES_M = { min: 0.95, max: 1.85 } as const;
const MOUTH_M = 1.6;
/** Przycisk wyjścia jest z prawej strony gracza i idzie za nim, gdy zmienia się miejsce. */
const EXIT = { yaw: radians(-82), distanceM: 1.2, heightM: 1.05 } as const;
/** Rozjaśnienie ludzi, których można zapytać, i osoby wskazanej promieniem. */
const HIGHLIGHT = { open: 0.15, aimed: 0.6 } as const;

/**
 * Scena 2: tłum pod zamkniętą bramą wieczorem 27 sierpnia. Gracz pyta ludzi, czeka na wywołanie brata
 * i podaje mu paczkę przez kratę. Przebieg prowadzi `GateStory`, a ta klasa pokazuje go i odgrywa.
 */
export class GateScene implements VrScene {
  readonly debugPanelAt = [-0.9, 1.35, -0.1];

  private readonly context: SceneContext;
  private readonly story: GateStory;
  private readonly people = new GatePeople();
  private readonly sounds: GateSounds;
  private readonly pointer: Pointer;
  private readonly marks: SpeakerMarks;
  private readonly parcel: Parcel;
  private readonly handover = new HandoverMark();
  private readonly megaphoneSign = createMegaphoneSign();
  private readonly subtitles = new SubtitleStand();
  private readonly exit: PanelButton;
  private readonly headTurn = new Quaternion();
  private readonly eyes = new Vector3();
  private hasBegun = false;
  /** Osoba, którą gracz zapytał jako ostatnią, i ta, która właśnie odpowiada. */
  private asked: Speaker | null = null;
  private answering: Speaker | null = null;
  private voicePlace: Point2 | null = null;
  private wasOpen = false;
  private wasHinting = false;

  constructor(context: SceneContext) {
    const { world, audio, recordings, startStage, actions } = context;
    this.context = context;
    this.story = new GateStory(startStage);
    this.sounds = new GateSounds(audio, recordings);
    this.pointer = new Pointer(world, this.people.speakers.map(({ place }) => place));
    this.marks = new SpeakerMarks(this.people.speakers);
    this.parcel = new Parcel(world);
    world.activeLevel.value.object3D!.add(
      createSurroundings(), createControllerLight(), this.people.object, this.marks.object, this.pointer.object,
      this.parcel.object, this.handover.object, this.megaphoneSign.object, this.subtitles.object,
    );
    world.scene.fog = DUSK_FOG;
    this.exit = new PanelButton(world, {
      label: interfaceTexts.wyjscie,
      textSizeM: sizeForAngle(TEXT_DEG.button, EXIT.distanceM),
      background: BUTTON_SECONDARY,
      onSelect: actions.leaveVr,
    });
  }

  get stageName(): string {
    return this.story.stage.id;
  }

  get start(): PlayerStart {
    return PLAYER_STARTS[this.place];
  }

  update(deltaS: number): void {
    if (!this.hasBegun) {
      this.beginStage();
    }
    const { story, people, parcel, pointer, context: { world, speech } } = this;
    const { head } = world.player;
    this.finishAnswer();
    const acts = { asked: this.askPerson(), hasGivenParcel: this.passParcel() };
    story.update(deltaS, acts, speech.isSpeaking).forEach((event) => this.react(event));
    this.guide(deltaS);
    parcel.update(deltaS, (hand) => !pointer.isAiming(hand));
    const passedAt = people.update(deltaS, head.getWorldPosition(this.eyes).toArray(), parcel.place.toArray());
    if (passedAt) {
      this.sounds.rustle(passedAt);
    }
    this.megaphoneSign.update(deltaS);
    this.sounds.update(deltaS, !speech.isSpeaking && (story.canAsk || story.isParcelAwaited || story.isOver));
    const gaze = headYaw(head.getWorldQuaternion(this.headTurn));
    this.subtitles.update(deltaS, gaze, this.voicePlace, speech.currentSubtitle(), story.task && TASKS[story.task]);
  }

  dispose(): void {
    this.context.speech.stop();
    this.sounds.dispose();
    this.people.dispose();
    this.context.world.scene.fog = null;
  }

  private get place(): PlayerPlace {
    return this.story.stage.miejsce as PlayerPlace;
  }

  /** Pierwsza klatka etapu. Obraz jest jeszcze ciemny, więc gracz nie widzi, jak zmieniają miejsce tabliczki i ludzie. */
  private beginStage(): void {
    this.hasBegun = true;
    const { world, actions, measurements } = this.context;
    const eyesM = Math.min(EYES_M.max, Math.max(EYES_M.min, world.player.head.position.y));
    this.voicePlace = null;
    this.subtitles.begin(this.place, eyesM);
    this.placeExit();
    if (this.place === 'przed_krata') {
      this.people.bringLeaflets();
    }
    if (this.story.isOver) {
      this.parcel.object.visible = false;
      addEndBoard(world, {
        content: content.plansza,
        actions: [actions.leaveVr, () => actions.goTo(2)],
        measurements: measurements(),
        heightM: eyesM + 0.06,
        distanceM: BOARD_DISTANCE_M,
      });
    }
  }

  private placeExit(): void {
    const { position: [x, , z], yaw } = this.start;
    const direction = yaw + EXIT.yaw;
    const { object } = this.exit;
    object.position.set(x - Math.sin(direction) * EXIT.distanceM, EXIT.heightM, z - Math.cos(direction) * EXIT.distanceM);
    object.rotation.y = direction;
  }

  private react(event: StoryEvent): void {
    switch (event.kind) {
      case 'line':
        this.say(content.kwestie.find(({ id }) => id === event.id)!);
        break;
      case 'cue':
        this.playCue(event.name);
        break;
      case 'stageEnd':
        this.context.actions.blink(() => {
          this.story.nextStage();
          this.beginStage();
        });
    }
  }

  private playCue(name: string): void {
    const { people } = this;
    if (name === 'kartki') {
      people.passLeaflets();
    } else if (name === 'brat_podchodzi') {
      people.brother.approach();
    }
  }

  /** Każdy głos dobiega z miejsca osoby, która mówi. Lektora słychać tak samo z każdej strony. */
  private say(line: VoiceLine): void {
    const { speech } = this.context;
    this.voicePlace = null;
    switch (line.rola) {
      case 'lektor':
        speech.play(line);
        break;
      case 'głos z megafonu':
        this.megaphoneSign.show();
        speech.play(line, this.sounds.loudspeakers);
        break;
      case 'brat':
        this.sayFrom(BROTHER_PLACE, line);
        break;
      default:
        // Gdy gracz nikogo nie zapytał, odzywa się sam stoczniowiec, który stoi najbliżej środka bramy.
        this.answering = this.asked ?? this.people.middleWorker;
        this.answering.answer();
        this.marks.setAnswered(this.answering);
        this.sayFrom(this.answering.place, line);
    }
  }

  private sayFrom([x, z]: Point2, line: VoiceLine): void {
    this.voicePlace = [x, z];
    this.context.speech.play(line, this.sounds.voiceAt([x, MOUTH_M, z]));
  }

  private finishAnswer(): void {
    if (this.answering && !this.context.speech.isSpeaking) {
      this.answering.rest();
      this.answering = null;
    }
  }

  /** Wskazana osoba od razu odwraca się do gracza, a odpowiada, gdy nikt inny nie mówi. */
  private askPerson(): Addressee | null {
    const { story, people, pointer, parcel, asked } = this;
    const chosen = pointer.update(story.canAsk, parcel.hand);
    if (chosen === null) {
      return null;
    }
    const speaker = people.speakers[chosen];
    if (asked && asked !== speaker && asked !== this.answering) {
      asked.rest();
    }
    this.asked = speaker;
    speaker.answer();
    return speaker.kind;
  }

  /** Brat bierze paczkę, gdy gracz wsunie ją między pręty, a po limicie czasu sięga po nią sam. */
  private passParcel(): boolean {
    const { story, parcel, people: { brother } } = this;
    if (brother.showsParcel) {
      parcel.object.visible = false;
    }
    const isInReach = story.isHelping || canReach(parcel.place);
    if (!story.isParcelAwaited || !brother.isReaching || !isInReach) {
      return false;
    }
    brother.takeParcel();
    parcel.give(HANDOVER);
    this.sounds.rustle(HANDOVER);
    pulse(this.context.world, parcel.hand, 'success');
    return true;
  }

  /** Pokazuje, z kim można rozmawiać i gdzie podać paczkę. Po dłuższej przerwie robi to wyraźniej. */
  private guide(deltaS: number): void {
    const { story, pointer, people: { speakers, brother } } = this;
    const { canAsk, needsHint, task } = story;
    const isHinting = canAsk && needsHint;
    for (const [person, speaker] of speakers.entries()) {
      speaker.isNoticed = canAsk && pointer.isAimedAt(person);
      speaker.highlight(!canAsk ? 0 : speaker.isNoticed ? HIGHLIGHT.aimed : HIGHLIGHT.open);
      if (speaker === this.asked) {
        continue;
      }
      if (canAsk !== this.wasOpen) {
        speaker.setOpen(canAsk);
      }
      if (speaker.kind === 'stoczniowiec' && isHinting && !this.wasHinting) {
        speaker.beckon();
      } else if (speaker.kind === 'stoczniowiec' && !isHinting && this.wasHinting) {
        speaker.rest();
      }
    }
    this.wasOpen = canAsk;
    this.wasHinting = isHinting;
    const isUrgent = ({ kind }: Speaker) => (task === 'zapytaj_przy_bramie' ? kind === 'stoczniowiec' : isHinting);
    this.marks.update(deltaS, canAsk, (person) => pointer.isAimedAt(person), isUrgent);
    this.handover.update(deltaS, story.isParcelAwaited, needsHint);
    brother.highlight(story.isParcelAwaited ? HIGHLIGHT.open : 0);
  }
}

/** Pierścienie rozchodzące się od tub głośników, gdy pada nazwisko brata. */
function createMegaphoneSign(): SoundSign {
  const [x, y, z] = [0, 1, 2].map((axis) => HORNS.reduce((sum, { place }) => sum + place[axis], 0) / HORNS.length);
  const { position } = PLAYER_STARTS.przed_krata;
  return new SoundSign({
    place: [x, y, z],
    yaw: Math.atan2(position[0] - x, position[2] - z),
    radiusM: { from: 0.4, to: 3.6 },
    lastsS: content.kwestie.find(({ rola }) => rola === 'głos z megafonu')!.czas_s,
  });
}

/** Światło dla modeli kontrolerów. Reszta sceny ma własne, liczone w `dusk.ts`. */
function createControllerLight(): Group {
  const lamps = new DirectionalLight('#ffc07a', 2.2);
  lamps.position.set(-1, 3, -4);
  const group = new Group();
  group.add(new HemisphereLight('#8f9ae0', '#6d5f88', 2.4), lamps, lamps.target);
  return group;
}
