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
