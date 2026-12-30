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
| 29.12.2026 | K5 | To samo co w K3 | 0 |
| 30.12.2026 | Wersja do oceny | To samo co w K3 | 0 |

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
| 29.12.2026 | K5 | Kontrola typów i 131 testów jednostkowych. Nowe sprawdzają między innymi chód bez poślizgu, płynne przerywanie ruchów, odstępy w pochodzie, omijanie stosów i zgodność plików GLB z aplikacją | zaliczone |
| 29.12.2026 | K5 | Wszystkie 17 przejść w emulatorze Quest 3: ekran startowy, menu gogli, obie sceny z graczem i bez gracza, paczka podana lewą i prawą ręką, plansze końcowe, pomiary obu scen na stronie | zaliczone, konsola bez błędów |
| 29.12.2026 | K5 | Wywołania rysowania i trójkąty dla obu oczu razem, z tabliczką diagnostyczną, patrząc we wszystkie strony. Tak samo zmierzona wersja z K4 stoi w nawiasie. W goglach powinna wyjść połowa | scena 1: najwyżej 112 wywołań (110) i 758 tys. trójkątów (745), scena 2: najwyżej 142 wywołania (142) i 446 tys. trójkątów (461) |
| 29.12.2026 | K5 | Praca procesora przy ludziach, w emulatorze bez rysowania | scena 1: średnio 0,06 ms na klatkę przy pracy i 0,5 ms w pochodzie, scena 2: mniej niż 0,1 ms. Klatka przy 90 Hz trwa 11,1 ms |
| 29.12.2026 | K5 | Ładowanie na komputerze | na start pobiera się 4,4 MB w 41 plikach. Od przycisku do pierwszej klatki mija 2,2 s w scenie 1 i 1,2 s w scenie 2, cały czas przy wygaszonym obrazie |
| 29.12.2026 | K5 | Pliki GLB sprawdzone walidatorem standardu glTF 2.0 | 36 plików, 0 błędów i 0 ostrzeżeń |
| 29.12.2026 | K5 | Świeża kopia repozytorium według `README.md`: `npm ci`, `npm run check` i `npm run build` | zaliczone, na komputerze z czterema rdzeniami razem ok. 20 s. Wynik budowania jest identyczny |
| 29.12.2026 | K5 | Rozmiar aplikacji | 18 MB (limit 80 MB). Z tego 9,7 MB to pliki GLB do przeniesienia do innego silnika, których aplikacja nie pobiera |
| 30.12.2026 | Wersja do oceny | Porównanie z wersją z testu K5 | kod, dane scen i zasoby są te same, zmieniły się tylko dokumenty. Zbudowana aplikacja różni się samym kodem „Kompilacja” |
| 30.12.2026 | Wersja do oceny | Kontrola typów, 131 testów jednostkowych i wszystkie 17 przejść w emulatorze Quest 3 | zaliczone, konsola bez błędów |
| 30.12.2026 | Wersja do oceny | Archiwum kodu bez historii zmian, takie jak z tagu: `npm ci`, `npm run check` i `npm run build` | zaliczone, razem 17 s. Wynik budowania jest identyczny |
| 30.12.2026 | Wersja do oceny | „Dzień oceny” w emulatorze Quest 3: siedem osób po kolei przechodzi obie sceny bez odświeżania strony, na dwóch stronach działających obok siebie. Cztery osoby wykonują polecenia, trzy nic nie robią. Każda raz w każdej scenie otwiera menu gogli | zaliczone, konsola bez błędów. Każda osoba dochodzi do końca tak samo szybko jak pierwsza. Po każdej zostaje w pamięci karty graficznej ok. 0,3 MB. Tekstury i bryły samych scen są zwalniane w całości |
| 30.12.2026 | Wersja do oceny | Wstawanie między scenami, bez wychodzenia z VR: gracz kończy scenę 1 na siedząco i wstaje przed „Dalej”. Drugi gracz wstaje dopiero 8 s po początku sceny 2, a trzeci siedzi do końca | zaliczone, konsola bez błędów. Kto wstał przed „Dalej”, ma ludzi, napisy i planszę na wysokości oczu. Kto wstał później, do końca etapu ma napisy za nisko |
| 30.12.2026 | Wersja do oceny | Sieć odłączona po załadowaniu strony | obie sceny grają od początku do końca. Aplikacja nie prosi już o żadne nagranie ani model |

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

Wykonany 29 grudnia 2026 r. na Quest 3, kompilacja `d3f21b5`, scena 2 na siedząco. Czas studenta na cały cykl: 25 minut. Komunikaty błędów: brak.

