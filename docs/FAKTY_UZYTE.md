# Fakty użyte w aplikacji

Każdy tekst historyczny w aplikacji ma tu podstawę: identyfikator z `docs/pakiet/02_KARTA_FAKTOW.md` albo słowo „fikcja”.

## Teksty

Tabelę tworzy polecenie `npm run make:facts` z plików `content/scena1.json` i `content/scena2.json`. Aplikacja czyta teksty z tych samych plików. Polecenie `npm run check:texts` porównuje je z `docs/pakiet/03_SCENY.md` znak po znaku i sprawdza, czy tabela jest aktualna.

<!-- tabela tekstów: początek -->

| Miejsce w aplikacji | Dokładny tekst | Podstawa |
| --- | --- | --- |
| Scena 1, tytuł | Świt 14 sierpnia 1980 r., kabina żurawia | F1-01, fikcja |
| Scena 1, L1-01, lektor | Czwartek, 14 sierpnia 1980 roku. Stocznia Gdańska imienia Lenina. Szósta rano. Zaczynasz zmianę w kabinie żurawia. | F1-01, fikcja |
| Scena 1, L1-02, lektor | Na haku wisi sekcja kadłuba. Przenieś ją nad pochylnię i opuść na podpory. Sygnalista na dole pokaże ci kierunek. | fikcja |
| Scena 1, L1-03, lektor | Na dole coś się zmienia. Zaraz po szóstej pracy nie podejmują wydziały K-1, K-3, C-5 i wydziały silnikowe. | F1-02 |
| Scena 1, L1-04, lektor | To syrena dźwigowa. Tego dnia obwieściła strajk. | F1-05 |
| Scena 1, L1-05, lektor | Opuść ładunek na podpory i zatrzymaj żuraw. | fikcja |
| Scena 1, L1-06, lektor | Robotnicy tworzą pochód i idą w stronę bramy numer dwa. | F1-05 |
| Scena 1, L1-07, lektor | Na placu między bramą a dyrekcją zebrało się ponad dziesięć tysięcy robotników. Oddali hołd poległym w grudniu 1970 roku i zaśpiewali hymn. Do południa strajkowała prawie cała stocznia. | F1-06, F1-02 |
| Scena 1, plansza, „Co było prawdą” | 14 sierpnia 1980 r. o 6.00 w Stoczni Gdańskiej im. Lenina zaczął się strajk. Pracy nie podjęły wydziały K-1, K-3, C-5 i wydziały silnikowe. (IPN) | F1-01, F1-02 |
| Scena 1, plansza, „Co było prawdą” | Strajk obwieściła syrena dźwigowa. Robotnicy utworzyli pochód i poszli w kierunku bramy nr 2. („Wprost”) | F1-05 |
| Scena 1, plansza, „Co było prawdą” | Na placu zebrało się ponad 10 tys. robotników. Oddali hołd poległym w Grudniu 1970 i zaśpiewali hymn. („Wprost”) | F1-06 |
| Scena 1, plansza, „Co było prawdą” | Pierwszym żądaniem było przywrócenie do pracy Anny Walentynowicz, suwnicowej z wydziału W-2. (IPN, „Wolność i Solidarność”) | F1-09, F1-10 |
| Scena 1, plansza, „Co było fikcją” | Operator żurawia, zlecenie transportu i sygnalista. Układ stoczni jest poglądowy. Scena skraca kilka godzin do czterech minut. | fikcja |
| Scena 1, plansza, „Zobacz w ECS” | suwnicę, na której pracowała Anna Walentynowicz. | F1-10 |
| Scena 2, tytuł | Pod bramą nr 2, wieczór 27 sierpnia 1980 r. | F2-01, F2-02, F2-03 |
| Scena 2, L2-01, lektor | Środa, 27 sierpnia 1980 roku. Czternasty dzień strajku. Stoisz przed bramą numer dwa Stoczni Gdańskiej. | F2-01 |
| Scena 2, L2-02, lektor | Twój brat Jan pracuje na wydziale K-3. Od początku strajku nie wrócił do domu. Masz dla niego paczkę z jedzeniem. | fikcja |
| Scena 2, L2-03, lektor | Brama jest zamknięta. Zapytaj ludzi, jak wywołać kogoś ze stoczni. | fikcja, F1-07 |
| Scena 2, N2-01, kobieta w tłumie | Też czekam na swojego. Zapytaj tych przy bramie. | fikcja |
| Scena 2, N2-02, mężczyzna w tłumie | Podaj nazwisko stoczniowcom przy bramie. Wywołają go przez megafon. | fikcja, F2-02 |
| Scena 2, N2-03, stoczniowiec przy bramie | Kogo szukasz? Nazwisko i wydział. | fikcja |
| Scena 2, N2-04, stoczniowiec przy bramie | Jan Kowalski, K-3. Zaraz wywołamy. | fikcja |
| Scena 2, M2-01, głos z megafonu | Jan Kowalski, wydział K-3, proszony do bramy numer dwa. Czeka rodzina. | fikcja, F2-02 |
| Scena 2, L2-04, lektor | Oficjalne media mówiły o strajku mało i nieprawdziwie. Wiadomości wynosili ze stoczni sami stoczniowcy: komunikaty i odezwy Biura Informacyjnego MKS. | F2-08 |
| Scena 2, L2-05, lektor | To on. Podaj mu paczkę przez kratę. | fikcja |
| Scena 2, N2-05, brat | Jesteś! Dziękuję. Trzymamy się. | fikcja |
| Scena 2, L2-06, lektor | Przez bramę numer dwa płynęła do stoczni pomoc: żywność, leki i pieniądze. Pod bramami zbierały się rodziny strajkujących i mieszkańcy miasta. | F2-04, F2-07 |
| Scena 2, plansza, „Co było prawdą” | 27 sierpnia 1980 r. przez megafony wyczytywano nazwiska osób wzywanych ze stoczni do rodzin. (meldunki SB, „Wolność i Solidarność” nr 8) | F2-02 |
| Scena 2, plansza, „Co było prawdą” | Tego wieczoru przy bramie odprawiono mszę. Po niej rozchodziło się ok. 5 tys. osób. (tamże) | F2-03 |
| Scena 2, plansza, „Co było prawdą” | Przez bramę nr 2 płynęła do stoczni pomoc: żywność, leki i pieniądze. (ECS) | F2-04 |
| Scena 2, plansza, „Co było prawdą” | Od 15 sierpnia na bramie wieszano kwiaty. W nocy z 16 na 17 sierpnia zawisły na niej obraz Matki Boskiej, zdjęcie papieża i wianek z kolorowych żarówek. (meldunki SB) | F2-06 |
| Scena 2, plansza, „Co było prawdą” | Oficjalne media mówiły o strajku mało i nieprawdziwie. Wiadomości wynosili stoczniowcy. (IPN) | F2-08 |
| Scena 2, plansza, „Co było fikcją” | Postać gracza, brat i jego nazwisko oraz rozmowy w tłumie. Scena łączy zdarzenia z kilku dni strajku. Meldunek nie podaje godziny wyczytywania nazwisk. Liczby z meldunków SB są szacunkowe. | fikcja, F2-02 |
| Scena 2, plansza, „Zobacz” | historyczną Bramę nr 2 Stoczni Gdańskiej i tablice z 21 postulatami na wystawie stałej ECS. | F2-10, F2-13 |

