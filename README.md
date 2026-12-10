# Tajniak – aplikacja iOS + serwer gry

**Graj od razu na iPhonie:** otwórz w Safari https://tajniak-server.onrender.com, stuknij „Udostępnij” → „Do ekranu początkowego”. Działa jak aplikacja, bez Maca i bez App Store.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/user1234-afk/tajniak/tree/ios-swiftui)
[![Testy serwera](https://github.com/user1234-afk/tajniak/actions/workflows/server-tests.yml/badge.svg?branch=ios-swiftui)](https://github.com/user1234-afk/tajniak/actions/workflows/server-tests.yml)

**Serwer w chmurze jednym kliknięciem:** kliknij przycisk „Deploy to Render” wyżej, zaloguj się przez GitHuba i zatwierdź. Po kilku minutach dostaniesz adres `https://tajniak-server-xxxx.onrender.com`. Wpisz go w aplikacji (koło zębate na ekranie startowym). Każdy push na tę gałąź sam aktualizuje serwer.

```
Tajniak/
├── ios/                    ← aplikacja na iPhone'a (SwiftUI, iOS 17+)
│   ├── Tajniak.xcodeproj   ← to otwierasz w Xcode
│   ├── Info.plist
│   └── Tajniak/            ← kod: ekrany, kolory, połączenie z serwerem
└── server/                 ← serwer gry z bazą danych (Node.js + SQLite)
    ├── src/                ← logika gry, baza, API
    ├── data/scenariusze.json  ← 60 spraw
    ├── test/run.js         ← test całej rozgrywki
    └── Dockerfile          ← do wrzucenia na serwer w chmurze
```

## 1. Uruchom serwer na Macu (2 minuty)

1. Zainstaluj Node.js w wersji **22 lub nowszej** z https://nodejs.org (wersja LTS).
2. Otwórz Terminal i wpisz:
   ```
   cd ŚCIEŻKA/DO/Tajniak/server
   npm start
   ```
   Zobaczysz: `Tajniak serwer działa: http://0.0.0.0:3000 (spraw: 60 …)`.
   Serwer nie potrzebuje żadnych paczek. Baza danych tworzy się sama w `server/data/tajniak.db`.
3. Sprawdź w przeglądarce: http://localhost:3000/health → `{"ok":true,"scenarios":60,…}`.

Test całej gry (5 symulowanych graczy, przyspieszony zegar): `npm test`.

## 2. Otwórz aplikację w Xcode

1. Wejdź do folderu `ios` i kliknij dwa razy **Tajniak.xcodeproj** (potrzebny Xcode 16 lub nowszy).
2. Kliknij projekt **Tajniak** po lewej → zakładka **Signing & Capabilities** → w polu **Team** wybierz swoje konto Apple (wystarczy darmowe).
3. Zmień **Bundle Identifier** z `com.example.tajniak` na własny, np. `pl.twojeimie.tajniak`.
4. Na górze wybierz symulator (np. iPhone 16) i naciśnij ▶︎ (Cmd+R).

Aplikacja od razu łączy się z serwerem w chmurze: `https://tajniak-server.onrender.com`. Żeby testować z serwerem na Macu, wpisz w aplikacji (koło zębate) `http://localhost:3000`.

## 3. Gra na prawdziwych telefonach

**W jednej sieci Wi-Fi (najprościej na imprezie z Makiem):**
1. Serwer działa na Macu (`npm start`).
2. Sprawdź IP Maca: Ustawienia systemowe → Wi-Fi → Szczegóły → Adres IP (np. `192.168.1.10`).
3. Na iPhonie podłączonym kablem wybierz go w Xcode jako cel i naciśnij ▶︎. Za pierwszym razem włącz na telefonie: Ustawienia → Prywatność i ochrona → Tryb dewelopera.
4. W aplikacji stuknij **koło zębate** na ekranie startowym i wpisz `http://192.168.1.10:3000`, potem **Sprawdź połączenie**. Zgódź się na dostęp do sieci lokalnej.

**Przez internet (gracze w różnych miejscach, App Store):** użyj przycisku „Deploy to Render” na górze. Konfiguracja jest w pliku `render.yaml`. Dostaniesz adres typu `https://tajniak-server-xxxx.onrender.com`. Wpisz go w aplikacji (koło zębate), a przed wydaniem w App Store zmień domyślny adres w `ios/Tajniak/GameStore.swift` (`defaultServer`).

Dobrze działają też Railway, Fly.io albo każdy VPS z Dockerem. Na darmowym planie Render serwer usypia po 15 min bezczynności, a pierwsze połączenie trwa wtedy ok. 30 s. Gry są krótkie, więc baza może się czyścić przy restarcie. Serwer i tak usuwa gry starsze niż 24 h.

## Jak działa gra po stronie serwera

| Co | Jak |
| --- | --- |
| Kod gry | 4 znaki (bez mylących O/0, I/1). Host zakłada grę, reszta dołącza kodem. |
| Lobby | 3–10 graczy, imię + płeć. Host wybiera poziom, czas rundy (10–40 min) i „Gracze jako podejrzani”. |
| Start | Losowa sprawa z poziomu, bez powtórek w tej grupie. Imiona graczy trafiają do miejsc S1, S2…, formy „był/była” wg płci. Ofiara zawsze fikcyjna. |
| Role | 1 Tajniak, 1 Geniusz, reszta Detektywi. Każdy prawdziwy fakt dostają dokładnie 2 osoby. |
| Czas | Koperta A od startu, B w 3. min, C w 6. min. Podpowiedzi Geniusza w 2., 4., 6. i 8. min. |
| Strzał Tajniaka | Raz, od 2. minuty. Trafienie jest ciche, a kolejne podpowiedzi Geniusza stają się fałszywe. Pudło daje wszystkim superpodpowiedź. |
| Oskarżenie | Każdy głosuje kto / jak / dlaczego (głos można zmienić). Runda kończy się, gdy zagłosują wszyscy, minie czas albo host ją zakończy. Detektywi wygrywają przy 3 z 3. |
| Tajemnice | Serwer wysyła każdemu tylko jego widok: rozwiązanie widzi wyłącznie Tajniak, a podpowiedzi wyłącznie Geniusz. |

Aplikacja odświeża stan co 1,5 s, a zegar jest zsynchronizowany z serwerem.

### API (dla ciekawych)

Nagłówek `X-Player-Token` dostajesz przy założeniu gry albo dołączeniu.

```
POST /api/games                 {name, gender}            → {code, playerId, token}
POST /api/games/{kod}/join      {name, gender}            → {code, playerId, token}
GET  /api/games/{kod}                                     → stan gry dla tego gracza
POST /api/games/{kod}/settings  {level, playersAsSuspects, durationMinutes}   (host)
POST /api/games/{kod}/start                                (host)
POST /api/games/{kod}/shot      {targetPlayerId}           (Tajniak)
POST /api/games/{kod}/vote      {kto: "S3", jak, dlaczego}
POST /api/games/{kod}/finish                               (host)
POST /api/games/{kod}/lobby                                (host, nowa runda)
POST /api/games/{kod}/leave
GET  /health
```

## Co zmienić samemu

- Kolory i czcionki: `ios/Tajniak/Theme.swift`.
- Teksty ekranów: pliki w `ios/Tajniak/Views/`.
- Sprawy: `server/data/scenariusze.json` (po zmianie uruchom `npm test`).
- Czasy kopert i podpowiedzi: początek `server/src/game.js`.