| Nr | Co zrobić | Oczekiwany wynik | Wynik |
| --- | --- | --- | --- |
| 1 | Otwórz adres w przeglądarce gogli i odczytaj kod „Kompilacja” z okienka „Pomiary” | Kod jest taki sam jak w wiadomości. Zaznaczona jest scena 2 | OK |
| 2 | Usiądź i naciśnij „Wejdź do VR”. Przez pierwsze pół minuty tylko się rozglądaj | Siedzisz w tłumie o zmierzchu. Brama ma kwiaty, wianek i żarówki, a nad jej lewym skrzydłem widać dziób statku. Nic nie wygląda sztucznie | „ładnie, wszystko zrozumiałe” |
| 3 | Zapytaj jedną osobę z tłumu, a potem stoczniowca za kratą | Z krzesła widać dymki nad głowami. Obie osoby odpowiadają, potem obraz gaśnie i jesteś bliżej bramy | OK |
| 4 | Posłuchaj megafonu, a potem lektora. Patrz na ludzi przy kracie | Widzisz, co robią z rękami i co sobie podają. Niczego nie da się przeczytać | Kartki widać. Ruch ludzi: „sztywno” |
| 5 | Gdy jesteś tuż przy kracie, zbliż prawą dłoń do paczki i naciśnij spust | Paczka przechodzi do prawej dłoni | OK |
| 6 | Gdy lektor powie „Podaj mu paczkę przez kratę”, wsuń prawą dłoń z paczką między pręty | Z krzesła da się dosięgnąć kraty. Brat bierze paczkę i dziękuje | OK |
| 7 | Odczytaj pomiary pod planszą, potem naciśnij „Zakończ” | Średnio co najmniej 72 klatki na sekundę, najgorszy 1% lepszy niż 50,1, „Błędy: brak” | Plansza czytelna, „Zakończ” działa, błędów brak, obraz płynny. Liczb brak, wracają w teście K5 |
| 8 | Na stronie odczytaj z okienka „Pomiary” wiersze „Zgubione klatki” i „Praca procesora” | Oba wiersze mają liczby | Liczb brak |
| 9 | Oceń samopoczucie od 0 do 10 | 0 albo 1 | Wpisane 10. Przyjmujemy, że to bardzo dobre samopoczucie, a nie nudności. Test K5 pyta o to wprost |

Uwagi spoza tabeli: dźwig za krótko się przemieszcza, a marsz ludzi do bramy, podawanie kartek i bieg brata do kraty wyglądają sztucznie.

## Test K5 w goglach

Dwie części, obie na siedząco. W pierwszej student przechodzi całość od transportu ładunku, pod adresem z `README.md` z dopiskiem `?debug=strona&skip=S1-2`. W drugiej robi to osoba, która nie zna gogli, pod adresem bez dopisku. Student jej nie podpowiada.

Wynik podany 30 grudnia 2026 r., Quest 3, kompilacja `c134411`. Student potwierdził jednym zdaniem, że obie części przeszły bez uwag, także z osobą, która nie zna gogli. Nie wypełnił szablonu, więc nie ma liczb z okienka „Pomiary”, oceny nudności, słów tej osoby ani czasu testu.

Tego samego dnia student podał listę zmian do następnej wersji. Jedna z nich opisuje to, co widać w tym teście: na siedząco głowa gracza jest w scenie 2 za nisko (U-18). Pozostałe to życzenia: przycisk „Dalej” zawsze po prawej, dłonie zamiast kontrolerów i bogatsza grafika.

