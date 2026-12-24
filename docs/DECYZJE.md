# Decyzje projektowe

Decyzje techniczne i projektowe z uzasadnieniem. Na końcu są założenia przyjęte zamiast odpowiedzi na pytania do studenta.

## Technologia

### D-01. Immersive Web SDK na Three.js, TypeScript i Vite

To zestaw zalecany w `04_WYMAGANIA_TECHNICZNE.md`: `@iwsdk/core` 1.3.0, Three.js, TypeScript 5.9 i Vite 7. Projekt jest złożony ręcznie, bez generatora `npm create`. Generator dodaje przykładowe sceny, zasoby i pliki konfiguracyjne, których tu nie potrzebujemy.

### D-02. Wyłączone części biblioteki

- **Lokomocja:** gracz się nie przemieszcza.
- **Fizyka:** ruch ładunku i ludzi liczy kod sceny. Dzięki temu jest przewidywalny, a scena może w każdej chwili pomóc graczowi.
- **Panele interfejsu:** mamy własne tabliczki (D-08).
- **Dźwięk biblioteki:** mamy własny odtwarzacz mowy z napisami (D-13).

Kod tych części nie trafia do aplikacji. Mniej jest do pobrania i mniej do policzenia w każdej klatce.

### D-03. Wszystkie teksty i dane scen w `content/*.json`

Tytuły, kwestie, plansze, czasy, pozycje i warunki przejść są w `content/scena1.json` i `content/scena2.json`, a teksty przycisków i instrukcji w `content/interfejs.json`. Kod nie zawiera tekstów dla gracza. Te same pliki da się wczytać w Unity i Unreal.

### D-04. Jeden przycisk do wszystkiego

Spust pod palcem wskazującym wybiera, wskazuje i chwyta. Przycisk pod środkowym palcem też będzie chwytał, bo część osób zrobi to odruchowo. Osoba, która pierwszy raz ma gogle, uczy się jednego ruchu.

### D-05. Odświeżanie 90 Hz, a gdy się nie da, 80 albo 72 Hz

Przeglądarka uruchamia sesję VR na Quest 3 z częstotliwością 72 Hz. Przy 72 Hz średnia nie może być wyższa niż 72 kl./s, więc każda zgubiona klatka spycha wynik poniżej celu. 90 Hz daje zapas i płynniejszy obraz. W K1 aplikacja nauczy się sama obniżać częstotliwość, gdy gogle nie nadążają.

