# Sierpień 80 – demo

Aplikacja WebXR na gogle Meta Quest 3. Zwiedzający przez kilka minut jest uczestnikiem strajku w Stoczni Gdańskiej w sierpniu 1980 r. Aplikacja ma dwie sceny: kabinę żurawia o świcie 14 sierpnia i plac przed bramą nr 2 wieczorem 27 sierpnia.

**Adres aplikacji: <https://profiteka.github.io/sierpien80-b5.6/>**

Stan: wersja do oceny, zamrożona 30 grudnia 2026 r., tag `v-ocena`. Obie sceny są gotowe w całości, od pierwszej kwestii lektora do planszy z faktami. Na goglach przeszła je bez uwag także osoba, która nie zna gogli. Wyniki testów i lista znanych ograniczeń są w [docs/TESTY.md](docs/TESTY.md), a plan w [docs/PLAN.md](docs/PLAN.md).

## Uruchomienie w goglach

1. Otwórz adres aplikacji w przeglądarce Meta Quest.
2. Wybierz scenę i naciśnij „Wejdź do VR”. Jeśli przeglądarka zapyta o tryb VR, zgódź się.
3. Weź do rąk oba kontrolery. Spust pod palcem wskazującym wybiera i chwyta.
4. Scenę 1 najlepiej oglądać na siedząco, a scenę 2 na stojąco. Wstań, zanim naciśniesz „Dalej” na planszy sceny 1. Na siedząco scena 2 też działa, ale głowę masz wtedy na wysokości brzucha stojących ludzi.

Osobie, która pierwszy raz ma gogle, wystarczy część 1 z [docs/INSTRUKCJA.md](docs/INSTRUKCJA.md). Jest tam też przebieg obu scen krok po kroku i rady dla osoby, która pomaga.

| Parametr adresu | Działanie |
| --- | --- |
| `?scene=1`, `?scene=2` | Zaznacza scenę na ekranie startowym |
| `?skip=S1-3` | Zaczyna scenę od podanego etapu. Działa przy pierwszym wejściu do VR |
| `?debug=1` | Pokazuje pomiary: klatki na sekundę, wywołania rysowania, trójkąty, etap i błędy. W VR są na tabliczce po lewej stronie gracza i pod planszą końcową, a na stronie w okienku „Pomiary”, które można zwinąć. Po wyjściu z VR okienko podaje wynik każdej sceny, liczbę zgubionych klatek i czas pracy procesora |
| `?debug=strona` | Te same pomiary, ale tylko w okienku „Pomiary” na stronie. W VR nie ma żadnych liczb, więc gracz widzi to samo co zwiedzający |

Parametry można łączyć, na przykład `?debug=1&skip=S1-2`.

## Uruchomienie na komputerze

