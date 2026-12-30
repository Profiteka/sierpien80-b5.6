# Przenoszenie do Unity i Unreal

Ten dokument jest dla osoby, która ma odtworzyć obie sceny w Unity albo w Unreal Engine. Opisuje, co jest gotowe do importu, jak działa każda scena, czym zastąpić interakcje i czego nie da się przenieść wprost. Dokumentację silników i pakietów sprawdzono 29 grudnia 2026 r. Odnośniki [1] do [18] są na końcu.

## W skrócie

| Co | Gdzie | Co z tym zrobić |
| --- | --- | --- |
| Teksty, etapy, czasy, położenia i warunki | `content/scena1.json`, `content/scena2.json`, `content/interfejs.json` | Wczytać bez zmian. To jedyne źródło tych danych, kod niczego nie powtarza |
| Modele obu scen i ludzie z ruchami | `public/assets/models/` | Zaimportować. Pliki GLB są w metrach, z osią Y w górę, z materiałami PBR i bez rozszerzeń glTF |
| Mowa i tła dźwiękowe | `public/assets/audio/` | Zaimportować pliki MP3 |
| Przebieg scen | Pliki bez grafiki, lista w części „Automat stanów” | Przepisać na C# albo C++. Testy jednostkowe mówią, jak każdy z nich ma się zachować |
| Światło, rysowanie tłumu, tablice z tekstem, dźwięki syntetyzowane | Kod aplikacji | Zrobić od nowa według części „Światło i materiały”, „Dźwięk” i „Czego nie da się przenieść wprost” |

## Zasoby do importu

### Modele miejsc i przedmiotów

Folder `public/assets/models/`. Nazwy w kolumnie „Części” to nazwy obiektów w pliku.

| Plik | Części | Punkt zerowy |
| --- | --- | --- |
| `scena1-kabina.glb` | `blacha`, `wyposazenie`, `dzwignia_obrotu` i `dzwignia_haka`, a w każdej dźwigni `drazek` i `galka` | Podłoga kabiny pod głową gracza. Zero dźwigni leży na osi, wokół której się wychyla |
| `scena1-zuraw.glb` | `obrotnica`, `wysiegnik` i `wahadlo`, a w nim `liny`, `hak` i `ladunek` | Oś obrotu żurawia na wysokości podłogi kabiny. W układzie kabiny to punkt (0, 0, 3). Plik pokazuje ustawienie z początku sceny, obrócone o 45° w lewo |
| `scena1-stocznia.glb` | `hale`, `pochylnia`, `materialy`, `stanowiska`, `zurawie`, `tory`, `ziemia_1` do `ziemia_3`, `lad`, `woda`, `odblask_slonca` | Oś żurawia na ziemi. W układzie kabiny to punkt (0, −31,2, 3) |
| `scena2-brama.glb` | `brama`, `mur`, `biuro_przepustek`, `glosniki`, `latarnie`, `krzewy`, `dekoracje`, `stocznia_w_tle`, `miasto_w_tle`, części z dopiskiem `_swieci`, `plac`, `ziemia`, `tablice` | Miejsce gracza na początku sceny 2 |
| `scena2-paczka.glb` | `paczka` | Środek paczki |
| `kontroler-lewy.glb`, `kontroler-prawy.glb` | Ruchomy `spust` i `uchwyt` | Dłoń gracza. To modele bez znaku producenta, bo w demie nie ma logotypów |

Jedna siatka na część wystarcza: w scenie 1 rusza się tylko żuraw i dźwignie, a w scenie 2 tylko paczka i ludzie.

### Ludzie i ruchy

Folder `public/assets/models/ludzie/`. Każda postać ma ten sam szkielet i stoi prosto z opuszczonymi rękami. Zero leży na ziemi między stopami, przód to +Z, a wzrost 1,75 m. Aplikacja losuje wzrost ludzi w tłumie: od 0,94 do 1,07 tej wartości.

