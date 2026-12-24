import {
  CanvasTexture,
  DirectionalLight,
  Fog,
  HemisphereLight,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  type World,
} from '@iwsdk/core';
import type { SpeechPlayer } from '../audio/speechPlayer.ts';
import { TEXT_DEG } from '../config.ts';
import { fill, interfaceTexts } from '../content/interface.ts';
import { getScene, type SceneNumber } from '../content/scenes.ts';
import { FONT_TEXT } from '../ui/fonts.ts';
import { PanelButton } from '../ui/panelButton.ts';
import { createSky, type SkyStop } from '../ui/sky.ts';
import { SubtitlePlate } from '../ui/subtitlePlate.ts';
import { displayStyle, INK, INK_MUTED, PLATE, sizeForAngle, TextPanel, textStyle } from '../ui/textPanel.ts';
import type { SceneActions, SceneContext, VrScene } from './scene.ts';

const texts = interfaceTexts.scena_testowa;

const PANEL_DISTANCE_M = 2;
const PANEL_HEIGHT_M = 1.46;
const SIDE_PANEL_YAW_DEG = 41;
const GROUND_SIZE_M = 340;
const RULER_YAW_DEG = -76;

/** Linie próbne od największej do najmniejszej, w stopniach kąta widzenia. */
const LEGIBILITY_DEG = [
  ['A', 1.8],
  ['B', 1.5],
  ['C', 1.25],
  ['D', 1],
  ['E', 0.8],
] as const;

const BUTTON_PRIMARY = '#b8431b';
const BUTTON_SECONDARY = '#2f5a72';

interface TimeOfDay {
  sky: SkyStop[];
  ground: string;
  gridLine: string;
  light: { sky: number; ground: number; sun: number };
}

const TIMES_OF_DAY: Record<string, TimeOfDay> = {
  swit: {
    sky: [
      { height: 0, color: '#f7d3b2' },
      { height: 0.07, color: '#efc4b6' },
      { height: 0.2, color: '#c9c2d0' },
      { height: 0.5, color: '#8db0ca' },
      { height: 1, color: '#5c8bb0' },
    ],
    ground: '#77868d',
    gridLine: '#98a5aa',
    light: { sky: 0xdfe8f2, ground: 0x8a7f78, sun: 0xffd9b0 },
  },
  zmierzch: {
    sky: [
      { height: 0, color: '#c67b58' },
      { height: 0.05, color: '#96607a' },
      { height: 0.15, color: '#454a78' },
      { height: 0.4, color: '#1e2d5a' },
      { height: 1, color: '#0e1a3c' },
    ],
    ground: '#262f42',
    gridLine: '#3c4860',
    light: { sky: 0x6f80b5, ground: 0x4a3f45, sun: 0xffb27a },
  },
};

/**
 * Pusta scena techniczna: poziom podłogi, skala, czytelność pisma, wskazywanie i dźwięk.
 * Służy do sprawdzenia gogli i aplikacji, nie zawiera treści historycznych.
 */
export class TestScene implements VrScene {
  readonly stageName: string;
  readonly start = { position: [0, 0, 0], yaw: 0 } as const;
  readonly debugPanelAt = [-0.9, 1.35, -0.1];

  private readonly world: World;
  private readonly speech: SpeechPlayer;
  private readonly subtitles = new SubtitlePlate(1.5, sizeForAngle(TEXT_DEG.subtitle, PANEL_DISTANCE_M));

  constructor({ world, speech, actions }: SceneContext, number: SceneNumber) {
    this.stageName = `TEST-${number}`;
    this.world = world;
    this.speech = speech;
    const root = world.activeLevel.value.object3D!;
    const time = TIMES_OF_DAY[getScene(number).pora_dnia];

    this.addSurroundings(root, time);
    this.addMainPanel(root, number, actions);
    this.addLegibilityPanel(root);
    this.addVoicePanel(root, number);

    const ruler = createRuler();
    placeAround(ruler, RULER_YAW_DEG, PANEL_DISTANCE_M, 1);
    root.add(ruler);
  }

  update(): void {
    this.subtitles.show(this.speech.currentSubtitle());
  }

