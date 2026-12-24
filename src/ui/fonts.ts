import './fonts.css';

/** Kroje wspólne dla ekranu startowego i napisów w VR. */
export const FONT_TEXT = 'Inter';
export const FONT_DISPLAY = 'Barlow Condensed';

/** Znaki z obu plików każdego kroju: podstawowych i rozszerzonych łacińskich. */
const SAMPLE = 'Zażółć gęślą jaźń 0123456789 „”–';

/** Tekst w VR powstaje na kanwie, więc czcionki muszą być gotowe przed rysowaniem. */
export async function loadFonts(): Promise<void> {
  await Promise.all([
    document.fonts.load(`500 32px "${FONT_TEXT}"`, SAMPLE),
    document.fonts.load(`600 32px "${FONT_DISPLAY}"`, SAMPLE),
    document.fonts.load(`700 32px "${FONT_DISPLAY}"`, SAMPLE),
  ]);
}
