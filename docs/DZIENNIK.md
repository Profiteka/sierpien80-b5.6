# Dziennik pracy

## Cykl 1, 24 grudnia 2026 r., punkt K0

**Zrobione**

- Obejrzane obrazy R1–R9. Wnioski są w `DECYZJE.md` (D-19).
- Plan na całą pracę: 44 zadania w punktach K0–K5.
- Teksty, etapy i czasy obu scen przepisane do `content/scena1.json` i `content/scena2.json`. Skrypt porównuje je z dokumentacją znak po znaku.
- Ekran startowy: tytuł, „Wersja B”, wybór sceny, wejście do VR, krótka instrukcja sterowania.
- Pusta scena testowa: poziom podłogi, miarka 2 m, tablica czytelności, głos lektora z napisami, przyciski, zmiana scen przez wygaszenie, powrót do ekranu startowego.
- Tryb `?debug=1`: pomiary w VR nad lewym kontrolerem i na stronie, z przyciskiem do kopiowania raportu.
- Automatyczne kontrole i wdrożenie na GitHub Pages po każdym pushu do `main`.
- Pliki robocze w `docs/`, `README.md` z adresem aplikacji, polecenia w `AGENTS.md`.

**Problemy znalezione i poprawione przed testem w goglach**

- Biblioteka pobierała z internetu modele kontrolerów z logotypem producenta. Aplikacja ma teraz własne, neutralne modele i nie łączy się z żadnym innym adresem.
- W emulatorze podłoga znikała, gdy gracz patrzył idealnie poziomo. Pomogła zmiana kształtu podłogi z koła na prostokąt.
- Gdy gracz startował z głową skierowaną prosto w dół, scena ustawiała się tyłem do niego. Błąd wykrył test jednostkowy.

**Czego jeszcze nie wiemy**

- Płynność, komfort i czytelność na prawdziwych goglach. Emulator tego nie pokazuje.
- Czy wyśrodkowanie widoku i menu gogli działają na goglach tak samo jak w emulatorze. Oba przypadki są w teście dla studenta.

**Dalej**

Po teście K0: poprawki, tag `k0` i budowa K1, czyli kabina, dźwignie i ładunek z prostych brył.

## Cykl 2, 24–25 grudnia 2026 r., wynik K0 i punkt K1

**Wynik K0**

Punkt K0 jest zaliczony: adres, ekran startowy, wejście do VR i scena testowa działają na goglach. Wersja z testu to commit `30b56e2`, na nim powinien stanąć tag `k0`. Środowisko budujące nie pozwala wypchnąć tagu, więc zakłada go student.

Uwagi z testu i poprawki są w `TESTY.md` (U-01 do U-04). Nie ma jeszcze pomiaru płynności z gogli.

**Zrobione**

- Napisy zgodne z głosem: początki odczytane z przerw w dziewiętnastu nagraniach.
- Automat etapów wspólny dla obu scen: podpowiedź po 15 s, powtórka polecenia po 30 s, limit etapu, skok przez `?skip=`.
- Scena 1 z prostych brył do etapu S1-3: kabina 31 m nad ziemią, dwie dźwignie, ładunek 10 × 6 × 4 m, plac, podpory na pochylni, statek w budowie, hale, brama, woda, dwa sąsiednie żurawie, świt.
- Pomoc sceny: gdy gracz nic nie robi, żuraw sam odkłada ładunek przed limitem.
- Drgania kontrolerów, dźwięk silników i stuk ładunku o podpory.
- Aplikacja sama obniża odświeżanie, gdy gogle nie nadążają.
- W trybie `?debug=1` wynik pomiarów jest na planszy końcowej, a tabliczka stoi po lewej stronie gracza.
- Emulator gogli gra scenę 1 dźwigniami przed każdym wdrożeniem.

**Problemy znalezione i poprawione przed testem w goglach**

