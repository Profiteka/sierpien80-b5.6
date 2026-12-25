import scena1 from '../../../content/scena1.json' with { type: 'json' };

export const SPACE = scena1.przestrzen;
export const CAB = scena1.kabina;
/** Punkt na ziemi pod osią żurawia, od którego liczymy położenia w stoczni, w układzie gracza. */
export const YARD_ORIGIN_M = [0, -CAB.podloga_nad_ziemia_m, CAB.przed_osia_zurawia_m] as const;
const CRANE = scena1.zuraw;

/** Bieg dźwigni: 0 to postój, 1 wolno, 2 szybciej. Znak podaje kierunek. */
export type Gear = -2 | -1 | 0 | 1 | 2;

export interface CraneCommand {
  /** Dodatni obraca w lewo. */
  slew: Gear;
  /** Dodatni podnosi hak. */
  hoist: Gear;
}

export const STANDSTILL: CraneCommand = { slew: 0, hoist: 0 };

/** Droga ładunku, od której zaczyna się etap „Stocznia staje”. */
export const HALFWAY = 0.5;

const { plac: YARD, podpory: SUPPORTS, tolerancja: TOLERANCE } = SPACE;

/** Prędkości na pierwszym i drugim biegu. */
interface Speeds {
  slewDegS: readonly number[];
  hoistMS: readonly number[];
}

const PLAYER_SPEEDS: Speeds = { slewDegS: CRANE.obrot_deg_s, hoistMS: CRANE.hak_m_s };
const HELP_SPEEDS: Speeds = { slewDegS: CRANE.pomoc_obrot_deg_s, hoistMS: CRANE.pomoc_hak_m_s };

/** Pomoc sceny ustawia ładunek dokładniej, niż wymaga zaliczenie. */
const HELP_TOLERANCE_DEG = 0.5;
/** Ostatni metr nad podporami pomoc sceny opuszcza wolno. */
const SOFT_LANDING_M = 1;

/**
 * Dopuszczalne odchylenie obrotu. Ładunek obraca się razem z żurawiem, więc ten sam błąd
 * daje i kąt, i przesunięcie. Wiąże ostrzejszy z dwóch warunków.
 */
const TOLERANCE_DEG = Math.min(
  TOLERANCE.kat_deg,
  (TOLERANCE.polozenie_m / SUPPORTS.promien_m) * (180 / Math.PI),
);

/** Ruch żurawia i ładunku bez grafiki: prędkości, ograniczenia i odłożenie na podpory. */
export class CraneState {
  slewDeg = YARD.kat_deg;
  /** Wysokość spodu ładunku nad ziemią. */
  loadBottomM = YARD.spod_ladunku_m;
  /** Zakres obrotu w stopniach. W nauce dźwigni jest węższy, żeby ładunek nie odjechał z placu. */
  slewRangeDeg: readonly number[] = CRANE.zakres_obrotu_deg;
  /** Czy ładunek wolno już postawić. Wcześniej zatrzymuje się na bezpiecznej wysokości. */
  isLandingAllowed = false;
  /** Ruch w ostatniej klatce. Na krańcu zakresu żuraw stoi, choć dźwignia jest wychylona. */
  motion: CraneCommand = STANDSTILL;

  get isPlaced(): boolean {
    return this.loadBottomM <= SUPPORTS.wysokosc_m;
  }

  /** Droga ładunku: 0 to plac, 1 to podpory. */
  get travelled(): number {
    return (this.slewDeg - YARD.kat_deg) / (SUPPORTS.kat_deg - YARD.kat_deg);
  }

  /** Opuszczanie: 0 to wysokość na placu albo wyżej, 1 to podpory. */
  get loweredShare(): number {
    return clamp((YARD.spod_ladunku_m - this.loadBottomM) / (YARD.spod_ladunku_m - SUPPORTS.wysokosc_m), 0, 1);
  }

  /** Wysięg zmienia się sam wraz z obrotem, więc graczowi wystarczą dwie dźwignie. */
  get radiusM(): number {
    return YARD.promien_m + clamp(this.travelled, 0, 1) * (SUPPORTS.promien_m - YARD.promien_m);
  }

