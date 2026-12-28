# Testy

## Porównanie tekstów z 03_SCENY.md

Polecenie `npm run check:texts` porównuje aplikację z dokumentacją znak po znaku. Uruchamia się też przed każdym wdrożeniem.

| Data | Punkt | Co porównano | Różnice |
| --- | --- | --- | --- |
| 24.12.2026 | K0 | Tytuł aplikacji, 2 tytuły scen, 10 nazw etapów, 19 kwestii z rolami i podstawą, 2 plansze końcowe z przyciskami, 19 nagrań z czasem trwania | 0 |
| 25.12.2026 | K1 | To samo co w K0 | 0 |
| 25.12.2026 | K2 | To samo co w K0 | 0 |
| 26.12.2026 | K3 | To samo co w K0. W aplikacji słychać i widać już wszystkie 19 kwestii i obie plansze | 0 |
| 28.12.2026 | K4 | To samo co w K3 | 0 |

## Kontrole bez gogli

| Data | Punkt | Kontrola | Wynik |
| --- | --- | --- | --- |
| 24.12.2026 | K0 | Kontrola typów i 21 testów jednostkowych | zaliczone |
| 24.12.2026 | K0 | Przejście w emulatorze Quest 3: ekran startowy, wejście do VR z boku pokoju i tyłem do środka, głos lektora z napisami, pauza w menu gogli, wyśrodkowanie widoku, zmiana sceny, powrót, drugie wejście, zamknięcie sesji z zewnątrz | zaliczone, konsola bez błędów, brak połączeń poza aplikację |
| 24.12.2026 | K0 | Scena testowa w emulatorze: wywołania rysowania i trójkąty | najwyżej 38 wywołań i 10 276 trójkątów, z tabliczką diagnostyczną |
| 24.12.2026 | K0 | Rozmiar aplikacji | 6,2 MB (limit 80 MB) |
| 25.12.2026 | K1 | Kontrola typów i 39 testów jednostkowych, w tym układ stoczni zgodny z `03_SCENY.md`, gracz wykonujący polecenia, gracz bezczynny i gracz, który ciągle psuje | zaliczone |
| 25.12.2026 | K1 | Scena 1 w emulatorze Quest 3: chwyt lewej dźwigni z bliska i prawej promieniem, przeniesienie i odłożenie ładunku, plansza końcowa, powrót do ekranu startowego | zaliczone, konsola bez błędów |
| 25.12.2026 | K1 | Pozostałe przejścia w emulatorze: to samo co w K0 oraz przycisk „Jeszcze raz” | zaliczone, konsola bez błędów |
| 25.12.2026 | K1 | Scena 1: wywołania rysowania i trójkąty, patrząc we wszystkie strony | najwyżej 54 wywołania (limit 100) i 28 046 trójkątów, z tabliczką diagnostyczną |
| 25.12.2026 | K1 | Pamięć karty graficznej po kolejnych uruchomieniach sceny 1 | nie rośnie: za każdym razem 59 buforów i 10 tekstur |
| 25.12.2026 | K1 | Głośność: lektor i silniki żurawia | lektor ok. −19 dB, silnik obrotu na szybszym biegu ok. −29 dB |
| 25.12.2026 | K1 | Rozmiar aplikacji | 6,3 MB (limit 80 MB) |
| 25.12.2026 | K2 | Kontrola typów i 49 testów jednostkowych | zaliczone |
| 25.12.2026 | K2 | Scena 1 w emulatorze Quest 3 dźwigniami: nauka, transport, odłożenie ładunku, pochód. Pięć pierwszych kwestii pada w dobrej kolejności | zaliczone, konsola bez błędów |
| 25.12.2026 | K2 | Scena 1 bez gracza: każdy z etapów S1-1 do S1-4 sam przechodzi do następnego | zaliczone, konsola bez błędów |
| 25.12.2026 | K2 | Plansza końcowa: „Dalej” otwiera scenę 2, „Jeszcze raz” zaczyna scenę od S1-1, przycisk na ścianie kabiny kończy VR | zaliczone, konsola bez błędów |
| 25.12.2026 | K2 | Scena 1: wywołania rysowania i trójkąty, patrząc we wszystkie strony, z tabliczką diagnostyczną | najwyżej 82 wywołania (limit 100) i 404 484 trójkąty. Emulator liczy każde oko osobno, w goglach powinna wyjść połowa |
| 25.12.2026 | K2 | Pamięć karty graficznej po kolejnych uruchomieniach sceny 1 | nie rośnie: za każdym razem 103 bufory i 14 tekstur |
| 25.12.2026 | K2 | Głośność na nagraniu z emulatora | lektor ok. −15 LUFS, syrena najwyżej −18, kroki pochodu ok. −26, głos z głośników ok. −27, odgłosy pracy ok. −30, cisza ok. −40 |
| 25.12.2026 | K2 | Nagrania głosu z głośników i kroków pochodu sprawdzone automatyczną transkrypcją | brak rozpoznanych słów |
| 25.12.2026 | K2 | Rozmiar aplikacji | 7,4 MB (limit 80 MB) |
| 26.12.2026 | K3 | Kontrola typów i 72 testy jednostkowe. Nowe sprawdzają między innymi układ placu przed bramą, celowanie promieniem, przebieg sceny 2 i brzmienie młotów | zaliczone |
| 26.12.2026 | K3 | Scena 2 w emulatorze Quest 3, na siedząco: pytanie do trzech osób prawą i lewą ręką, wezwanie, paczka podana lewą ręką. Dziesięć kwestii od L2-03 do L2-06 pada w kolejności z `03_SCENY.md` | zaliczone, konsola bez błędów |
| 26.12.2026 | K3 | Scena 2 na stojąco: paczka przełożona do prawej ręki i podana bratu | zaliczone, konsola bez błędów |
| 26.12.2026 | K3 | Obie sceny bez gracza: każdy z ośmiu etapów sam przechodzi do następnego | zaliczone, konsola bez błędów |
| 26.12.2026 | K3 | Plansza sceny 2: „Zakończ” kończy VR, „Jeszcze raz” zaczyna od S2-1. „Dalej” na planszy sceny 1 otwiera scenę 2 | zaliczone, konsola bez błędów |
| 26.12.2026 | K3 | Scena 1 po zmianie ludzi i młotów: dźwignie, transport, odłożenie ładunku, pochód | zaliczone, konsola bez błędów |
| 26.12.2026 | K3 | Wywołania rysowania i trójkąty dla obu oczu razem, z tabliczką diagnostyczną. W goglach powinna wyjść połowa | scena 1: najwyżej 104 wywołania i 743 tys. trójkątów, scena 2: najwyżej 130 wywołań i 445 tys. trójkątów |
| 26.12.2026 | K3 | Czas budowania sceny na komputerze, od przycisku do pierwszej klatki | ok. 1 s w każdej scenie, cały czas przy wygaszonym obrazie |
| 26.12.2026 | K3 | Pamięć karty graficznej po pięciu wejściach do sceny 2 bez przeładowania strony | nie rośnie: za każdym razem 372 bufory i 8 tekstur |
| 26.12.2026 | K3 | Głośność sceny 2 na nagraniu z emulatora | lektor ok. −16 LUFS, megafon ok. −15, szmer tłumu ok. −29. Megafon jest z lewej o 4 dB głośniejszy niż z prawej |
| 26.12.2026 | K3 | Nagranie szmeru tłumu sprawdzone automatyczną transkrypcją | brak rozpoznanych słów |
| 26.12.2026 | K3 | Rozmiar aplikacji | 8,1 MB (limit 80 MB) |
| 28.12.2026 | K4 | Kontrola typów i 80 testów jednostkowych. Nowe sprawdzają drogę kartek z rąk do rąk i licznik zgubionych klatek | zaliczone |
| 28.12.2026 | K4 | Wszystkie przejścia w emulatorze Quest 3: ekran startowy, obie sceny z graczem i bez gracza, paczka podana lewą i prawą ręką, plansze końcowe | zaliczone, konsola bez błędów |
| 28.12.2026 | K4 | Kartki: obejrzane w emulatorze na stojąco i na siedząco. Plik przechodzi między prętami i trafia do pięciu kolejnych osób | po 2,0, 3,9, 5,9, 8,0 i 10,3 s od sygnału. Do końca etapu zostaje 1,5 s |
| 28.12.2026 | K4 | Praca procesora w scenie 2, 45 s grania w emulatorze bez rysowania | zwykła klatka 1,1 ms (w K3 1,3), najdłuższa 8,1 ms (w K3 10,4). Żaden program cieniujący nie jest używany pierwszy raz w trakcie grania |
| 28.12.2026 | K4 | Wywołania rysowania i trójkąty dla obu oczu razem, z tabliczką diagnostyczną, patrząc we wszystkie strony. W goglach powinna wyjść połowa | scena 1: najwyżej 92 wywołania i 745 tys. trójkątów, scena 2: najwyżej 148 wywołań i 463 tys. trójkątów |
| 28.12.2026 | K4 | Pamięć karty graficznej po pięciu wejściach do sceny 2 bez przeładowania strony | nie rośnie: za każdym razem 449 buforów i 11 tekstur |
| 28.12.2026 | K4 | Ekran startowy w sześciu wielkościach okna, od 500 × 700 do 2000 × 1070 pikseli | bez pustego pasa i bez przewijania na boki |
| 28.12.2026 | K4 | Rozmiar aplikacji | 8,1 MB (limit 80 MB) |

