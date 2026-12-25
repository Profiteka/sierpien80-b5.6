# Decyzje projektowe

Decyzje techniczne i projektowe z uzasadnieniem. Na końcu są odpowiedzi studenta na pytania i to, co z nich wynika.

## Technologia

### D-01. Immersive Web SDK na Three.js, TypeScript i Vite

To zestaw zalecany w `04_WYMAGANIA_TECHNICZNE.md`: `@iwsdk/core` 1.3.0, Three.js, TypeScript 5.9 i Vite 7. Projekt jest złożony ręcznie, bez generatora `npm create`. Generator dodaje przykładowe sceny, zasoby i pliki konfiguracyjne, których tu nie potrzebujemy.

### D-02. Wyłączone części biblioteki

- **Lokomocja:** gracz się nie przemieszcza.
- **Fizyka:** ruch ładunku i ludzi liczy kod sceny. Dzięki temu jest przewidywalny, a scena może w każdej chwili pomóc graczowi.
- **Panele interfejsu:** mamy własne tabliczki (D-08).
- **Dźwięk biblioteki:** mamy własny odtwarzacz mowy z napisami (D-13) i własne odgłosy (D-29).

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

Gdyby nagrania brakowało, zostają same napisy w tempie 15 znaków na sekundę. Napisy są zakotwiczone w scenie, a nie na głowie gracza. W scenie 1 tabliczka wisi 1,2 m przed graczem, nad ładunkiem. Idzie w jego stronę, ale przechodzi tylko 60% jego drogi, więc nie ucieka ze środka widoku. W czasie pochodu wisi nad horyzontem, żeby nie zasłaniać ludzi. Mowa jest kremowa, a polecenia dla gracza żółte.

### D-14. Pomiar płynności

Liczymy średnią i 1% najgorszych klatek, tylko wtedy, gdy scena działa. Ładowanie, wygaszanie i pauza nie wchodzą do wyniku.

Wynik całej sceny i liczba błędów są pod planszą końcową w każdej wersji próbnej, bez żadnych dopisków w adresie. W teście K1 adres był otwarty bez `?debug=1` i pomiarów zabrakło. W wersji do oceny wiersze znikną po zmianie `IS_TEST_VERSION` w `src/config.ts`.

Z `?debug=1` te same liczby widać w trakcie sceny na tabliczce po lewej stronie gracza i na stronie po wyjściu. Tabliczka stoi w scenie, a nie na kontrolerze, bo w scenie 1 dłonie trzymają dźwignie.

### D-15. Obraca się wysięgnik, a kabina i stocznia stoją

W K1 gracz siedział nieruchomo, a wokół kabiny obracała się cała stocznia. Test dał 3 w skali 0–10, a granicą było 1. Meta tłumaczy to tak: nudności pojawiają się, gdy oczy widzą ruch otoczenia, którego nie czuje ciało. Im większa część obrazu się porusza, tym gorzej.

Od K2 otoczenie się nie rusza. Kabina jest zwrócona w stronę bramy i stoi, a obraca się tylko wysięgnik z ładunkiem, wokół osi 3 m za graczem. Gracz sam śledzi ładunek wzrokiem i głową. Obraz nigdy nie przesuwa się bez jego ruchu.

Dźwignie mają po dwa biegi o stałej prędkości, bez rozpędzania. Obrót: 1 i 2 stopnie na sekundę, hak: 0,45 i 0,9 metra na sekundę. Przeniesienie ładunku na szybszym biegu trwa ok. 35 sekund.

Prawdziwa kabina mogła się obracać razem z wysięgnikiem. To pytanie do konsultanta (K-01). Plansza końcowa mówi, że układ stoczni jest poglądowy.

Ocenę daje test K2 na goglach. Jeśli dyskomfort znów przekroczy 1, skrócimy drogę ładunku.