Potrzebny jest [Node.js](https://nodejs.org/) 22.18 lub nowszy.

```bash
npm ci
npm run dev
```

Otwórz adres `https://localhost:5173/`. Serwer używa własnego certyfikatu, więc przeglądarka pokaże ostrzeżenie, które trzeba potwierdzić. Na komputerze działa emulator gogli Quest 3: po naciśnięciu „Wejdź do VR” głową i kontrolerami steruje się z paneli na ekranie.

## Budowanie i kontrole

| Polecenie | Co robi |
| --- | --- |
| `npm run build` | Buduje aplikację do folderu `dist/` |
| `npm run preview` | Pokazuje zbudowaną aplikację pod lokalnym adresem |
| `npm run check` | Kontrola typów, testy jednostkowe i porównanie tekstów z `docs/pakiet/03_SCENY.md` znak po znaku |
| `npm run test:walkthrough` | Przechodzi zbudowaną aplikację w emulatorze gogli: ekran startowy, menu gogli, scenę 1 z dźwigniami, scenę 2 z pytaniami i paczką, obie sceny bez gracza oraz plansze końcowe. Trwa ok. 3 minut. Wymaga wcześniejszego `npm run build` i przeglądarki Chrome. Inną przeglądarkę wskazuje zmienna `CHROMIUM_PATH`, a folder na zrzuty ekranu `SCREENSHOTS` |
| `npm run make:facts` | Odświeża tabelę tekstów w `docs/FAKTY_UZYTE.md` |
| `npm run make:models` | Zapisuje bryły obu scen, ludzi i ich ruchy do plików GLB w `public/assets/models/`. Uruchom po każdej zmianie wyglądu, inaczej `npm run check` zgłosi różnicę. Potrzebuje przeglądarki tak jak `npm run test:walkthrough` |
| `npm run make:controllers` | Buduje od nowa modele kontrolerów |

## Wdrożenie

Wdrożenie jest automatyczne. Każdy push do gałęzi `main` uruchamia [.github/workflows/wdrozenie.yml](.github/workflows/wdrozenie.yml): kontrole, budowanie, przejścia w emulatorze i publikację na GitHub Pages. Trwa to zwykle ok. 5 minut, bo emulator gra obie sceny. Gdy któraś kontrola nie przejdzie, pod adresem zostaje poprzednia wersja. Skrót wdrożonego commita widać w `?debug=1` jako „Kompilacja”.

W nowym repozytorium trzeba raz wybrać źródło: Settings → Pages → Build and deployment → Source: GitHub Actions. Aplikacja używa adresów względnych, więc działa pod każdą ścieżką. Zmiana nazwy repozytorium zmienia adres aplikacji, a poprzedni przestaje działać. Folder `dist/` można też położyć na dowolnym serwerze HTTPS.

## Przeniesienie do Unity lub Unreal

Teksty, czasy, pozycje i warunki przejść obu scen są w `content/*.json`, a bryły, ludzie i ruchy w plikach GLB (glTF 2.0) w `public/assets/models/`. Przebieg scen to automaty stanów bez grafiki: `src/scenes/crane/craneStory.ts` i `src/scenes/gate/gateStory.ts`. Import, układ osi, światło, interakcje i kolejność pracy opisuje [docs/PRZENOSZENIE.md](docs/PRZENOSZENIE.md).

## Gdzie co jest

```
content/            teksty, etapy, czasy i pozycje scen oraz teksty interfejsu
src/main.ts         start aplikacji
src/page/           ekran startowy
src/xr/             sesja VR, kontrolery, drgania, ustawienie gracza, wygaszanie, odświeżanie
src/scenes/         wymiana scen, automat etapów i bryły wspólne dla obu scen
src/scenes/people/  postacie obu scen: szkielet, ruchy, ubrania, narzędzia i rysowanie tłumu
src/scenes/crane/   scena 1: przebieg, dźwignie, ruch żurawia, dźwięki, a w cab/ kabina, w yard/ stocznia i w people/ ludzie
src/scenes/gate/    scena 2: przebieg, brama i plac, wskazywanie, paczka, światło, dźwięki, a w people/ tłum, rozmówcy, kartki i brat
src/ui/             tablice, przyciski, napisy, niebo i czcionki
src/audio/          mowa z napisami, tła, dźwięki syntetyzowane, megafon i kierunek, z którego dobiega dźwięk
src/debug/          pomiary i nakładki diagnostyczne
src/content/        odczyt plików z content/
public/assets/      nagrania i modele GLB: kontrolery, obie sceny, a w models/ludzie/ postacie i ruchy
scripts/            porównanie tekstów, tabela faktów, modele kontrolerów, a w models/ zapis scen i ludzi do GLB
tests/              testy jednostkowe i przejścia w emulatorze
docs/               instrukcja, przenoszenie, plan, decyzje, dziennik, zasoby, fakty, pytania i testy
docs/pakiet/        dokumentacja startowa, zmienia się tylko UZUPELNIENIA.md
```

Folderu `public/assets/textures/` nie ma, bo tekstury maluje kod przy starcie sceny. W plikach GLB są zapisane w środku.

## Biblioteki i licencje

W aplikacji:

| Biblioteka | Wersja | Licencja |
| --- | --- | --- |
| [@iwsdk/core](https://www.npmjs.com/package/@iwsdk/core) wraz z `@iwsdk/xr-input`, `@iwsdk/locomotor` i `@iwsdk/scene-composition` | 1.3.0 | MIT |
| [super-three](https://www.npmjs.com/package/super-three), odmiana Three.js | 0.185.0 | MIT |
| [three-mesh-bvh](https://www.npmjs.com/package/three-mesh-bvh) | 0.9.18 | MIT |
| [@pmndrs/pointer-events](https://www.npmjs.com/package/@pmndrs/pointer-events), [@pmndrs/handle](https://www.npmjs.com/package/@pmndrs/handle) | 6.6.32 | MIT |
| [elics](https://www.npmjs.com/package/elics) | 3.4.2 | MIT |
| [@preact/signals-core](https://www.npmjs.com/package/@preact/signals-core) | 1.15.0 | MIT |

Tylko do budowania i testów: Vite (MIT), TypeScript (Apache 2.0), `@iwsdk/vite-plugin-dev` (MIT), `iwer` (MIT), `playwright-core` (Apache 2.0) oraz definicje typów `@types/*` (MIT).

Czcionki Inter i Barlow Condensed są na licencji SIL Open Font License 1.1. Jej treść leży obok plików w `src/ui/fonts/`. Pozostałe zasoby opisuje [docs/ZASOBY.md](docs/ZASOBY.md).