- Pierwsza wersja kabiny zasłaniała to, co najważniejsze: portal żurawia i wysięgnik zakrywały ładunek i podpory. Portal jest teraz wąski, wysięgnik wychodzi z prawej strony, a pochylnia biegnie od żurawia do wody.
- Po każdym „Jeszcze raz” rosło zużycie pamięci karty graficznej. Aplikacja sama ją teraz zwalnia.
- Wyśrodkowanie widoku w trakcie zmiany etapu zatrzymałoby scenę na zawsze. Ta zmiana dokańcza się teraz od razu.

**Zmiana adresu**

Repozytorium ma od 24 grudnia nową nazwę, więc zmienił się też adres aplikacji. Aktualny jest w `README.md`. Poprzedni nie działa.

**Czego jeszcze nie wiemy**

- Czy obrót żurawia jest komfortowy i czy scena utrzymuje co najmniej 72 kl./s. Emulator tego nie pokazuje.
- Czy osoba bez instrukcji od razu zrozumie dźwignie.

**Dalej**

Po teście K1: poprawki i K2, czyli cała scena 1. Dojdą ludzie, sygnalista, odgłosy pracy, syrena, pochód i plansza z faktami.

## Cykl 3, 25 grudnia 2026 r., wynik K1 i punkt K2

**Wynik K1**

Punkt K1 jest zaliczony: na goglach działają kabina, dźwignie i przeniesienie ładunku. Student od razu zrozumiał dźwignie i postawił ładunek bez pomocy. Wersja z testu to commit `279ef79ab52e6d85f402a6b4e481526de24a2b4d`, na nim powinien stanąć tag `k1`. Zakłada go student, tak jak `k0`.

Najważniejsza uwaga to lekkie nudności, 3 w skali 0–10. Wszystkie uwagi i poprawki są w `TESTY.md` (U-05 do U-08).

**Zrobione**

- Komfort: kabina i stocznia stoją, obraca się tylko wysięgnik z ładunkiem. Ruch jest wolniejszy, a droga ładunku krótsza.
- Hak, liny i ładunek poruszają się razem. Przyciski dobierają szerokość do napisu. Pomiary są pod planszą także bez `?debug=1`.
- Scena 1 w całości, etapy S1-1 do S1-5, z siedmioma kwestiami lektora i planszą z faktami.
- Ludzie: 71 osób przy pracy, 48 wychodzi z hal, sygnalista pokazuje kierunek, pochód ma 710 osób, a na placu przy bramie zbiera się 3200.
- Dźwięk: odgłosy pracy, cisza, syrena z żurawia po prawej, głos z głośników bez słów, kroki pochodu. Cztery nagrania z generatora, reszta powstaje w przeglądarce.
- Światło świtu, malowana ziemia z cieniami, woda, hale, pochylnia ze statkiem w budowie i miasto na horyzoncie.
- Testy: emulator przechodzi scenę dźwigniami i osobno sprawdza, że każdy etap kończy się bez gracza.

**Problemy znalezione i poprawione przed testem w goglach**

- Sygnalista znikał za ładunkiem w połowie drogi. Stoi teraz tam, gdzie widać go pod sekcją kadłuba.
- Wszystkie młoty uderzały w tej samej chwili. Każde stanowisko ma teraz własny rytm.
- Buczenie silników zagłuszało ciszę przed syreną. Silniki są cichsze.
- Lektor powtarzał polecenie, zanim gracz usłyszał je pierwszy raz do końca. Czas bez postępu liczy się teraz od końca polecenia.
- Pierwsze wdrożenie zatrzymało się na testach, bo serwer bez karty graficznej rysował tłum zbyt wolno. Długie etapy emulator przechodzi teraz bez rysowania.

**Czego jeszcze nie wiemy**

- Czy nowy ruch żurawia nie wywołuje nudności.
- Ile klatek na sekundę daje scena z tłumem na prawdziwych goglach.
- Czy syrena jest dość głośna, a zarazem nie za głośna w głośnikach gogli.

**Dalej**

Po teście K2: poprawki i K3, czyli scena 2 z prostych brył. Powstaną brama, tłum, dwunastu rozmówców wskazywanych promieniem i paczka podawana przez kratę.