| Nr | Co zrobić | Oczekiwany wynik | Wynik |
| --- | --- | --- | --- |
| 1 | Otwórz adres w przeglądarce gogli i rozwiń okienko „Pomiary” | Kod „Kompilacja” jest taki sam jak w wiadomości. „Ładowanie” to najwyżej 20 s | Bez uwag. Czasu ładowania brak |
| 2 | Usiądź i wejdź do VR. Lewą dźwignią przenieś ładunek nad podpory, prawą go opuść | Dźwig pracuje ponad minutę. Nie jest to ani za krótko, ani za długo | Bez uwag |
| 3 | Gdy ładunek stoi na podporach, patrz na drogę przed sobą | Marsz do bramy wygląda naturalnie | Bez uwag |
| 4 | Na planszy naciśnij „Dalej”. Zapytaj osobę z tłumu, a potem stoczniowca za kratą | Obie osoby odwracają się do ciebie i odpowiadają | Bez uwag |
| 5 | Po wezwaniu z megafonu patrz na ludzi przy kracie | Podawanie kartek wygląda naturalnie | Bez uwag |
| 6 | Patrz, jak podchodzi brat, i podaj mu paczkę | Brat naturalnie idzie, macha i bierze paczkę | Bez uwag |
| 7 | Naciśnij „Zakończ” i przepisz z okienka „Pomiary” trzy wiersze: „Ładowanie”, „Scena 1” i „Scena 2” | W obu scenach średnio co najmniej 72 klatki na sekundę | Bez uwag. Liczb brak |
| 8 | Oceń nudności od 0 (żadnych) do 10 (bardzo silne) | 0 albo 1 | Bez uwag. Oceny brak |
| 9 | Otwórz adres bez dopisku. Osoba, która nie zna gogli, czyta część 1 z `INSTRUKCJA.md`, zakłada gogle i zaczyna | Sama wchodzi do VR i zaczyna scenę 1 | Bez uwag |
| 10 | Ta osoba przechodzi scenę 1 | Dochodzi do planszy bez podpowiedzi z zewnątrz | Bez uwag |
| 11 | Ta osoba przechodzi scenę 2 | Dochodzi do planszy bez podpowiedzi z zewnątrz i wraca na stronę | Bez uwag |
| 12 | Zapytaj ją, co w tych scenach było prawdą, a co fikcją, i o nudności od 0 do 10 | Wymienia choć jedną rzecz prawdziwą, na przykład strajk albo pochód, i jedną zmyśloną, na przykład brata. Nudności: 0 albo 1 | Bez uwag. Jej słów i oceny brak |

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
| U-08 | K1 | Nie było liczb na końcu sceny ani tabliczki z pomiarami | Pomiary i liczba błędów są pod planszą końcową w każdej wersji próbnej, także bez `?debug=1` w adresie. Tabliczka w trakcie sceny dalej wymaga tego dopisku (D-14). Od K5 bez dopisku nie widać żadnych pomiarów, bo to wersja do oceny | poprawione, potwierdzone w K2 |
| U-09 | K2 | Dźwięk młotów był jeden i kłuł w uszy | Pięć rodzajów stali, każde uderzenie brzmi trochę inaczej, a wysokie tony są słabe (D-33) | poprawione, potwierdzone w K3 |
| U-10 | K2 | Ludzie przy pracy zbyt prości, za mało różnorodności | Nowe postacie i dziesięć zajęć. Każdy ma inny strój, narzędzie albo ładunek (D-28, D-32) | poprawione, potwierdzone w K3 |
| U-11 | K2 | Kierunek syreny niezauważony | Od żurawia z syreną rozchodzą się żółte pierścienie (D-34) | poprawione, potwierdzone w K3 |
| U-12 | K3 | Najgorszy 1% klatek w scenie 2 to 50,1, choć obraz był płynny | Cała scena rysuje się raz w ciemności, zanim zobaczy ją gracz, a w trakcie grania powstaje mniej tymczasowych obiektów (D-42, D-43). Doszedł licznik zgubionych klatek (D-44) | poprawione. W K4 obraz był płynny, w K5 nie było uwag. Liczb z gogli brak |
| U-13 | K4 | Ludzie sztywno podają sobie kartki | Podawanie jest ułożone od nowa. Obie osoby przez chwilę trzymają plik i patrzą na siebie, a kto podał, czyta swoją kartkę. Ręce nie zastygają (D-41, D-47) | poprawione, w K5 bez uwag |
| U-14 | K4 | Marsz ludzi do bramy wygląda sztucznie | Stopy nie ślizgają się po ziemi. W pochodzie jest siedem odmian kroku, grupki i pojedyncze osoby, a rusza on od czoła (D-46, D-48) | poprawione, w K5 bez uwag |
| U-15 | K4 | Brat biegnie do kraty sztucznie | Brat idzie szybkim krokiem, macha krótko, zwalnia przed kratą i wyciąga rękę po paczkę (D-46, D-47) | poprawione, w K5 bez uwag |
| U-16 | K4 | Dźwig za krótko się przemieszcza | Droga ładunku ma 78 stopni zamiast 66, a żuraw obraca się wolniej. Praca dźwigniami trwa ok. 67 sekund zamiast 46 (D-49) | poprawione, w K5 bez uwag |
| U-17 | K4 | Puste pola na liczby i niejasna skala samopoczucia | Wyniki obu scen są w jednym miejscu i wystarczy przepisać trzy wiersze (D-14). Pytanie dotyczy wprost nudności | zmienione. W K5 nikt nie zgłosił nudności, ale liczb dalej brak |
| U-18 | K5 | Na siedząco w scenie 2 głowa gracza jest na wysokości brzucha ludzi | Aplikacja bierze prawdziwą wysokość gogli. Nie przeszkadza to przejść sceny, więc po zamrożeniu kod zostaje bez zmian (D-55). `README.md` i `INSTRUKCJA.md` radzą wstać przed sceną 2 | znane ograniczenie, do następnej wersji |

## Definicja ukończenia

Lista z `01_BRIEF.md`, stan na 30 grudnia 2026 r., wersja do oceny.