| Pliki | Kto to jest |
| --- | --- |
| `ruchy.glb` | Robotnik z 43 ruchami. Pasują do wszystkich pozostałych postaci |
| `kobieta_*.glb`, `mezczyzna_*.glb`, `stoczniowiec_*.glb` | Szesnaście osób ze sceny 2. Nazwa pliku to `id` z `ludzie.rozmowcy` albo `ludzie.kartki.lancuch` w `content/scena2.json` |
| `brat.glb`, `sygnalista.glb` | Brat gracza i sygnalista z placu |
| `robotnik_<zajęcie>.glb` | Dziesięciu robotników ze sceny 1, każdy z narzędziem albo ciężarem. Nazwa zajęcia to zarazem nazwa ruchu |

Ubranie i głowa to siatka `postac`, a każda niesiona rzecz to osobna siatka, którą można ukryć. Przedmioty trzyma kość `prop`.

Długość ruchów, w których postać idzie (`idzie`, `idzie_*`, `belka`, `skrzynka`, `wozek`), jest liczbą metrów, które postać przechodzi w jednym powtórzeniu. Prędkość odtwarzania 1 oznacza więc marsz 1 m/s. Ustawiaj ją na prędkość marszu w m/s, a stopy nie będą się ślizgać.

### Nagrania i czcionki

- `public/assets/audio/mowa/`: 19 kwestii. Nazwa pliku to `id` kwestii w JSON.
- `public/assets/audio/tlo/`: praca stoczni, pochód, syrena, głos z głośników i szmer tłumu. Które sekundy zagrać i jak głośno, podaje część `dzwieki.nagrania` w JSON.
- Nagrania istnieją tylko jako MP3, bo generator nie dał innych.
- Czcionki to Inter i Barlow Condensed na licencji OFL. W `src/ui/fonts/` są w formacie WOFF2 dla przeglądarki. Do silnika pobierz te same kroje jako TTF.

### Import w Unity

1. Dodaj pakiet Unity glTFast (`com.unity.cloud.gltfast`). Obsługuje kolory wierzchołków i szkielety [1].
2. Wrzuć pliki GLB do projektu.
3. Ruchy z `ruchy.glb` importer zapisuje dla starszego komponentu Animation (Legacy). W trybie Mecanim klipy też powstają, ale Animator Controller trzeba złożyć samodzielnie [1]. Wybierz Mecanim dla brata i rozmówców, bo tylko z nim działa pakiet Animation Rigging, potrzebny do patrzenia na gracza.

### Import w Unreal

1. Przeciągnij plik GLB do Content Browser. Otworzy się okno Interchange Pipeline Configuration [2].
2. Wyłącz „Combine Static Meshes”, żeby części zostały osobno, i ustaw „Vertex Color Import Option” na „Replace” [3].
3. Najpierw zaimportuj `ruchy.glb`. Przy każdej następnej postaci wskaż w polu „Skeleton” powstały szkielet, a ruchy będą wspólne [3].
4. Jeśli modele są białe, materiał nie czyta kolorów wierzchołków. W materiale nadrzędnym pomnóż „Base Color” przez węzeł „Vertex Color” i wskaż go w polu „Parent Material”.

Wszystkie bryły powstają z kodu poleceniem `npm run make:models`. Test `tests/unit/models.test.ts` pilnuje, żeby pliki GLB były takie same jak w aplikacji.

## Układ współrzędnych

W JSON i w GLB długości są w metrach, a kąty w stopniach. Oś Y prowadzi w górę, −Z w stronę bramy, +X w prawo. Kąt liczymy od kierunku bramy: dodatni w lewo, ujemny w prawo. Punkt w odległości `r` i pod kątem `a` leży w (−r·sin a, y, −r·cos a).

| | Unity | Unreal |
| --- | --- | --- |
| Punkt (x, y, z) z JSON | (−x, y, z), bo glTFast odwraca oś X [4] | (100x, 100z, 100y) w centymetrach |
| Obrót o kąt `a` wokół pionu | −a wokół osi Y | −a wokół osi Z |
| Kierunek bramy | −Z | −Y |