  dispose(): void {
    this.speech.stop();
    this.world.scene.fog = null;
  }

  private addSurroundings(root: Object3D, time: TimeOfDay): void {
    const ground = new Mesh(
      new PlaneGeometry(GROUND_SIZE_M, GROUND_SIZE_M),
      new MeshBasicMaterial({ map: createGridTexture(time) }),
    );
    ground.rotation.x = -Math.PI / 2;
    const sun = new DirectionalLight(time.light.sun, 1.6);
    sun.position.set(3, 4, 2);
    root.add(
      createSky(time.sky),
      ground,
      createStandingMark(),
      new HemisphereLight(time.light.sky, time.light.ground, 2),
      sun,
    );
    this.world.scene.fog = new Fog(time.sky[0].color, 12, 130);
  }

  private addMainPanel(root: Object3D, number: SceneNumber, actions: SceneActions): void {
    const body = sizeForAngle(TEXT_DEG.body, PANEL_DISTANCE_M);
    const panel = new TextPanel({ widthM: 1.28, paddingM: 0.06, background: PLATE }, [
      { text: texts.tytul, style: displayStyle(sizeForAngle(TEXT_DEG.title, PANEL_DISTANCE_M)), spaceAfterM: 0.012 },
      {
        text: fill(texts.wybrano, { numer: number, tytul: getScene(number).tytul }),
        style: textStyle(body, INK_MUTED),
        spaceAfterM: 0.03,
      },
      ...texts.polecenia.map((text, index) => ({
        text,
        marker: `${index + 1}.`,
        style: textStyle(body),
        spaceAfterM: 0.018,
      })),
    ]);
    placeAround(panel.mesh, 0, PANEL_DISTANCE_M, PANEL_HEIGHT_M);
    root.add(panel.mesh);

    const buttonY = PANEL_HEIGHT_M - panel.heightM / 2 - 0.095;
    const other: SceneNumber = number === 1 ? 2 : 1;
    const size = { widthM: 0.62, heightM: 0.12, textSizeM: sizeForAngle(TEXT_DEG.button, PANEL_DISTANCE_M) };
    const leave = new PanelButton(this.world, {
      ...size,
      label: texts.przycisk_wyjscia,
      background: BUTTON_PRIMARY,
      onSelect: actions.leaveVr,
    });
    const change = new PanelButton(this.world, {
      ...size,
      label: fill(texts.przycisk_zmiany, { numer: other }),
      background: BUTTON_SECONDARY,
      onSelect: () => actions.goTo(other),
    });
    leave.object.position.set(-0.33, buttonY, -PANEL_DISTANCE_M + 0.02);
    change.object.position.set(0.33, buttonY, -PANEL_DISTANCE_M + 0.02);

    this.subtitles.object.position.set(0, buttonY - 0.21, -PANEL_DISTANCE_M + 0.04);
    root.add(this.subtitles.object);
  }

  private addLegibilityPanel(root: Object3D): void {
    const heading = sizeForAngle(TEXT_DEG.heading, PANEL_DISTANCE_M);
    const panel = new TextPanel({ widthM: 1.12, paddingM: 0.06, background: PLATE }, [
      { text: texts.czytelnosc_tytul, style: displayStyle(heading), spaceAfterM: 0.025 },
      ...LEGIBILITY_DEG.map(([letter, degrees]) => ({
        text: texts.czytelnosc_probka,
        marker: letter,
        style: textStyle(sizeForAngle(degrees, PANEL_DISTANCE_M)),
        spaceAfterM: 0.014,
      })),
    ]);
    placeAround(panel.mesh, SIDE_PANEL_YAW_DEG, PANEL_DISTANCE_M, PANEL_HEIGHT_M);
    root.add(panel.mesh);
  }

