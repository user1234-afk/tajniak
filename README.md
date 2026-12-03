# Tajniak — gra imprezowa na telefony

Cała gra mieści się w folderze `www/`. Ten sam kod działa na trzy sposoby:

| Wersja | Co działa | Ustawienie w `www/config.js` |
|---|---|---|
| Podgląd (link z Claude) | cała gra w jednej przeglądarce: boty, kilka kart | `net: "local"` |
| Strona WWW (teraz) | multiplayer między telefonami przez publiczny serwer MQTT, bez kont | `net: "mqtt"` (domyślnie) |
| Strona WWW / PWA (docelowo) | multiplayer na własnym, prywatnym serwerze | `net: "firebase"` + konfiguracja Firebase |
| Aplikacja iOS (App Store) | to samo, opakowane w Capacitor | jak wyżej + kroki niżej |

## Co jest w grze

- Pokój z 4-literowym kodem (i kodem QR, gdy ustawisz `joinUrl`), przełączniki „co jest na imprezie”, długość rundy 20 / 12 / 6 min.
- 7 trybów: Domówka i Posiadówka (darmowe), Osiemnastka, Wesele, Pikantne 18+, Wyjazd, Firmówka (płatne).
- Losowanie ról co rundę: agenci (1 na ~5 graczy), goście, Informator od 8 osób, Solenizant w Osiemnastce.
- 103 misje agenta i 40 zadań gościa w trybie podstawowym, plus osobne pule dla każdego trybu (`www/content.js`).
- Generator wstawia imiona prawdziwych graczy do misji.
- Karta odsłania się dopiero po przytrzymaniu palca i sama się zakrywa. Ekran wygląda tak samo dla każdej roli.
- Agent: 3 misje do wyboru, bierze 2, raz na rundę losuje od nowa, ma przykrywkę (kopię zadania gościa).
- 3 fazy, 2 wydarzenia (z 6) i wskazówki po każdym, oskarżenia z żetonami, „Pokaż kartę” raz na rundę.
- Finałowe głosowanie, potwierdzanie misji przez osoby, których dotyczyły, ranking z rozbiciem punktów.
- Nadrabianie dla ostatniego gracza po fazie 1, Księga rad na weselu, ranking całego wieczoru / wyjazdu.
- Boty do testowania w pojedynkę i przycisk „Przewiń 1 min” dla gospodarza.

Treść misji edytujesz w `www/content.js`. Format jest opisany na górze pliku.

## Szybki start: strona do grania ze znajomymi

Wrzuć zawartość folderu `www/` na dowolny hosting stron statycznych (GitHub Pages, Netlify, Firebase Hosting).
Domyślnie gra łączy telefony przez publiczny serwer `broker.emqx.io` — nie trzeba zakładać żadnych kont.
To serwer testowy: działa za darmo, ale nikt nie gwarantuje jego dostępności, a dane pokojów są publiczne
(trudne do znalezienia, ale nie szyfrowane). Na premierę w App Store przejdź na Firebase (krok 1).
Po wrzuceniu ustaw `joinUrl` w `config.js` na adres strony — w poczekalni pojawi się kod QR.

## Krok 1. Backend (Firebase, darmowy plan wystarczy na start)

1. Wejdź na console.firebase.google.com i utwórz projekt.
2. **Authentication → Sign-in method →** włącz **Anonymous**.
3. **Firestore Database →** utwórz bazę (region `eur3` albo `europe-central2`).
4. Wklej zawartość `firestore.rules` w zakładce **Rules** i opublikuj.
5. **Project settings → Your apps →** dodaj aplikację **Web** i skopiuj obiekt `firebaseConfig`.
6. W `www/config.js` ustaw `net: "firebase"` i wklej konfigurację do pola `firebase`.
7. Opcjonalnie: Firestore → TTL na kolekcji `rooms`, żeby stare pokoje same znikały.

Od tej chwili gra działa między telefonami. Możesz to sprawdzić, wrzucając `www/` na dowolny hosting (np. Firebase Hosting: `firebase deploy`) i otwierając stronę na dwóch telefonach.

## Krok 2. Aplikacja iOS