Emulator nie mierzy płynności ani komfortu. Te wyniki wpisujemy tylko z prawdziwych gogli.

## Test K0 w goglach

Wykonany 24 grudnia 2026 r. na Quest 3. Czas studenta: 5 minut. Samopoczucie: 1 w skali 0–10 (0 oznacza „jak przed testem”). Komunikaty błędów: brak.

| Nr | Co zrobić | Oczekiwany wynik | Wynik |
| --- | --- | --- | --- |
| 1 | Otwórz adres w przeglądarce gogli | Widać tytuł, „Wersja B”, dwie sceny i przycisk. Po chwili przycisk ma napis „Wejdź do VR” | OK, ładowanie szybkie, bez pomiaru |
| 2 | Promieniem i spustem wybierz scenę 2, potem „Wejdź do VR” | Obraz gaśnie i stoisz w pustej scenie o zmierzchu. Przed tobą jest tablica „Scena testowa” | OK |
| 3 | Spójrz pod nogi i rozejrzyj się | Podłoga jest na wysokości stóp, stoisz na znaku ze śladami stóp, horyzont jest prosty i nieruchomy | OK |
| 4 | Po prawej znajdź miarkę | Miarka stoi na podłodze i ma 2 m. Twój wzrost się zgadza | OK |
| 5 | Po lewej przeczytaj linie A–E | Czytasz bez wysiłku co najmniej linie A–D | C, czyli jedna linia mniej |
| 6 | Po prawej naciśnij „Posłuchaj lektora” | Kontroler drgnie, słychać lektora, napisy pod środkową tablicą pasują do słów | Lektor OK. Napisy pojawiały się za szybko, drgnięcie niezauważone |
| 7 | Włącz lektora jeszcze raz i naciśnij przycisk Meta, potem wróć do aplikacji | W menu głos milknie, po powrocie mówi dalej od tego samego miejsca | OK |
| 8 | Obróć się w bok i przytrzymaj przycisk Meta, aż widok się wyśrodkuje | Tablica jest znowu na wprost ciebie, stoisz na znaku | OK |
| 9 | Naciśnij „Przejdź do sceny 1”. Odczytaj tabliczkę nad lewym kontrolerem | Obraz gaśnie i wraca, jest świt. Tabliczka pokazuje ok. 90 kl./s i „Błędy: brak” | Brak danych. Pomiar przechodzi do testu K1 |
| 10 | Naciśnij „Wróć do ekranu startowego”, potem jeszcze raz wejdź do VR i wyjdź | Za drugim razem wszystko działa tak samo. Na stronie widać raport z pomiarami | OK |