- **Unity:** najwygodniej włożyć wszystko do jednego obiektu obróconego o 180° wokół osi Y. Punkt z JSON leży wtedy w świecie w (x, y, −z), brama jest na +Z, a +X to prawa strona gracza.
- **Unreal:** dokumentacja importera nie opisuje zamiany osi, więc sprawdź ją na pierwszym modelu. Po imporcie `scena2-brama.glb` skrzydła bramy powinny leżeć przy Y = −500.

Gracz nie chodzi. Początek układu śledzenia jest na podłodze, a na starcie i po wyśrodkowaniu widoku scena przesuwa gracza tak, żeby jego głowa była nad punktem startu i patrzyła w stronę podaną w JSON. Tę zasadę opisuje `src/xr/playerStart.ts`.

Wysokość oczu jest prawdziwa, bo podłoga sceny pokrywa się z podłogą pokoju. Kto siedzi w scenie 2, ma więc głowę na wysokości brzucha stojących ludzi. Student zgłosił to po teście K5 (U-18). W nowej wersji lepiej ustawić ją samemu, bez względu na to, czy gracz siedzi: ok. 1,2 m nad podłogą kabiny i ok. 1,65 m nad ziemią przy bramie. Razem z głową trzeba wtedy przesunąć ręce.

## Światło i materiały

Nazwa materiału mówi, jak go ustawić:

- `oswietlany…`: zwykły materiał PBR, szorstkość 0,9, metaliczność 0. Kolor to kolor wierzchołka razy tekstura, jeśli jest.
- `bez_oswietlenia…`: materiał bez światła (Unlit). Mają go lampy, okna, niebo i powierzchnie, na których światło i cienie są już namalowane.

| | Scena 1, świt | Scena 2, zmierzch |
| --- | --- | --- |
| Światło kierunkowe | Kolor `#ffb878`, siła 4, pada od strony słońca (`przestrzen.slonce.kat_deg`) pod kątem 19° | Brak |
| Światło z nieba i od ziemi | `#cfc6ee` i `#b7989a`, siła 2,3 | `#6474c4` i `#54466e`, siła 0,62 |
| Lampy | Brak | `swiatlo.lampy` w `content/scena2.json`: miejsce, kolor, moc i zasięg, w którym zostaje połowa światła |
| Mgła | Wykładnicza kwadratowa, `#e8bcb2`, gęstość 0,00215 | Liniowa, `#4a3f7c`, od 22 do 210 m |
| Niebo | Pasy koloru w `src/scenes/crane/yard/dawn.ts` | Pasy koloru w `src/scenes/gate/dusk.ts` |

Siły światła w scenie 1 są w skali Three.js, która dzieli je przez π. W scenie 2 to mnożniki koloru powierzchni. W innym silniku ustaw je na oko, porównując z obrazami R2, R5 i R9 w `docs/ref/`.

Nie włączaj cieni liczonych na żywo. Cienie hal, żurawi i stosów w scenie 1 są namalowane na `ziemia_1` do `ziemia_3`, a pod ładunkiem wystarczy ciemny prostokąt. Cień człowieka to w scenie 1 płaska ciemna sylwetka na ziemi, a w scenie 2 plama pod stopami. W kabinie światło świtu jest zapisane w kolorach wierzchołków podczas budowania sceny (`src/scenes/crane/cab/daylight.ts`). W nowym silniku można je wypalić w mapie światła.

## Dane scen

| Część JSON | Co w niej jest |
| --- | --- |
| `etapy` | Kolejność etapów, kwestie i zdarzenia z odstępami, polecenie, warunek przejścia i limit czasu |
| `kwestie` | Tekst, rola, plik, czas nagrania, sekundy, w których zmienia się napis, i numery faktów |
| `plansza` | Teksty planszy końcowej i przyciski |
| `przestrzen` | Położenia i wymiary: ładunek, plac, podpory, brama, miejsca gracza |
| `kabina`, `zuraw` | Scena 1: miejsca dźwigni, prędkości na obu biegach, zakresy i tolerancje |
| `ludzie` | Kto gdzie stoi, co robi i dokąd idzie |
| `swiatlo` | Scena 2: lampy |
| `dzwieki` | Nagrania, miejsca, z których je słychać, i głośność |