## Cykl 4, 26 grudnia 2026 r., wynik K2 i punkt K3

**Wynik K2**

Punkt K2 jest zaliczony: cała scena 1 działa na goglach, od początku zmiany do planszy z faktami. Ładunek stanął na podporach bez pomocy, obraz był płynny (średnio 89,4 klatki na sekundę), a samopoczucie po przejeździe to 0. Nowy ruch żurawia rozwiązał więc kłopot z nudnościami. Wersja z testu to commit `8a2c9b23424dcf3de11e255fe4684c278e3ad4dc`, na nim powinien stanąć tag `k2`. Zakłada go student.

Tagu `k1` nie ma jeszcze na GitHubie. Powinien stanąć na commicie `279ef79ab52e6d85f402a6b4e481526de24a2b4d`.

Do poprawy były trzy rzeczy: kłujący w uszy młot, zbyt prości ludzie przy pracy i niezauważony kierunek syreny. Poprawki są w `TESTY.md` (U-09 do U-11).

**Zrobione w scenie 1**

- Młoty: pięć rodzajów stali, każde uderzenie brzmi trochę inaczej, wysokie tony są przycięte.
- Ludzie przy pracy: 78 osób i dziesięć zajęć, między innymi kucie, spawanie, szlifowanie, zamiatanie, noszenie belek i pchanie wózków. Mają różne stroje, narzędzia i nakrycia głowy.
- Syrena: od żurawia, z którego wyje, rozchodzą się żółte pierścienie.

**Zrobione w scenie 2**

- Brama z prętów z kwiatami, dwiema ramami i sznurem kolorowych żarówek, mur, biuro przepustek, dwie jasne płyty, słup z głośnikami, plac, hale i żurawie w tle.
- 290 osób przed bramą i 17 stoczniowców za nią. Dwunastu z nich można wskazać promieniem i zapytać. Odwracają się do gracza i odpowiadają.
- Wezwanie z megafonu od strony słupa. Brat przychodzi z głębi stoczni, macha i bierze paczkę wsuniętą między pręty, prawą albo lewą ręką.
- Wszystkie dwanaście kwestii z napisami, plansza końcowa, szmer tłumu i światło zmierzchu. To już większość punktu K4. Zostały kartki podawane z rąk do rąk.
- Pomoc sceny: podpowiedź po 15 s, powtórka polecenia po 30 s, a potem stoczniowiec sam zagaduje gracza i brat sam sięga po paczkę.
- Scena testowa z K0 zniknęła z projektu, bo gotowe są obie sceny.

**Problemy znalezione i poprawione przed testem w goglach**

- Kto idealnie wycelował w rozmówcę, nie mógł go zapytać. Błąd wykrył test jednostkowy.
- Megafon był o ok. 5 dB głośniejszy od lektora. Teraz oba głosy są prawie równie głośne.
- Napisy po zmianie miejsca zostawały tam, gdzie mówiła poprzednia osoba. Teraz od razu pojawiają się przed graczem.
- Z niskiego krzesła widać było dziury pod kaskami i w kurtkach. Postacie z bliska są teraz zamknięte bryły.
- Pierwsze wdrożenie zatrzymały dwa testy, bo serwer bez karty graficznej nie zdążył zbudować sceny i zauważyć krótkiego naciśnięcia spustu. Testy nie zależą już od szybkości komputera.

**Czego jeszcze nie wiemy**

- Czy osoba bez instrukcji od razu wie, kogo może zapytać i jak podać paczkę.
- Ile klatek na sekundę daje tłum widziany z bliska.
- Czy słychać, skąd dobiega megafon.

**Dalej**

Po teście K3: poprawki i K4, czyli dokończenie sceny 2. Potem K5: zasoby docelowe, płynność i dokumentacja do oceny.

## Cykl 5, 28 grudnia 2026 r., wynik K3 i punkt K4

**Wynik K3**