Źródło: [Locomotion comfort and usability](https://developers.meta.com/vr/design/locomotion-comfort-usability/), sprawdzone 25 grudnia 2026 r.

### D-16. Scena testowa jest tymczasowa

Sprawdza podłogę, skalę, czytelność, dźwięk i przyciski. Zniknie z projektu, gdy gotowe będą obie sceny.

## Jakość

### D-17. Kontrole przed każdym wdrożeniem

Wdrożenie rusza dopiero wtedy, gdy przejdą: kontrola typów, testy jednostkowe, porównanie tekstów z `03_SCENY.md` znak po znaku i przejścia aplikacji w emulatorze gogli. W jednym z nich emulator gra scenę 1 dźwigniami od początku do końca, a w drugim gracz nic nie robi i każdy etap ma sam dojść do następnego. Serwer nie ma karty graficznej, więc w czasie długich etapów emulator nie rysuje obrazu. Emulator sprawdza działanie, ale nie komfort ani płynność. Te ocenia student na Quest 3.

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

### D-21. Sygnalista pokazuje ruch i nie znika za ładunkiem

Sygnalista wyciąga rękę w stronę, w którą trzeba obrócić żuraw. Gdy ładunek jest nad podporami, opuszcza obie ręce. Pokazuje zawsze to samo, o co prosi żółty napis.

Z 31 metrów zwykła postać jest bardzo mała. Dlatego sygnalista jest o połowę wyższy od innych i stoi w żółtym okręgu. Żółty w tej scenie zawsze oznacza podpowiedź: okrąg, strzałki na ziemi, ramka podpór i napisy z poleceniem.

Stoi tuż za drogą ładunku. Z kabiny widać go pod sekcją kadłuba także wtedy, gdy ta przejeżdża na wprost.

### D-22. Pomoc sceny

Przy nauce dźwigni gałka świeci i ma strzałkę od razu. Później podpowiedź wraca po 15 s bez postępu, a po 30 s lektor powtarza polecenie. Czas bez postępu rusza dopiero po poleceniu i nie płynie, gdy ktoś mówi.

W etapie S1-3 scena przejmuje dźwignie najpóźniej, jak się da: wtedy, gdy zostaje tyle czasu, ile trzeba na odłożenie ładunku przed 75. sekundą. Gracz ma dzięki temu jak najwięcej czasu dla siebie.

Cztery ułatwienia działają zawsze. W odległości 6 stopni od podpór obrót ma tylko wolny bieg. Poza podporami ładunek nie zjedzie niżej niż 6 m nad ziemię. Nisko opuszczony ładunek nie wyjedzie poza podpory. Ładunku nie da się postawić, zanim poprosi o to lektor, więc żadna kwestia nie przepada.

Ładunek obraca się razem z żurawiem, więc jeden błąd obrotu daje i kąt, i przesunięcie. Na promieniu 30 m tolerancja 1,5 m to 2,9 stopnia. Ten warunek jest ostrzejszy niż 10 stopni i to on decyduje.

### D-23. Układ stoczni

Odległości są z `03_SCENY.md`, a pozycje w `content/scena1.json`. Zgodność sprawdza test jednostkowy.

- Plac jest 33 stopnie w lewo, a podpory 33 stopnie w prawo od kierunku bramy. Cała droga ładunku mieści się w przednich oknach, więc nie trzeba skręcać się na krześle.
- Pochylnia biegnie od żurawia do wody, pod słońce. Przy odkładaniu ładunku gracz ma przed sobą statek w budowie i wodę, a za statkiem żuraw, z którego odzywa się syrena.
- Droga do bramy biegnie dokładnie na wprost, bo tam idzie pochód.
- Góra portalu własnego żurawia jest wąska, żeby nie zasłaniała ładunku i podpór.

### D-24. Budynki w jednym wywołaniu rysowania

Hale, pochylnia, statek i żurawie to jedna siatka z kolorami zapisanymi w wierzchołkach. Ziemia to trzy płaszczyzny (D-27), a każdy tłum to jedno wywołanie na postacie i jedno na cienie (D-28).

Emulator rysuje każde oko osobno i naliczył w całej scenie najwyżej 82 wywołania i 404 tys. trójkątów. Gogle rysują oba oczy naraz, więc ich licznik powinien pokazać mniej więcej połowę. Limit to 100 wywołań.

Po zakończeniu sceny aplikacja zwalnia pamięć karty graficznej. Biblioteka robi to tylko dla modeli, które sama wczytała, więc bez tego każde „Jeszcze raz” zajmowałoby kolejną porcję pamięci.

### D-25. Drgania kontrolerów

Są cztery, każde z jednym znaczeniem: dłoń w zasięgu dźwigni (20 ms), zmiana biegu (35 ms), chwyt albo przycisk (70 ms), ładunek nad podporami i na podporach (180 ms). Podczas ruchu żurawia kontroler nie drży, bo Meta odradza długie i ciągłe drgania.

Źródło: [Haptics best practices](https://developers.meta.com/vr/design/haptics-best-practices/), sprawdzone 24 grudnia 2026 r.

### D-26. Część dźwięków tworzy przeglądarka

Buczenie silników, stuk stali o podpory, uderzenia młotów, wiatr i echo są syntetyzowane, więc nie zużywają limitu dźwięków. Silnik jest o ok. 13 dB cichszy od lektora, a gdy lektor mówi, o ponad 20 dB. Przy zmianie biegu zmienia wysokość, więc ruch słychać bez patrzenia na dźwignię.

### D-27. Ziemia i cienie są malowane przy starcie sceny

Płyty, droga, ślady kół, kałuże i długie cienie poranka to trzy tekstury malowane w przeglądarce, każda mniejsza niż 2048 × 2048 pikseli. Kod rzutuje obrys każdej bryły na ziemię w kierunku, w którym pada światło, i tam maluje cień. Słońce i budynki stoją, więc cieni nie trzeba liczyć w każdej klatce. Ładunek ma osobny cień pionowo pod sobą, bo gracz ocenia po nim, nad czym wisi.

Tarcza słońca stoi 5 stopni nad horyzontem, ale światło pada pod kątem 19 stopni. Przy 5 stopniach prawie cała ziemia byłaby w cieniu.

### D-28. Tłum bez twarzy, w ruchu liczonym przez kartę graficzną

W etapach S1-1 i S1-2 na dole pracuje 71 osób, a w S1-3 z hal wychodzi jeszcze 48. W S1-4 pochód ma 710 osób, a na placu przy bramie zbiera się 3200. Postacie są z prostych brył, w kombinezonach i kaskach, bez rysów twarzy i bez znaków. Kolor kasku nic nie oznacza.

Dla każdej osoby zapisujemy tylko punkt startu, punkt pośredni, cel, chwilę wyjścia i tempo. Resztę liczy karta graficzna, a procesor podaje jej jedynie zegar. Osoba z bliska ma 148 trójkątów, z daleka 16.

Według F1-06 na placu zebrało się ponad 10 tysięcy osób. Z kabiny plac widać z ponad 200 metrów i pod małym kątem, więc 3200 postaci wypełnia go po brzegi. Liczbę podaje lektor.

### D-29. Dźwięk prowadzi do ciszy i syreny

Mowa i odgłosy mają osobne tory. Gdy ktoś mówi, odgłosy cichną o 8 dB.

Każdy odgłos dobiega ze swojego miejsca: syrena z żurawia po prawej, głos z głośnika na słupie, kroki z drogi. Młoty słychać od strony pracujących ludzi, w tej samej chwili, w której widać uderzenie. W S1-3 milkną jeden po drugim. Przed syreną zostaje kilka sekund ciszy z samym wiatrem.

| Dźwięk | Głośność na nagraniu z emulatora |
| --- | --- |
| Lektor | ok. −15 LUFS |
| Syrena | najwyżej −18 LUFS, a pod głosem lektora ciszej |
| Kroki pochodu | ok. −26 LUFS |
| Głos z głośników, bez słów | ok. −27 LUFS |
| Odgłosy pracy | ok. −30 LUFS |
| Cisza po przerwaniu pracy | ok. −40 LUFS |

Syrena narasta przez 3 sekundy, więc nikogo nie przestraszy. Wyje 19 sekund, bo aplikacja powtarza środkową część nagrania.

### D-30. Skrót czasu przed pochodem

Między S1-3 i S1-4 obraz gaśnie na chwilę. Po rozjaśnieniu pochód już idzie, a na placu stoi część tłumu. Bez skrótu gracz czekałby, aż setki ludzi ustawią się na drodze. Plansza końcowa mówi, że scena skraca kilka godzin do czterech minut.

## Odpowiedzi studenta

Odpowiedzi z 24 grudnia 2026 r. Ich treść jest też w `docs/pakiet/UZUPELNIENIA.md`.

| Nr | Pytanie | Odpowiedź | Co z niej wynika |
| --- | --- | --- | --- |
| P-1 | Na jakim krześle siedzisz w scenie 1: zwykłym czy obrotowym? | Obrotowe | Rozglądanie się na boki jest wygodne. Wszystko ważne i tak zostaje z przodu, bo oceniający mogą mieć zwykłe krzesło |
| P-2 | Czy możesz dołączać zrzuty ekranu z gogli? | Nie | Pytamy o krótkie opisy i liczby. Wygląd sprawdzamy wcześniej w emulatorze |
| P-3 | Czy masz na goglach OVR Metrics Tool? | Nie | Płynność mierzy tryb `?debug=1`. Wynik całej sceny jest na planszy końcowej |
| P-4 | Czy w K5 aplikację może sprawdzić osoba, która nigdy nie miała gogli? | Tak | T42 robi ta osoba, a student zapisuje, gdzie się zatrzymała |

Oceniający usłyszą dźwięk prawdopodobnie z głośników gogli, dlatego głośność i basy ustawiamy pod te głośniki, a nie pod słuchawki.

### D-31. Plansza i przyciski dobierają rozmiar do tekstu

W K1 napis na przycisku powrotu wychodził poza ramkę, bo szerokość przycisku była wpisana na stałe. Teraz każdy przycisk w VR mierzy swój napis i sam dobiera szerokość, a plansza końcowa sama dobiera wysokość do treści. Teksty nie są skracane.

Plansza stoi 1,2 m przed graczem. Od góry są na niej fakty i fikcja, niżej przyciski, a na samym dole pomiary.