Pola z dopiskiem `_m` są w metrach, `_deg` w stopniach, `_s` w sekundach, a `_m_s` w metrach na sekundę. Części z liczbami mają pole `opis`, które objaśnia mniej oczywiste wartości. Dokładne typy są w `src/content/scenes.ts`.

Tekstów nie zmieniaj. Są zgodne co do słowa z `docs/pakiet/03_SCENY.md`, a sprawdza to polecenie `npm run check:texts`.

## Automat stanów

### Pliki do przepisania

Te pliki nie rysują i nie grają. Automaty dostają czas, który minął, i to, co zrobił gracz, a zwracają zdarzenia do odegrania. Tylko `aim.ts` używa biblioteki: wektorów i promienia z Three.js.

| Plik | Zadanie | Testy w `tests/unit/` |
| --- | --- | --- |
| `src/scenes/stageScript.ts` | Kwestie i zdarzenia etapu po kolei | `stageScript.test.ts` |
| `src/scenes/stageClock.ts` | Czas do podpowiedzi, powtórki polecenia i limitu etapu | `stageClock.test.ts` |
| `src/scenes/sceneStory.ts` | Wspólny przebieg obu scen | `craneStory.test.ts`, `gateStory.test.ts` |
| `src/scenes/crane/craneStory.ts`, `craneState.ts` | Zadania i pomoc w scenie 1, ruch żurawia i ładunku | `craneStory.test.ts`, `crane.test.ts` |
| `src/scenes/gate/gateStory.ts` | Pytania, odpowiedzi i paczka w scenie 2 | `gateStory.test.ts` |
| `src/audio/subtitles.ts` | Podział kwestii na napisy | `subtitles.test.ts` |
| `src/ui/gazeFollower.ts` | Tabliczka z napisami, która podąża za wzrokiem | `gazeFollower.test.ts` |
| `src/scenes/gate/aim.ts` | Wybór osoby wskazanej promieniem | `aim.test.ts` |

### Zasady wspólne

Stanem jest etap z listy `etapy`. Scena przechodzi etapy po kolei.

- **Kroki etapu.** Każdy krok z `przebieg` czeka, aż skończy się poprzednia kwestia, a potem jeszcze `po_s` sekund. `kwestia` uruchamia nagranie, `zdarzenie` coś w scenie. Krok z `czekaj_na` czeka też na czynność gracza. Krok z `gdy_zapyta` nie ma kolejności: to odpowiedź osoby, którą gracz zapytał.
- **Przejście dalej.** Etap kończy się, gdy spełniony jest warunek `dalej_gdy`, wszystkie kroki już były i nikt nie mówi. Obraz gaśnie w 0,25 s, w ciemności zaczyna się następny etap, a obraz wraca w 0,35 s.
- **Limit czasu.** Po `limit_s` sekundach etap kończy się sam, więc nikt nie utknie.
- **Podpowiedzi.** Gdy gracz zna polecenie i przez `podpowiedz_po_s` sekund nie robi postępu, scena pokazuje mu ruch. Po `powtorka_po_s` lektor jeden raz powtarza kwestię z pola `polecenie`. Czas bez postępu nie płynie, gdy ktoś mówi.
- **Pomoc.** Gdy limit się zbliża, scena sama kończy zadanie, tak żeby zdążyły paść wszystkie kwestie.
- **Ostatni etap** nie ma `dalej_gdy`. Pokazuje planszę i czeka na przycisk.

Automat przyjmuje w każdej klatce czas, ruch dźwigni albo czynność gracza i informację, czy ktoś mówi. Zwraca trzy rodzaje zdarzeń: `line` (zagraj kwestię), `cue` (wywołaj zdarzenie sceny) i `stageEnd` (zgaś obraz i przejdź dalej).

### Scena 1

S1-1 → S1-2 → S1-3 → S1-4 → S1-5 → scena 2 albo od nowa

