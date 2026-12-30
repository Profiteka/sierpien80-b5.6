# Decyzje projektowe

Decyzje techniczne i projektowe z uzasadnieniem. Na końcu są odpowiedzi studenta na pytania i to, co z nich wynika.

## Technologia

### D-01. Immersive Web SDK na Three.js, TypeScript i Vite

To zestaw zalecany w `04_WYMAGANIA_TECHNICZNE.md`: `@iwsdk/core` 1.3.0, Three.js, TypeScript 5.9 i Vite 7. Projekt jest złożony ręcznie, bez generatora `npm create`. Generator dodaje przykładowe sceny, zasoby i pliki konfiguracyjne, których tu nie potrzebujemy.

Klasy Three.js kod bierze wprost z pakietu `three`, a z `@iwsdk/core` tylko to, co należy do biblioteki: sesję VR, kontrolery i pętlę klatek. Bryły, ludzi i ruchy da się dzięki temu zbudować także poza przeglądarką. Korzystają z tego testy jednostkowe i zapis modeli do GLB (D-53).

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

Gogle rysują brzegi obrazu w niższej rozdzielczości i oszczędzają pracę karty graficznej. Wybieramy 0,5 w skali 0–1, bo wyższy poziom widać na tekście i ostrych krawędziach. W teście K2, z pochodem i pełnym placem, nie było uwag do ostrości obrazu.