## Test K1 w goglach

Wykonany 25 grudnia 2026 r. na Quest 3. Czas studenta: 10 minut. Samopoczucie po drugim przejeździe: 3 w skali 0–10 (0 oznacza „jak przed testem”). Komunikaty błędów: brak.

| Nr | Co zrobić | Oczekiwany wynik | Wynik |
| --- | --- | --- | --- |
| 1 | Otwórz adres, zostaw zaznaczoną scenę 1 i naciśnij „Wejdź do VR” | Siedzisz w kabinie żurawia wysoko nad stocznią. Podłoga jest pod stopami, horyzont stoi | OK. Hak nie był wyrównany z linami |
| 2 | Słuchaj lektora i rób to, o co prosi żółty napis przed tobą | W ok. 30 s chwytasz obie dźwignie. Wiesz, co robi lewa, a co prawa | OK, od razu |
| 3 | Porównaj napisy z głosem lektora | Napis zmienia się razem ze słowami i zostaje chwilę po głosie | OK |
| 4 | Przenieś ładunek w prawo i opuść go na żółte podpory | Udaje się w 90 s. Ramka na podporach robi się zielona, gdy ładunek jest nad nimi | OK, bez pomocy |
| 5 | Zwróć uwagę na kontrolery | Drgają przy chwycie dźwigni i przy zmianie biegu, a mocniej, gdy ładunek jest nad podporami i gdy na nich staje | OK |
| 6 | Na planszy końcowej odczytaj trzy liczby | Średnio co najmniej 72 klatki na sekundę, rysowanie poniżej 100 | Nie było liczb. Pomiar przechodzi do testu K2 |
| 7 | Naciśnij „Jeszcze raz”. Przez ok. 2 minuty obracaj żurawiem w lewo i w prawo, patrz na ziemię i nie odkładaj ładunku | Nie masz nudności. Na końcu żuraw sam odkłada ładunek | Lekkie nudności, 3 w skali 0–10 |
| 8 | W tym czasie rozejrzyj się | Hale są po lewej, statek w budowie i woda po prawej, brama daleko na wprost. Zawsze widzisz też kawałek kabiny | OK |
| 9 | Spójrz na tabliczkę z pomiarami po lewej | Czytasz ją bez wysiłku. W ostatnim wierszu jest „Błędy: brak” | Nie było tabliczki |
| 10 | Naciśnij „Wróć do ekranu startowego” | Wracasz na stronę z wyborem sceny | OK. Napis na przycisku nie mieścił się w ramce |