| Etap | Co się dzieje | Zadanie gracza | Warunek przejścia | Limit |
| --- | --- | --- | --- | --- |
| S1-1 Początek zmiany | Praca na dole, L1-01 | `nauka_obrotu`, potem `nauka_haka` | `uzyte_obie_dzwignie`: każda dźwignia była wychylona łącznie przez 1 s | 40 s |
| S1-2 Transport | L1-02 | `obroc_w_prawo` | `ladunek_w_polowie_drogi` | 60 s, potem ładunek w ciemności trafia do połowy drogi |
| S1-3 Stocznia staje | L1-03, zdarzenie `syrena`, L1-04, L1-05, zdarzenie `glos_z_glosnikow`. Ludzie odkładają narzędzia i schodzą się w grupy | `obroc_w_prawo`, za daleko `obroc_w_lewo`, po L1-05 `opusc` | `ladunek_na_podporach` | 75 s, wcześniej `pomoc` sama odkłada ładunek |
| S1-4 Pochód | L1-06, L1-07. Pochód rusza od czoła do bramy | Patrzy | `koniec_przebiegu` | Brak |
| S1-5 Plansza | Pochód idzie dalej | „Dalej” albo „Jeszcze raz” | Przycisk | Brak |

Ruch żurawia ma dwie zmienne: kąt obrotu i wysokość spodu ładunku.

- Każda dźwignia ma dwa biegi o stałej prędkości, bez rozpędzania (`zuraw.obrot_deg_s`, `zuraw.hak_m_s`). Bliżej niż 6° od podpór działa tylko pierwszy bieg obrotu.
- Wysięg zmienia się sam od 28 do 30 m wraz z obrotem.
- Ładunek jest nad podporami, gdy odchylenie nie przekracza ani 10°, ani 1,5 m. Przy wysięgu 30 m wystarcza to na 2,9° w każdą stronę.
- Zanim padnie L1-05, ładunku nie da się opuścić niżej niż 6 m nad ziemię. Poniżej tej wysokości obrót działa tylko w granicach podpór.
- Kołysanie ładunku jest tylko na oko (`src/scenes/crane/rigging.ts`). Tam są też wzory na kąt wysięgnika i długość lin.

Obraca się tylko wysięgnik z ładunkiem. Kabina i stocznia stoją w miejscu. Zachowaj tę zasadę: wersja, w której wokół gracza obracała się cała stocznia, wywołała w teście nudności.

### Scena 2

S2-1 → S2-2 → S2-3 → S2-4 → S2-5 → koniec albo od nowa

| Etap | Miejsce gracza | Co się dzieje | Zadanie gracza | Limit |
| --- | --- | --- | --- | --- |
| S2-1 W tłumie | `w_tlumie` | L2-01, L2-02 | Rozgląda się | 40 s |
| S2-2 Kogo zapytać | `w_tlumie` | L2-03. Kobieta odpowiada N2-01, mężczyzna N2-02, stoczniowiec N2-03 i N2-04 | `zapytaj`, po rozmowie z kimś z tłumu `zapytaj_przy_bramie`, a gdy stoczniowiec pyta o nazwisko `podajesz_nazwisko` | 75 s, wcześniej stoczniowiec sam zagaduje gracza |
| S2-3 Wywołanie | `przed_krata` | M2-01 z głośników, zdarzenie `kartki`, L2-04 | `czekaj` | 60 s |
| S2-4 Paczka | `przy_kracie` | Zdarzenie `brat_podchodzi`, L2-05, a po oddaniu paczki N2-05 i L2-06 | `podaj_paczke` | 75 s, wcześniej `pomoc`: brat sam sięga po paczkę |
| S2-5 Plansza | `w_tlumie` | Plansza | „Zakończ” albo „Jeszcze raz” | Brak |

We wszystkich etapach warunkiem przejścia jest `koniec_przebiegu`. Czynności gracza wchodzą do automatu jako sygnały `stoczniowiec` i `paczka_podana`, na które czekają kroki z `czekaj_na`.

