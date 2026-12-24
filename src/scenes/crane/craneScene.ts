import { Group, type World } from '@iwsdk/core';
import { CraneSounds } from '../../audio/craneSounds.ts';
import { TEXT_DEG } from '../../config.ts';
import { interfaceTexts } from '../../content/interface.ts';
import { getScene } from '../../content/scenes.ts';
import { PanelButton } from '../../ui/panelButton.ts';
import { SubtitlePlate } from '../../ui/subtitlePlate.ts';
import { displayStyle, INK_MUTED, PLATE, sizeForAngle, TextPanel, textStyle } from '../../ui/textPanel.ts';
import { HANDS, pulse } from '../../xr/haptics.ts';
import type { SceneContext, VrScene } from '../scene.ts';
import { createCab } from './cab.ts';
import { CAB } from './craneState.ts';
import { CraneStory, type StoryEvent } from './craneStory.ts';
import { LeverDesk } from './leverDesk.ts';
import { Rigging } from './rigging.ts';
import { TargetMark } from './targetMark.ts';
import { createShipyard, DAWN_FOG } from './yard/shipyard.ts';

const content = getScene(1);
const texts = interfaceTexts.zuraw;

const PLATE_WIDTH_M = 1.3;
const PLATE_TILT = -0.25;
const BOARD = { distanceM: 1.35, heightM: 1.32 } as const;

/**
 * Scena 1: kabina żurawia o świcie. Kabina i gracz stoją w miejscu, a wokół osi żurawia obraca się
 * otoczenie. Gracz widzi to samo, co przy obrocie kabiny, i zawsze ma dźwignie pod ręką.
 * Przebieg sceny prowadzi `CraneStory`, a ta klasa pokazuje go i odgrywa.
 */
export class CraneScene implements VrScene {
  readonly start = { position: [0, 0, 0], yaw: 0 } as const;
  readonly debugPanelAt = CAB.pomiary_m;

  private readonly context: SceneContext;
  private readonly story: CraneStory;
  private readonly sounds: CraneSounds;
  private readonly desk: LeverDesk;
  private readonly surroundings = new Group();
  private readonly rigging = new Rigging();
  private readonly target = new TargetMark();
  private readonly plate = new SubtitlePlate(
    PLATE_WIDTH_M,
    sizeForAngle(TEXT_DEG.subtitle, Math.hypot(CAB.napisy_m[1] - 1.2, CAB.napisy_m[2])),
  );
  private wasAligned: boolean;
  private wasPlaced: boolean;

  constructor(context: SceneContext) {
    const { world, audio, startStage } = context;
    this.context = context;
    this.story = new CraneStory(startStage);
    this.wasAligned = this.story.crane.isAligned;
    this.wasPlaced = this.story.crane.isPlaced;
    this.sounds = new CraneSounds(audio);
    this.desk = new LeverDesk(world);

    const [x, y, z] = CAB.napisy_m;
    this.plate.object.position.set(x, y, z);
    this.plate.object.rotation.x = PLATE_TILT;
    this.surroundings.position.set(0, -CAB.podloga_nad_ziemia_m, CAB.przed_osia_zurawia_m);
    this.surroundings.add(createShipyard(), this.target.object);
    levelRoot(world).add(createCab(), this.surroundings, this.rigging.object, this.desk.object, this.plate.object);
    world.scene.fog = DAWN_FOG;

    this.showMotion(0);
    this.beginStage();
  }

  get stageName(): string {
    return this.story.stage.id;
  }

  update(deltaS: number): void {
    const { story, context } = this;
    const levers = this.desk.update(deltaS, story.hint, story.help);
    story.update(deltaS, levers, context.speech.isSpeaking).forEach((event) => this.react(event));
    this.confirmResults();
    this.showMotion(deltaS);
    this.plate.show(context.speech.currentSubtitle(), story.task && texts.polecenia[story.task]);
  }

  dispose(): void {
    this.context.speech.stop();
    this.sounds.dispose();
    this.context.world.scene.fog = null;
  }

  private react(event: StoryEvent): void {
    if (event === 'powtorz_polecenie') {
      this.sayOpeningLine();
    } else {
      this.context.actions.blink(() => {
        this.story.nextStage();
        this.beginStage();
      });
    }
  }

  private beginStage(): void {
    if (this.story.isOver) {
      this.showEndBoard();
    } else {
      this.sayOpeningLine();
    }
  }

  private sayOpeningLine(): void {
    const line = content.kwestie.find(({ id }) => id === this.story.openingLine);
    if (line) {
      this.context.speech.play(line);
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
    const { crane, stage, isOver } = this.story;
    this.surroundings.rotation.y = (-crane.slewDeg * Math.PI) / 180;
    this.rigging.update(deltaS, crane);
    this.target.update(deltaS, !isOver && !crane.isPlaced && stage.dalej_gdy !== 'uzyte_obie_dzwignie', crane.isAligned);
    this.sounds.run(crane.motion.slew, crane.motion.hoist);
  }

  /** Dalsze etapy powstają w następnym punkcie kontrolnym. Do tego czasu scena kończy się tutaj. */
  private showEndBoard(): void {
    const { world, actions } = this.context;
    const { distanceM, heightM } = BOARD;
    const { tytul, opis, powtorz, wyjscie } = texts.koniec;
    const body = textStyle(sizeForAngle(TEXT_DEG.body, distanceM));
    const board = new TextPanel({ widthM: 0.95, paddingM: 0.045, background: PLATE, align: 'center' }, [
      { text: tytul, style: displayStyle(sizeForAngle(TEXT_DEG.title, distanceM)), spaceAfterM: 0.012 },
      { text: opis, style: body, spaceAfterM: 0.012 },
      ...this.context.measurements().map((text) => ({ text, style: { ...body, color: INK_MUTED } })),
    ]);
    board.mesh.position.set(0, heightM, -distanceM);
    levelRoot(world).add(board.mesh);

    const size = { widthM: 0.465, heightM: 0.095, textSizeM: sizeForAngle(TEXT_DEG.button, distanceM) };
    const buttonY = heightM - board.heightM / 2 - 0.07;
    const again = new PanelButton(world, {
      ...size,
      label: powtorz,
      background: '#b8431b',
      onSelect: () => actions.goTo(1),
    });
    const leave = new PanelButton(world, {
      ...size,
      label: wyjscie,
      background: '#2f5a72',
      onSelect: actions.leaveVr,
    });
    again.object.position.set(-0.243, buttonY, -distanceM + 0.02);
    leave.object.position.set(0.243, buttonY, -distanceM + 0.02);
  }
}

function levelRoot(world: World) {
  return world.activeLevel.value.object3D!;
}
