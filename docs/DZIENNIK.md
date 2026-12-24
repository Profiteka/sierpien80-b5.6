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