- Pytanie zadane, gdy ktoś mówi, czeka na koniec kwestii. Liczy się ostatnia wskazana osoba.
- Mieszkańców można pytać dowolnie długo. Dalej prowadzi dopiero rozmowa ze stoczniowcem.
- Gracz oddaje paczkę, gdy brat stoi już przy kracie i wyciąga rękę, a paczka jest między prętami obok niego albo najwyżej 20 cm od jego dłoni. Dokładny warunek podaje `canReach` w `src/scenes/gate/people/brother.ts`.
- Między miejscami `w_tlumie`, `przed_krata` i `przy_kracie` gracza przenosi wygaszenie obrazu.

## Interakcje

| W demie | Unity z Meta XR Interaction SDK | Unreal z Meta XR Interaction SDK |
| --- | --- | --- |
| **Dźwignia.** Dłoń do 15 cm od gałki albo promień do 1,6 m. Spust lub przycisk boczny trzyma, przesunięcie dłoni o 9 cm wychyla do końca, puszczona wraca do środka | `Grabbable` i `HandGrabInteractable` z `OneGrabRotateTransformer`: oś obrotu i granice ±28,6° [5]. Powrót do środka dopisz sam | `IsdkGrabbableComponent` i `Isdk One Grab Rotate Transformer` z `One Grab Rotation Constraint` [6]. Powrót do środka dopisz sam |
| **Biegi.** Pierwszy od ¼, drugi od ¾ wychylenia, z zapasem 0,1 przy zmianie w dół | Własny skrypt według `shiftGear` w `src/scenes/crane/leverDesk.ts` | Tak samo |
| **Pytanie do osoby.** Promień z kontrolera, spust wybiera. Można chybić o 4° | `RayInteractable` [7] na kapsule wokół osoby, od 0,4 do 2,2 m nad ziemią, a zdarzenia przez `InteractableUnityEventWrapper` [8] | `IsdkRayInteractable` na takiej samej kapsule [9] |
| **Paczka w dłoni.** Gracz ma ją od początku i nie może upuścić. Druga dłoń przejmuje ją z 16 cm | Obiekt podpięty do kotwicy dłoni i własny skrypt zmiany ręki. Wahadło z `src/scenes/gate/parcel.ts` albo `ConfigurableJoint` | `Is Sticky` w `IsdkGrabbableComponent` i `ReleaseStickyGrabbable()` przy oddaniu [6]. Tryb Sticky blokuje przekładanie z ręki do ręki, więc zmianę dopisz sam |
| **Oddanie paczki przez kratę** | Trigger Collider między prętami albo `SnapInteractable` [10] | `Box Collision` ze zdarzeniem „On Component Begin Overlap” |
| **Przyciski na tablicach** | Canvas w przestrzeni sceny z `PointableCanvas` i `RayInteractable` [7] | `IsdkInteractableWidget` z interfejsem UMG i włączoną opcją „Create Ray Interactable” [11] |
| **Drgania:** w zasięgu 0,3 przez 20 ms, bieg 0,5 przez 35 ms, chwyt 0,9 przez 70 ms, zadanie wykonane 1,0 przez 180 ms | Haptics SDK, komponent `HapticSource` [12] | „Play Haptic Effect” albo „Set Haptics by Value” [13] |
| **Wygaszanie obrazu:** 0,5 i 0,8 s między scenami, 0,25 i 0,35 s między etapami | `OVRScreenFade`: `FadeOut()` i `FadeIn()` [14] | Czarna kula wokół kamery z materiałem Unlit, tak jak w `src/xr/screenFade.ts` |
| **Ludzie patrzą na gracza** | Pakiet Animation Rigging, `Multi-Aim Constraint` na kości `head` | Węzeł „Look At” w Animation Blueprint |
| **Dłonie sięgają po kartki i paczkę** | Animation Rigging, `Two Bone IK Constraint` | Węzeł „Two Bone IK” |

Zamiast pakietu producenta można w Unity użyć XR Interaction Toolkit: `XR Grab Interactable`, `XR Ray Interactor` i `Near-Far Interactor` [15].

