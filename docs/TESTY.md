# Testy

## Porównanie tekstów z 03_SCENY.md

Polecenie `npm run check:texts` porównuje aplikację z dokumentacją znak po znaku. Uruchamia się też przed każdym wdrożeniem.

| Data | Punkt | Co porównano | Różnice |
| --- | --- | --- | --- |
| 24.12.2026 | K0 | Tytuł aplikacji, 2 tytuły scen, 10 nazw etapów, 19 kwestii z rolami i podstawą, 2 plansze końcowe z przyciskami, 19 nagrań z czasem trwania | 0 |
| 25.12.2026 | K1 | To samo co w K0 | 0 |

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

Adres aplikacji z `README.md` z dopiskiem `?debug=1`. Czas: ok. 7 minut. Na siedząco, z oboma kontrolerami.

| Nr | Co zrobić | Oczekiwany wynik | Wynik |
| --- | --- | --- | --- |
| 1 | Otwórz adres, zostaw zaznaczoną scenę 1 i naciśnij „Wejdź do VR” | Siedzisz w kabinie żurawia wysoko nad stocznią. Podłoga jest pod stopami, horyzont stoi | |
| 2 | Słuchaj lektora i rób to, o co prosi żółty napis przed tobą | W ok. 30 s chwytasz obie dźwignie. Wiesz, co robi lewa, a co prawa | |
| 3 | Porównaj napisy z głosem lektora | Napis zmienia się razem ze słowami i zostaje chwilę po głosie | |
| 4 | Przenieś ładunek w prawo i opuść go na żółte podpory | Udaje się w 90 s. Ramka na podporach robi się zielona, gdy ładunek jest nad nimi | |
| 5 | Zwróć uwagę na kontrolery | Drgają przy chwycie dźwigni i przy zmianie biegu, a mocniej, gdy ładunek jest nad podporami i gdy na nich staje | |
| 6 | Na planszy końcowej odczytaj trzy liczby | Średnio co najmniej 72 klatki na sekundę, rysowanie poniżej 100 | |
| 7 | Naciśnij „Jeszcze raz”. Przez ok. 2 minuty obracaj żurawiem w lewo i w prawo, patrz na ziemię i nie odkładaj ładunku | Nie masz nudności. Na końcu żuraw sam odkłada ładunek | |
| 8 | W tym czasie rozejrzyj się | Hale są po lewej, statek w budowie i woda po prawej, brama daleko na wprost. Zawsze widzisz też kawałek kabiny | |
| 9 | Spójrz na tabliczkę z pomiarami po lewej | Czytasz ją bez wysiłku. W ostatnim wierszu jest „Błędy: brak” | |
| 10 | Naciśnij „Wróć do ekranu startowego” | Wracasz na stronę z wyborem sceny | |

## Uwagi z testów i poprawki

| Nr | Punkt | Uwaga | Co zrobiono | Stan |
| --- | --- | --- | --- | --- |
| U-01 | K0 | Napisy pojawiały się za szybko | Początki napisów są odczytane z przerw w nagraniach. Wcześniej czas dzielił się według liczby znaków i napis wyprzedzał głos nawet o 1,7 s. Ostatni napis zostaje 1,2 s po głosie (D-13) | poprawione, do potwierdzenia w K1 |
| U-02 | K0 | Drgnięcia kontrolera niezauważone | Drgnięcia są mocniejsze i trwają 70 ms zamiast 40 ms. Doszły drgnięcia przy zmianie biegu i przy odłożeniu ładunku (D-25) | poprawione, do potwierdzenia w K1 |
| U-03 | K0 | Bez wysiłku czytelna jest linia C (1,25°), a D (1°) już nie | Najmniejszy tekst w VR ma teraz 1,25°. Powiększone są napisy na przyciskach i tabliczka z pomiarami (D-07) | poprawione, do potwierdzenia w K1 |
| U-04 | K0 | Brak pomiaru płynności | W trybie `?debug=1` wynik całej sceny jest na planszy końcowej. Nie trzeba go odczytywać w trakcie | pomiar w teście K1 |

## Znane ograniczenia

- Scena 1 jest z prostych brył i kończy się po odłożeniu ładunku. Ludzie, sygnalista, syrena, kwestie L1-03, L1-04, L1-06 i L1-07 oraz plansza z faktami powstaną w K2. Kwestia L1-02 już teraz zapowiada sygnalistę, którego jeszcze nie ma.
- Scena 2 otwiera pustą scenę testową. Jej treść powstaje w punktach K3 i K4.
- Gdy gracz stoi zamiast siedzieć, tabliczka z napisami zasłania hak, dopóki ładunek wisi wysoko.