  private addVoicePanel(root: Object3D, number: SceneNumber): void {
    const line = getScene(number).kwestie[0];
    const panel = new TextPanel({ widthM: 1, paddingM: 0.06, background: PLATE }, [
      {
        text: texts.dzwiek_tytul,
        style: displayStyle(sizeForAngle(TEXT_DEG.heading, PANEL_DISTANCE_M)),
        spaceAfterM: 0.015,
      },
      { text: texts.dzwiek_opis, style: textStyle(sizeForAngle(TEXT_DEG.body, PANEL_DISTANCE_M)) },
    ]);
    placeAround(panel.mesh, -SIDE_PANEL_YAW_DEG, PANEL_DISTANCE_M, PANEL_HEIGHT_M);
    root.add(panel.mesh);

    const listen = new PanelButton(this.world, {
      label: texts.przycisk_glosu,
      widthM: 0.62,
      heightM: 0.13,
      textSizeM: sizeForAngle(TEXT_DEG.button, PANEL_DISTANCE_M),
      background: BUTTON_PRIMARY,
      onSelect: () => this.speech.play(line),
    });
    placeAround(
      listen.object,
      -SIDE_PANEL_YAW_DEG,
      PANEL_DISTANCE_M - 0.02,
      PANEL_HEIGHT_M - panel.heightM / 2 - 0.1,
    );
  }
}

/** Ustawia przedmiot na okręgu wokół gracza, przodem do niego. Kąt dodatni to lewa strona. */
function placeAround(object: Object3D, yawDeg: number, distanceM: number, heightM: number): void {
  const yaw = (yawDeg * Math.PI) / 180;
  object.position.set(-Math.sin(yaw) * distanceM, heightM, -Math.cos(yaw) * distanceM);
  object.rotation.y = yaw;
}

function createCanvas(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d')!;
}

function toTexture(context: CanvasRenderingContext2D): CanvasTexture {
  const texture = new CanvasTexture(context.canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  return texture;
}

/** Podłoga w kratkę o boku 1 m. */
function createGridTexture(time: TimeOfDay): CanvasTexture {
  const size = 512;
  const context = createCanvas(size, size);
  context.fillStyle = time.ground;
  context.fillRect(0, 0, size, size);
  context.strokeStyle = time.gridLine;
  context.lineWidth = 8;
  context.strokeRect(0, 0, size, size);
  const texture = toTexture(context);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(GROUND_SIZE_M, GROUND_SIZE_M);
  return texture;
}

/** Znak na podłodze: okrąg i ślady stóp w miejscu gracza. */
function createStandingMark(): Mesh {
  const context = createCanvas(256, 256);
  context.translate(128, 128);
  context.strokeStyle = INK;
  context.fillStyle = INK;
  context.lineWidth = 7;
  context.beginPath();
  context.arc(0, 0, 118, 0, 2 * Math.PI);
  context.stroke();
  for (const side of [-1, 1]) {
    context.beginPath();
    context.ellipse(side * 34, -16, 17, 30, side * 0.08, 0, 2 * Math.PI);
    context.ellipse(side * 31, 34, 13, 17, 0, 0, 2 * Math.PI);
    context.fill();
  }
  const material = new MeshBasicMaterial({ map: toTexture(context), transparent: true, depthWrite: false });
  const mark = new Mesh(new PlaneGeometry(0.9, 0.9), material);
  mark.rotation.x = -Math.PI / 2;
  mark.position.y = 0.005;
  return mark;
}

/** Miarka o wysokości 2 m stojąca na podłodze: podziałka co 10 cm, opisy co 50 cm. */
function createRuler(): Mesh {
  const pixelsPerMeter = 800;
  const context = createCanvas(256, 2 * pixelsPerMeter);
  const { width, height } = context.canvas;
  context.fillStyle = PLATE;
  context.fillRect(0, 0, width, height);
  context.fillStyle = INK;
  context.font = `600 52px "${FONT_TEXT}"`;
  context.textBaseline = 'top';
  for (let decimeters = 1; decimeters <= 20; decimeters++) {
    const y = height - (decimeters / 10) * pixelsPerMeter;
    const isLabelled = decimeters % 5 === 0;
    context.fillRect(0, y, isLabelled ? width : width * 0.3, 6);
    if (isLabelled) {
      context.fillText(`${(decimeters / 10).toLocaleString('pl-PL', { minimumFractionDigits: 1 })} m`, 92, y + 14);
    }
  }
  return new Mesh(
    new PlaneGeometry(width / pixelsPerMeter, 2),
    new MeshBasicMaterial({ map: toTexture(context), toneMapped: false, fog: false }),
  );
}