Napisy mają pismo wysokości 1,5° i wiszą 1,2 m od gracza. Nie przyklejaj ich do głowy. W scenie 2 tabliczka rusza dopiero wtedy, gdy wzrok odejdzie od niej o 28°, i staje pod osobą, która mówi. W scenie 1 podąża za ładunkiem, ale wolniej od niego. Najmniejsze pismo, które w teście dało się czytać bez wysiłku, ma 1,25°.

## Dźwięk

- Lektora słychać tak samo z każdej strony. Każda inna osoba mówi z miejsca, w którym stoi, na wysokości 1,6 m. W Unity i w Unreal kierunek odda Meta XR Audio SDK [16].
- Odległość niczego nie ścisza: ustaw stałą głośność i weź ją z JSON (`wzmocnienie`).
- Gdy ktoś mówi, tła cichną do 0,4 w ok. 0,1 s i wracają w ok. 0,5 s.
- Głos z megafonu to zwykłe nagranie M2-01 przepuszczone przez filtry opisane w `src/audio/megaphone.ts`: wycięcie dołu poniżej 460 Hz i góry powyżej 3 kHz, podbicie 1,5 kHz i lekki przester. Gra z obu tub na słupie.
- Napis zmienia się w sekundach podanych w `napisy_od_s`. Ostatni zostaje 1,2 s po głosie.
- Silniki żurawia, uderzenia młotów, wiatr, stuk ładunku i szelest papieru powstają w przeglądarce. Najprościej nagrać je z działającej aplikacji do plików WAV. Wzory są w `src/audio/struckObject.ts` i `src/audio/synthesis.ts`, a parametry stali w `dzwieki.mloty`.

## Czego nie da się przenieść wprost

| Co | Dlaczego | Co zrobić |
| --- | --- | --- |
| Rysowanie tłumu | W scenie 1 idzie ok. 700 osób, a na placu stoi do 3200. Aplikacja trzyma ruchy w teksturze i liczy szkielety na karcie graficznej własnym shaderem (`src/scenes/people/crowdMaterial.ts`) | Unity: ruchy wypalone w teksturze i GPU Instancing [17]. Unreal: wtyczka AnimToTexture i Instanced Static Mesh [18]. Im dalej stoi osoba, tym prostsze ma ciało: pod bramą dokładne do 3,6 m od gracza, średnie do 8,5 m, a dalej ok. 100 trójkątów (`distantBodies.ts`) |
| Światło w scenie 2 | Dziesięć lamp jest liczonych w wierzchołkach, a nie na każdym pikselu | Światło wypalone dla bramy i placu, a dla ludzi sondy światła (Light Probes, Volumetric Lightmap) |
| Podawanie kartek i spojrzenia | Dłonie dwóch osób spotykają się w miejscu liczonym na żywo (`leafletChain.ts`, `handGuide.ts`) | Ruchy `podaje_kartki`, `siega_po_kartki` i `czyta_kartke` są w `ruchy.glb`. Spotkanie dłoni dopracuj przez IK |
| Marsz, omijanie przeszkód i łączenie ruchów | Drogi i przejścia między ruchami liczy kod (`journey.ts`, `actor.ts`, `obstacles.ts`) | Unity: Timeline albo NavMesh i Animator. Unreal: Sequencer albo NavMesh i Animation Blueprint. Miejsca, trasy i tempo weź z JSON |
| Tablice, napisy, dymki i przyciski | Rysuje je przeglądarka | Interfejs silnika z tymi samymi tekstami i wielkością pisma z `src/config.ts` |
| Niebo, chmury, poświaty lamp i pierścienie przy źródle dźwięku | Kształty i przejścia kolorów powstają w kodzie | Skybox z pasów koloru, poświaty jako obrazki zwrócone do gracza |

## Kolejność pracy

1. Wczytaj trzy pliki JSON i przepisz automat stanów razem z testami. Scena działa wtedy na samych napisach.
2. Dodaj nagrania i napisy.
3. Zaimportuj modele, sprawdź osie i ustaw gracza w punkcie startu.
4. Zrób dźwignie i żuraw, a w scenie 2 wskazywanie i paczkę. To już pełna, grywalna całość.
5. Ustaw światło, mgłę i niebo.
6. Dodaj ludzi: najpierw rozmówców i brata, potem tłum i pochód.
7. Dodaj tablice, drgania i dźwięki dodatkowe.
8. Zmierz płynność na goglach.

