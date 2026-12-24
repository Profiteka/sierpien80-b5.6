# Sierpień 80 – demo

Aplikacja WebXR na gogle Meta Quest 3. Zwiedzający przez kilka minut jest uczestnikiem strajku w Stoczni Gdańskiej w sierpniu 1980 r. Aplikacja ma dwie sceny: kabinę żurawia o świcie 14 sierpnia i plac przed bramą nr 2 wieczorem 27 sierpnia.

**Adres aplikacji: <https://profiteka.github.io/sierpien80-b/>**

Stan: szkielet (punkt kontrolny K0). Obie sceny otwierają na razie pustą scenę testową. Dalszą pracę opisuje [docs/PLAN.md](docs/PLAN.md).

## Uruchomienie w goglach

1. Otwórz adres aplikacji w przeglądarce Meta Quest.
2. Wybierz scenę i naciśnij „Wejdź do VR”. Jeśli przeglądarka zapyta o tryb VR, zgódź się.
3. Weź do rąk oba kontrolery. Spust pod palcem wskazującym wybiera i chwyta.

| Parametr adresu | Działanie |
| --- | --- |
| `?scene=1`, `?scene=2` | Zaznacza scenę na ekranie startowym |
| `?debug=1` | Pokazuje nakładkę diagnostyczną: klatki na sekundę, wywołania rysowania, trójkąty, etap i błędy. W VR jest nad lewym kontrolerem, na stronie w rogu ekranu |

Parametry można łączyć, na przykład `?scene=2&debug=1`.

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
| `npm run test:walkthrough` | Przechodzi zbudowaną aplikację w emulatorze gogli. Wymaga wcześniejszego `npm run build` i przeglądarki Chrome. Inną przeglądarkę wskazuje zmienna `CHROMIUM_PATH`, a folder na zrzuty ekranu `SCREENSHOTS` |
| `npm run make:facts` | Odświeża tabelę tekstów w `docs/FAKTY_UZYTE.md` |
| `npm run make:controllers` | Buduje od nowa modele kontrolerów |

## Wdrożenie

Wdrożenie jest automatyczne. Każdy push do gałęzi `main` uruchamia [.github/workflows/wdrozenie.yml](.github/workflows/wdrozenie.yml): kontrole, budowanie, przejście w emulatorze i publikację na GitHub Pages. Trwa to zwykle 1–2 minuty. Gdy któraś kontrola nie przejdzie, pod adresem zostaje poprzednia wersja. Skrót wdrożonego commita widać w `?debug=1` jako „Kompilacja”.

W nowym repozytorium trzeba raz wybrać źródło: Settings → Pages → Build and deployment → Source: GitHub Actions. Aplikacja używa adresów względnych, więc działa pod każdą ścieżką. Folder `dist/` można też położyć na dowolnym serwerze HTTPS.

## Gdzie co jest

```
content/            teksty, etapy, czasy i pozycje scen oraz teksty interfejsu
src/main.ts         start aplikacji
src/page/           ekran startowy
src/xr/             sesja VR, kontrolery, ustawienie gracza, wygaszanie, odświeżanie
src/scenes/         wymiana scen i same sceny
src/ui/             tablice, przyciski, napisy, niebo i czcionki
src/audio/          mowa i napisy
src/debug/          pomiary i nakładki diagnostyczne
src/content/        odczyt plików z content/
public/assets/      modele i nagrania
scripts/            porównanie tekstów, tabela faktów, modele kontrolerów
tests/              testy jednostkowe i przejście w emulatorze
docs/               plan, decyzje, dziennik, zasoby, fakty, pytania i testy
docs/pakiet/        dokumentacja startowa, bez zmian
```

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
