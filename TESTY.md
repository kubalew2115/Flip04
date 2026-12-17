# Testy wdrożenia Flip04

Sprawdzone lokalnie 17 grudnia 2026 na Windows, Node.js 22.13.0.

| Kontrola | Wynik |
|---|---|
| Czysty folder bez prywatnej bazy | npm ci, npm test i npm run build zakończone powodzeniem |
| Zgodność paczek | 21 plików publicznego dist identyczne bajt po bajcie w pełnym i odseparowanym projekcie |
| Logika publicznego zestawu | 5/5 |
| Chrome pod http://localhost:4184/Flip04/ | 10/10 |
| Chrome w profilu prywatnym pod /Flip04/ | 10/10 |
| Przewijanie | Pomiar klatka po klatce, jeden ekran na gest, szybkie gesty w obu kierunkach |
| Menu | Brak odstępu pod menu w sześciu rozmiarach okna |
| WebKit z profilem iPhone 13 | Zaliczono dotyk, otwarcie dialogu i obrazu oraz powrót do karty z zachowaniem XP |
| Zmiana wersji Service Workera | Po aktywacji nowego HTML offline zachowano kartę nr 2 i 10 XP |

Wersja Pages przechowuje 18 zasobów w pamięci offline. Sprawdzono adresy HTML i manifestu, prefiks żądań, zakres Service Workera oraz odświeżanie /Flip04/#statystyki online i offline. Test aktualizacji wystawia dist ze zwykłego serwera statycznego bez przekierowań. Zmienia w pamięci tytuł HTML i rewizję pliku w Service Workerze, czeka na instalację, zamyka kartę i wznawia działanie offline. Nie modyfikuje plików produkcyjnych.

Sprawdzono zmianę motywu przy użyciu nagłówka i ustawień, odtworzenie obu motywów po ponownym uruchomieniu, rozszerzenie wykresu do 30 dni i wybór dnia.

Pozostałe scenariusze obejmują ekrany 360 × 740, 390 × 844, 430 × 932, 768 × 1024, 1366 × 768 oraz 1920 × 1080, przewijanie, ilustracje, wielokrotne kliknięcie, tryby nauki, egzamin, upływ czasu, import i eksport kopii.

## Jak powtórzyć

1. Wykonaj `npm ci`, `npm test` i `npm run build`.
2. Z zainstalowanym Chrome wykonaj `npm run e2e` i `npm run test:update`. Playwright używa portu 4184. Jeśli działa tam inna aplikacja, zwolnij wcześniej port.
3. Dla próby WebKit wykonaj `npx playwright install webkit`, uruchom `npm run preview -- --port 4184 --strictPort` i w drugim terminalu `npm run webkit`.
4. W pełnym projekcie dla wariantu prywatnego użyj `npm run test:private`, `npm run build:private` i w PowerShell `$env:FLIP04_TEST="private"; npm run e2e; Remove-Item Env:FLIP04_TEST`. Zestaw prywatny nie jest wymagany do publikacji.

## Zakres

Nie uruchamiano zdalnego GitHub Actions ani publicznej witryny. Nie testowano instalacji z menu fizycznego telefonu. Profil WebKit nie zastępuje testu na rzeczywistym iOS. Weryfikacja formatu treści nie jest recenzją merytoryczną pytań.



