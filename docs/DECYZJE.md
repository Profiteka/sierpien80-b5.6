# Decyzje projektowe

Decyzje techniczne i projektowe z uzasadnieniem. Na końcu są odpowiedzi studenta na pytania i to, co z nich wynika.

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

Spust pod palcem wskazującym wybiera, wskazuje i chwyta. Przycisk pod środkowym palcem też chwyta, bo część osób robi to odruchowo. Osoba, która pierwszy raz ma gogle, uczy się jednego ruchu.

### D-05. Odświeżanie 90 Hz, a gdy się nie da, 80 albo 72 Hz

Przeglądarka uruchamia sesję VR na Quest 3 z częstotliwością 72 Hz. Przy 72 Hz średnia nie może być wyższa niż 72 kl./s, więc każda zgubiona klatka spycha wynik poniżej celu. 90 Hz daje zapas i płynniejszy obraz.

Aplikacja sama przechodzi na 80, a potem na 72 Hz, gdy gogle nie nadążają. Warunek: przez dwa kolejne okna po 4 sekundy powstaje mniej niż 94% klatek. Pojedyncze zacięcie niczego nie zmienia.

Źródło: [WebXR App Framerate Control](https://developers.meta.com/vr/documentation/web/webxr-frames), sprawdzone 24 grudnia 2026 r.

### D-06. Osłabienie ostrości na brzegach obrazu: poziom średni

Gogle rysują brzegi obrazu w niższej rozdzielczości i oszczędzają pracę karty graficznej. Wybieramy 0,5 w skali 0–1, bo wyższy poziom widać na tekście i ostrych krawędziach. Wartość sprawdzimy jeszcze raz przy pełnym tłumie.

Źródło: [WebXR Fixed Foveated Rendering](https://developers.meta.com/vr/documentation/web/webxr-ffr), sprawdzone 24 grudnia 2026 r.

## Tekst i obraz

### D-07. Wielkość pisma liczona w stopniach kąta widzenia

Napisy mają 1,5°, podpisy dźwigni 1,35°, przyciski 1,3°, a treść tablic 1,25°. To dolna granica: w teście K0 linia 1,25° była czytelna bez wysiłku, a linia 1° już nie. Dzięki kątom tekst czyta się tak samo z każdej odległości. Treść składa Inter, zalecany przez Metę, a tytuły Barlow Condensed. Oba kroje mają polskie litery i otwartą licencję. Tablica z liniami A–E w scenie testowej sprawdza te wielkości na prawdziwych goglach.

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

Obraz gaśnie w pół sekundy i wraca w niecałą sekundę, bez błysków. Ładowanie i ustawianie gracza dzieją się w ciemności. Zmiana etapu w tej samej scenie to krótsze wygaszenie, razem 0,6 s, a żuraw pracuje w tym czasie dalej. Otwarcie menu gogli wstrzymuje scenę razem z głosem i pomiarem klatek.

### D-13. Napisy idą za głosem

Czas odmierza nagranie, więc napis pasuje do słów, także po pauzie. Długa kwestia dzieli się na napisy do dwóch wierszy. Początek każdego napisu jest odczytany z przerwy w nagraniu i zapisany w `content/*.json` jako `napisy_od_s`.

W K0 czas dzielił się według liczby znaków i to zawiodło przy liczbach: „1980 roku” ma 9 znaków, ale mówi się je dwie sekundy. Następny napis pojawiał się przez to nawet 1,7 s za wcześnie. Aplikacja uwzględnia też opóźnienie głośników gogli, a ostatni napis zostaje 1,2 s po głosie.

Gdyby nagrania brakowało, zostają same napisy w tempie 15 znaków na sekundę. Napisy są zakotwiczone w scenie, a nie na głowie gracza. W scenie 1 wiszą na poprzeczce okna, tuż nad ładunkiem. Mowa jest kremowa, a polecenia dla gracza żółte.

### D-14. Pomiar płynności

Liczymy średnią i 1% najgorszych klatek, tylko wtedy, gdy scena działa. Ładowanie, wygaszanie i pauza nie wchodzą do wyniku. Te same liczby widać w VR na tabliczce po lewej stronie gracza, na planszy końcowej i na stronie po wyjściu. Tabliczka stoi w scenie, a nie na kontrolerze, bo w scenie 1 dłonie trzymają dźwignie.

### D-15. Obrót żurawia: dwa stałe biegi

Obrót ma biegi 3 i 7 stopni na sekundę, a hak 0,7 i 1,8 metra na sekundę. Na biegu prędkość jest stała, a bieg zmienia się od razu, bez rozpędzania. Tak zaleca Meta: narząd równowagi czuje przyspieszenie, a stałej prędkości nie. Kabina jest nieruchoma względem gracza i zasłania dużą część obrazu, więc ruch widać tylko w oknach. Po ruszeniu i zatrzymaniu lekko kołysze się tylko ładunek.

Ocenę daje test K1 na goglach. Jeśli dyskomfort po trzech minutach przekroczy 1 w skali 0–10, przechodzimy na obrót skokowy z krótkim wygaszeniem.

Źródła: [Locomotion comfort and usability](https://developers.meta.com/vr/design/locomotion-comfort-usability), [Reduce Optic Flow](https://developers.meta.com/vr/resources/locomotion-design-reduce-optic-flow), sprawdzone 24 grudnia 2026 r.

### D-16. Scena testowa jest tymczasowa

Sprawdza podłogę, skalę, czytelność, dźwięk i przyciski. Zniknie z projektu, gdy gotowe będą obie sceny.

## Jakość

### D-17. Kontrole przed każdym wdrożeniem

Wdrożenie rusza dopiero wtedy, gdy przejdą: kontrola typów, testy jednostkowe, porównanie tekstów z `03_SCENY.md` znak po znaku i przejścia aplikacji w emulatorze gogli. W jednym z nich emulator gra scenę 1 dźwigniami od początku do końca. Emulator sprawdza działanie, ale nie komfort ani płynność. Te ocenia student na Quest 3.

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

## Scena 1: żuraw

### D-20. Dwie dźwignie, wysięg ustawia się sam

Lewa dźwignia obraca żuraw, prawa opuszcza i podnosi hak. Wysięg zmienia się razem z obrotem, od 28 m nad placem do 30 m nad podporami. Osobna dźwignia wysięgu niczego by nie dodała, a byłaby trzecią rzeczą do nauczenia. Kierunki zgadzają się z tym, co widać: dźwignia w prawo obraca w prawo, dźwignia od siebie opuszcza hak.

Dźwignię chwyta się dowolną ręką, z bliska albo z daleka promieniem. Liczy się przesunięcie dłoni od miejsca chwytu, a 9 cm to pełne wychylenie. Nie trzeba więc trafiać dłonią dokładnie w gałkę ani wyciągać ręki. Puszczona dźwignia wraca do środka i żuraw staje.

### D-21. Kabina stoi, a obraca się stocznia

Gracz i kabina są nieruchome, a całe otoczenie obraca się wokół osi żurawia, 3 m za graczem. Widok jest taki sam jak przy obrocie kabiny. Dźwignie zostają pod ręką, a układ odniesienia gogli się nie zmienia.

### D-22. Pomoc sceny

Przy nauce dźwigni gałka świeci i ma strzałkę od razu. Później podpowiedź wraca po 15 s bez postępu, a po 30 s lektor powtarza polecenie. Czas bez postępu nie płynie, gdy ktoś mówi.

W etapie S1-3 scena przejmuje dźwignie najpóźniej, jak się da: wtedy, gdy zostaje tyle czasu, ile trzeba na odłożenie ładunku przed 75. sekundą. Gracz ma dzięki temu jak najwięcej czasu dla siebie.

Trzy ułatwienia działają zawsze. W odległości 8 stopni od podpór obrót ma tylko wolny bieg. Poza podporami ładunek nie zjedzie niżej niż 6 m nad ziemię. Nisko opuszczony ładunek nie wyjedzie poza podpory.

Ładunek obraca się razem z żurawiem, więc jeden błąd obrotu daje i kąt, i przesunięcie. Na promieniu 30 m tolerancja 1,5 m to 2,9 stopnia. Ten warunek jest ostrzejszy niż 10 stopni i to on decyduje.

### D-23. Układ stoczni

Odległości są z `03_SCENY.md`, a pozycje w `content/scena1.json`. Zgodność sprawdza test jednostkowy.

- Plac jest 55 stopni w lewo, a podpory 55 stopni w prawo od kierunku bramy. Przeniesienie ładunku trwa kilkanaście sekund, a gracz ogląda po drodze całą stocznię.
- Pochylnia biegnie od żurawia do wody, pod słońce. Przy odkładaniu ładunku gracz ma przed sobą statek w budowie, wodę i żuraw, z którego w K2 odezwie się syrena.
- Góra portalu własnego żurawia jest wąska, żeby nie zasłaniała ładunku i podpór.

### D-24. Cała stocznia w jednym wywołaniu rysowania

Ziemia, hale, pochylnia, statek i żurawie to jedna siatka z kolorami zapisanymi w wierzchołkach. Razem z kabiną, dźwigniami i tablicami scena ma najwyżej 54 wywołania rysowania i 28 tys. trójkątów. Zostaje zapas na ludzi w K2.

Po zakończeniu sceny aplikacja zwalnia pamięć karty graficznej. Biblioteka robi to tylko dla modeli, które sama wczytała, więc bez tego każde „Jeszcze raz” zajmowałoby kolejną porcję pamięci.

### D-25. Drgania kontrolerów

Są cztery, każde z jednym znaczeniem: dłoń w zasięgu dźwigni (20 ms), zmiana biegu (35 ms), chwyt albo przycisk (70 ms), ładunek nad podporami i na podporach (180 ms). Podczas ruchu żurawia kontroler nie drży, bo Meta odradza długie i ciągłe drgania.

Źródło: [Haptics best practices](https://developers.meta.com/vr/design/haptics-best-practices/), sprawdzone 24 grudnia 2026 r.

### D-26. Dźwięki żurawia tworzy przeglądarka

Buczenie silników i stuk stali o podpory są syntetyzowane, więc nie zużywają limitu dźwięków. Silnik jest o ok. 10 dB cichszy od lektora. Przy zmianie biegu zmienia wysokość, więc ruch słychać bez patrzenia na dźwignię.

## Odpowiedzi studenta

Odpowiedzi z 24 grudnia 2026 r. Ich treść jest też w `docs/pakiet/UZUPELNIENIA.md`.

| Nr | Pytanie | Odpowiedź | Co z niej wynika |
| --- | --- | --- | --- |
| P-1 | Na jakim krześle siedzisz w scenie 1: zwykłym czy obrotowym? | Obrotowe | Rozglądanie się na boki jest wygodne. Wszystko ważne i tak zostaje z przodu, bo oceniający mogą mieć zwykłe krzesło |
| P-2 | Czy możesz dołączać zrzuty ekranu z gogli? | Nie | Pytamy o krótkie opisy i liczby. Wygląd sprawdzamy wcześniej w emulatorze |
| P-3 | Czy masz na goglach OVR Metrics Tool? | Nie | Płynność mierzy tryb `?debug=1`. Wynik całej sceny jest na planszy końcowej |
| P-4 | Czy w K5 aplikację może sprawdzić osoba, która nigdy nie miała gogli? | Tak | T42 robi ta osoba, a student zapisuje, gdzie się zatrzymała |

Oceniający usłyszą dźwięk prawdopodobnie z głośników gogli, dlatego głośność i basy ustawiamy pod te głośniki, a nie pod słuchawki.