Do tego potrzebujesz Maca z Xcode i konta Apple Developer (99 USD rocznie).

```bash
npm install
npx cap add ios        # tworzy projekt Xcode w folderze ios/
npm run assets         # ikony i ekran startowy z resources/icon.png i resources/splash.png
npx cap sync ios
npx cap open ios       # otwiera Xcode
```

W Xcode:
1. **Signing & Capabilities →** wybierz swój zespół (Team). Bundle ID: `pl.tajniak.gra` (możesz zmienić w `capacitor.config.json`).
2. Dodaj do `Info.plist` opis aparatu (zadania „zrób zdjęcie”):
   `NSCameraUsageDescription` = „Zdjęcia dowodów z zadań. Zostają tylko na Twoim telefonie.”
3. **Product → Archive → Distribute App → App Store Connect.**
4. W App Store Connect: TestFlight dla znajomych, potem wysyłka do recenzji.

## Krok 3. Zakupy w aplikacji (płatne tryby)

Gra pyta o zakupy przez obiekt `window.TJ_STORE`:

```js
window.TJ_STORE = {
  owned: modeId => boolean,      // czy gospodarz ma ten tryb
  buy: modeId => Promise         // uruchamia zakup
};
```

Najprościej podłączyć to przez **RevenueCat** (`@revenuecat/purchases-capacitor`):
- w App Store Connect utwórz produkty: 5 × „tryb” (non-consumable, 14,99 zł) i „Wszystkie tryby” (39,99 zł),
- w RevenueCat utwórz entitlement na każdy tryb i jeden „all”,
- w `owned()` sprawdzaj entitlement trybu albo „all”, w `buy()` wywołuj `Purchases.purchaseStoreProduct`.

Potem ustaw w `config.js` `unlockAll: false`. Płaci tylko gospodarz, reszta dołącza za darmo, bo blokada działa przy zakładaniu pokoju.

Uwaga: obiecana w projekcie „nowa paczka misji co miesiąc” w pakiecie 39,99 zł jednorazowo to zobowiązanie na lata. Rozważ subskrypcję albo zmień opis oferty.

## Krok 4. Przed wysyłką do Apple — lista kontrolna

- **Alkohol (wytyczna 1.4.3):** przełącznik alkoholu jest domyślnie wyłączony, misje z alkoholem mają zawsze wersję bez. Nie pokazuj alkoholu na screenach ani w opisie.
- **Pikantne 18+:** każdy gracz potwierdza 18+ w poczekalni. W App Store Connect ustaw kategorię wiekową 17+ (lub 18+ w nowym systemie ocen).
- **Zdjęcia:** nie wysyłamy ich na serwer, zostają w pamięci telefonu i znikają po zamknięciu gry. Napisz to w „App Privacy”.
- **Prywatność:** zbierane dane to imię w grze i anonimowy identyfikator Firebase. Potrzebny link do polityki prywatności.
- **Wytyczna 4.2 (minimalna funkcjonalność):** aplikacja z samym WebView bywa odrzucana. Pomaga: natywne wibracje (`@capacitor/haptics`), działanie offline ekranu „Jak grać”, porządne ikony i ekran startowy.
- **Testy:** zgodnie z projektem rozegraj 10–15 rund przez TestFlight i popraw punktację w silniku (`compute()` w `www/index.html`).

## Czego jeszcze nie ma

- Prawdziwe zakupy — gotowe miejsce na podpięcie (`TJ_STORE`), ale samą integrację musisz dodać z RevenueCat lub StoreKit.
- Automatyczny „balans z danych” (misje wykonywane w <30% / >85% gier zmieniają trudność) — wymaga zbierania statystyk w Firebase; dane są już w akcjach `done`, brakuje skryptu, który je liczy.
- Księga rad jako plik PDF — teraz jest przycisk „Kopiuj Księgę rad”.
- Wariant „łyk albo −2 pkt” w Osiemnastce i limit łyków — przełącznik alkoholu jest, ta konkretna mechanika jeszcze nie.
- Wspólne zdjęcia dowodów w podsumowaniu — celowo zostają tylko na telefonie autora (prościej z prywatnością i moderacją).
