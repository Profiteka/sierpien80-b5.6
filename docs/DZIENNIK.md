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
