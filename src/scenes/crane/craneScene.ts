import { Group } from '@iwsdk/core';
import { radians } from '../../angles.ts';
import { TEXT_DEG } from '../../config.ts';
import { interfaceTexts } from '../../content/interface.ts';
import { getScene } from '../../content/scenes.ts';
import { addEndBoard } from '../../ui/endBoard.ts';
import { BUTTON_SECONDARY, PanelButton } from '../../ui/panelButton.ts';
import { SubtitlePlate } from '../../ui/subtitlePlate.ts';
import { sizeForAngle } from '../../ui/textPanel.ts';
import { HANDS, pulse } from '../../xr/haptics.ts';
import type { SceneContext, VrScene } from '../scene.ts';
import type { StoryEvent } from '../sceneStory.ts';
import { SoundSign } from '../soundSign.ts';
import { createCab } from './cab.ts';
import { CraneSounds } from './craneSounds.ts';
import { CAB, SPACE, YARD_ORIGIN_M } from './craneState.ts';
import { CraneStory } from './craneStory.ts';
import { LeverDesk } from './leverDesk.ts';
import { YardPeople } from './people/yardPeople.ts';
import { Rigging } from './rigging.ts';
import { TargetMark } from './targetMark.ts';
import { DAWN_FOG } from './yard/dawn.ts';
import { around } from './yard/polar.ts';
import { createShipyard } from './yard/shipyard.ts';
import { YardSounds } from './yardSounds.ts';

const content = getScene(1);
const { zuraw_z_syrena: SIREN } = SPACE;
const texts = interfaceTexts.zuraw;

/**
 * Tabliczka z napisami jest na wysokości wzroku gracza minus `pitchDeg` i wędruje w stronę ładunku,
 * ale wolniej od niego. W czasie pochodu wisi nad horyzontem, żeby nie zasłaniać ludzi.
 */
const PLATE = { widthM: 1.1, distanceM: 1.2, pitchDeg: -13, processionPitchDeg: 7, followShare: 0.6 } as const;
const BOARD_DISTANCE_M = 1.2;
/** Zakres wysokości oczu, na jaki pozwala kabina: od niskiej osoby na krześle do stojącej. */
const EYES_M = { min: 0.95, max: 1.7 } as const;

/**
 * Scena 1: kabina żurawia o świcie. Kabina i stocznia stoją w miejscu, a obraca się tylko wysięgnik
 * z ładunkiem, więc oczy gracza nie widzą ruchu, którego nie czuje jego ciało.
 * Przebieg sceny prowadzi `CraneStory`, a ta klasa pokazuje go i odgrywa.
 */
export class CraneScene implements VrScene {
  readonly start = { position: [0, 0, 0], yaw: 0 } as const;
  readonly debugPanelAt = CAB.pomiary_m;

  private readonly context: SceneContext;
  private readonly story: CraneStory;
  private readonly sounds: CraneSounds;
  private readonly desk: LeverDesk;
  private readonly rigging = new Rigging();
  private readonly target = new TargetMark();
  private readonly siren = new SoundSign({
    place: around(SIREN.promien_m, SIREN.kat_deg, SIREN.wysokosc_syreny_m),
    yaw: radians(SIREN.kat_deg),
    radiusM: { from: 2, to: 15 },
    lastsS: SIREN.znak_przez_s,
  });
  private readonly people = new YardPeople();
  private readonly yardSounds: YardSounds;
  private readonly plate = new SubtitlePlate(PLATE.widthM, sizeForAngle(TEXT_DEG.subtitle, PLATE.distanceM));
  private eyesM: number | null = null;
  private wasAligned: boolean;
  private wasPlaced: boolean;

  constructor(context: SceneContext) {
    const { world, audio, recordings, startStage, actions } = context;
    this.context = context;
    this.story = new CraneStory(startStage);
    this.wasAligned = this.story.crane.isAligned;
    this.wasPlaced = this.story.crane.isPlaced;
    this.sounds = new CraneSounds(audio);
    this.yardSounds = new YardSounds(audio, recordings, this.people.hammers);
    this.desk = new LeverDesk(world);

    const yard = new Group();
    yard.position.set(...YARD_ORIGIN_M);
    yard.add(createShipyard(), this.target.object, this.siren.object, this.people.object);
    world.activeLevel.value.object3D!.add(createCab(), yard, this.rigging.object, this.desk.object, this.plate.object);
    world.scene.fog = DAWN_FOG;

    const exit = new PanelButton(world, {
      label: interfaceTexts.wyjscie,
      textSizeM: sizeForAngle(TEXT_DEG.button, CAB.wyjscie_m[0]),
      background: BUTTON_SECONDARY,
      onSelect: actions.leaveVr,
    });
    exit.object.position.fromArray(CAB.wyjscie_m);
    exit.object.rotation.y = -Math.PI / 2;

    this.showMotion(0);
  }