## Test K2 w goglach

Wykonany 26 grudnia 2026 r. na Quest 3. Czas studenta: 10 minut. Samopoczucie po pierwszym przejeździe: 0 w skali 0–10 (0 oznacza „jak przed testem”). Komunikaty błędów: brak.

| Nr | Co zrobić | Oczekiwany wynik | Wynik |
| --- | --- | --- | --- |
| 1 | Otwórz adres, zostaw zaznaczoną scenę 1 i naciśnij „Wejdź do VR” | Siedzisz w kabinie o świcie. Na dole pracują ludzie, słychać młoty | Jeden dźwięk młotów kłuł w uszy. Ludzie przy pracy zbyt prości, za mało różnorodności |
| 2 | Rób to, o co prosi żółty napis: lewa dźwignia obraca żuraw, prawa podnosi i opuszcza hak | Kabina i stocznia stoją. Rusza się tylko ładunek, a hak wisi w jednej linii z linami | OK |
| 3 | Na dole znajdź człowieka w żółtym okręgu | Pokazuje ręką w tę stronę, w którą masz obrócić żuraw | Widać i zrozumiałe |
| 4 | Gdy lektor powie „Na dole coś się zmienia”, puść dźwignie i słuchaj | Młoty milkną jeden po drugim, ludzie schodzą się w grupy, zapada cisza. Potem z prawej strony odzywa się syrena i nie boli w uszy | Głośność w sam raz. Kierunek niezauważony |
| 5 | Dokończ przenoszenie i postaw ładunek na żółtych podporach | Udaje się bez pomocy. Obraz na chwilę gaśnie | OK, bez pomocy |
| 6 | Patrz na drogę przed sobą | Kilkaset osób idzie do bramy, plac przy bramie zapełnia się ludźmi. Obraz jest płynny | OK, obraz płynny |
| 7 | Przeczytaj planszę i napisy na przyciskach | Czytasz bez wysiłku. Nic nie wychodzi poza ramkę | OK |
| 8 | Odczytaj pomiary pod przyciskami planszy | Średnio co najmniej 72 klatki na sekundę, rysowanie poniżej 100, „Błędy: brak” | Średnio 89,4, najgorszy 1% 64,6, błędów brak |
| 9 | Oceń samopoczucie od 0 do 10 | 0 albo 1 | 0 |
| 10 | Naciśnij „Jeszcze raz” i nie dotykaj dźwigni. Rozglądaj się | Lektor powtarza polecenie. Po ok. 3 minutach żuraw sam stawia ładunek i rusza pochód | Niesprawdzone |
| 11 | Naciśnij „Dalej”, a w pustej scenie „Wróć do ekranu startowego” | Otwiera się pusta scena o zmierzchu. Potem wraca strona z wyborem sceny | OK |

## Test K3 w goglach