Źródło: [WebXR Fixed Foveated Rendering](https://developers.meta.com/vr/documentation/web/webxr-ffr), sprawdzone 24 grudnia 2026 r.

## Tekst i obraz

### D-07. Wielkość pisma liczona w stopniach kąta widzenia

Napisy mają 1,5°, podpisy dźwigni 1,35°, przyciski 1,3°, a treść tablic 1,25°. To dolna granica: w teście K0 linia 1,25° była czytelna bez wysiłku, a linia 1° już nie. Dzięki kątom tekst czyta się tak samo z każdej odległości. Treść składa Inter, zalecany przez Metę, a tytuły Barlow Condensed. Oba kroje mają polskie litery i otwartą licencję.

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

Obraz gaśnie w pół sekundy i wraca w niecałą sekundę, bez błysków. Ładowanie i ustawianie gracza dzieją się w ciemności. Zmiana etapu w tej samej scenie to krótsze wygaszenie, razem 0,6 s, a scena działa w tym czasie dalej. W scenie 2 przenosi ono też gracza w nowe miejsce (D-35). Otwarcie menu gogli wstrzymuje scenę razem z głosem i pomiarem klatek.

### D-13. Napisy idą za głosem

Czas odmierza nagranie, więc napis pasuje do słów, także po pauzie. Długa kwestia dzieli się na napisy do dwóch wierszy. Początek każdego napisu jest odczytany z przerwy w nagraniu i zapisany w `content/*.json` jako `napisy_od_s`.

W K0 czas dzielił się według liczby znaków i to zawiodło przy liczbach: „1980 roku” ma 9 znaków, ale mówi się je dwie sekundy. Następny napis pojawiał się przez to nawet 1,7 s za wcześnie. Aplikacja uwzględnia też opóźnienie głośników gogli, a ostatni napis zostaje 1,2 s po głosie.

Gdyby nagrania brakowało, zostają same napisy w tempie 15 znaków na sekundę. Napisy są zakotwiczone w scenie, a nie na głowie gracza. W scenie 1 tabliczka wisi 1,2 m przed graczem, nad ładunkiem. Idzie w jego stronę, ale przechodzi tylko 60% jego drogi, więc nie ucieka ze środka widoku. W czasie pochodu wisi nad horyzontem, żeby nie zasłaniać ludzi. Napisy sceny 2 opisuje D-38. W obu scenach mowa jest kremowa, a polecenia dla gracza żółte.

### D-14. Pomiar płynności

Liczymy średnią i 1% najgorszych klatek, tylko wtedy, gdy scena działa. Ładowanie, wygaszanie i pauza nie wchodzą do wyniku.

Zwiedzający nie widzi żadnych liczb. Pomiary włącza dopisek w adresie:

- `?debug=1` pokazuje je w VR, na tabliczce po lewej stronie gracza i pod planszą końcową, oraz w okienku „Pomiary” na ekranie startowym. Tabliczka stoi w scenie, a nie na kontrolerze, bo w scenie 1 dłonie trzymają dźwignie.
- `?debug=strona` pokazuje je tylko w okienku na ekranie startowym. W VR wszystko wygląda tak jak u zwiedzającego, więc można zmierzyć przejście osoby, która nie zna gogli i nie wie, co znaczą te liczby.

Po wyjściu z VR okienko ma po jednym wierszu na scenę, na przykład „Scena 1: średnio 89,4, najgorszy 1%: 71,2”. Do zmierzenia obu scen wystarcza jedno przejście całości. Do K4 liczby były pod planszą w każdej wersji próbnej. W K5 zniknęły, bo tę wersję ogląda już ktoś z zewnątrz.

### D-15. Obraca się wysięgnik, a kabina i stocznia stoją

W K1 gracz siedział nieruchomo, a wokół kabiny obracała się cała stocznia. Test dał 3 w skali 0–10, a granicą było 1. Meta tłumaczy to tak: nudności pojawiają się, gdy oczy widzą ruch otoczenia, którego nie czuje ciało. Im większa część obrazu się porusza, tym gorzej.

Od K2 otoczenie się nie rusza. Kabina jest zwrócona w stronę bramy i stoi, a obraca się tylko wysięgnik z ładunkiem, wokół osi 3 m za graczem. Gracz sam śledzi ładunek wzrokiem i głową. Obraz nigdy nie przesuwa się bez jego ruchu.

Dźwignie mają po dwa biegi o stałej prędkości, bez rozpędzania. Obrót: 0,9 i 1,5 stopnia na sekundę, hak: 0,4 i 0,75 metra na sekundę. Przeniesienie ładunku na szybszym biegu trwa ok. 55 sekund, a opuszczenie ok. 13. Do K4 żuraw był szybszy, a droga krótsza (D-49).

Prawdziwa kabina mogła się obracać razem z wysięgnikiem. To pytanie do konsultanta (K-01). Plansza końcowa mówi, że układ stoczni jest poglądowy.

Test K2 dał 0 w skali 0–10, więc to rozwiązanie zostaje.

Źródło: [Locomotion comfort and usability](https://developers.meta.com/vr/design/locomotion-comfort-usability/), sprawdzone 25 grudnia 2026 r.

### D-16. Scena testowa była tymczasowa

W K0 sprawdziła podłogę, skalę, czytelność, dźwięk i przyciski. Od K3 nie ma jej w projekcie, bo gotowe są obie sceny.

## Jakość

### D-17. Kontrole przed każdym wdrożeniem

Wdrożenie rusza dopiero wtedy, gdy przejdą: kontrola typów, testy jednostkowe, porównanie tekstów z `03_SCENY.md` znak po znaku i przejścia aplikacji w emulatorze gogli. Emulator gra scenę 1 dźwigniami od początku do końca. W scenie 2 pyta trzy osoby i podaje paczkę, raz lewą ręką na siedząco, raz prawą na stojąco. Osobno sprawdzamy gracza, który nic nie robi: każdy etap ma sam dojść do następnego. Serwer nie ma karty graficznej, więc w czasie długich etapów emulator nie rysuje obrazu. Emulator sprawdza działanie, ale nie komfort ani płynność. Te ocenia student na Quest 3.

### D-18. Język w kodzie

Nazwy w kodzie są po angielsku, jak w bibliotekach. Komentarze, klucze w JSON i dokumentacja są po polsku.

## Obrazy referencyjne

### D-19. Co bierzemy z obrazów R1–R9

Obrazy wyznaczają kształty, kolory i nastrój. Nie są źródłem faktów. Tam, gdzie pokazują coś, czego nie ma w karcie faktów, budujemy wersję neutralną.

| Obraz | Bierzemy | Pomijamy albo zmieniamy |
| --- | --- | --- |
| R1 żuraw | Portal na szynach, kratownicowy wysięgnik, oszklona kabina z boku, stalowoniebieska farba z rdzą | Typ żurawia jest umowny |
| R2 kabina | Ramy okien ze śrubami i uszczelkami, dolne okna do patrzenia w dół, dwa pulpity z dźwigniami i zegarami po bokach, zdrapana farba z rdzą, żółty wysięgnik w oknie, różowo-fioletowy świt (D-51) | Linki syreny nie ma, żeby nikt nie próbował jej pociągnąć. Kontenery na placu pomijamy |
| R3 sekcja | Otwarta od góry sekcja z żebrami w czerwonej farbie, cztery liny, żółto-czarny zblocze z hakiem | Wymiary bierzemy z `03_SCENY.md`: 10 × 6 × 4 m |
| R4 pochylnia | Kadłub w rusztowaniach, żółte podpory, szyny, stosy sekcji, blach i belek na placu, hale, woda | Suwnice bramowe pomijamy |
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

- Plac jest 45 stopni w lewo, a podpory 33 stopnie w prawo od kierunku bramy. Cała droga ładunku mieści się w trzech przednich oknach: zaczyna się w lewym, a kończy w prawym. Wystarcza obrót głowy.
- Pochylnia biegnie od żurawia do wody, pod słońce. Przy odkładaniu ładunku gracz ma przed sobą statek w budowie i wodę, a za statkiem żuraw, z którego odzywa się syrena.
- Droga do bramy biegnie dokładnie na wprost, bo tam idzie pochód.
- Góra portalu własnego żurawia jest wąska, żeby nie zasłaniała ładunku i podpór.

### D-24. Budynki w jednym wywołaniu rysowania

Hale, pochylnia, statek i żurawie to jedna siatka z kolorami zapisanymi w wierzchołkach. Ziemia to trzy płaszczyzny (D-27), a każdy tłum to jedno wywołanie na postacie i jedno na cienie (D-28).

Emulator rysuje każde oko osobno, więc nalicza mniej więcej dwa razy tyle, ile gogle, które rysują oba oczy naraz. W przeliczeniu na gogle scena 1 ma najwyżej ok. 56 wywołań i 380 tys. trójkątów, a scena 2 ok. 71 wywołań i 223 tys. trójkątów. Limit to 100 wywołań. W teście K3 gogle pokazały najwyżej 71.

Po zakończeniu sceny aplikacja zwalnia pamięć karty graficznej. Biblioteka robi to tylko dla modeli, które sama wczytała, więc bez tego każde „Jeszcze raz” zajmowałoby kolejną porcję pamięci.

### D-25. Drgania kontrolerów

Są cztery, każde z jednym znaczeniem: dłoń w zasięgu dźwigni (20 ms), zmiana biegu (35 ms), chwyt albo przycisk (70 ms), ładunek nad podporami i na podporach (180 ms). Podczas ruchu żurawia kontroler nie drży, bo Meta odradza długie i ciągłe drgania.

Źródło: [Haptics best practices](https://developers.meta.com/vr/design/haptics-best-practices/), sprawdzone 24 grudnia 2026 r.

### D-26. Część dźwięków tworzy przeglądarka

Buczenie silników, stuk stali o podpory, uderzenia młotów (D-33), wiatr, szelest papieru i echo są syntetyzowane, więc nie zużywają limitu dźwięków. Silnik jest o ok. 13 dB cichszy od lektora, a gdy lektor mówi, o ponad 20 dB. Przy zmianie biegu zmienia wysokość, więc ruch słychać bez patrzenia na dźwignię.

### D-27. Ziemia i cienie są malowane przy starcie sceny

Płyty, droga, ślady kół, kałuże i długie cienie poranka to trzy tekstury malowane w przeglądarce, każda mniejsza niż 2048 × 2048 pikseli. Kod rzutuje obrys każdej bryły na ziemię w kierunku, w którym pada światło, i tam maluje cień. Słońce i budynki stoją, więc cieni nie trzeba liczyć w każdej klatce. Ładunek ma osobny cień pionowo pod sobą, bo gracz ocenia po nim, nad czym wisi.

Tarcza słońca stoi 5 stopni nad horyzontem, ale światło pada pod kątem 19 stopni. Przy 5 stopniach prawie cała ziemia byłaby w cieniu.

### D-28. Kto jest na dole w scenie 1

W etapach S1-1 i S1-2 na dole pracuje 78 osób, a w S1-3 z hal wychodzi jeszcze 48. W S1-4 pochód ma 710 osób, a na placu przy bramie zbiera się 3200. Postacie są bez rysów twarzy i bez znaków. Kolor kasku nic nie oznacza.

W K2 ludzie przy pracy byli zbyt prości i za mało różni. Teraz mają dziesięć zajęć: duży młot, młotek, przecinak, spawanie, szlifowanie, zamiatanie, czytanie planu, noszenie belek, noszenie skrzynek i pchanie wózków. Każde stanowisko ma swoją rzecz do roboty: płytę, burtę albo belki. Kto pracuje, stoi po dalszej stronie, żeby z kabiny było widać ręce i narzędzie. Gdy zaczyna się strajk, narzędzia zostają na ziemi. Pochód opisuje D-48, a to, jak ludzie omijają przeszkody, D-50.

Według F1-06 na placu zebrało się ponad 10 tysięcy osób. Z kabiny plac widać z ponad 200 metrów i pod małym kątem, więc 3200 postaci wypełnia go po brzegi. Liczbę podaje lektor.

### D-29. Dźwięk prowadzi do ciszy i syreny

Mowa i odgłosy mają osobne tory. Gdy ktoś mówi, odgłosy cichną o 8 dB.

Każdy odgłos dobiega ze swojego miejsca: syrena z żurawia po prawej, głos z głośnika na słupie, kroki z drogi. Kierunek syreny widać też po pierścieniach (D-34). Młoty słychać od strony pracujących ludzi, w tej samej chwili, w której widać uderzenie. W S1-3 milkną jeden po drugim. Przed syreną zostaje kilka sekund ciszy z samym wiatrem.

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

Między S1-3 i S1-4 obraz gaśnie na chwilę. Po rozjaśnieniu ludzie stoją już na drodze, a na placu przy bramie jest część tłumu. Od razu rusza czoło pochodu, a kolejne szeregi idą za nim w ciągu ok. 9 sekund. Bez skrótu gracz czekałby, aż setki ludzi ustawią się na drodze. Plansza końcowa mówi, że scena skraca kilka godzin do czterech minut.

### D-31. Plansza i przyciski dobierają rozmiar do tekstu

W K1 napis na przycisku powrotu wychodził poza ramkę, bo szerokość przycisku była wpisana na stałe. Teraz każdy przycisk w VR mierzy swój napis i sam dobiera szerokość, a plansza końcowa sama dobiera wysokość do treści. Teksty nie są skracane.

Plansza stoi 1,2 m przed graczem. Od góry są na niej fakty i fikcja, niżej przyciski, a na samym dole pomiary.

## Zmiany po teście K2 i scena 2

### D-32. Jeden zestaw postaci dla obu scen

Stoczniowcy i mieszkańcy składają się z tych samych części: ubrania, głowy i rzeczy, które niosą. Części jest kilkadziesiąt, a każda osoba ma własne kolory, kraty albo wzory. Dzięki temu nikt nie wygląda jak kopia sąsiada, a obie sceny pasują do siebie. Twarze zostają gładkie w całej aplikacji, więc nikt nie przypomina konkretnej osoby.

Postać ma szkielet z dziewiętnastu kości i miejsce na narzędzie. Czterdzieści trzy ruchy, od kucia po machanie, liczymy raz, przy starcie sceny, i zapisujemy w teksturze. Procesor podaje potem tylko miejsce i ruch każdej osoby, a pozę wylicza karta graficzna. Wyjątkiem są osoby, które reagują na gracza i na siebie (D-47). Jedna część stroju to jedno wywołanie rysowania dla wszystkich, którzy ją noszą.

Szczegółowość zależy od odległości. Pod bramą osoba stojąca do 3,6 m od gracza ma ok. 2300 trójkątów, do 8,5 m ok. 700, a dalej ok. 100. Robotnik widziany z kabiny ma ok. 500, a ktoś w tłumie na dalekim placu 16.

### D-33. Młot brzmi jak stal, w którą uderza

W K2 wszystkie młoty miały jeden dźwięk i kłuł on w uszy. Teraz aplikacja liczy drgania samej stali. Jest jej pięć rodzajów: blacha, sekcja kadłuba, rura, klin i szyna. Każde uderzenie trafia w inne miejsce, więc nie ma dwóch takich samych.

Zetknięcie młota ze stalą jest miękkie, dlatego wysokie tony są słabe: powyżej 3 kHz jest mniej niż 10% energii. Pilnuje tego test jednostkowy. Słychać dziesięć młotów, po jednym na stanowisko, każdy ze swojej strony.

### D-34. Żółte pierścienie pokazują, skąd dobiega dźwięk

W K2 student nie zwrócił uwagi na kierunek syreny. Teraz od żurawia, z którego wyje, rozchodzą się żółte pierścienie. Tak samo działają głośniki na słupie w scenie 2. Znak pomaga też komuś, kto słabo słyszy albo ma wyłączony dźwięk. Żółty w całej aplikacji oznacza podpowiedź.

### D-35. Trzy miejsca gracza pod bramą

Dokumentacja mówi, że gracz stoi ok. 5 m od bramy, potem czeka przy kracie, a na końcu podaje przez nią paczkę. Z jednego miejsca nie da się tego zrobić, a chodzenia w aplikacji nie ma. Dlatego są trzy miejsca, a gracz trafia do następnego w czasie wygaszenia między etapami. Obraz nigdy nie jedzie.

| Miejsce | Etapy | Co jest na wprost |
| --- | --- | --- |
| W tłumie, 5 m od bramy | S2-1, S2-2, plansza | Środek bramy |
| Przed kratą, 1,8 m od niej | S2-3 | Stoczniowcy, podawane kartki i słup z głośnikami, 28 stopni w lewo |
| Przy kracie, 0,7 m od niej | S2-4 | Miejsce, do którego podchodzi brat |

Przed bramą jest 290 osób, a za nią 23 stoczniowców. W etapie z kartkami dochodzą trzy osoby przed bramą i jeden stoczniowiec, a potem brat. Nikt nie stoi tuż przy graczu ani nie zasłania bramy, rozmówców i drogi brata. Pilnuje tego test jednostkowy. Pozycje są w `content/scena2.json`. Układ jest poglądowy.

### D-36. Kogo można zapytać i jak

Rozmówców jest dwunastu: cztery kobiety, pięciu mężczyzn i trzech stoczniowców za kratą. Stoją od 2 do 6 m od gracza. Gdy lektor każe pytać, tylko oni mają nad głową żółty dymek z trzema kropkami, są jaśniejsi od innych i zwracają się w stronę gracza.

Każdy kontroler ma promień. Gdy celuje w rozmówcę albo chybia najwyżej o 4 stopnie, promień przeskakuje na tę osobę i robi się żółty, dymek rośnie, a kontroler lekko drga. Spust to pytanie. Osoba odwraca się krokami w stronę gracza, patrzy na niego, odpowiada swoim głosem i pokazuje bramę całą ręką. Pytanie zadane w trakcie cudzej kwestii czeka na jej koniec.

Po pierwszej odpowiedzi mieszkańca polecenie zmienia się na „Teraz zapytaj stoczniowca, który stoi za kratą bramy” i rosną dymki stoczniowców. Po 15 s bez pytania stoczniowcy machają do gracza, a po limicie czasu stoczniowiec odzywa się sam.

### D-37. Paczka, której nie da się zgubić

Paczka wisi na sznurku pod lewą dłonią od początku sceny. Druga dłoń może ją przejąć spustem albo przyciskiem pod środkowym palcem. Upuścić jej się nie da, więc nikt nie szuka jej na ziemi. Ma 15 cm szerokości i mieści się między prętami, które stoją co 20 cm.

Miejsce podania pokazuje żółty pierścień na kracie, a w nim dłoń brata. Wystarczy wsunąć paczkę między pręty w zasięgu pół metra od niego, na dowolnej wysokości od kolan do głowy. Działa to na siedząco i na stojąco. Po 15 s pierścień pulsuje mocniej, a po limicie czasu brat sam sięga po paczkę.

### D-38. Napisy w scenie 2

Gracz rozgląda się tu na wszystkie strony, więc tabliczka z napisami krąży wokół niego w odległości 1,2 m, trochę poniżej wzroku. Rusza dopiero wtedy, gdy wzrok odejdzie od niej o ponad 28 stopni, więc nie jest przyklejona do głowy. Gdy mówi osoba, którą gracz widzi, tabliczka staje pod nią. Nad napisem jest podane, kto mówi. W etapie z kartkami tabliczka wisi niżej, żeby nie zasłaniała dłoni.

Przy kracie nie ma na nią miejsca, więc wisi na prętach, z lewej strony brata.

### D-39. Zmierzch liczony w wierzchołkach

Dziesięć lamp i sznury żarówek świecą na ludzi, bramę i ziemię tym samym wzorem, liczonym w wierzchołkach. Gogle nie liczą żadnych cieni ani świateł dla każdego piksela, a wszystko i tak ma te same ciepłe plamy światła. Żarówki świecą stale, nic nie miga.

### D-40. Dźwięk pod bramą

Szmer tłumu to jedno nagranie, rozłożone na lewą i prawą stronę. Każdy rozmówca mówi ze swojego miejsca. Wezwanie z megafonu to wspólne nagranie M2-01 przepuszczone w przeglądarce przez wąskie pasmo i lekki przester. Wychodzi z obu głośników na słupie i odbija się od hal. Jest trochę głośniejsze od lektora, a szmer tłumu jest od niego o ok. 13 dB cichszy, więc każde słowo słychać wyraźnie.

Dalekie głosy bez słów odzywają się tylko wtedy, gdy scena czeka na gracza. Dzięki temu nie wchodzą w żadną kwestię.

## Zmiany po teście K3

### D-41. Kartki idą z rąk do rąk przez bramę

`03_SCENY.md` mówi, że w tłumie przechodzą z rąk do rąk kartki bez czytelnej treści. Według F2-08 wiadomości wynosili stoczniowcy, dlatego plik zaczyna drogę po stronie stoczni. Przechodzi między prętami bramy i trafia do tłumu. Gracz stoi obok i widzi całą drogę, a lektor mówi wtedy o komunikatach i odezwach.

W łańcuchu jest sześć osób, oddalonych o długość dwóch wyciągniętych rąk. Kolejność i miejsca są w `content/scena2.json`.

W K4 podawanie wyglądało sztywno: ręce szły po prostej, zatrzymywały się w powietrzu i nikt na nikogo nie patrzył. Teraz jedno podanie trwa ok. 2 sekundy i składa się z chwil, które na siebie zachodzą. Dający wyciąga plik i patrzy na sąsiada. Sąsiad odwraca się krokiem i sięga prawą ręką, zanim ręka dającego się wyprostuje. Przez ułamek sekundy trzymają plik obaj. Potem odbiorca przyciąga go do piersi i odwraca się do następnej osoby, a dający czyta swoją kartkę. Test jednostkowy sprawdza, czy plik nigdy nie przeskakuje i nie wisi w powietrzu, czy trafia w środek przerwy między prętami i czy zdąży przed końcem etapu.

Cztery osoby z łańcucha pojawiają się dopiero w tym etapie, w czasie wygaszenia. Wcześniej zasłaniałyby bramę. Na kartkach są szare kreski zamiast liter. To, jak wyglądały prawdziwe odezwy i którędy trafiały do ludzi, jest pytaniem do konsultanta (K-16, K-21).

### D-42. Cała scena rysuje się raz w ciemności

Pierwsze rysowanie każdej rzeczy trwa długo, bo karta graficzna dostaje wtedy jej bryłę, teksturę i program cieniujący. Do K3 działo się to w trakcie grania, na przykład przy pierwszym promieniu albo przy paczce. Teraz scena odsłania wszystko na jedną klatkę, zanim obraz się rozjaśni, i dopiero wtedy ustawia gracza. Ta klatka nie wchodzi do pomiarów.

### D-43. W trakcie sceny procesor liczy tylko to, co się rusza

Położenie budynków, bramy i ziemi liczymy raz, przy pierwszym rysowaniu. Obliczenia w pętli klatek używają wciąż tych samych obiektów pomocniczych. Przeglądarka rzadziej sprząta więc pamięć, a sprzątanie potrafi zatrzymać klatkę.

W emulatorze najdłuższa klatka pracy procesora skróciła się z 10,4 do 8,1 ms, a zwykła z 1,3 do 1,1 ms. W teście K4 obraz był płynny, a w K5 nie było uwag, ale liczb z gogli nie udało się zebrać.

### D-44. Licznik zgubionych klatek

Średnia i najgorszy 1% nie mówią, gdzie obraz się zacina ani dlaczego. Pomiary liczą dlatego także klatki, na które aplikacja nie zdążyła, osobno w każdym etapie. Podaje też, ile trwa praca procesora zwykle, a ile przed zgubioną klatką. Gdy obie liczby są podobne, winna jest karta graficzna. Te dwa wiersze są tylko na ekranie startowym, po wyjściu z VR.

### D-45. Kwiaty i ozdoby bramy według R5

Kwiat to kilka lub kilkanaście płaskich płatków, z których każdy ma jedną barwę i jeden kierunek. Tak wyglądają na R5 hortensje, lilie i żółte gałązki. Położenie kwiatów wokół obu ram jest przeniesione z obrazu. Każdy kształt powstaje raz i powtarza się w wielu miejscach, za każdym razem inaczej obrócony. Nowe ozdoby mają ok. 11 tys. trójkątów, poprzednie miały ok. 27 tys.

Z R5 pochodzą też dziób statku w rusztowaniach nad lewym skrzydłem bramy, kanciaste chmury, różowy horyzont i ciepłe światło, które wpada na plac przez kratę. Flag dalej nie ma, bo czekają na decyzję konsultanta (K-10).

## Zmiany po teście K4 i wersja do oceny

### D-46. Stopa, która stoi, nie rusza się po ziemi

W K4 ludzie w pochodzie i brat wyglądali sztucznie, bo stopa była jednym kawałkiem z łydką: nie przetaczała się i ślizgała się po ziemi. Chód jest teraz policzony od stopy. Pięta dotyka ziemi, podeszwa kładzie się na niej, a potem stopa odbija się z palców. Stopa podpierająca cofa się względem ciała dokładnie tak szybko, jak człowiek idzie, więc w scenie stoi w miejscu. Biodra, barki, ręce i głowa wynikają z tego samego kroku. Dłonie mają zginane palce.

Długość pętli chodu podajemy w metrach, a nie w sekundach. Kto idzie szybciej, ten sam przebiera nogami szybciej, a kto stoi, ten nie maszeruje w miejscu. Pilnują tego testy jednostkowe.

### D-47. Osoby, które reagują, liczy procesor

Dwunastu rozmówców, brat i ludzie, którzy podają sobie kartki, mają więcej swobody niż reszta tłumu. Odwracają się krokami, patrzą na gracza albo na siebie, sięgają dłonią do wskazanego punktu i płynnie przechodzą z jednego zajęcia w drugie, także wtedy, gdy przerwie się je w połowie. Zmianę zaczyna wzrok, potem rusza tułów, a dłonie kończą ostatnie, tak jak u żywego człowieka.

Takich póz nie da się przygotować z góry, więc liczy je procesor. Kto przez pół sekundy niczego nie zmienia, wraca do ruchu z tekstury i przestaje go zajmować. Na komputerze wszyscy ludzie w scenie 2 zajmują średnio mniej niż 0,1 ms na klatkę.

Brat wyglądał w K4 tak, jakby biegł, i machał przez całą drogę. Teraz idzie szybkim krokiem, macha przez ok. 3 sekundy, gdy zauważy gracza, i zwalnia przed kratą. Jego dłoń wychodzi naprzeciw paczce, zamyka się na niej i dopiero wtedy przyciąga ją do siebie.

### D-48. Pochód składa się z ludzi, a nie z szeregów

W K4 wszyscy szli tym samym krokiem, w równych odstępach. Teraz jest siedem odmian kroku: zwykły, sprężysty, ciężki, z rękami w kieszeniach, z rozglądaniem się oraz para, w której jeden mówi, a drugi słucha. Ludzie mają różny wzrost, idą sami albo w grupkach do czterech osób, a pochód na przemian się zagęszcza i rozciąga.

Pochód rusza od czoła. Każdy zaczyna wtedy, gdy ludzie przed nim zrobią miejsce, więc widać falę, która przechodzi przez całą drogę. Prędkość, liczba osób i wielkości grupek są w `content/scena1.json`. Test sprawdza, że ludzie prawie nigdy na siebie nie wchodzą.

### D-49. Ładunek ma dłuższą drogę

Student napisał, że dźwig za krótko się przemieszcza. W K4 obrót o 66 stopni i opuszczenie ładunku trwały razem ok. 46 sekund. Plac przesunął się dalej w lewo, więc obrót ma teraz 78 stopni, a żuraw pracuje wolniej. Całość zajmuje ok. 67 sekund. Wolniejszy ruch jest też łagodniejszy dla oczu i pasuje do ciężkiego ładunku.

Dłuższa droga nie zmieściłaby się w scenie. `03_SCENY.md` daje na pierwszą połowę drogi 60 sekund, a na drugą i odłożenie ładunku 75. W tym czasie muszą się jeszcze zmieścić kwestie lektora i cisza przed syreną. Odległości od osi żurawia zostają bez zmian: 28 m nad placem i 30 m nad podporami.

### D-50. Stosy blach są w danych sceny, a ludzie je omijają

W K4 część robotników przechodziła przez stosy blach i stanowiska. Trzydzieści trzy stosy mają teraz miejsca i rodzaje w `content/scena1.json`. Z tych samych danych powstają bryły, cienie na ziemi i przeszkody. Każdy, kto idzie do grupy albo dochodzi do pochodu, wybiera najkrótszą drogę, która ich nie przecina. Trasy liczymy raz, przy starcie sceny.

### D-51. Kabina według R2

Kabina jest najbliżej gracza, więc to ją ogląda najdłużej. Ramy, ściany i pulpity mają farbę ze śladami pędzla, zaciekami i odpryskami, przez które widać rdzę. To jedna tekstura malowana w przeglądarce, nakładana na wszystkie powierzchnie w skali metrów, za każdym razem od innego miejsca. Doszły śruby, uszczelki szyb i zegary.

Światło świtu wpada do środka przez szyby i jest zapisane w kolorach wierzchołków: z każdego miejsca widać inny kawałek nieba, a słońce kładzie na ścianach ciepłe plamy. Kabina i słońce stoją, więc wystarczy policzyć to raz. Gogle nie płacą za to światło ani jednym dodatkowym wywołaniem rysowania.

### D-52. Ścian, których nikt nie zobaczy, nie rysujemy

Gracz nie zmienia miejsca, więc część ścian widać tylko od tyłu, na przykład zewnętrzną stronę kabiny albo dachy za plecami. Przy starcie sceny usuwamy trójkąty odwrócone od każdego miejsca, w którym może być głowa gracza. Dzięki temu nowe szczegóły w kabinie i na placu prawie nie zwiększyły liczby trójkątów.

### D-53. Bryły tworzy kod, a te same bryły są w plikach GLB

Limit pozwala wytworzyć w generatorach sześć obrazów i sześć modeli. Nie korzystamy z niego z trzech powodów:

- Obie sceny mają jeden styl: płaskie płaszczyzny koloru i światło zapisane w kolorach. Student ocenił wygląd słowami „ładnie, wszystko zrozumiałe”. Model z generatora ma inną gęstość siatki i inne tekstury, więc odstawałby od reszty.
- Kod zna każdą bryłę. Z tych samych liczb maluje cienie, liczy przeszkody i ustawia ręce przy narzędziach.
- Aplikacja pobiera na start tylko 4,4 MB.

Żeby projekt dało się przenieść do Unity lub Unreal, `npm run make:models` zapisuje te same bryły do GLB: pięć plików obu scen, 28 postaci i plik z 43 ruchami. Test przy każdej kontroli porównuje je z aplikacją, więc nie mogą się rozejść. Sama aplikacja tych plików nie pobiera. Instrukcja jest w `PRZENOSZENIE.md`.

### D-54. Wersja do oceny ma ten sam kod co wersja z testu K5

Po teście K5 zmieniły się tylko `README.md` i dokumenty w `docs/`. Kod, dane scen i zasoby zostały takie, jakie przeszły na goglach, bo każda ich zmiana wymagałaby nowego testu.

Każdy push do `main` publikuje nową wersję pod tym samym adresem. Dlatego do końca oceny nic tam nie trafia, a pod adresem aplikacji jest dokładnie to, co ma tag `v-ocena`.

### D-55. Wysokość oczu zostaje prawdziwa

Podłoga sceny pokrywa się z podłogą pokoju, więc kto siedzi, ten w scenie 2 patrzy na ludzi z dołu. Według `03_SCENY.md` gracz może tam stać albo siedzieć. Po teście K5 student napisał, że na siedząco głowa jest za nisko, i chce, żeby przy bramie zawsze było się na wysokości stojącej osoby.

W wersji do oceny tego nie zmieniamy. Sceny da się przejść, a po zamrożeniu poprawiamy tylko błędy, które w tym przeszkadzają. Podniesiona głowa przesunęłaby też ręce, paczkę i napisy, więc wymagałaby nowego testu w goglach. Wystarczy wstać przed sceną 2, co radzą `README.md` i `INSTRUKCJA.md`. Wartości do następnej wersji podaje `PRZENOSZENIE.md`.

## Odpowiedzi studenta

Odpowiedzi z 24 grudnia 2026 r. Ich treść jest też w `docs/pakiet/UZUPELNIENIA.md`.

| Nr | Pytanie | Odpowiedź | Co z niej wynika |
| --- | --- | --- | --- |
| P-1 | Na jakim krześle siedzisz w scenie 1: zwykłym czy obrotowym? | Obrotowe | Rozglądanie się na boki jest wygodne. Wszystko ważne i tak zostaje z przodu, bo oceniający mogą mieć zwykłe krzesło |
| P-2 | Czy możesz dołączać zrzuty ekranu z gogli? | Nie | Pytamy o krótkie opisy i liczby. Wygląd sprawdzamy wcześniej w emulatorze |
| P-3 | Czy masz na goglach OVR Metrics Tool? | Nie | Płynność mierzy aplikacja. Wynik każdej sceny jest w okienku „Pomiary” na ekranie startowym |
| P-4 | Czy w K5 aplikację może sprawdzić osoba, która nigdy nie miała gogli? | Tak | T42 robi ta osoba, a student zapisuje, gdzie się zatrzymała |

Oceniający usłyszą dźwięk prawdopodobnie z głośników gogli, dlatego głośność i basy ustawiamy pod te głośniki, a nie pod słuchawki.
