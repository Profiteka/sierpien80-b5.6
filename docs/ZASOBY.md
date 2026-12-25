# Rejestr zasobów

## Zużycie limitów

| Rodzaj | Generator | Zużyto | Limit |
| --- | --- | --- | --- |
| Obrazy i tekstury | GPT Image 2.6 przez Higgsfield | 0 | 6 |
| Modele 3D | Meshy przez Higgsfield | 0 | 6 |
| Dźwięki tła i efekty | ElevenLabs | 4 | 6 |

## Zasoby z generatorów

Każdy zasób ma tu wiersz: plik, generator, prompt, data, identyfikator zadania.

| Plik | Generator | Prompt | Data | Identyfikator zadania | Uwagi |
| --- | --- | --- | --- | --- | --- |
| `public/assets/audio/tlo/praca.mp3` | ElevenLabs, `eleven_text_to_sound_v3` | Busy shipyard heard from high above: many hammers striking large steel hull plates, clanking metal echoing outdoors, faint grinding and low machinery hum, steady, no voices, no music | 25.12.2026 | `rxQSIGvrZYNvzLslP4NF` | 24 s, pętla. Uderzenia młotów zgodne z ruchem postaci dodaje kod |
| `public/assets/audio/tlo/syrena.mp3` | ElevenLabs, `eleven_text_to_sound_v3` | Old electric industrial siren on a shipyard crane, slow rise to a steady mid-pitched wail, long hold, then slowly winding down, distant, outdoors, soft echo, no voices | 25.12.2026 | `1sV1pDUX9FVRxtCZLTgb` | 14 s, bez pętli. Aplikacja powtarza środek wycia i gra je przez 19 s |
| `public/assets/audio/tlo/pochod.mp3` | ElevenLabs, `eleven_text_to_sound_v3` | Hundreds of workers walking together in heavy boots on concrete, continuous unsynchronized footsteps of a huge crowd, low indistinct murmur, wide open outdoor space, no shouting, no clear words, no music | 25.12.2026 | `jMEHQaGFdyn0wT60A1iM` | 24 s, pętla. Automatyczna transkrypcja nie znalazła słów |
| `public/assets/audio/tlo/glosnik.mp3` | ElevenLabs, `eleven_text_to_sound_v3` | Distant horn loudspeaker across a huge industrial yard, muffled garbled male mumbling, completely unintelligible, no words, heavy echo and slapback between buildings | 25.12.2026 | `uNiLdThZHLYnYtGbbOO4` | 12 s, aplikacja gra fragment od 3,4 do 9,5 s. Automatyczna transkrypcja nie znalazła słów |

Generator udostępnił te dźwięki tylko jako MP3 (44,1 kHz, stereo, 128 kb/s), dlatego obok nie ma plików WAV. Pliki są niezmienione. Głośność, fragmenty i zapętlenie ustawia `content/scena1.json`.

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
| Scena 1: kabina, dźwignie, wysięgnik, sekcja kadłuba, stocznia, niebo, woda i oznaczenie podpór | Geometria z prostych brył, kolory w wierzchołkach | Kod w `src/scenes/crane/` i `src/scenes/solidBuilder.ts` | 25.12.2026 |
| Scena 1: ziemia z płytami, śladami kół, kałużami i cieniami | Trzy tekstury malowane w przeglądarce przy starcie sceny | Kod w `src/scenes/crane/yard/groundPaint.ts` | 25.12.2026 |
| Scena 1: robotnicy, sygnalista, pochód i tłum | Postacie z prostych brył bez rysów twarzy, ruch liczy karta graficzna | Kod w `src/scenes/crane/people/` | 25.12.2026 |
| Scena 1: silniki żurawia, stuk ładunku o podpory, młoty, wiatr i echo | Dźwięk syntetyzowany w przeglądarce | Kod w `src/audio/synthesis.ts` i `src/scenes/crane/craneSounds.ts` | 25.12.2026 |

## Czcionki

| Pliki w `src/ui/fonts/` | Krój | Źródło | Licencja |
| --- | --- | --- | --- |
| `inter-*.woff2` | Inter, odmiana zmienna | Pakiet `@fontsource-variable/inter` 5.3.2 | SIL Open Font License 1.1, `OFL-Inter.txt` |
| `barlow-condensed-*.woff2` | Barlow Condensed, grubość 600 i 700 | Pakiet `@fontsource/barlow-condensed` 5.3.1 | SIL Open Font License 1.1, `OFL-Barlow-Condensed.txt` |
