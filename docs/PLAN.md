# Plan pracy

Stan na 25 grudnia 2026 r.: punkty K0 i K1 są zaliczone. Punkt K2, czyli cała scena 1, jest zbudowany i wdrożony, czeka na test w goglach.

## Jak czytać plan

- Każde zadanie ma test odbioru i szacowany czas studenta w minutach. „0” oznacza, że zadanie sprawdzają testy automatyczne, emulator gogli albo kontrola plików.
- Czas przy zadaniu to praca w goglach. Czytanie odpowiedzi i wklejanie wyników jest liczone osobno, po 8 minut na cykl.
- Jeden test w goglach trwa najwyżej 10 minut.
- Stany zadań: zrobione, do testu w goglach, zaplanowane.
- Punkt jest zaliczony, gdy na goglach działa wszystko, co wymienia dla niego `05_PROTOKOL_PRACY.md`. Wtedy dostaje tag `k0`, `k1` i tak dalej.
- Poprawki, które nie blokują pracy, trafiają do studenta razem z pierwszą wersją następnego punktu. To oszczędza cykle.

## Rozkład czasu studenta

| Punkt | Limit łączny | Cykle | W goglach | Czytanie i wyniki | Razem | Zapas | Zużyto |
| --- | --- | --- | --- | --- | --- | --- | --- |
| K0 | 0:45 | 1–2 | 20 min | 16 min | 36 min | 9 min | 5 min, 1 cykl |
| K1 | 1:45 | 3–4 | 20 min | 16 min | 36 min | 24 min | 10 min, 1 cykl |
| K2 | 2:45 | 5–6 | 20 min | 16 min | 36 min | 24 min | |
| K3 | 3:30 | 7–8 | 20 min | 16 min | 36 min | 9 min | |
| K4 | 4:15 | 9–10 | 20 min | 16 min | 36 min | 9 min | |
| K5 | 5:00 | 11–12 | 20 min | 16 min | 36 min | 9 min | |

## K0. Szkielet: adres, ekran startowy, wejście do VR, pusta scena testowa

Zaliczony 24 grudnia 2026 r. Odczyt pomiarów (T06) przechodzi do testu K2, bo nie wpływa na wynik punktu.

| Zadanie | Co powstaje | Test odbioru | Student | Stan |
| --- | --- | --- | --- | --- |
| T01 | Wnioski z obrazów R1–R9 | `DECYZJE.md` mówi przy każdym obrazie, co z niego bierzemy, a co pomijamy | 0 | zrobione |
| T02 | Plan i pliki robocze w `docs/` | Są wszystkie pliki z listy w `04_WYMAGANIA_TECHNICZNE.md`, poza `PRZENOSZENIE.md` (T43) | 0 | zrobione |
| T03 | Projekt: budowanie, kontrola typów, testy jednostkowe | Na świeżej kopii repozytorium przechodzą `npm ci`, `npm run check` i `npm run build` | 0 | zrobione |
| T04 | Ekran startowy | W przeglądarce gogli bez przewijania widać tytuł, „Wersja B”, dwie sceny i przycisk „Wejdź do VR”. Scenę wybiera się promieniem i spustem | 2 | zrobione |
| T05 | Wejście do VR i pusta scena testowa | Podłoga jest pod stopami, horyzont stoi, miarka ma 2 m, tekst da się przeczytać, lektora słychać, przyciski działają, wyjście wraca do ekranu startowego | 6 | zrobione |
| T06 | Tryb `?debug=1` | Tabliczka po lewej stronie gracza pokazuje klatki, rysowanie, trójkąty, etap i błędy. Po wyjściu z VR te same wyniki są na stronie i można je skopiować | 2 | do testu w goglach |
| T07 | Automatyczne wdrożenie na GitHub Pages | Po pushu do `main` pod adresem aplikacji jest nowa kompilacja. Jej skrót widać w `?debug=1` | 0 | zrobione |
| T08 | Kontrole bez gogli | `npm run check:texts` nie znajduje żadnej różnicy z `03_SCENY.md`. `npm run test:walkthrough` przechodzi w emulatorze bez błędów w konsoli | 0 | zrobione |
| T09 | Poprawki po teście K0 | Każda uwaga ma wpis w `TESTY.md` i poprawkę albo uzasadnienie. Student potwierdza poprawki | 10 | zrobione |

## K1. Scena 1 z prostych brył: kabina, dźwignie, ładunek

Zaliczony 25 grudnia 2026 r. Obrót żurawia dał jednak lekkie nudności, 3 w skali 0–10. Ruch jest zmieniony (D-15), a T14 wraca do testu razem z K2. Pomoc sceny (T16) i płynność (T17) też sprawdza test K2.