Punkt K3 jest zaliczony: na goglach działają brama, tłum, pytanie rozmówców i paczka. Student bez pomocy wiedział, kogo zapytać, i bez pomocy podał paczkę. Obraz był płynny, średnio 89,2 klatki na sekundę, a samopoczucie po teście to 0. Wersja z testu to commit `5bd52578353d31cd5201e213ba632e152d4082d6`, na nim powinien stanąć tag `k3`. Zakłada go student.

Tagi `k0`, `k1` i `k2` są już na GitHubie, każdy na właściwym commicie.

Student nie zgłosił uwag i potwierdził poprawki po K2: młoty, ludzi przy pracy i kierunek syreny. Niesprawdzone zostało siedzenie i podanie paczki prawą ręką, więc ten krok wraca w teście K4. Do poprawy był jeden pomiar: najgorszy 1% klatek w scenie 2 miał 50,1 klatki na sekundę (U-12 w `TESTY.md`).

**Zrobione w scenie 2**

- Kartki: gdy lektor mówi o wiadomościach ze stoczni, plik kartek idzie z rąk do rąk. Zaczyna u dwóch stoczniowców, przechodzi między prętami bramy i trafia do czterech osób w tłumie. Po drodze każdy zostawia sobie jedną kartkę i ją czyta. Na kartkach są szare kreski, nie da się nic przeczytać. Przy każdym podaniu szeleści papier.
- Kwiaty, wianek i wiązanki mają nowe kształty: hortensje, lilie, żółte gałązki i zwisające pędy. Układ jest przeniesiony z obrazu R5. Trójkątów jest przy tym ponad dwa razy mniej niż wcześniej.
- Ramy na bramie są złote i mają ścięte krawędzie. Wypełnienie zostaje puste.
- Nad lewym skrzydłem bramy widać dziób statku w rusztowaniach. Za bramą stoi więcej stoczniowców: 25 zamiast 18, razem z bratem.
- Niebo jest bardziej różowe przy horyzoncie, chmury są kanciaste jak na R5, a na ziemię przed bramą pada ciepłe światło ze stoczni. Bloki za plecami gracza mają balkony.
- Ludzie, którzy trzymają się kraty, naprawdę dotykają prętów.

**Zrobione dla płynności**

- Cała scena rysuje się raz w ciemności, zanim gracz ją zobaczy. Dzięki temu nic nie wczytuje się do karty graficznej w trakcie grania.
- W każdej klatce powstaje mniej tymczasowych obiektów, a położenie stojących rzeczy nie jest liczone od nowa.
- Tryb `?debug=1` liczy zgubione klatki w każdym etapie i czas pracy procesora.

**Zrobione na ekranie startowym**

- W niskim oknie przeglądarki nie ma już pustego pasa między obrazami scen a przyciskiem.
- Zniknął dopisek o wersji roboczej, bo obie sceny są całe.
- Okienko z pomiarami (`?debug=1`) pokazuje w zwykłym oknie gogli wszystkie wiersze bez przewijania. Da się je zwinąć, gdy zasłania kafelek sceny.

**Problemy znalezione i poprawione przed testem w goglach**

- W pierwszej wersji dłonie z kartkami były zasłonięte, raz przez kobietę przy kracie, raz przez tabliczkę z napisami. Gracz stoi teraz w innym miejscu, a tabliczka wisi w tym etapie niżej.
- Kartki kończyłyby drogę w tej samej chwili, w której gaśnie obraz. Ruszają teraz wcześniej, na końcu wezwania z megafonu.
- Statek miał otwarty dziób i przez szparę było widać niebo. Kadłub jest teraz zamkniętą bryłą.
- Próbne rysowanie w ciemności zawyżałoby wynik pod planszą. Licznik je pomija, pilnuje tego test jednostkowy.

**Czego jeszcze nie wiemy**

- Czy najgorszy 1% klatek na goglach jest teraz lepszy. Emulator tego nie pokazuje.
- Czy gracz zauważa kartki, gdy słucha lektora.
- Czy na siedząco da się podać paczkę prawą ręką.

**Dalej**