Wykonany 28 grudnia 2026 r. na Quest 3, kompilacja `5bd5257`. Czas studenta: nie był podany. Samopoczucie: 0 w skali 0–10 (0 oznacza „jak przed testem”). Komunikaty błędów: brak.

| Nr | Co zrobić | Oczekiwany wynik | Wynik |
| --- | --- | --- | --- |
| 1 | Otwórz adres, usiądź i naciśnij „Wejdź do VR”. Nie dotykaj dźwigni. Przez minutę słuchaj młotów i patrz na ludzi na dole | Młoty brzmią różnie i nie kłują w uszy. Ludzie robią różne rzeczy | OK, jedno i drugie |
| 2 | Słuchaj dalej, aż odezwie się syrena | Dobiega z prawej strony. Od żurawia, z którego wyje, rozchodzą się żółte pierścienie | OK |
| 3 | Przyciskiem na prawej ścianie kabiny wróć na stronę. Zaznacz scenę 2, wstań i wejdź do VR | Stoisz w tłumie o zmierzchu, brama jest na wprost. Widać kwiaty i kolorowe żarówki, a w lewej dłoni masz paczkę | „fajne, czułem się jakbym tam stał” |
| 4 | Gdy lektor każe pytać ludzi, zapytaj trzy osoby | Bez pomocy wiesz, kogo możesz wskazać. Każda osoba odwraca się i odpowiada | OK. Od razu było to widać po ikonach nad głowami |
| 5 | Zapytaj stoczniowca za kratą, potem słuchaj wezwania | Głos brzmi jak z megafonu i dobiega z lewej strony, od słupa z głośnikami | OK, z lewej. Słowa zrozumiałe |
| 6 | Gdy lektor powie „Podaj mu paczkę przez kratę”, wsuń dłoń z paczką między pręty | Brat bierze paczkę i dziękuje | OK, bez pomocy |
| 7 | Przeczytaj planszę i pomiary pod nią | Średnio co najmniej 72 klatki na sekundę, „Błędy: brak” | Plansza czytelna, przyciski działają. Średnio 89,2, najgorszy 1% 50,1, rysowanie najwyżej 71, błędów brak. Obraz płynny |
| 8 | Oceń samopoczucie od 0 do 10 | 0 albo 1 | 0 |
| 9 | Usiądź i naciśnij „Jeszcze raz”. Przełóż paczkę do prawej ręki i podaj ją prawą | Na siedząco wszystko widać i da się dosięgnąć kraty | Niesprawdzone. Wraca w teście K4 |

## Test K4 w goglach

Adres aplikacji z `README.md` z dopiskiem `?debug=1&scene=2`. Jedno przejście sceny 2 na siedząco, ok. 7 minut. Z oboma kontrolerami i dźwiękiem włączonym mniej więcej do połowy.

| Nr | Co zrobić | Oczekiwany wynik | Wynik |
| --- | --- | --- | --- |
| 1 | Otwórz adres w przeglądarce gogli i odczytaj kod „Kompilacja” z okienka „Pomiary” | Kod jest taki sam jak w wiadomości. Zaznaczona jest scena 2 | |
| 2 | Usiądź i naciśnij „Wejdź do VR”. Przez pierwsze pół minuty tylko się rozglądaj | Siedzisz w tłumie o zmierzchu. Brama ma kwiaty, wianek i żarówki, a nad jej lewym skrzydłem widać dziób statku. Nic nie wygląda sztucznie | |
| 3 | Zapytaj jedną osobę z tłumu, a potem stoczniowca za kratą | Z krzesła widać dymki nad głowami. Obie osoby odpowiadają, potem obraz gaśnie i jesteś bliżej bramy | |
| 4 | Posłuchaj megafonu, a potem lektora. Patrz na ludzi przy kracie | Widzisz, co robią z rękami i co sobie podają. Niczego nie da się przeczytać | |
| 5 | Gdy jesteś tuż przy kracie, zbliż prawą dłoń do paczki i naciśnij spust | Paczka przechodzi do prawej dłoni | |
| 6 | Gdy lektor powie „Podaj mu paczkę przez kratę”, wsuń prawą dłoń z paczką między pręty | Z krzesła da się dosięgnąć kraty. Brat bierze paczkę i dziękuje | |
| 7 | Odczytaj pomiary pod planszą, potem naciśnij „Zakończ” | Średnio co najmniej 72 klatki na sekundę, najgorszy 1% lepszy niż 50,1, „Błędy: brak” | |
| 8 | Na stronie odczytaj z okienka „Pomiary” wiersze „Zgubione klatki” i „Praca procesora” | Oba wiersze mają liczby | |
| 9 | Oceń samopoczucie od 0 do 10 | 0 albo 1 | |