| Zadanie | Co powstaje | Test odbioru | Student | Stan |
| --- | --- | --- | --- | --- |
| T10 | Automat etapów wspólny dla obu scen | Testy jednostkowe: przejście po zdarzeniu, podpowiedź po 15 s, powtórka polecenia po 30 s, pomoc sceny po limicie. `?skip=S1-2` zaczyna od wskazanego etapu | 0 | zrobione |
| T11 | Układ stoczni z prostych brył | Test czyta pozycje z `content/scena1.json`: oczy 30–35 m nad ziemią, plac ok. 28 m po lewej, podpory ok. 30 m po prawej, hale ok. 80 m, brama ok. 250 m na wprost | 1 | zrobione |
| T12 | Kabina: podłoga, ramy okien, pulpit, fotel | Siedzę, podłoga jest pod stopami. Dokądkolwiek spojrzę, widzę też kawałek kabiny | 1 | zrobione |
| T13 | Dźwignie chwytane kontrolerami | Student bez instrukcji chwyta obie dźwignie w 30 s i mówi, co robi każda | 2 | zrobione |
| T14 | Ruch żurawia: obrót, wysięg, hak | Po 3 minutach pracy żurawiem dyskomfort wynosi najwyżej 1 w skali 0–10 | 2 | do testu w goglach |
| T15 | Ładunek 10 × 6 × 4 m: transport i odłożenie | Student przenosi sekcję z placu na podpory w 90 s. Odłożenie jest zaliczone przy odchyleniu do 1,5 m i 10° | 3 | zrobione |
| T16 | Pomoc sceny | Gdy gracz nic nie robi, ładunek sam trafia na podpory, a scena idzie dalej | 1 | do testu w goglach |
| T17 | Pilnowanie płynności | Aplikacja sama obniża odświeżanie, gdy gogle nie nadążają. Pomiar pod planszą końcową: średnio co najmniej 72 kl./s i mniej niż 100 wywołań rysowania | 0 | do testu w goglach |
| T18 | Poprawki po teście K1 | Każda uwaga ma wpis w `TESTY.md` i poprawkę albo uzasadnienie. Student potwierdza poprawki | 10 | do testu w goglach |

## K2. Scena 1 w całości: S1-1 do S1-5

| Zadanie | Co powstaje | Test odbioru | Student | Stan |
| --- | --- | --- | --- | --- |
| T19 | Etapy S1-1 do S1-5 | Emulator przechodzi scenę do planszy dwa razy: gdy gracz wykonuje polecenia i gdy nic nie robi. Siedem kwestii lektora pada w kolejności z `03_SCENY.md` | 0 | zrobione |
| T20 | Mowa lektora i napisy w scenie | Student słyszy każdą kwestię i czyta napisy bez szukania ich wzrokiem. Napisy nie zasłaniają ładunku | 2 | do testu w goglach |
| T21 | Sygnalista na dole | Student widzi sygnalistę i z jego gestu odgaduje kierunek | 1 | do testu w goglach |
| T22 | Ludzie: grupy, pochód, tłum w oddali | W S1-3 widać kilkadziesiąt osób w grupach, w S1-4 pochód kilkuset osób idący do bramy. Wywołań rysowania jest mniej niż 100 | 2 | do testu w goglach |
| T23 | Dźwięk: praca, cisza, syrena, głos z głośników bez słów | Student słyszy, jak cichnie praca, i pokazuje ręką, skąd dobiega syrena. Syrena nie jest boleśnie głośna | 2 | do testu w goglach |
| T24 | Światło świtu i wygląd otoczenia | Widok z kabiny ma nastrój obrazów R2, R4 i R9 | 1 | do testu w goglach |
| T25 | Plansza końcowa sceny 1 | „Dalej” otwiera scenę 2, „Jeszcze raz” zaczyna scenę od nowa. Pod planszą jest średnia i 1% najgorszych klatek | 2 | do testu w goglach |
| T26 | Poprawki po teście K2 | Zaliczone wszystkie punkty „Testu odbioru sceny 1” z `03_SCENY.md` | 10 | zaplanowane |

## K3. Scena 2 z prostych brył: brama, tłum, wskazywanie

| Zadanie | Co powstaje | Test odbioru | Student | Stan |
| --- | --- | --- | --- | --- |
| T27 | Układ miejsca przed bramą | Test czyta pozycje z `content/scena2.json`: gracz ok. 5 m od bramy, brama ok. 8 × 3 m, biuro przepustek i dwie jasne płyty po prawej, głośniki na słupie | 1 | zaplanowane |
| T28 | Tłum przed bramą i stoczniowcy za nią | 150–300 osób przed bramą, 15–25 za nią. Nikt nie przenika przez gracza. Średnio co najmniej 72 kl./s | 2 | zaplanowane |
| T29 | Wskazywanie 12 rozmówców promieniem i spustem | Student bez instrukcji pyta trzy osoby w 60 s i umie powiedzieć, kogo można wskazać | 4 | zaplanowane |
| T30 | Paczka w dłoni i podanie jej przez kratę | Paczka przechodzi do brata po wsunięciu dłoni między pręty. Działa prawą i lewą ręką, na stojąco i na siedząco | 3 | zaplanowane |
| T31 | Poprawki po teście K3 | Każda uwaga ma wpis w `TESTY.md` i poprawkę albo uzasadnienie. Student potwierdza poprawki | 10 | zaplanowane |

## K4. Scena 2 w całości: S2-1 do S2-5

