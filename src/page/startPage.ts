import { APP_TITLE, VERSION_LABEL } from '../config.ts';
import { fill, interfaceTexts } from '../content/interface.ts';
import { getScene, SCENE_NUMBERS, type SceneNumber } from '../content/scenes.ts';
import { splitIntoUnits } from '../ui/textLayout.ts';
import dawnArt from './art/swit.svg';
import duskArt from './art/zmierzch.svg';
import '../ui/fonts.css';
import './startPage.css';

const texts = interfaceTexts.ekran_startowy;
const ART: Record<SceneNumber, string> = { 1: dawnArt, 2: duskArt };

/** Ekran startowy: tytuł, wybór sceny, wejście do VR i krótka instrukcja. */
export class StartPage {
  /** Wywoływane w obsłudze kliknięcia przycisku wejścia do VR. */
  onEnter: (scene: SceneNumber) => void = () => {};

  private readonly button = create('button', 'enter-button');
  private readonly message = create('p', 'enter-message');
  private scene: SceneNumber;

  constructor(root: HTMLElement, scene: SceneNumber) {
    this.scene = scene;
    this.button.type = 'button';
    this.button.addEventListener('click', () => {
      this.show(texts.przycisk.uruchamianie, '', false);
      this.onEnter(this.scene);
    });
    this.message.setAttribute('role', 'status');

    root.append(
      create('header', 'start-header', create('h1', '', APP_TITLE), create('p', 'version', VERSION_LABEL)),
      this.createSceneChoice(),
      create(
        'div',
        'start-bar',
        create('div', 'enter', this.button, this.message),
        create(
          'section',
          'hints',
          create('h2', '', texts.sterowanie_tytul),
          create('ol', '', ...texts.sterowanie.map((text) => create('li', '', text))),
        ),
      ),
    );
    this.showProgress(0);
  }

  showProgress(share: number): void {
    const percent = Math.round(share * 100);
    this.show(fill(texts.przycisk.ladowanie, { procent: percent }), texts.komunikaty.wersja_robocza, false);
    this.button.style.setProperty('--progress', `${percent}%`);
  }

  showReady(): void {
    this.show(texts.przycisk.gotowe, texts.komunikaty.wersja_robocza, true);
  }

  showRefused(): void {
    this.show(texts.przycisk.gotowe, texts.komunikaty.nieudane, true);
  }

  showUnsupported(): void {
    this.show(texts.przycisk.brak_vr, texts.komunikaty.brak_vr, false);
  }

  showLoadError(): void {
    this.show(texts.przycisk.gotowe, texts.komunikaty.blad_ladowania, false);
  }

  private show(label: string, message: string, enabled: boolean): void {
    this.button.textContent = label;
    this.button.disabled = !enabled;
    this.button.style.removeProperty('--progress');
    this.message.textContent = message;
  }

  private createSceneChoice(): HTMLElement {
    const choice = create('fieldset', 'scenes', create('legend', 'visually-hidden', texts.wybor_sceny));
    for (const number of SCENE_NUMBERS) {
      const { tytul, czas_min, postawa } = getScene(number);
      const radio = create('input', 'scene-radio');
      radio.type = 'radio';
      radio.name = 'scena';
      radio.checked = number === this.scene;
      radio.addEventListener('change', () => (this.scene = number));
      const art = create('img', 'scene-art');
      art.src = ART[number];
      art.alt = '';
      choice.append(
        create(
          'label',
          'scene',
          radio,
          art,
          create(
            'span',
            'scene-text',
            create('span', 'scene-number', `${texts.scena} ${number}`),
            create('span', 'scene-title', ...keepTogether(tytul)),
            create('span', 'scene-facts', `${fill(texts.czas, { minuty: czas_min })}, ${postawa}`),
          ),
        ),
      );
    }
    return choice;
  }
}

/** Dzieli tekst na wiersze tylko tam, gdzie nie rozrywa to skrótów i liczb, na przykład „1980 r.”. */
function keepTogether(text: string): (Node | string)[] {
  return splitIntoUnits(text).flatMap((unit, index) => [index > 0 ? ' ' : '', create('span', 'unbroken', unit)]);
}

function create<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  className: string,
  ...children: (Node | string)[]
): HTMLElementTagNameMap[Tag] {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children);
  return element;
}
