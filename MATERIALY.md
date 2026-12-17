# Kontrola materiałów Flip04

## Zawartość paczki Pages

- W content/questions.json jest 48 nowych pytań ćwiczeniowych przygotowanych do tej wersji aplikacji. Nie są oficjalnym arkuszem egzaminacyjnym. Obraz content/images/funkcja.svg zawiera autorski przykład funkcji.
- Katalog public zawiera grafikę aplikacji, ikony i licencję kroju Plus Jakarta Sans. Vite generuje też plik licenses.md dla zależności w buildzie.
- Kod w scripts/stage.mjs sprawdza pytania i dopuszcza do katalogu roboczego wyłącznie określone elementy interfejsu oraz obrazy wskazane przez zestaw. JSON jest pakowany przez Vite do lokalnego modułu bank z haszem w nazwie. Wszystkie dane publicznego zestawu, w tym klucze, można odczytać z aplikacji.
- scripts/check-pages.mjs sprawdza profil, manifest, ścieżki, listę plików oraz zgodność kopii obrazów. GitHub Actions publikuje tylko dist.

## Dodawanie materiałów

1. Ustal pochodzenie treści, ilustracji i kodu oraz możliwość ich publicznego udostępniania. Wymagane informacje o autorze, źródle i licencji dopisz w tym pliku i umieść w aplikacji, jeśli wymagają tego warunki. Kontrole techniczne nie weryfikują praw.
2. Przechowuj materiały oczekujące na weryfikację poza repozytorium. Do content dopisuj wyłącznie zatwierdzone pozycje. Każdy kolejny rekord ma następny numer id, pole text, tablicę answers z czterema różnymi odpowiedziami i correct z literą A–D. Opcjonalne image zawiera samą nazwę pliku z content/images, np. funkcja.svg.
3. Zachowuj istniejące identyfikatory oraz kolejność wariantów. Wyniki odwołują się do ID i indeksu odpowiedzi. Nie używaj starego numeru dla nowej treści. Zachowaj co najmniej 40 aktywnych pytań. Pole excluded służy do wyłączania z nauki i nie ukrywa treści przed odbiorcą.
4. Wykonaj npm test i npm run build. Sprawdź zmiany w Git oraz dist przed wysłaniem. Plik .gitignore nie usuwa już zatwierdzonych danych z historii.

## Osobny wariant prywatny

W pełnym lokalnym projekcie folder private zawiera egzamin.sql, questions.json, images i raport WALIDACJA.md. Źródłem jest Programowanie-TECHNIKUM/quiz-inf04 w wersji 81b951287437045045c9cda4fc5ef78f3a01f3d6. Materiałów z tego repozytorium nie dołączono do paczki Pages. Kopia źródłowa source również jest pomijana.

W pełnym projekcie kolejno uruchom `npm run convert`, `npm run test:private`, `npm run build:private` i `npm run preview:private`. Otwórz http://localhost:4185/Flip04/. W celu kontynuowania nauki z poprzedniego portu użyj eksportu i importu prywatnej kopii lub uruchom ten wariant na wcześniejszym adresie i porcie. Prywatna baza Dexie zachowuje nazwę Flip04. Zestaw Pages używa Flip04-pages.

Katalogi private, source, .generated, dist-private i dist są ignorowane przez Git. Nie publikuj prywatnego buildu ani poprzedniego archiwum Flip04.zip. Uruchamiaj polecenia dla jednego wariantu na raz, ponieważ testy i kompilator korzystają ze wspólnego roboczego pliku .generated/bank.json. Po przełączeniu wariantu wykonaj odpowiedni build. W samodzielnej paczce Pages polecenia prywatne wymagają osobnego dostarczenia materiałów.