Po teście K4: poprawki i K5, czyli wersja do oceny. Zostają decyzja o zasobach z generatorów, płynność, rozmiar, przejście całości przez osobę, która nie zna gogli, i dokumentacja razem z `PRZENOSZENIE.md`.

## Cykl 6, 29 grudnia 2026 r., wynik K4 i punkt K5

**Wynik K4**

Punkt K4 jest zaliczony: cała scena 2 działa na goglach, także na siedząco. Z krzesła widać, kogo można zapytać, obie zapytane osoby odpowiadają, a paczkę da się przełożyć do prawej ręki i podać bratu. Plansza jest czytelna, „Zakończ” wraca na stronę. Obraz był płynny, a komunikatów błędów nie było. Czytanie, test i pisanie zajęły studentowi razem 25 minut. Wersja z testu to commit `d3f21b5a94cbcd45ac8137648f75b31fc5ca563a`, na nim powinien stanąć tag `k4`. Zakłada go student.

Tagi `k0`, `k1`, `k2` i `k3` są już na GitHubie, każdy na właściwym commicie.

Do poprawy były cztery rzeczy: sztywno podawane kartki, sztuczny marsz do bramy, sztuczny bieg brata i za krótka praca dźwigu. Poprawki są w `TESTY.md` (U-13 do U-16).

Dwie odpowiedzi trzeba jeszcze potwierdzić w teście K5. Student wpisał „Samopoczucie: 10”. Przyjmujemy, że to bardzo dobre samopoczucie, a nie silne nudności, bo w K2 i K3 było 0 i student nie zgłosił żadnych dolegliwości. Nie wpisał też liczb z okienka „Pomiary”.

**Zrobione w scenie 1**

- Droga ładunku jest dłuższa, a żuraw pracuje wolniej. Praca dźwigniami trwa ok. 67 sekund zamiast 46.
- Pochód: siedem odmian kroku, różny wzrost, pojedyncze osoby i grupki, które rozmawiają. Rusza od czoła, a każdy zaczyna iść dopiero wtedy, gdy ma miejsce. Stopy nie ślizgają się po ziemi.
- Ludzie na placu omijają stosy blach i stanowiska.
- Kabina jest bliższa obrazowi R2: zdrapana farba, śruby, uszczelki szyb i światło świtu, które wpada przez okna.

**Zrobione w scenie 2**

- Kartki: obie osoby przez chwilę trzymają plik razem i patrzą na siebie. Kto podał, zostawia sobie jedną kartkę i ją czyta. Ręce nie zastygają.
- Brat idzie szybkim krokiem zamiast biec, macha tylko przez chwilę, łapie się kraty i sam wyciąga rękę po paczkę.
- Rozmówcy odwracają się do gracza krokami, patrzą na niego i pokazują całą ręką.
- Dłonie mają zginane palce, a głowy uszy i włosy.

**Zrobione dla wersji do oceny**

- `INSTRUKCJA.md`: przejście obu scen dla osoby, która nie zna gogli, i rady dla osoby, która pomaga.
- `PRZENOSZENIE.md`: jak przenieść obie sceny do Unity lub Unreal. Bryły obu scen, ludzie i ruchy są w 34 plikach GLB.
- Pomiary: z `?debug=strona` liczby są tylko na stronie, a w VR nie ma po nich śladu. Po jednym przejściu widać tam wynik obu scen. Bez tego dopisku aplikacja nie pokazuje żadnych pomiarów.
- Rozmiar i ładowanie: cała aplikacja ma 18 MB przy limicie 80 MB, a na start pobiera się 4,4 MB.
- Płynność: mimo nowych szczegółów rysowania jest prawie tyle samo co w K4. Ścian, których gracz nigdy nie zobaczy od przodu, aplikacja nie rysuje.

**Problemy znalezione i poprawione przed testem w goglach**

- Część robotników przechodziła przez stosy blach i stanowiska. Teraz je omijają i pilnują tego testy jednostkowe.
- Gdy jedno zajęcie przerywało drugie, na przykład ktoś z kartką odwracał się do gracza, ręka przeskakiwała na nowe miejsce. Każda zmiana jest teraz płynna, także w połowie ruchu.
- Rozstawienie przeszkód wydłużało start sceny 1. Trasy liczą się teraz szybciej.