| Warunek | Skąd to wiemy | Stan |
| --- | --- | --- |
| Aplikacja działa pod publicznym adresem HTTPS i wchodzi w tryb VR na Quest 3 | Testy K0–K5 w goglach | spełniony |
| Obie sceny da się przejść od początku do planszy końcowej bez pomocy z zewnątrz | W teście K5 przeszła je bez uwag także osoba, która nie zna gogli | spełniony |
| Każde zdanie lektora i każda plansza zgadzają się co do słowa z `03_SCENY.md` | `npm run check:texts` przed każdym wdrożeniem | spełniony |
| `FAKTY_UZYTE.md` przypisuje każdy tekst historyczny do identyfikatora faktu | Tabela powstaje z plików aplikacji | spełniony |
| Średnio co najmniej 72 klatki na sekundę w obu scenach na Quest 3 | Zmierzone na goglach: 89,4 w scenie 1 (K2) i 89,2 w scenie 2 (K3). W K4 obraz był płynny, a w K5 nie było uwag, ale nowych liczb nie ma | spełniony według ostatnich pomiarów |
| W aplikacji, repozytorium i opisach commitów nie ma zakazanych nazw | Przeszukanie plików, zbudowanej aplikacji i historii przed każdym wdrożeniem | spełniony |
| Repozytorium ma strukturę z `04_WYMAGANIA_TECHNICZNE.md` i komplet plików w `docs/` | Opis folderów w `README.md` | spełniony |
| Wersja do oceny ma tag `v-ocena` | Tag zakłada student na ostatnim commicie tej wersji | spełniony z chwilą założenia tagu |

## Znane błędy i ograniczenia

Nie znamy błędu, który przeszkadza w przejściu scen. W testach K0–K4 na goglach nie było żadnego komunikatu o błędzie, a w K5 obie części przeszły bez uwag.

**Sprzęt i uruchamianie**

- Aplikacja bierze prawdziwą wysokość oczu. Kto siedzi w scenie 2, ma głowę na wysokości brzucha stojących ludzi (U-18). Dlatego tę scenę najlepiej oglądać na stojąco i wstać, zanim naciśnie się „Dalej” na planszy sceny 1.
- Aplikacja była sprawdzana tylko na Quest 3. Jak działa na innych goglach, nie wiemy.
- Potrzebne są dwa kontrolery. Samymi dłońmi nie da się sterować.
- Internet jest potrzebny przy każdym otwarciu strony. Gdy na przycisku pojawi się „Wejdź do VR”, wszystko jest już pobrane i obie sceny działają bez sieci.
- `?skip` działa tylko przy pierwszym wejściu do VR po otwarciu strony.
- Gdy wiele osób po kolei przechodzi sceny bez odświeżania strony, po każdej zostaje w pamięci karty graficznej ok. 0,3 MB, czyli napisy przycisków z plansz. Same tekstury jednej sceny zajmują do 62 MB, więc nawet po kilkudziesięciu osobach to mało. Odświeżenie strony zwalnia tę pamięć.

**Płynność**

- Ostatnie liczby z gogli pochodzą z testu K2 dla sceny 1 i z testu K3 dla sceny 2. Scena 2 ma dziś prawie tyle samo trójkątów co wtedy, ale scena 1 prawie dwa razy więcej, głównie przez nowych ludzi. Późniejsze testy nie przyniosły uwag do płynności. Wynik pokaże jedno przejście z `?debug=strona`.
- W K3 najgorszy 1% klatek w scenie 2 miał 50,1 klatki na sekundę. Przyczyny usunęliśmy w K4 (U-12), ale poprawy nikt nie zmierzył na goglach.
- Transmisja obrazu z gogli na ekran obciąża gogle. Płynności w jej trakcie nikt nie mierzył.

**Treść**

- Przed bramą stoi 290 osób, tak jak przewiduje `03_SCENY.md`. Według F2-03 o 21.00 było ich tam ok. 2 tysięcy. Dalszy tłum ginie w mroku.
- Na placu przy bramie jest 3200 postaci. Według F1-06 zebrało się tam ponad 10 tysięcy osób, i tę liczbę podaje lektor (D-28).
- Pytania historyczne z `DO_KONSULTANTA.md` czekają na odpowiedź. Do tego czasu w scenach są rozwiązania neutralne.

**Czego nikt nie sprawdził na goglach**

- Wstawania między scenami bez wychodzenia z VR. Sprawdził je tylko emulator. Student przeszedł scenę 2 na stojąco w teście K3, ale stał od jej początku.
- Całych scen bez żadnej czynności gracza. To, że scena sama prowadzi wtedy do planszy, potwierdzają testy automatyczne i emulator.
