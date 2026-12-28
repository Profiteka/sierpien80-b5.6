import type { DressedFigure } from '../../people/wardrobe.ts';

const WORK_SHOES = '#2b2724';
const BROWN = '#6a4030';

/** Stroje rozmówców i ludzi podających kartki według R6. Klucze to `id` z `content/scena2.json`. Twarze są gładkie. */
export const CAST: Readonly<Record<string, DressedFigure>> = {
  mezczyzna_w_marynarce: {
    pieces: ['marynarka', 'wlosy_krotkie'], detail: 'near',
    outfit: { skin: '#d9a889', hair: '#6b4a2f', hat: '#6b4a2f', top: '#e6dfd2', outer: '#6b5648', bottom: '#3b4152', shoes: '#3a2d26', accent: BROWN },
  },
  kobieta_z_siatka: {
    pieces: ['sukienka', 'wlosy_bob', 'siatka'], detail: 'near',
    outfit: { skin: '#e0b496', hair: '#57402e', hat: '#57402e', top: ['#b84c4a', '#f7e6cc', 'kwiaty'], outer: '#b84c4a', bottom: '#b84c4a', shoes: '#8a5a44', accent: '#f0e0c4' },
  },
  mezczyzna_w_berecie: {
    pieces: ['marynarka', 'beret'], detail: 'near',
    outfit: { skin: '#cf9c7c', hair: '#8d8a86', hat: '#2e3644', top: ['#d9cfbd', '#8a4a3c', 'krata'], outer: '#4f5a50', bottom: '#4a4038', shoes: '#2b2724', accent: BROWN },
  },
  kobieta_w_chustce: {
    pieces: ['kardigan', 'chustka', 'torebka'], detail: 'near',
    outfit: { skin: '#dcae90', hair: '#8d8a86', hat: '#c9504a', top: '#f0e6d8', outer: '#5e6f86', bottom: ['#7d6a58', '#4a3f3a', 'krata'], shoes: '#4a3a36', accent: BROWN },
  },
  mezczyzna_w_kratce: {
    pieces: ['koszula', 'wlosy_dluzsze'], detail: 'near',
    outfit: { skin: '#d9a889', hair: '#a5835a', hat: '#a5835a', top: ['#c3ccd4', '#4f6484', 'krata'], outer: '#4f6484', bottom: '#5b5248', shoes: '#3a2d26', accent: '#4a3426' },
  },
  kobieta_z_kwiatami: {
    pieces: ['plaszcz', 'kok', 'bukiet'], detail: 'near',
    outfit: { skin: '#e0b496', hair: '#4a3425', hat: '#4a3425', top: '#f0e6d8', outer: '#a5764f', bottom: '#5b4a5e', shoes: '#6a3f3a', accent: '#6a4a34' },
  },
  mezczyzna_w_kamizelce: {
    pieces: ['kamizelka', 'kaszkiet', 'kartka'], detail: 'near',
    outfit: { skin: '#c99272', hair: '#4a3425', hat: '#5a4b43', top: '#d8c3ae', outer: '#5a4b43', bottom: '#2f3543', shoes: '#3a2d26', accent: BROWN },
  },
  kobieta_w_plaszczu: {
    pieces: ['plaszcz', 'wlosy_dlugie', 'torebka'], detail: 'near',
    outfit: { skin: '#dcae90', hair: '#a5835a', hat: '#a5835a', top: '#e8c6b8', outer: '#7c4a40', bottom: '#3f4c66', shoes: '#2f2a2a', accent: '#3a2f2c' },
  },
  mezczyzna_w_swetrze: {
    pieces: ['sweter', 'wlosy_krotkie'], detail: 'near',
    outfit: { skin: '#d9a889', hair: '#2f2620', hat: '#2f2620', top: ['#44566e', '#b7a98e', 'paski'], outer: '#44566e', bottom: '#54505a', shoes: '#2b2724', accent: BROWN },
  },
  stoczniowiec_z_lewej: {
    pieces: ['ogrodniczki', 'kask', 'kartka'], detail: 'near',
    outfit: { skin: '#cf9c7c', hair: '#4a3425', hat: '#f1ede2', top: ['#d8cdb9', '#8a3b33', 'krata'], outer: '#46597c', bottom: '#46597c', shoes: WORK_SHOES, accent: BROWN },
  },
  stoczniowiec_w_srodku: {
    pieces: ['bluza_robocza', 'kask'], detail: 'near',
    outfit: { skin: '#d9a889', hair: '#6b4a2f', hat: '#e9b93a', top: '#ddd6c8', outer: '#5b6c84', bottom: '#4f6286', shoes: WORK_SHOES, accent: BROWN },
  },
  stoczniowiec_z_prawej: {
    pieces: ['ogrodniczki', 'kask'], detail: 'near',
    outfit: { skin: '#dcae90', hair: '#2f2620', hat: '#f1ede2', top: '#8f4a38', outer: '#3d4f70', bottom: '#3d4f70', shoes: WORK_SHOES, accent: BROWN },
  },
  stoczniowiec_z_kartkami: {
    pieces: ['koszula_robocza', 'kask', 'kartka'], detail: 'near',
    outfit: { skin: '#cf9c7c', hair: '#57402e', hat: '#e9b93a', top: ['#7f93a8', '#d8cdb9', 'krata'], outer: '#4d6a94', bottom: '#4a5a78', shoes: WORK_SHOES, accent: BROWN },
  },
  kobieta_przy_kracie: {
    pieces: ['sukienka', 'wlosy_bob', 'kartka'], detail: 'near',
    outfit: { skin: '#e0b496', hair: '#a5835a', hat: '#a5835a', top: ['#4f7d86', '#f3e3c6', 'kwiaty'], outer: '#4f7d86', bottom: '#4f7d86', shoes: '#6a4a34', accent: '#e8d8b8' },
  },
  mezczyzna_w_wiatrowce: {
    pieces: ['marynarka', 'wlosy_dluzsze', 'kartka'], detail: 'near',
    outfit: { skin: '#d9a889', hair: '#4a3425', hat: '#4a3425', top: '#ddd6c8', outer: '#6d7f63', bottom: '#4a4038', shoes: '#3a2d26', accent: BROWN },
  },
  kobieta_w_spodnicy: {
    pieces: ['spodnica', 'wlosy_dlugie', 'kartka'], detail: 'near',
    outfit: { skin: '#dcae90', hair: '#57402e', hat: '#57402e', top: ['#f0e6d8', '#5e7fa6', 'kwiaty'], outer: '#5e6f86', bottom: '#5e6f86', shoes: '#4a3a36', accent: BROWN },
  },
};

export const BROTHER: DressedFigure = {
  pieces: ['bluza_robocza', 'kask', 'paczka'], detail: 'near',
  outfit: { skin: '#d9a889', hair: '#57402e', hat: '#e07f34', top: '#e2dccf', outer: '#4d6a94', bottom: '#3d4f70', shoes: WORK_SHOES, accent: BROWN },
};