  get stageName(): string {
    return this.story.stage.id;
  }

  update(deltaS: number): void {
    const { story, context } = this;
    if (this.eyesM === null) {
      this.beginStage();
    }
    const levers = this.desk.update(deltaS, story.hint, story.help);
    story.update(deltaS, levers, context.speech.isSpeaking).forEach((event) => this.react(event));
    this.confirmResults();
    this.showMotion(deltaS);
    this.plate.show(context.speech.currentSubtitle(), story.task && texts.polecenia[story.task]);
  }

  dispose(): void {
    this.context.speech.stop();
    this.sounds.dispose();
    this.yardSounds.dispose();
    this.people.dispose();
    this.context.world.scene.fog = null;
  }

  private react(event: StoryEvent): void {
    switch (event.kind) {
      case 'line':
        this.context.speech.play(content.kwestie.find(({ id }) => id === event.id)!);
        break;
      case 'cue':
        this.yardSounds.play(event.name);
        if (event.name === 'syrena') {
          this.siren.show();
        }
        break;
      case 'stageEnd':
        this.context.actions.blink(() => {
          this.story.nextStage();
          this.beginStage();
        });
    }
  }

  /** Pierwsza klatka etapu. Obraz jest jeszcze ciemny, więc gracz nie widzi przestawiania tabliczek. */
  private beginStage(): void {
    const { world, actions, measurements } = this.context;
    const { min, max } = EYES_M;
    this.eyesM = Math.min(max, Math.max(min, world.player.head.position.y));
    this.people.beginStage(this.story.stage.id);
    this.yardSounds.beginStage(this.story.stage.id);
    if (this.story.isOver) {
      addEndBoard(world, {
        content: content.plansza,
        actions: [() => actions.goTo(2), () => actions.goTo(1)],
        measurements: measurements(),
        heightM: this.eyesM + 0.06,
        distanceM: BOARD_DISTANCE_M,
      });
    }
  }

  /** Kontrolery drgają, gdy ładunek jest nad podporami i gdy na nich stanie. Wtedy słychać też stal. */
  private confirmResults(): void {
    const { isAligned, isPlaced } = this.story.crane;
    if ((isAligned && !this.wasAligned) || (isPlaced && !this.wasPlaced)) {
      HANDS.forEach((hand) => pulse(this.context.world, hand, 'success'));
    }
    if (isPlaced && !this.wasPlaced) {
      this.sounds.clang();
    }
    this.wasAligned = isAligned;
    this.wasPlaced = isPlaced;
  }

  private showMotion(deltaS: number): void {
    const { crane, isTransporting, signal } = this.story;
    this.rigging.update(deltaS, crane);
    this.people.update(deltaS, signal).forEach((hammer) => this.yardSounds.strike(hammer));
    this.target.update(deltaS, isTransporting, crane.isAligned);
    this.siren.update(deltaS);
    this.sounds.run(crane.motion.slew, crane.motion.hoist);
    this.placePlate();
  }

  private placePlate(): void {
    const { crane, stage } = this.story;
    const isLookingFar = stage.dalej_gdy === 'koniec_przebiegu';
    const yaw = isLookingFar ? 0 : radians(crane.slewDeg * PLATE.followShare);
    const pitch = radians(isLookingFar ? PLATE.processionPitchDeg : PLATE.pitchDeg);
    const forwardM = PLATE.distanceM * Math.cos(pitch);
    const { object } = this.plate;
    object.position.set(
      -Math.sin(yaw) * forwardM,
      (this.eyesM ?? EYES_M.min) + PLATE.distanceM * Math.sin(pitch),
      -Math.cos(yaw) * forwardM,
    );
    object.rotation.set(pitch, yaw, 0, 'YXZ');
  }
}
