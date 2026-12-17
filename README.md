# Flip04 na GitHub Pages

Aplikacja do nauki INF.04 działa jako statyczna strona w katalogu **/Flip04/**. Po instalacji i pierwszym pełnym pobraniu działa też bez sieci. Nie wymaga konta w aplikacji ani serwera API.

## Publikacja krok po kroku

1. Rozpakuj **Flip04-Pages.zip** w nowym folderze. Otwórz folder, w którym są obok siebie `package.json`, `index.html`, `content` i ukryty katalog `.github`. To jest katalog główny repozytorium. Do publikacji użyj tylko tej paczki lub osobnego katalogu Flip04-Pages.
2. Przejrzyj [zestaw do publikacji](content/questions.json) i [zasady dodawania materiałów](MATERIALY.md). W publicznym repozytorium dostępne są również pliki spoza gotowej strony i historia commitów.
3. Na GitHubie utwórz puste repozytorium o nazwie **Flip04** z zachowaniem wielkości liter. Dla ogólnodostępnej strony najprościej wybrać Public. Pozostaw odznaczone generowanie README, licencji i .gitignore.
4. W repozytorium otwórz **Settings → Pages → Build and deployment → Source** i wybierz **GitHub Actions**. Jeżeli ustawienie będzie dostępne dopiero po pierwszym wysłaniu kodu, wykonaj ten krok zaraz po punkcie 5. W ustawieniach Actions muszą być dozwolone akcje GitHub użyte w pliku [deploy.yml](.github/workflows/deploy.yml).
5. W katalogu projektu uruchom poniższe polecenia. Zastąp TWOJ_LOGIN nazwą właściciela repozytorium. Po `git status` przejrzyj listę przed zatwierdzeniem. Ostatnie polecenie wysyła kod i wyzwala publikację.

```sh
git init -b main
git add .github .gitignore content public scripts src tests index.html package.json package-lock.json playwright.config.ts tsconfig.json vite.config.ts README.md MATERIALY.md TESTY.md
git status --short
git commit -m "Flip04 na GitHub Pages"
git remote add origin https://github.com/TWOJ_LOGIN/Flip04.git
git push -u origin main
```

6. W zakładce **Actions → Flip04 Pages** zaczekaj na zielone zadania build i deploy. Jeżeli źródło Pages ustawiono po wysłaniu kodu, wybierz **Run workflow → main → Run workflow**. Workflow można też ponowić po usunięciu przyczyny błędu.
7. Otwórz **https://TWOJ_LOGIN.github.io/Flip04/**. Sprawdź pierwsze pytanie, przewiń do drugiego z ilustracją i odśwież statystyki. Ten sam link możesz przesłać znajomemu. Nie trzeba udostępniać pliku ZIP ani osobnego linku instalacyjnego.
8. Każdy kolejny push do main ponownie uruchamia instalację zależności, testy, budowanie i publikację zawartości dist. Zmiany w innych gałęziach nie wdrażają aplikacji. Jeśli zmienisz nazwę repozytorium, dostosuj też ścieżkę bazową, filtr nawigacji, skrypty kontrolne i testy.

## Instalacja na telefonie

- **Android** — otwórz link w Chrome. W menu wybierz „Dodaj do ekranu głównego” i opcję instalacji aplikacji.
- **iPhone** — otwórz link w Safari, wybierz Udostępnij → Dodaj do ekranu początkowego, włącz otwieranie jako aplikację internetową, jeśli pojawi się ta opcja, i wybierz Dodaj.
- Otwórz aplikację z nowej ikony przy działającym internecie. W ustawieniach Flip04 zaczekaj na komunikat „Gotowe do nauki offline”. Zamknij aplikację i sprawdź ponowne otwarcie w trybie samolotowym. Jeśli link otworzył się w komunikatorze, przejdź do pełnej przeglądarki.

## Prywatność i aktualizacje

Postępy, ustawienia, historia egzaminów i zgłoszenia błędów pozostają w IndexedDB na urządzeniu. Każda osoba zaczyna z własnym wynikiem. Aplikacja nie wysyła odpowiedzi do właściciela strony. Hosting obsługuje zwykłe żądania pobrania plików. Użytkownicy tej samej przeglądarki i profilu na jednym urządzeniu współdzielą dane.

Service Worker obejmuje /Flip04/. Nowa wersja pobiera pliki w tle i czeka na zamknięcie starych okien. Po aktualizacji otwórz stronę online, zamknij wszystkie karty Flip04 i uruchom ponownie. Baza Dexie pozostaje na miejscu. Dla statystyk używany jest adres /Flip04/#statystyki. Nauka i egzamin wznawiają bieżącą kartę z pamięci urządzenia. Odświeżenie nie wymaga przekierowań serwera.

Kopia zapasowa jest dostępna w Statystyki → Eksport. Przed zmianą urządzenia, profilu, domeny lub czyszczeniem danych zapisz JSON. W nowej instalacji wybierz Import i potwierdź zastąpienie bieżących danych. Przeglądarka lub system mogą usunąć dane przy braku miejsca. Nie ma synchronizacji. Prywatna baza 477 pytań i publiczny zestaw korzystają z odrębnych postępów, ponieważ te same numery oznaczają w nich różne pytania.

## Test lokalny

Wymagany jest Node.js 22.13+ z npm. Na Windows można użyć npm.cmd zamiast npm.

```sh
npm ci
npm test
npm run build
npm run preview -- --port 4184 --strictPort
```

Otwórz [lokalny build](http://localhost:4184/Flip04/). Do edycji służy `npm run dev`. Testy offline wykonuj na wersji produkcyjnej. Instrukcje testów są w [TESTY.md](TESTY.md).

## Wygląd i aktywność

Pytanie zajmuje cały ekran między zwartym nagłówkiem a dolną nawigacją. Domyślny jest ciemny motyw. Na telefonie wybierz Ustawienia → Ciemny motyw, by przełączyć wygląd. Na komputerze możesz też użyć ikony słońca lub księżyca w nagłówku. Wybór trafia do lokalnej bazy i do eksportowanej kopii postępów.

W Statystykach wybierz 7, 14 lub 30 dni. Dotknij słupka, żeby sprawdzić liczbę odpowiedzi z konkretnego dnia. Suma dotyczy całego wybranego okresu.

## Nauka

Przesuń kartę w górę lub w dół. W długim pytaniu najpierw przewiń treść, potem wykonaj nowy gest. Na komputerze działają strzałki i klawisze 1–4. Dotknij ilustracji, aby ją powiększyć. „Dla Ciebie” otwiera tryby nauki. Błędy wracają zwykle po sześciu kartach, a następne powtórki po 1, 3 i 7 dniach. Egzamin w ustawieniach losuje 40 pytań na 60 minut. Zaliczenie wymaga 20 poprawnych odpowiedzi.

Konfiguracja opiera się na [instrukcji GitHub Pages dla własnych workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) i [instrukcji Vite](https://vite.dev/guide/static-deploy.html#github-pages).