## Jak sprawdzić wynik

- Obie sceny da się przejść bez żadnej czynności gracza: limity i pomoc prowadzą do planszy. Scena 1 trwa wtedy ok. 3,5 minuty, a scena 2 ok. 3 minut.
- Teksty są zgodne z `docs/pakiet/03_SCENY.md` co do słowa, a każda kwestia ma napisy.
- Średnio jest co najmniej 72 kl./s w obu scenach. Domyślna częstotliwość w goglach to 72 Hz, a wyższą aplikacja wybiera sama. Ta wersja prosi o 90 Hz.
- W polu widzenia jest mniej niż 100 wywołań rysowania. W tej wersji jest ich najwyżej ok. 70.
- Obraz nigdy nie rusza się sam, nie ma błysków, a na niczym nie widać logotypu ani czytelnego portretu.
- Scenariusz ręcznego przejścia podaje [INSTRUKCJA.md](INSTRUKCJA.md), a wyniki testów tej wersji [TESTY.md](TESTY.md).

## Źródła

1. Unity glTFast, lista funkcji: <https://docs.unity3d.com/Packages/com.unity.cloud.gltfast@6.8/manual/features.html>
2. Unreal, import przez Interchange: <https://dev.epicgames.com/documentation/unreal-engine/importing-assets-using-interchange-in-unreal-engine>
3. Unreal, opcje importu: <https://dev.epicgames.com/documentation/en-us/unreal-engine/interchange-import-reference-in-unreal-engine>
4. Unity glTFast, zmiany układu osi: <https://docs.unity3d.com/Packages/com.unity.cloud.gltfast@6.9/manual/UpgradeGuides>
5. Unity, chwytanie z ograniczeniem ruchu: <https://developers.meta.com/vr/documentation/unity/unity-isdk-constrained-grab-interactions/>
6. Unreal, chwytanie: <https://developers.meta.com/vr/documentation/unreal/unreal-isdk-grab-interactions/>
7. Unity, wskazywanie promieniem: <https://developers.meta.com/vr/documentation/unity/unity-isdk-ray-interaction/>
8. Unity, zdarzenia interakcji: <https://developers.meta.com/vr/documentation/unity/unity-isdk-event-wrappers/>
9. Unreal, wskazywanie promieniem: <https://developers.meta.com/vr/documentation/unreal/unreal-isdk-ray-interactions/>
10. Unity, przyciąganie do miejsca, funkcja eksperymentalna: <https://developers.meta.com/vr/documentation/unity/unity-isdk-snap-interaction/>
11. Unreal, interfejs w scenie: <https://developers.meta.com/vr/documentation/unreal/unreal-isdk-interactable-widgets/>
12. Unity, drgania: <https://developers.meta.com/vr/documentation/unity/unity-haptics-sdk/>
13. Unreal, drgania: <https://developers.meta.com/vr/documentation/unreal/unreal-blueprints-game-feedback/>
14. Unity, wygaszanie obrazu: <https://developers.meta.com/vr/reference/unity/v210/class_o_v_r_screen_fade/>
15. XR Interaction Toolkit: <https://docs.unity3d.com/Packages/com.unity.xr.interaction.toolkit@3.5/manual/object-interaction-intro.html>
16. Meta XR Audio SDK: <https://developers.meta.com/vr/documentation/unity/meta-xr-audio-sdk-unity/> i <https://developers.meta.com/vr/documentation/unreal/meta-xr-audio-sdk-unreal/>
17. Unity, tłum z ruchem w teksturze: <https://blog.unity.com/engine-platform/animation-instancing-for-skinnedmeshrenderer>
18. Unreal, wtyczka AnimToTexture: <https://dev.epicgames.com/documentation/unreal-engine/API/PluginIndex/AnimToTexture>
