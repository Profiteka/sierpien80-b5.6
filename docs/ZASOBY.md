# Rejestr zasobów

## Zużycie limitów

| Rodzaj | Generator | Zużyto | Limit |
| --- | --- | --- | --- |
| Obrazy i tekstury | GPT Image 2.6 przez Higgsfield | 0 | 6 |
| Modele 3D | Meshy przez Higgsfield | 0 | 6 |
| Dźwięki tła i efekty | ElevenLabs | 0 | 6 |

## Zasoby z generatorów

Na razie brak. Każdy nowy zasób dostaje tu wiersz: plik, generator, prompt, data, identyfikator zadania.

| Plik | Generator | Prompt | Data | Identyfikator zadania | Uwagi |
| --- | --- | --- | --- | --- | --- |

## Obrazy referencyjne

Dziewięć plików R1–R9 w `docs/ref/`. Powstały przed budową aplikacji, w osobnym budżecie 12 generacji, i nie wliczają się do limitów powyżej. Pochodzenie opisuje `docs/ref/POCHODZENIE.md`. Aplikacja ich nie wczytuje.

## Wspólne nagrania mowy

Dziewiętnaście plików MP3 w `public/assets/audio/mowa/`. Są w repozytorium od pierwszego commita, takie same dla obu wersji, i zostają bez zmian. Listę plików i czasy podaje `public/assets/audio/mowa/manifest.json`.

## Zasoby własne, tworzone w kodzie

Nie zużywają limitów.

| Plik | Co to jest | Jak powstał | Data |
| --- | --- | --- | --- |
| `public/assets/models/kontroler-lewy.glb`, `kontroler-prawy.glb` | Neutralne modele kontrolerów bez logotypów, z ruchomym spustem i przyciskiem uchwytu | Bryły z `scripts/make-controllers.ts`, polecenie `npm run make:controllers` | 24.12.2026 |
| `src/page/art/swit.svg` | Rysunek na ekranie startowym: żuraw o świcie | Własna grafika wektorowa | 24.12.2026 |
| `src/page/art/zmierzch.svg` | Rysunek na ekranie startowym: brama i tłum o zmierzchu | Własna grafika wektorowa | 24.12.2026 |
| `public/favicon.svg` | Ikona karty w przeglądarce | Własna grafika wektorowa | 24.12.2026 |
| Tekstury tablic, kratki, miarki i znaku na podłodze | Rysowane w przeglądarce przy budowie sceny | Kod w `src/ui/` i `src/scenes/testScene.ts` | 24.12.2026 |
| Scena 1: kabina, dźwignie, wysięgnik, sekcja kadłuba, stocznia, niebo i oznaczenie podpór | Geometria z prostych brył, kolory w wierzchołkach, bez tekstur | Kod w `src/scenes/crane/` i `src/scenes/solidBuilder.ts` | 25.12.2026 |
| Scena 1: silniki żurawia i stuk ładunku o podpory | Dźwięk syntetyzowany w przeglądarce | Kod w `src/audio/craneSounds.ts` | 25.12.2026 |

## Czcionki

| Pliki w `src/ui/fonts/` | Krój | Źródło | Licencja |
| --- | --- | --- | --- |
| `inter-*.woff2` | Inter, odmiana zmienna | Pakiet `@fontsource-variable/inter` 5.3.2 | SIL Open Font License 1.1, `OFL-Inter.txt` |
| `barlow-condensed-*.woff2` | Barlow Condensed, grubość 600 i 700 | Pakiet `@fontsource/barlow-condensed` 5.3.1 | SIL Open Font License 1.1, `OFL-Barlow-Condensed.txt` |