| Zadanie | Co powstaje | Test odbioru | Student | Stan |
| --- | --- | --- | --- | --- |
| T32 | Etapy S2-1 do S2-5 | Emulator przechodzi scenę do planszy dwa razy: gdy gracz wykonuje polecenia i gdy nic nie robi. Dwanaście kwestii pada w kolejności z `03_SCENY.md` | 0 | zaplanowane |
| T33 | Kwestie rozmówców i lektora z napisami | Student zawsze wie, kto mówi. Każda kwestia ma napisy | 3 | zaplanowane |
| T34 | Megafon | Wezwanie M2-01 dobiega od strony głośników na słupie i brzmi jak przez megafon. Słowa są zrozumiałe | 1 | zaplanowane |
| T35 | Kartki podawane z rąk do rąk i brat przy kracie | Na kartkach nie da się nic przeczytać. Brat podchodzi, macha i bierze paczkę | 2 | zaplanowane |
| T36 | Zmierzch: niebo, lampy, żarówki, kwiaty, gwar | Widok ma nastrój obrazów R5 i R8. Nic nie miga częściej niż trzy razy na sekundę | 2 | zaplanowane |
| T37 | Plansza końcowa sceny 2 | „Zakończ” wraca do ekranu startowego, „Jeszcze raz” zaczyna scenę od nowa | 2 | zaplanowane |
| T38 | Poprawki po teście K4 | Zaliczone wszystkie punkty „Testu odbioru sceny 2” z `03_SCENY.md` | 10 | zaplanowane |

## K5. Wersja do oceny

| Zadanie | Co powstaje | Test odbioru | Student | Stan |
| --- | --- | --- | --- | --- |
| T39 | Zasoby docelowe | Każdy zasób ma wpis w `ZASOBY.md`. Limity 6 obrazów, 6 modeli i 6 dźwięków nie są przekroczone | 2 | zaplanowane |
| T40 | Płynność obu scen | Średnio co najmniej 72 kl./s w każdej scenie, bez serii spadków poniżej 60 | 4 | zaplanowane |
| T41 | Rozmiar i ładowanie | Aplikacja ma do 80 MB i ładuje się do 20 s przez Wi-Fi | 1 | zaplanowane |
| T42 | Przejście całości bez pomocy | Obie sceny da się przejść do plansz końcowych bez podpowiedzi z zewnątrz. Najlepiej sprawdza to osoba, która pierwszy raz ma gogle | 8 | zaplanowane |
| T43 | Dokumentacja i `PRZENOSZENIE.md` | Osoba trzecia uruchamia i wdraża projekt według `README.md` w 15 minut. Komplet plików w `docs/` | 0 | zaplanowane |
| T44 | Zamrożenie i tag `v-ocena` | Tag jest w repozytorium, a `TESTY.md` ma listę znanych błędów i ograniczeń | 5 | zaplanowane |

## Zasoby z generatorów: przydział limitów

Plan wstępny. Zużycie i prompty zapisuje `ZASOBY.md`.

| Rodzaj | Limit | Na co |
| --- | --- | --- |
| Modele 3D | 6 | Sekcja kadłuba (R3), żuraw (R1), stoczniowiec, kobieta i mężczyzna z tłumu (R6), siatka z paczką (R7) |
| Obrazy i tekstury | 6 | Blacha kadłuba, nawierzchnia placu, ściana hali, mur i budynek przy bramie, kwiaty, zapas na jedną poprawkę |
| Dźwięki | 6 | Zużyte cztery: odgłosy pracy w stoczni, syrena, niezrozumiały głos z głośników, kroki pochodu. Zostają: wieczorny gwar pod bramą i zapas na jedną poprawkę |

Resztę tworzy kod: bryły, tekstury proceduralne, grafikę wektorową oraz dźwięk silników, młotów, wiatru i stali. Scena 1 obywa się bez obrazów i modeli z generatora: jej ziemia, budynki i ludzie powstają w kodzie.

## Największe ryzyka

| Ryzyko | Kiedy je sprawdzamy | Co robimy |
| --- | --- | --- |
| Obrót żurawia wywołuje nudności | K1 i K2, T14 | W K1 obracała się cała stocznia i dyskomfort wyniósł 3. Teraz kabina i stocznia stoją, a obraca się tylko wysięgnik z ładunkiem. W odwodzie krótsza droga ładunku |
| Gracz nie wie, co robi która dźwignia | K1, T13 | Tylko dwie dźwignie, przy każdej podpis z kierunkami. Ta, której trzeba użyć, świeci i ma strzałkę |
| Tłum obniża płynność | K2, T22 i K3, T28 | Postacie rysowane instancjami, animacja w shaderze, prostsze postacie w oddali |
| Gracz nie wie, kogo zapytać | K3, T29 | Wyraźne wyróżnienie rozmówców, podpowiedź po 15 s |

## Gdy punkt się spóźnia

Upraszczam w tej kolejności: szczegóły otoczenia, modele z generatora zastąpione bryłami, liczba postaci w oddali. Nie upraszczam faktów, napisów, komfortu ani pomocy sceny.
