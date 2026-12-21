# Uruchomienie (ok. 20 minut)
1. Google: utwórz nowy Arkusz. Rozszerzenia > Apps Script, wklej Code.gs, **zmień oba kody** na trudne do zgadnięcia.
2. Uruchom funkcję `setup` i zaakceptuj uprawnienia.
3. Wdróż > Nowe wdrożenie > Aplikacja internetowa. Wykonuj jako: ja. Dostęp: każdy. Skopiuj adres kończący się na /exec.
4. W arkuszu wpisz auta (zakładka Auta) i kierowców (Kierowcy).
5. GitHub: nowe publiczne repozytorium, wgraj index.html, app.js, sw.js, manifest.json, i192.png, i512.png. Settings > Pages > Deploy from a branch (main). Nie wgrywaj Code.gs.
6. Telefon: otwórz adres strony w Chrome, menu > Zainstaluj aplikację. Wpisz adres /exec i kod, zezwól na lokalizację.

## GPS w tle (każdy telefon kierowcy)
1. Zainstaluj GPSLogger z F-Droid (f-droid.org, pakiet com.mendhak.gpslogger).
2. Logging details > Log to custom URL, metoda GET, adres (w jednej linii, imię jak w zakładce Kierowcy, bez polskich znaków i spacji):
   TWÓJ_ADRES_/exec?kod=KOD_KIEROWCY&kierowca=Jan&t=%TIMESTAMP&lat=%LAT&lon=%LON&spd=%SPD
3. Performance: co 30 s. Lokalizacja: "Zezwalaj zawsze". Wyłącz optymalizację baterii dla GPSLogger.
4. Włącz logowanie przed startem zmiany, wyłącz po końcu.

W zakładce Auta wpisz zabudowę (plandeka/blaszak) i masę własną w kg.

## Zmiany
- Wygląd i ekrany: index.html, app.js (wgraj ponownie na GitHub).
- Serwer: Code.gs, potem Wdróż > Zarządzaj wdrożeniami > Edytuj > Nowa wersja (adres zostaje).
- Po dodaniu aut lub kierowców: w telefonie Ustawienia > Połącz.
