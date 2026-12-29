# Rejestr zasobów

## Zużycie limitów

| Rodzaj | Generator | Zużyto | Limit |
| --- | --- | --- | --- |
| Obrazy i tekstury | GPT Image 2.6 przez Higgsfield | 0 | 6 |
| Modele 3D | Meshy przez Higgsfield | 0 | 6 |
| Dźwięki tła i efekty | ElevenLabs | 5 | 6 |

## Zasoby z generatorów

Każdy zasób ma tu wiersz: plik, generator, prompt, data, identyfikator zadania.

| Plik | Generator | Prompt | Data | Identyfikator zadania | Uwagi |
| --- | --- | --- | --- | --- | --- |
| `public/assets/audio/tlo/praca.mp3` | ElevenLabs, `eleven_text_to_sound_v3` | Busy shipyard heard from high above: many hammers striking large steel hull plates, clanking metal echoing outdoors, faint grinding and low machinery hum, steady, no voices, no music | 25.12.2026 | `rxQSIGvrZYNvzLslP4NF` | 24 s, pętla. Uderzenia młotów zgodne z ruchem postaci dodaje kod |
| `public/assets/audio/tlo/syrena.mp3` | ElevenLabs, `eleven_text_to_sound_v3` | Old electric industrial siren on a shipyard crane, slow rise to a steady mid-pitched wail, long hold, then slowly winding down, distant, outdoors, soft echo, no voices | 25.12.2026 | `1sV1pDUX9FVRxtCZLTgb` | 14 s, bez pętli. Aplikacja powtarza środek wycia i gra je przez 19 s |
| `public/assets/audio/tlo/pochod.mp3` | ElevenLabs, `eleven_text_to_sound_v3` | Hundreds of workers walking together in heavy boots on concrete, continuous unsynchronized footsteps of a huge crowd, low indistinct murmur, wide open outdoor space, no shouting, no clear words, no music | 25.12.2026 | `jMEHQaGFdyn0wT60A1iM` | 24 s, pętla. Automatyczna transkrypcja nie znalazła słów |
| `public/assets/audio/tlo/glosnik.mp3` | ElevenLabs, `eleven_text_to_sound_v3` | Distant horn loudspeaker across a huge industrial yard, muffled garbled male mumbling, completely unintelligible, no words, heavy echo and slapback between buildings | 25.12.2026 | `uNiLdThZHLYnYtGbbOO4` | 12 s, aplikacja gra fragment od 3,4 do 9,5 s, w obu scenach. Automatyczna transkrypcja nie znalazła słów |
| `public/assets/audio/tlo/szmer.mp3` | ElevenLabs, `eleven_text_to_sound_v3` | Calm summer evening outdoors, several hundred people waiting together on a paved square, low soft murmur of many quiet conversations all around, indistinct, no clear words, now and then shuffling footsteps on concrete, no shouting, no laughter, no applause, no traffic, no music, steady and even | 26.12.2026 | `cxXpFnoZ1G09AirOJuFY` | 28 s, pętla, scena 2. Automatyczna transkrypcja nie znalazła słów |

Obrazów i modeli z generatorów nie ma. Powody opisuje `DECYZJE.md` (D-53).