**Czego jeszcze nie wiemy**

- Czy osoba, która pierwszy raz ma gogle, przejdzie obie sceny bez pomocy.
- Ile klatek na sekundę dają obie sceny na goglach po tych zmianach i ile trwa ładowanie przez Wi-Fi.
- Czy nowe ruchy ludzi wyglądają w goglach naturalnie.

**Dalej**

Po teście K5: poprawki błędów, które przeszkadzają w przejściu, i zamrożenie. Wersja do oceny dostaje tag `v-ocena`.

## Cykl 7, 30 grudnia 2026 r., wynik K5 i zamrożenie

**Wynik K5**

Punkt K5 jest zaliczony. Student potwierdził, że obie części testu przeszły bez uwag: jego przejście z poprawionymi ruchami i przejście osoby, która nie zna gogli. Wersja z testu to commit `c1344115e508c88079a5902c547692f3ba398866`, na nim powinien stanąć tag `k5`. Zakłada go student.

Szablonu z wynikami student nie wypełnił, więc nie mamy liczb z okienka „Pomiary”, oceny nudności ani czasu testu. Zapisane jest to w `TESTY.md`, także przy warunkach z definicji ukończenia.

Student podał też listę zmian do następnej wersji: stała wysokość oczu, przycisk „Dalej” zawsze po prawej, dłonie zamiast kontrolerów i bogatsza grafika. Pierwsza wynika z testu: na siedząco głowa jest w scenie 2 na wysokości brzucha ludzi. Jest zapisana jako U-18, z decyzją D-55.

Tagi od `k0` do `k4` są już na GitHubie, każdy na właściwym commicie.

**Zamrożenie**

- Kod, dane scen i zasoby zostały takie, jakie przeszły na goglach. Zmieniły się tylko `README.md` i dokumenty w `docs/` (D-54).
- `TESTY.md` ma wyniki K5, uzupełnioną definicję ukończenia i listę znanych błędów i ograniczeń. Błędu, który przeszkadza w przejściu scen, nie znamy.
- `README.md` i `INSTRUKCJA.md` radzą wstać przed sceną 2.
- `PLAN.md` ma komplet zadań od T01 do T44 z ich stanem.
- Wersja do oceny to ostatni commit na `main`. Na nim powinien stanąć tag `v-ocena`. Zakłada go student.

**Sprawdzone przed zamrożeniem**

- „Dzień oceny” w emulatorze: siedem osób po kolei przechodzi obie sceny, a nikt nie odświeża strony między nimi. Cztery wykonują polecenia, trzy nic nie robią. Każda dochodzi do końca i nie ma błędów. Po każdej osobie zostają w pamięci karty graficznej napisy przycisków z plansz, ok. 0,3 MB. To za mało, żeby przeszkadzało, więc kod zostaje bez zmian, a uwaga jest w `TESTY.md`.
- Wstawanie między scenami bez wychodzenia z VR: kto wstanie przed „Dalej”, ma ludzi i napisy na wysokości oczu.
- Praca bez sieci: po załadowaniu strony internet można odłączyć, a obie sceny i tak grają od początku do końca.
- Archiwum bez historii zmian, takie jak z tagu: instalacja, kontrole i budowanie przechodzą razem w 17 sekund. Wynik jest taki sam jak z repozytorium. Od wdrożonej aplikacji różni go tylko kod „Kompilacja”, bo poza GitHubem stoi tam słowo „lokalnie”.

**Czego nie wiemy**

- Ile klatek na sekundę dają teraz obie sceny na goglach. Ostatnie pomiary to 89,4 dla sceny 1 (K2) i 89,2 dla sceny 2 (K3).
- Co odpowie konsultant na pytania z `DO_KONSULTANTA.md`.

**Dalej**

Ocena. Do jej końca na `main` nic nie trafia.