## Uwagi z testów i poprawki

| Nr | Punkt | Uwaga | Co zrobiono | Stan |
| --- | --- | --- | --- | --- |
| U-01 | K0 | Napisy pojawiały się za szybko | Początki napisów są odczytane z przerw w nagraniach. Wcześniej czas dzielił się według liczby znaków i napis wyprzedzał głos nawet o 1,7 s. Ostatni napis zostaje 1,2 s po głosie (D-13) | poprawione, potwierdzone w K1 |
| U-02 | K0 | Drgnięcia kontrolera niezauważone | Drgnięcia są mocniejsze i trwają 70 ms zamiast 40 ms. Doszły drgnięcia przy zmianie biegu i przy odłożeniu ładunku (D-25) | poprawione, potwierdzone w K1 |
| U-03 | K0 | Bez wysiłku czytelna jest linia C (1,25°), a D (1°) już nie | Najmniejszy tekst w VR ma teraz 1,25°. Powiększone są napisy na przyciskach i tabliczka z pomiarami (D-07) | poprawione, w K1 bez uwag |
| U-04 | K0 | Brak pomiaru płynności | Wynik całej sceny jest pod planszą końcową. Nie trzeba go odczytywać w trakcie (D-14) | zmierzone w K2: średnio 89,4, najgorszy 1% 64,6 |
| U-05 | K1 | Hak nie był wyrównany z linami | Liny, hak i ładunek wychylają się teraz razem, jak jedno sztywne wahadło | poprawione, potwierdzone w K2 |
| U-06 | K1 | Lekkie nudności po obracaniu żurawiem, 3 w skali 0–10 | Kabina i stocznia stoją, obraca się tylko wysięgnik z ładunkiem. Prędkości są mniejsze, a droga ładunku krótsza (D-15) | poprawione, w K2 samopoczucie 0 |
| U-07 | K1 | Napis na przycisku powrotu nie mieścił się w ramce | Przyciski same dobierają szerokość do napisu. Dotyczy to wszystkich przycisków w VR (D-31) | poprawione, potwierdzone w K2 |
| U-08 | K1 | Nie było liczb na końcu sceny ani tabliczki z pomiarami | Pomiary i liczba błędów są pod planszą końcową w każdej wersji próbnej, także bez `?debug=1` w adresie. Tabliczka w trakcie sceny dalej wymaga tego dopisku (D-14) | poprawione, potwierdzone w K2 |
| U-09 | K2 | Dźwięk młotów był jeden i kłuł w uszy | Pięć rodzajów stali, każde uderzenie brzmi trochę inaczej, a wysokie tony są słabe (D-33) | poprawione, potwierdzone w K3 |
| U-10 | K2 | Ludzie przy pracy zbyt prości, za mało różnorodności | Nowe postacie i dziesięć zajęć. Każdy ma inny strój, narzędzie albo ładunek (D-28, D-32) | poprawione, potwierdzone w K3 |
| U-11 | K2 | Kierunek syreny niezauważony | Od żurawia z syreną rozchodzą się żółte pierścienie (D-34) | poprawione, potwierdzone w K3 |
| U-12 | K3 | Najgorszy 1% klatek w scenie 2 to 50,1, choć obraz był płynny | Cała scena rysuje się raz w ciemności, zanim zobaczy ją gracz, a w trakcie grania powstaje mniej tymczasowych obiektów (D-42, D-43). Doszedł licznik zgubionych klatek (D-44) | poprawione, do potwierdzenia w K4 |

## Znane ograniczenia

- Scena 2 na siedząco i podanie paczki prawą ręką są sprawdzone tylko w emulatorze.
- Przed bramą stoi 290 osób, tak jak przewiduje `03_SCENY.md`. Według F2-03 o 21.00 było ich tam ok. 2 tysięcy. Dalszy tłum ginie w mroku.
- Na placu przy bramie jest 3200 postaci. Według F1-06 zebrało się tam ponad 10 tysięcy osób, i tę liczbę podaje lektor (D-28).