<!-- tabela tekstów: koniec -->

## Elementy widoczne bez tekstu

| Miejsce w aplikacji | Co widać | Podstawa |
| --- | --- | --- |
| Ekran startowy, scena 1 | Żuraw, hala i statek o świcie | F1-01, wygląd: fikcja |
| Ekran startowy, scena 2 | Zamknięta brama z kwiatami i wiankiem z kolorowych żarówek, tłum przed bramą | F1-07, F2-06, F2-07, wygląd: fikcja |
| Scena 1, wszystkie etapy | Kabina, żurawie, hale, pochylnia, statek w budowie, droga i brama w oddali | układ i wygląd: fikcja. Plansza mówi, że układ jest poglądowy |
| Scena 1, S1-1 i S1-2 | Ludzie przy pracy na placu, na pochylni i na rusztowaniach, odgłosy młotów | fikcja |
| Scena 1, S1-2 i S1-3 | Sygnalista w żółtym okręgu | fikcja |
| Scena 1, S1-3 | Odgłosy pracy cichną. Ludzie odkładają narzędzia i zbierają się w grupach | F1-02, przebieg: fikcja |
| Scena 1, S1-3 | Syrena z innego żurawia | F1-05, miejsce i brzmienie: fikcja |
| Scena 1, S1-3 | Odległy głos z głośników, bez słów | F1-07, brzmienie: fikcja |
| Scena 1, S1-4 i S1-5 | Pochód idzie drogą w stronę bramy | F1-05, trasa i liczba osób: fikcja |
| Scena 1, S1-4 i S1-5 | Tłum na placu przy bramie | F1-06, wygląd: fikcja |
| Scena 2, wszystkie etapy | Zamknięta brama z prętów, mur, słup z głośnikami, plac, latarnie, a w tle hale, żurawie i dziób statku w rusztowaniach | F1-07, układ i wygląd: fikcja |
| Scena 2, wszystkie etapy | Na bramie kwiaty, dwie ramy z pustym wypełnieniem, wianek i sznury kolorowych żarówek | F2-06, F2-07, wygląd: fikcja |
| Scena 2, wszystkie etapy | Biuro przepustek i dwie jasne płyty z nieczytelnymi liniami | F2-10, wygląd: fikcja |
| Scena 2, wszystkie etapy | Tłum mieszkańców i rodzin przed bramą | F2-03, F2-07, liczba osób i stroje: fikcja |
| Scena 2, wszystkie etapy | Stoczniowcy w kombinezonach i kaskach za bramą | F1-07 mówi o 14 sierpnia, na 27 sierpnia: fikcja |
| Scena 2, S2-1 do S2-4 | Szmer rozmów. Co pewien czas daleki głos z głośników, bez słów | F2-07, F2-09, brzmienie: fikcja |
| Scena 2, S2-2 | Dwanaście osób, które można zapytać. Mają nad głowami żółte dymki | fikcja |
| Scena 2, S2-3 | Głos dobiega z głośników na słupie | F2-02, miejsce i brzmienie: fikcja |
| Scena 2, S2-3 | Stoczniowiec podaje między prętami plik kartek, a ludzie przekazują go dalej. Zamiast liter są na nich szare kreski | F2-08, przebieg i wygląd: fikcja |
| Scena 2, S2-4 | Brat podchodzi do kraty i bierze paczkę między prętami | F2-05, przebieg i paczka: fikcja |

Teksty przycisków i instrukcji z `content/interfejs.json` nie zawierają informacji historycznych.