Generator udostępnił te dźwięki tylko jako MP3 (44,1 kHz, stereo, 128 kb/s), dlatego obok nie ma plików WAV. Pliki są niezmienione. Głośność, fragmenty i zapętlenie ustawiają `content/scena1.json` i `content/scena2.json`.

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
| Tekstury tablic, przycisków i napisów | Rysowane w przeglądarce przy budowie sceny | Kod w `src/ui/` | 24.12.2026 |
| Obie sceny: ludzie, ich ubrania, narzędzia i ruchy | Postacie z brył bez rysów twarzy, szkielet z 19 kości, 43 ruchy, w tym siedem odmian chodu | Kod w `src/scenes/people/` | 29.12.2026 |
| `public/assets/models/scena1-*.glb`, `scena2-*.glb` | Te same bryły co w aplikacji, w pięciu plikach: kabina, żuraw i stocznia oraz brama i paczka | Polecenie `npm run make:models`, kod w `scripts/models/`. Do przeniesienia do Unity lub Unreal, aplikacja ich nie pobiera | 29.12.2026 |
| `public/assets/models/ludzie/*.glb` | 28 postaci ze szkieletem i osobny plik `ruchy.glb` z 43 ruchami | Jak wyżej | 29.12.2026 |
| Obie sceny: żółte pierścienie przy źródle dźwięku | Geometria z kodu | Kod w `src/scenes/soundSign.ts` | 26.12.2026 |
| Scena 1: wysięgnik, sekcja kadłuba, stosy blach, stocznia, niebo, woda i oznaczenie podpór | Geometria z prostych brył, kolory w wierzchołkach | Kod w `src/scenes/crane/` i `src/scenes/solidBuilder.ts` | 29.12.2026 |
| Scena 1: kabina żurawia z pulpitami, dźwigniami, śrubami i uszczelkami szyb | Geometria z prostych brył, światło świtu policzone w wierzchołkach | Kod w `src/scenes/crane/cab/` i `src/scenes/crane/leverParts.ts` | 29.12.2026 |
| Scena 1: stara farba na kabinie, ze śladami pędzla, zaciekami i rdzą | Tekstura 1024 × 1024 malowana w przeglądarce przy starcie sceny | Kod w `src/scenes/crane/cab/wornPaint.ts` | 29.12.2026 |
| Scena 1: ziemia z płytami, śladami kół, kałużami i cieniami | Trzy tekstury malowane w przeglądarce przy starcie sceny | Kod w `src/scenes/crane/yard/groundPaint.ts` | 25.12.2026 |
| Scena 1: rzeczy, przy których pracują ludzie | Geometria z prostych brył | Kod w `src/scenes/crane/yard/workpieces.ts` | 26.12.2026 |
| Scena 1: silniki żurawia, stuk ładunku o podpory, wiatr i echo | Dźwięk syntetyzowany w przeglądarce | Kod w `src/audio/synthesis.ts` i `src/scenes/crane/craneSounds.ts` | 25.12.2026 |
| Scena 1: uderzenia młotów w pięć rodzajów stali | Dźwięk syntetyzowany w przeglądarce | Kod w `src/audio/struckObject.ts`, liczby w `content/scena1.json` | 26.12.2026 |
| Scena 2: brama, mur, biuro przepustek, głośniki, hale, żurawie, statek, bloki, żarówki i paczka | Geometria z prostych brył, kolory w wierzchołkach | Kod w `src/scenes/gate/` | 28.12.2026 |
| Scena 2: kwiaty, wianek, wiązanki i złote ramy z pustym wypełnieniem | Geometria z płaskich płatków i liści, układ według R5 | Kod w `src/scenes/gate/flowers.ts` i `src/scenes/gate/decorations.ts` | 28.12.2026 |
| Scena 2: kartki podawane z rąk do rąk | Białe prostokąty z szarymi kreskami zamiast tekstu | Kod w `src/scenes/people/props.ts` | 28.12.2026 |
| Scena 2: nawierzchnia placu, niebo z chmurami, poświaty żarówek i dymki nad rozmówcami | Tekstury i płaskie kształty tworzone w przeglądarce przy starcie sceny | Kod w `src/scenes/gate/` i `src/ui/` | 28.12.2026 |
| Scena 2: szelest papieru i brzmienie megafonu | Dźwięk syntetyzowany w przeglądarce i filtry na wspólnym nagraniu M2-01 | Kod w `src/audio/synthesis.ts` i `src/audio/megaphone.ts` | 26.12.2026 |

## Czcionki

| Pliki w `src/ui/fonts/` | Krój | Źródło | Licencja |
| --- | --- | --- | --- |
| `inter-*.woff2` | Inter, odmiana zmienna | Pakiet `@fontsource-variable/inter` 5.3.2 | SIL Open Font License 1.1, `OFL-Inter.txt` |
| `barlow-condensed-*.woff2` | Barlow Condensed, grubość 600 i 700 | Pakiet `@fontsource/barlow-condensed` 5.3.1 | SIL Open Font License 1.1, `OFL-Barlow-Condensed.txt` |