Źródło: [WebXR App Framerate Control](https://developers.meta.com/vr/documentation/web/webxr-frames), sprawdzone 24 grudnia 2026 r.

### D-06. Osłabienie ostrości na brzegach obrazu: poziom średni

Gogle rysują brzegi obrazu w niższej rozdzielczości i oszczędzają pracę karty graficznej. Wybieramy 0,5 w skali 0–1, bo wyższy poziom widać na tekście i ostrych krawędziach. Wartość sprawdzimy jeszcze raz przy pełnym tłumie.

Źródło: [WebXR Fixed Foveated Rendering](https://developers.meta.com/vr/documentation/web/webxr-ffr), sprawdzone 24 grudnia 2026 r.

## Tekst i obraz

### D-07. Wielkość pisma liczona w stopniach kąta widzenia

Napisy mają 1,5°, treść tablic 1,25°, a najmniejszy tekst dla gracza 1°. Dzięki temu tekst czyta się tak samo z każdej odległości. Treść składa Inter, zalecany przez Metę, a tytuły Barlow Condensed. Oba kroje mają polskie litery i otwartą licencję. Tablica z liniami A–E w scenie testowej sprawdza te wielkości na prawdziwych goglach.

Źródło: [Typography](https://developers.meta.com/vr/design/styles_typography/), sprawdzone 24 grudnia 2026 r.

### D-08. Własne tabliczki z tekstem

Każda tablica to jedna płaszczyzna, jedna tekstura i jedno wywołanie rysowania. Wiersze łamią się według polskich zasad: „w”, „nr”, liczby i skróty nie zostają same na końcu wiersza. Treść się przy tym nie zmienia, pilnuje tego test jednostkowy.

### D-09. Neutralne kontrolery i żadnych połączeń poza aplikację

Biblioteka domyślnie pobiera z internetu modele kontrolerów z logotypem producenta, a logotypów pokazywać nie wolno. Dlatego aplikacja ma własne, neutralne modele. Wszystko, czego potrzebuje, leży pod jednym adresem.

### D-10. Ekran startowy: świt i zmierzch

Dwie sceny to dwie połowy ekranu: jasna z żurawiem i ciemna z bramą. Rysunki są własną grafiką wektorową, ważą razem ok. 40 kB. Nie ma na nich ram, portretów, flag ani napisów.

## Zachowanie w VR

### D-11. Ustawienie gracza

Przy wejściu scena ustawia się tak, żeby gracz stał we właściwym miejscu i patrzył we właściwą stronę, gdziekolwiek jest w pokoju. Podłoga sceny pokrywa się z prawdziwą. Gdy gracz wyśrodkuje widok w goglach, scena ustawia się jeszcze raz.

### D-12. Zmiana scen przez wygaszenie, menu wstrzymuje scenę

Obraz gaśnie w pół sekundy i wraca w niecałą sekundę, bez błysków. Ładowanie i ustawianie gracza dzieją się w ciemności. Otwarcie menu gogli wstrzymuje scenę razem z głosem i pomiarem klatek.

### D-13. Napisy idą za głosem

Czas odmierza nagranie, więc napis zawsze pasuje do słów, także po pauzie. Długa kwestia dzieli się na napisy do dwóch wierszy. Gdyby nagrania brakowało, zostają same napisy w tempie 15 znaków na sekundę. Napisy są zakotwiczone w scenie, a nie na głowie gracza.

### D-14. Pomiar płynności

Liczymy średnią i 1% najgorszych klatek, tylko wtedy, gdy scena działa. Ładowanie, wygaszanie i pauza nie wchodzą do wyniku. Te same liczby widać w VR nad lewym kontrolerem i na stronie po wyjściu.

### D-15. Obrót żurawia: wolny, ze stałą prędkością

Decyzja wstępna, sprawdzimy ją w K1 na goglach. Żuraw rusza od razu ze stałą, małą prędkością, bez rozpędzania. Kabina jest nieruchoma względem gracza i zasłania dużą część obrazu, więc ruch widać tylko w oknach. Jeśli ktoś poczuje dyskomfort, przechodzimy na obrót skokowy z krótkim wygaszeniem.

Źródła: [Locomotion comfort and usability](https://developers.meta.com/vr/design/locomotion-comfort-usability), [Reduce Optic Flow](https://developers.meta.com/vr/resources/locomotion-design-reduce-optic-flow), sprawdzone 24 grudnia 2026 r.

### D-16. Scena testowa jest tymczasowa

Sprawdza podłogę, skalę, czytelność, dźwięk i przyciski. Zniknie z projektu, gdy gotowe będą obie sceny.

## Jakość

### D-17. Kontrole przed każdym wdrożeniem

Wdrożenie rusza dopiero wtedy, gdy przejdą: kontrola typów, testy jednostkowe, porównanie tekstów z `03_SCENY.md` znak po znaku i przejście aplikacji w emulatorze gogli. Emulator sprawdza działanie, ale nie komfort ani płynność. Te ocenia student na Quest 3.

### D-18. Język w kodzie

Nazwy w kodzie są po angielsku, jak w bibliotekach. Komentarze, klucze w JSON i dokumentacja są po polsku.

## Obrazy referencyjne

### D-19. Co bierzemy z obrazów R1–R9

Obrazy wyznaczają kształty, kolory i nastrój. Nie są źródłem faktów. Tam, gdzie pokazują coś, czego nie ma w karcie faktów, budujemy wersję neutralną.

| Obraz | Bierzemy | Pomijamy albo zmieniamy |
| --- | --- | --- |
| R1 żuraw | Portal na szynach, kratownicowy wysięgnik, oszklona kabina z boku, stalowoniebieska farba z rdzą | Typ żurawia jest umowny |
| R2 kabina | Ramy okien, dolne okno do patrzenia w dół, dwa pulpity z dźwigniami po bokach, żółty wysięgnik w oknie, różowo-fioletowy świt | Linka syreny jest tylko ozdobą. Kontenery na placu pomijamy |
| R3 sekcja | Otwarta od góry sekcja z żebrami w czerwonej farbie, cztery liny, żółto-czarny zblocze z hakiem | Wymiary bierzemy z `03_SCENY.md`: 10 × 6 × 4 m |
| R4 pochylnia | Kadłub w rusztowaniach, żółte podpory, szyny, stosy sekcji na placu, hale, woda | Suwnice bramowe pomijamy |
| R5 brama | Dwa skrzydła z prętów, kwiaty, wianek i sznur kolorowych żarówek, dwie ramy, biuro przepustek i dwie jasne płyty po prawej, ciepłe lampy | Flagi pomijamy do decyzji konsultanta. Słup z głośnikami dostaje inny kształt, żeby nie przypominał krzyża |
| R6 postacie | Sylwetki i stroje sześciu osób, gładkie twarze | Kolor kasku jest umowny |
| R7 rekwizyty | Siatka z paczką, głośnik tubowy, kartki, bukiet, kask, papierowy worek | Zawartość siatki jest umowna |
| R8 nastrój | Ciepłe światło żarówek na plecach tłumu, granatowe niebo, kaski za kratą | Malarski styl i drobne szczegóły |
| R9 pochód | Kadr z kabiny na drogę między halami, pochód pośrodku, długie cienie, skala postaci | Wózek widłowy, butle z gazem i drobny sprzęt pomijamy |

## Założenia zamiast odpowiedzi na pytania

| Nr | Pytanie do studenta | Założenie do czasu odpowiedzi | Co zmieni odpowiedź |
| --- | --- | --- | --- |
| P-1 | Na jakim krześle siedzisz w scenie 1: zwykłym czy obrotowym? | Zwykłe. Gracz nie musi obracać całego ciała, wszystko ważne jest z przodu | Rozmieszczenie dźwigni i napisów |
| P-2 | Czy możesz dołączać zrzuty ekranu z gogli? | Nie. Wystarczą opisy i liczby z `?debug=1` | Szybkość poprawek wyglądu |
| P-3 | Czy masz na goglach OVR Metrics Tool? | Nie. Płynność mierzymy trybem `?debug=1` | Drugi, niezależny pomiar płynności |
| P-4 | Czy w K5 aplikację może sprawdzić osoba, która nigdy nie miała gogli? | Nie. Zrozumiałość ocenia student | Wiarygodność testu T42 |

Oceniający usłyszą dźwięk prawdopodobnie z głośników gogli, dlatego głośność i basy ustawiamy pod te głośniki, a nie pod słuchawki.
