# Testy

## Porównanie tekstów z 03_SCENY.md

Polecenie `npm run check:texts` porównuje aplikację z dokumentacją znak po znaku. Uruchamia się też przed każdym wdrożeniem.

| Data | Punkt | Co porównano | Różnice |
| --- | --- | --- | --- |
| 24.12.2026 | K0 | Tytuł aplikacji, 2 tytuły scen, 10 nazw etapów, 19 kwestii z rolami i podstawą, 2 plansze końcowe z przyciskami, 19 nagrań z czasem trwania | 0 |

## Kontrole bez gogli

| Data | Punkt | Kontrola | Wynik |
| --- | --- | --- | --- |
| 24.12.2026 | K0 | Kontrola typów i 21 testów jednostkowych | zaliczone |
| 24.12.2026 | K0 | Przejście w emulatorze Quest 3: ekran startowy, wejście do VR z boku pokoju i tyłem do środka, głos lektora z napisami, pauza w menu gogli, wyśrodkowanie widoku, zmiana sceny, powrót, drugie wejście, zamknięcie sesji z zewnątrz | zaliczone, konsola bez błędów, brak połączeń poza aplikację |
| 24.12.2026 | K0 | Scena testowa w emulatorze: wywołania rysowania i trójkąty | najwyżej 38 wywołań i 10 276 trójkątów, z tabliczką diagnostyczną |
| 24.12.2026 | K0 | Rozmiar aplikacji | 6,2 MB (limit 80 MB) |

Emulator nie mierzy płynności ani komfortu. Te wyniki wpisujemy tylko z prawdziwych gogli.

## Test K0 w goglach

Adres: <https://profiteka.github.io/sierpien80-b/?debug=1>. Czas: do 10 minut.

| Nr | Co zrobić | Oczekiwany wynik | Wynik |
| --- | --- | --- | --- |
| 1 | Otwórz adres w przeglądarce gogli | Widać tytuł, „Wersja B”, dwie sceny i przycisk. Po chwili przycisk ma napis „Wejdź do VR” | |
| 2 | Promieniem i spustem wybierz scenę 2, potem „Wejdź do VR” | Obraz gaśnie i stoisz w pustej scenie o zmierzchu. Przed tobą jest tablica „Scena testowa” | |
| 3 | Spójrz pod nogi i rozejrzyj się | Podłoga jest na wysokości stóp, stoisz na znaku ze śladami stóp, horyzont jest prosty i nieruchomy | |
| 4 | Po prawej znajdź miarkę | Miarka stoi na podłodze i ma 2 m. Twój wzrost się zgadza | |
| 5 | Po lewej przeczytaj linie A–E | Czytasz bez wysiłku co najmniej linie A–D | |
| 6 | Po prawej naciśnij „Posłuchaj lektora” | Kontroler drgnie, słychać lektora, napisy pod środkową tablicą pasują do słów | |
| 7 | Włącz lektora jeszcze raz i naciśnij przycisk Meta, potem wróć do aplikacji | W menu głos milknie, po powrocie mówi dalej od tego samego miejsca | |
| 8 | Obróć się w bok i przytrzymaj przycisk Meta, aż widok się wyśrodkuje | Tablica jest znowu na wprost ciebie, stoisz na znaku | |
| 9 | Naciśnij „Przejdź do sceny 1”. Odczytaj tabliczkę nad lewym kontrolerem | Obraz gaśnie i wraca, jest świt. Tabliczka pokazuje ok. 90 kl./s i „Błędy: brak” | |
| 10 | Naciśnij „Wróć do ekranu startowego”, potem jeszcze raz wejdź do VR i wyjdź | Za drugim razem wszystko działa tak samo. Na stronie widać raport z pomiarami | |

## Uwagi z testów i poprawki

| Nr | Punkt | Uwaga | Co zrobiono | Stan |
| --- | --- | --- | --- | --- |

## Znane ograniczenia

- Obie sceny otwierają pustą scenę testową. Treść scen powstaje w punktach K1–K4.
