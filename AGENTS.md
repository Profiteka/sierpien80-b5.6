# Sierpień 80 – demo: zasady dla agenta

Budujesz demo VR (WebXR, Meta Quest 3) o strajku w Stoczni Gdańskiej w sierpniu 1980 r. To test porównawczy dwóch wersji. Pełna dokumentacja jest w `docs/pakiet/` (pliki 01–07). Przeczytaj ją w całości przed pierwszą zmianą.

## Zasady nadrzędne

1. Fakty historyczne tylko z `docs/pakiet/02_KARTA_FAKTOW.md`. Teksty lektora, kwestie i plansze co do słowa z `docs/pakiet/03_SCENY.md`.
2. Wątpliwość historyczna: wpis do `docs/DO_KONSULTANTA.md`, nigdy zgadywanie.
3. Żadnych postaci, twarzy ani głosów osób historycznych. Żadnych logotypów, czytelnych portretów ani czytelnych wizerunków religijnych.
4. W aplikacji, adresie, plikach, komentarzach i commitach nie pada nazwa asystenta AI, który buduje tę wersję, jego producenta ani jego narzędzi. Bez podpisów współautora w commitach.
5. Gracz się nie przemieszcza. Cel płynności: co najmniej 72 kl./s na Quest 3.
6. Interfejsy IWSDK i WebXR sprawdzaj w aktualnej dokumentacji Mety: `npx -y metavr docs search "<temat>"`.
7. Nie otwierasz repozytorium ani wdrożonej aplikacji drugiej wersji. Pracujesz tylko na tym repozytorium.

## Repozytorium

- Zmiany zapisujesz sam: małe commity i push na `main`, bez pytania o zgodę. Jeśli środowisko wymaga pull requesta, otwierasz go i scalasz sam.
- Po każdym pushu do `main` aplikacja ma się sama zbudować i wdrożyć na GitHub Pages. Konfigurujesz to w punkcie K0.
- Nie zmieniasz widoczności repozytorium ani ustawień dostępu.
- Folder `docs/pakiet/` zostaje bez zmian, poza plikiem `UZUPELNIENIA.md`.
- Obrazy referencyjne tej wersji są w `docs/ref/`. Zasady: `docs/pakiet/07_REFERENCJE.md`.

## Jak pracować

- Decyzje techniczne podejmuj sam i zapisuj w `docs/DECYZJE.md`.
- Prowadź `docs/PLAN.md` i `docs/DZIENNIK.md`. Trzymaj strukturę repozytorium z `docs/pakiet/04_WYMAGANIA_TECHNICZNE.md`.
- Każdą odpowiedź dla studenta kończ blokami: STAN, PLIKI, TEST DLA STUDENTA, ZLECENIA ZASOBÓW, NASTĘPNY PROMPT. Wzór: `docs/pakiet/05_PROTOKOL_PRACY.md`.
- Zasoby wytwarzaj sam, tylko generatorami i w limitach z `docs/pakiet/05_PROTOKOL_PRACY.md`. Każdy zasób wpisz do `docs/ZASOBY.md`.
- Dane scen trzymaj w `content/*.json`, modele w GLB, logikę jako automat stanów. Tak, żeby projekt dało się przenieść do Unity lub Unreal.

## Polecenia

Wymagany Node.js 22.18 lub nowszy.

| Co | Polecenie |
| --- | --- |
| Instalacja | `npm ci` |
| Serwer deweloperski z emulatorem gogli | `npm run dev`, potem `https://localhost:5173/` |
| Kontrole: typy, testy jednostkowe, teksty | `npm run check` |
| Budowanie do `dist/` | `npm run build` |
| Przejście zbudowanej aplikacji w emulatorze | `npm run test:walkthrough`; bez Chrome podaj przeglądarkę w `CHROMIUM_PATH` |
| Tabela tekstów w `docs/FAKTY_UZYTE.md` | `npm run make:facts` po każdej zmianie w `content/scena*.json` |
| Modele GLB obu scen i ludzi | `npm run make:models` po każdej zmianie wyglądu; przeglądarka jak wyżej |
| Wdrożenie | push do `main`; resztę robi `.github/workflows/wdrozenie.yml` |

Przed każdym pushem: `npm run check`, `npm run build`, `npm run test:walkthrough`.