  /** Czy ładunek jest nad podporami w granicach tolerancji. */
  get isAligned(): boolean {
    return Math.abs(this.missingDeg) <= TOLERANCE_DEG;
  }

  /** Ustawia żuraw na podanej części drogi, a na jej końcu odkłada ładunek. */
  jumpTo(travelled: number): void {
    this.slewDeg = YARD.kat_deg + travelled * (SUPPORTS.kat_deg - YARD.kat_deg);
    if (travelled === 1) {
      this.loadBottomM = SUPPORTS.wysokosc_m;
    }
  }

  /** @param isHelping czy żurawiem steruje pomoc sceny, szybsza niż gracz */
  update(deltaS: number, command: CraneCommand, isHelping = false): void {
    if (this.isPlaced) {
      this.motion = STANDSTILL;
      return;
    }
    const { slewDegS, hoistMS } = isHelping ? HELP_SPEEDS : PLAYER_SPEEDS;
    const { slewDeg, loadBottomM } = this;
    const slew = this.limitSlew(command.slew);
    // Nisko opuszczony ładunek nie może wyjechać poza podpory.
    const [minDeg, maxDeg] = this.isBelowSafeHeight
      ? [SUPPORTS.kat_deg - TOLERANCE_DEG, SUPPORTS.kat_deg + TOLERANCE_DEG]
      : this.slewRangeDeg;
    this.slewDeg = clamp(this.slewDeg + speed(slewDegS, slew) * deltaS, minDeg, maxDeg);
    this.loadBottomM = clamp(
      this.loadBottomM + speed(hoistMS, command.hoist) * deltaS,
      this.isAligned && this.isLandingAllowed ? SUPPORTS.wysokosc_m : CRANE.spod_ladunku_min_m,
      CRANE.spod_ladunku_max_m,
    );
    this.motion = {
      slew: this.slewDeg === slewDeg ? 0 : slew,
      hoist: this.loadBottomM === loadBottomM ? 0 : command.hoist,
    };
  }

  /** Ruch, którym pomoc sceny prowadzi ładunek na podpory. */
  nextMove(): CraneCommand {
    if (this.isPlaced) {
      return STANDSTILL;
    }
    if (!this.isAligned || (Math.abs(this.missingDeg) > HELP_TOLERANCE_DEG && !this.isBelowSafeHeight)) {
      return { slew: this.missingDeg > 0 ? 2 : -2, hoist: 0 };
    }
    return { slew: 0, hoist: this.loadBottomM > SUPPORTS.wysokosc_m + SOFT_LANDING_M ? -2 : -1 };
  }

  /** Czas, którego pomoc sceny potrzebuje, żeby odłożyć ładunek. */
  get secondsToPlace(): number {
    const [slowDegS, fastDegS] = HELP_SPEEDS.slewDegS;
    const [slowMS, fastMS] = HELP_SPEEDS.hoistMS;
    const slowDeg = CRANE.wolno_przy_podporach_deg;
    const missingDeg = Math.abs(this.missingDeg);
    const heightM = this.loadBottomM - SUPPORTS.wysokosc_m;
    return (
      Math.max(0, missingDeg - slowDeg) / fastDegS +
      Math.min(missingDeg, slowDeg) / slowDegS +
      Math.max(0, heightM - SOFT_LANDING_M) / fastMS +
      Math.min(heightM, SOFT_LANDING_M) / slowMS
    );
  }

  private get missingDeg(): number {
    return SUPPORTS.kat_deg - this.slewDeg;
  }

  private get isBelowSafeHeight(): boolean {
    return this.loadBottomM < CRANE.spod_ladunku_min_m;
  }

  /** Blisko podpór zostaje tylko wolny bieg, żeby łatwiej było trafić. */
  private limitSlew(gear: Gear): Gear {
    const isClose = Math.abs(this.missingDeg) <= CRANE.wolno_przy_podporach_deg;
    return isClose ? (Math.sign(gear) as Gear) : gear;
  }
}

function speed(gears: readonly number[], gear: Gear): number {
  return gear === 0 ? 0 : Math.sign(gear) * gears[Math.abs(gear) - 1];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
