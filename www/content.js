/* Tajniak — treść gry.
 * Format misji/zadania: "trudność|kategoria|flagi|tekst"
 *  trudność: 1 łatwa, 2 średnia, 3 trudna, 4 finałowa (tylko agent, faza 3)
 *  kategoria: S słowo, R rozmowa, M ruch/miejsce, Z dowód/zdjęcie
 *  flagi (dowolna kombinacja):
 *    s – da się zrobić na siedząco (wchodzi do Posiadówki)
 *    f – bezpieczna i neutralna (wchodzi do Firmówki i Wesela)
 *    t stół, k kanapa, n napoje, a alkohol, m muzyka, z na zewnątrz – wymagania
 *    i – przy wykonaniu gracz wpisuje tekst (np. rada do Księgi rad)
 *    5..9 – minimalna liczba graczy (jedna cyfra)
 *  Wstawki: {A} {B} – imiona innych graczy (mianownik), {W} {W2} {W3} – słowa,
 *    {Q} – dziwne pytanie, {F} – zmyślony film, {T} – temat, {S} – Solenizant
 */
window.TJ_CONTENT = {
  words: ["pingwin","hipopotam","kredyt","Bałtyk","kalafior","trampolina","dinozaur","bigos","wulkan","sushi","karaoke","kaktus","rakieta","pierogi","ośmiornica","kangur","fondue","lama","tornado","bambus","kasztan","jednorożec","szparagi","astronauta","mandarynka","gumijagody","lodówka","Sahara","żyrafa","śrubokręt","kiełbasa","Wenecja","teleskop","pelikan","budyń","Himalaje","hulajnoga","skarpetka","marchewka","renifer","Tatry","kapibara","waffle","sombrero","harmonijka","ananas","szpinak","Bieszczady","kompas","dmuchawiec"],
  questions: ["Gdybyś był(a) zupą, to jaką?","Jaki dźwięk wydaje żyrafa?","Ile bananów zmieściłoby się w tym pokoju?","Jakie jest twoje najdziwniejsze jedzenie o 3 w nocy?","Którym meblem byłbyś/byłabyś?","Jaki talent ukrywasz przed światem?","Co zrobiłbyś/zrobiłabyś z milionem w jeden dzień?","Jakie zwierzę byłoby najgorszym współlokatorem?","Gdzie ukryłbyś/ukryłabyś skarb w tym mieszkaniu?","Jaka jest najlepsza nazwa dla złotej rybki?","Jaką supermoc wybierasz, ale bezużyteczną?","Co byś napisał(a) na swoim nagrobku?"],
  films: ["Ostatni pingwin z Radomia","Szybcy i wściekli: Kalafior","Zemsta pani z dziekanatu","Tango z kapibarą","Noc w Biedronce","Kosmiczny bigos","Wilk z Wall Street 3: Powrót do Łodzi","Szeregowiec Ryan szuka parkingu","Księżniczka i hydraulik","Pachnidło 2: Czosnek"],
  topics: ["najgorsza praca","pierwszy koncert","wakacje z rodzicami","dziwny sąsiad","kulinarna katastrofa","zgubiona rzecz","szkolna wycieczka"],

  agent: {
    base: [
      "1|S|sf|Spraw, żeby {A} powiedział(a) na głos słowo „{W}”.",
      "1|R|sf|Zadaj trzem osobom to samo pytanie: „{Q}”",
      "2|M|f|Przekonaj kogoś, żeby zamienił(a) się z tobą miejscem.",
      "3|R|sf|Doprowadź do tego, żeby dwie osoby pokłóciły się na żarty o to, czy pizza z ananasem jest OK.",
      "1|R|sf|Spraw, żeby {A} opowiedział(a) o swoich ostatnich wakacjach.",
      "1|S|sf|Użyj w rozmowie słów „{W}” i „{W2}”, tak żeby nikt nie zwrócił uwagi.",
      "2|S|sf|Użyj w jednej rozmowie trzech słów: „{W}”, „{W2}” i „{W3}”.",
      "1|M|sf|{A} musi przybić z tobą piątkę. Bez tłumaczenia dlaczego.",
      "2|S|sf|Spraw, żeby {A} i {B} powiedzieli w ciągu minuty to samo słowo: „{W}”.",
      "2|R|sf|Przekonaj kogoś, że znasz osobiście kogoś sławnego. Ktoś musi dopytać o szczegóły.",
      "1|R|sf|Dowiedz się, jakie było pierwsze zwierzątko osoby: {A}.",
      "2|R|sf|Spraw, żeby {A} zdradził(a) swój ulubiony film z dzieciństwa i go zanucił(a) lub opowiedział(a).",
      "3|S|sf|Spraw, żeby trzy różne osoby powiedziały „{W}” w ciągu tej fazy.",
      "2|M|f|Zbierz wokół siebie co najmniej 4 osoby w jednym miejscu, na raz.",
      "1|M|sf|Pokaż komuś „sztuczkę” z monetą, palcami albo serwetką. Ktoś musi powiedzieć, że nie wie jak.",
      "2|R|sf|Przekonaj {A}, że jutro jest jakieś święto, którego nie ma w kalendarzu.",
      "3|R|sf|Spraw, żeby ktoś zaproponował zabawę lub grę, która nie jest Tajniakiem.",
      "1|R|sf|Zapytaj trzy osoby, jaki był ich pierwszy telefon.",
      "2|S|sf|Spraw, żeby ktoś zaczął zdanie od słów „Kiedyś w szkole…”.",
      "2|R|sf|Doprowadź do tego, żeby {A} opowiedział(a) o swojej najgorszej fryzurze.",
      "1|M|f|Stań obok {A} i pozostań tam przez dwie minuty, rozmawiając.",
      "3|M|sf|Spraw, żeby {A} zrobił(a) przysiad, pajacyka albo pompkę. Dowolny powód.",
      "2|R|sf|Przekonaj kogoś, że w dzieciństwie miałeś/miałaś zupełnie dziwne hobby (wymyśl je).",
      "1|S|sf|Wtrąć do rozmowy powiedzenie „nie mój cyrk, nie moje małpy”.",
      "2|R|sf|Spraw, żeby {A} i {B} zaczęli rozmawiać o podróżach, a ty się wycofaj.",
      "3|R|sf|Przekonaj grupę co najmniej 3 osób do wspólnego głosowania: koty czy psy.",
      "1|R|sf|Dowiedz się, w jakim mieście urodził(a) się {A}.",
      "2|M|f|Spraw, żeby ktoś podał ci rękę i przedstawił się, jakbyście się nie znali.",
      "1|S|sf|Powiedz komplement o czyichś butach i spraw, żeby ta osoba odpowiedziała.",
      "2|R|sf|Spraw, żeby {A} powiedział(a), czego nienawidzi jeść.",
      "3|S|sf|Spraw, żeby ktoś powiedział słowo „tajniak” albo „szpieg”.",
      "2|M|sf|Spraw, żeby trzy osoby jednocześnie podniosły rękę (np. „kto…?”).",
      "1|R|sf|Zapytaj {A}, jaką ma ukrytą umiejętność, i ją zobacz lub usłysz.",
      "2|R|sf|Opowiedz historię z „{T}”, w której pada słowo „{W}”. Ktoś musi zareagować śmiechem.",
      "3|R|sf|Przekonaj {A}, że widzieliście się kiedyś w zupełnie innym miejscu. {A} musi „przypomnieć sobie”.",
      "1|S|sf|Spraw, żeby {A} powiedział(a) „no właśnie!”.",
      "2|S|sf|Spraw, żeby {A} policzył(a) na głos do pięciu.",
      "2|R|sf|Spraw, żeby ktoś zaśpiewał choćby jeden wers dowolnej piosenki.",
      "3|M|f|Doprowadź do tego, żeby ktoś przestawił jakiś mebel albo krzesło.",
      "1|M|f|Zrób sobie selfie z {A}.",
      "2|Z|f|Zrób zdjęcie trzech osób robiących ten sam gest.",
      "1|R|sf|Zapytaj {A} o najdziwniejszą rzecz, którą kiedykolwiek kupił(a).",
      "2|S|sf|Mów przez 3 minuty bez użycia słowa „nie”. Ktoś musi z tobą wtedy rozmawiać.",
      "3|R|sf|Przekonaj kogoś, żeby opowiedział(a) dowcip na głos przy co najmniej 3 osobach.",
      "2|R|sf|Dowiedz się od dwóch osób, jaki był ich wymarzony zawód w dzieciństwie.",
      "1|M|sf|Spraw, żeby ktoś podał ci dowolny przedmiot, o który poprosisz.",
      "2|S|sf|Spraw, żeby {A} zapytał(a) ciebie o coś jako pierwsza osoba w rozmowie.",
      "3|S|sf|Spraw, żeby {A} użył(a) słowa „{W}” w pełnym zdaniu, nie powtarzając go za tobą.",
      "2|R|sf|Doprowadź do tego, żeby ktoś pokazał ci zdjęcie swojego zwierzaka albo rodziny w telefonie.",
      "1|R|sf|Zapytaj dwie osoby, czy wolą góry czy morze, i zapamiętaj odpowiedzi.",
      "2|M|f|Zamień się z kimś czymś na resztę rundy: czapką, bluzą, kubkiem.",
      "1|S|sf|Powiedz „kocham ten {W}” w zupełnie niepasującym momencie. Ktoś musi zapytać „co?”.",
      "3|R|sf|Spraw, żeby {A} i {B} umówili się na coś (np. kawa, mecz, spacer).",
      "2|R|sf|Przekonaj kogoś, że film „{F}” istnieje i jest świetny.",
      "1|M|sf|Naśladuj przez minutę gesty {A}. {A} nie może tego zauważyć.",
      "2|S|sf|Spraw, żeby ktoś powiedział ci „dziękuję”.",
      "3|M|f|Zorganizuj wspólne zdjęcie grupowe co najmniej 5 osób.",
      "2|R|sf|Spraw, żeby {A} opowiedział(a), jak poznał(a) gospodarza imprezy.",
      "1|R|sf|Zapytaj {A}, jaka jest jego/jej ulubiona litera alfabetu i dlaczego.",
      "2|R|sf|Dowiedz się, kto z obecnych ma najwięcej rodzeństwa.",
      "3|S|sf|Spraw, żeby {A} powiedział(a) twoje imię trzy razy w tej fazie.",
      "1|M|t|Postaw coś na stole tak, żeby ktoś to przesunął lub podniósł.",
      "2|M|n|Nalej komuś napój i spraw, żeby wzniósł/wzniosła toast za cokolwiek.",
      "1|M|k|Usiądź na kanapie obok {A} i zostań tam przez dwie minuty.",
      "2|M|m|Spraw, żeby ktoś zatańczył choćby przez 10 sekund.",
      "2|M|z|Wyciągnij kogoś na chwilę na balkon lub przed dom.",
      "1|R|sf|Zapytaj kogoś o jego/jej najgorszą randkę.",
      "2|S|sf|Spraw, żeby ktoś odpowiedział ci rymem.",
      "3|R|sf|Przekonaj dwie osoby, żeby zrobiły zakład o cokolwiek.",
      "2|R|sf|Spraw, żeby {A} przyznał(a) się do czegoś, czego się boi.",
      "1|S|sf|Powiedz trzem osobom „smacznego”, choć nikt nie je.",
      "2|R|sf|Spraw, żeby {A} opowiedział(a) o swoim pierwszym koncercie.",
      "3|R|sf|Wymyśl fałszywą plotkę o sobie i spraw, żeby wróciła do ciebie z ust innej osoby.",
      "1|M|sf|Przybij żółwika z trzema różnymi osobami.",
      "2|M|sf|Spraw, żeby ktoś cię przytulił albo poklepał po plecach (zawsze z opcją odmowy).",
      "2|S|sf|Spraw, żeby {A} powiedział(a) „serio?” co najmniej dwa razy.",
      "3|R|sf|Doprowadź do tego, żeby cała rozmowa przy stole/w kręgu zeszła na temat „{T}”.",
      "1|R|sf|Dowiedz się, jaką ostatnią piosenkę puścił(a) sobie {A}.",
      "2|R|sf|Dowiedz się od {A} i {B}, jaki mają kolor szczoteczki do zębów.",
      "1|S|sf|Zakończ trzy zdania słowem „generalnie”.",
      "2|R|sf|Przekonaj kogoś, że umiesz mówić w wymyślonym języku. Powiedz jedno zdanie.",
      "3|M|f|Spraw, żeby trzy osoby jednocześnie stanęły na jednej nodze.",
      "2|S|sf|Spraw, żeby ktoś powtórzył po tobie dowolne zdanie słowo w słowo.",
      "1|R|sf|Zapytaj {A}, co jadł(a) dziś na śniadanie, i skomentuj to z entuzjazmem.",
      "2|R|sf|Dowiedz się, kto z obecnych ostatni raz był w kinie i na czym.",
      "3|R|sf|Spraw, żeby {A} opowiedział(a) całą historię „{T}” przy co najmniej 3 słuchaczach.",
      "1|M|f|Pokaż {A} coś w swoim telefonie przez co najmniej 30 sekund.",
      "2|Z|f|Zrób zdjęcie, na którym ktoś trzyma coś do góry nogami.",
      "1|S|sf|Powiedz „{W}” jako odpowiedź na czyjeś pytanie. Nikt nie może się zorientować.",
      "2|R|sf|Spraw, żeby ktoś zaczął cię o coś przepraszać.",
      "3|R|sf|Przekonaj {A}, żeby zmienił(a) zdanie w dowolnym sporze.",
      "2|M|f|Spraw, żeby {A} przeszedł/przeszła z tobą na drugi koniec pokoju.",
      "1|R|sf|Zapytaj kogoś o ulubiony smak lodów i poleć mu/jej zupełnie inny.",
      "3|S|sf|Spraw, żeby ktoś zaklaskał. Bez proszenia o oklaski.",
      "2|R|sf|Dowiedz się od trzech osób, o której wstały dziś rano.",
      "1|S|sf|Wtrąć do rozmowy zdanie „u mnie w rodzinie to normalne”.",
      "2|R|sf|Spraw, żeby {A} opowiedział(a) o najdziwniejszym śnie.",
      "4|R|sf|Finał: przekonaj trzy osoby, że to ty jesteś gospodarzem tego wieczoru albo jego „głównym organizatorem”.",
      "4|S|sf|Finał: spraw, żeby {A}, {B} i jeszcze jedna osoba powiedzieli „{W}” w ciągu tej fazy.",
      "4|M|f|Finał: zorganizuj wspólny toast lub okrzyk co najmniej 5 osób.",
      "4|R|sf|Finał: spraw, żeby {A} publicznie zgadywał(a), kto jest agentem, i wskazał(a) kogoś innego niż ty.",
      "4|M|f|Finał: doprowadź do tego, żeby co najmniej 4 osoby zamieniły się miejscami.",
      "4|R|sf|Finał: zbierz od 3 osób ich „najlepszą radę życiową” i przeczytaj je na głos."
    ],
    posiadowka: [
      "1|R|s|Spraw, żeby {A} opowiedział(a) historię ze swojej pierwszej pracy.",
      "2|S|s|Użyj w rozmowie trzech słów wylosowanych przez grę: „{W}”, „{W2}”, „{W3}”.",
      "3|R|s|Przekonaj wszystkich, że widziałeś/widziałaś film „{F}”.",
      "2|R|s|Spraw, żeby wszyscy przez chwilę rozmawiali o temacie „{T}”.",
      "1|S|s|Spraw, żeby {A} zadał(a) komuś pytanie zaczynające się od „A gdybyś…”.",
      "3|R|s|Doprowadź do tego, żeby {A} i {B} mieli przeciwne zdanie i zaczęli je bronić.",
      "4|R|s|Finał: spraw, żeby każdy przy stole powiedział, czego najbardziej się boi."
    ],
    osiemnastka: [
      "1|R|sf|Spraw, żeby {S} powiedział(a), co zrobi pierwszy raz jako osoba dorosła.",
      "2|S|sf|Wznieś toast za {S} i przemyć w nim słowo „{W}”.",
      "3|R|f|Zbierz od 3 osób nagrane życzenia dla {S}, tak żeby nikt nie domyślił się po co.",
      "2|R|sf|Dowiedz się od {S}, czego nie ma jeszcze w swoim „planie na dorosłość”.",
      "1|S|sf|Spraw, żeby {S} powiedział(a) „sto lat” poza śpiewaniem.",
      "2|M|f|Ustaw zdjęcie grupowe z {S} w środku.",
      "4|R|f|Finał: zorganizuj, żeby co najmniej 5 osób jednocześnie zaśpiewało {S} „Sto lat”.",
      "2|M|a|Wariant z alkoholem: spraw, żeby ktoś wzniósł toast „za dorosłość” (zawsze można wodą)."
    ],
    wesele: [
      "1|M|m|Zatańcz z kimś spoza swojego stołu.",
      "2|R|f|Dowiedz się od kogoś z rodziny, jak para młoda się poznała, i opowiedz to przy innym stole.",
      "3|S|t|Spraw, żeby cały twój stół zaintonował „Gorzko, gorzko!” w ciągu 5 minut.",
      "2|M|m|Wyciągnij na parkiet osobę, która jeszcze nie tańczyła.",
      "1|R|f|Dowiedz się, ile lat znają się świadkowie.",
      "3|R|f|Spraw, żeby ktoś opowiedział anegdotę o parze młodej przy co najmniej 4 osobach.",
      "4|M|f|Finał: zbierz 6 osób do wspólnego zdjęcia z parą młodą albo ich stołem w tle."
    ],
    pikantne: [
      "1|R|s|Dowiedz się od {A}, jaki był jego/jej najgorszy tekst na podryw.",
      "2|R|s|Spraw, żeby ktoś się zarumienił od twojego komplementu.",
      "3|R|s|Zdobądź od kogoś obietnicę randki, żartem lub nie.",
      "2|R|s|Spraw, żeby {A} powiedział(a), jaki typ osoby mu/jej się podoba.",
      "1|S|s|Spraw, żeby ktoś powiedział słowo „randka”.",
      "3|M|s|Spraw, żeby {A} puścił(a) do kogoś oczko (z opcją „pas”).",
      "4|R|s|Finał: zorganizuj przy 4 osobach szybką „randkę w ciemno” — 3 pytania, 3 odpowiedzi."
    ],
    wyjazd: [
      "2|R|sf|Spraw, żeby ktoś zaproponował zmianę jutrzejszego planu.",
      "1|R|sf|Dowiedz się, kto najlepiej spał tej nocy.",
      "3|R|f|Przekonaj grupę, żeby zaplanować jutro jedną dodatkową atrakcję.",
      "2|S|sf|Spraw, żeby {A} powiedział(a) „następnym razem jedziemy…”.",
      "4|R|f|Finał: spraw, żeby wszyscy ustalili, kto robi jutro śniadanie."
    ],
    firmowka: [
      "1|R|sf|Spraw, żeby ktoś z innego działu powiedział, czym się naprawdę zajmuje, w jednym zdaniu.",
      "2|S|sf|Użyj w rozmowie słów „synergia” i „{W}”.",
      "3|R|f|Przekonaj dwie osoby z różnych zespołów, żeby umówiły się na kawę.",
      "2|R|sf|Dowiedz się od {A}, jaki był jego/jej pierwszy dzień w firmie.",
      "1|S|sf|Spraw, żeby ktoś powiedział „to dobre pytanie”.",
      "4|R|f|Finał: zbierz od 4 osób ich ulubioną rzecz w tej firmie i przeczytaj je na głos."
    ]
  },

  guest: {
    base: [
      "1|R|sf|Dowiedz się, kto z obecnych najdłużej zna gospodarza.",
      "1|Z|f|Zrób grupowe zdjęcie z co najmniej 4 osobami.",
      "1|R|sf|Dowiedz się, kto z obecnych ma najdziwniejsze imię zwierzaka.",
      "1|R|sf|Zapytaj trzy osoby o ich ulubione danie.",
      "2|R|sf|Dowiedz się, kto z obecnych był najdalej od Polski.",
      "1|R|sf|Dowiedz się, kto jest tu najmłodszy, nie pytając wprost o wiek.",
      "2|R|sf|Spraw, żeby ktoś opowiedział ci o swojej najgorszej randce.",
      "1|M|f|Przybij piątkę z każdą osobą, z którą dziś jeszcze nie rozmawiałeś/rozmawiałaś.",
      "2|R|sf|Dowiedz się, kto z obecnych umie grać na jakimś instrumencie.",
      "1|R|sf|Zapytaj dwie osoby o najlepszy film ostatniego roku.",
      "2|Z|f|Zrób zdjęcie czegoś, co ma w tym pokoju najdziwniejszy kształt.",
      "1|R|sf|Dowiedz się, kto ma najwięcej aplikacji na telefonie.",
      "2|R|sf|Ustal, kto z obecnych ostatni raz był na koncercie, i na jakim.",
      "1|R|sf|Dowiedz się, jaki był pierwszy telefon dwóch osób.",
      "2|M|f|Zamień się z kimś miejscem i zostań tam do końca fazy.",
      "1|R|sf|Zapytaj kogoś, jaką ma ukrytą umiejętność.",
      "2|R|sf|Dowiedz się, kto z obecnych najlepiej gotuje — przynajmniej według niego samego.",
      "1|S|sf|Powiedz trzem osobom, co jadłeś/jadłaś na śniadanie, i zapytaj o ich.",
      "2|R|sf|Spraw, żeby ktoś przyznał się do swojej najgorszej fryzury.",
      "1|R|sf|Dowiedz się, kto z obecnych urodził się najbliżej tego miejsca.",
      "2|R|sf|Zbierz od dwóch osób ich ulubione powiedzonko.",
      "1|M|f|Pokaż komuś swoje ulubione zdjęcie w telefonie.",
      "2|R|sf|Dowiedz się, kto z obecnych ma najwięcej rodzeństwa.",
      "1|R|sf|Zapytaj dwie osoby o ich wymarzone wakacje.",
      "2|S|sf|Opowiedz komuś zabawną historię i spraw, żeby się zaśmiał(a).",
      "1|R|sf|Dowiedz się, kto z obecnych ma najdłuższą drogę do domu.",
      "2|R|sf|Ustal, kto był tu dziś najwcześniej.",
      "1|R|sf|Dowiedz się, jaki jest ulubiony sport dwóch osób.",
      "2|M|f|Zbierz trzy osoby do wspólnego gestu na zdjęciu.",
      "1|R|sf|Zapytaj kogoś, jaki był jego/jej pierwszy koncert.",
      "2|R|sf|Dowiedz się, kto z obecnych ma najdziwniejszą pracę lub kierunek studiów.",
      "1|R|sf|Zapytaj dwie osoby, czy wolą koty, czy psy, i dlaczego.",
      "2|R|sf|Ustal, kto z obecnych najczęściej się spóźnia — muszą się zgodzić co najmniej 2 osoby.",
      "1|M|k|Usiądź na chwilę na kanapie z kimś, z kim dziś nie rozmawiałeś/rozmawiałaś.",
      "1|M|t|Zbierz przy stole co najmniej 3 osoby na krótką rozmowę.",
      "2|M|m|Spraw, żeby ktoś zatańczył z tobą choćby przez chwilę.",
      "1|M|n|Przynieś komuś napój bez proszenia.",
      "2|R|sf|Dowiedz się, kto z obecnych pierwszy założył konto na Instagramie.",
      "1|R|sf|Zapytaj kogoś, co by zrobił(a) z milionem złotych.",
      "2|R|sf|Dowiedz się od dwóch osób, jaki był ich wymarzony zawód w dzieciństwie."
    ],
    posiadowka: [
      "1|R|s|Dowiedz się, jakie było pierwsze konto na Instagramie albo nick w grze dwóch osób.",
      "2|R|s|Spraw, żeby ktoś przyznał się do swojej najgorszej fryzury.",
      "1|R|s|Zapytaj każdego przy stole o jedno słowo, które opisuje jego tydzień."
    ],
    osiemnastka: [
      "1|R|sf|Dowiedz się od {S}, jaki był jego/jej największy wstyd w podstawówce.",
      "2|R|sf|Zbierz od 2 osób jedną radę „na dorosłość” dla {S}."
    ],
    wesele: [
      "2|R|fi|Zbierz od 2 osób po jednej radzie dla pary młodej (trafia do Księgi rad).",
      "1|Z|f|Zrób zdjęcie z kimś, kogo poznajesz dopiero na tym weselu.",
      "1|R|fi|Zapisz jedno życzenie od osoby z innego stołu dla pary młodej.",
      "2|R|f|Dowiedz się, kto z gości przyjechał z najdalszego miejsca."
    ],
    pikantne: [
      "1|R|s|Dowiedz się, kto z obecnych miał najdziwniejszą randkę.",
      "2|R|s|Przekonaj kogoś, żeby pokazał(a) ci swój opis z aplikacji randkowej albo wymyślił(a) go na żywo.",
      "1|R|s|Zapytaj dwie osoby o ich największy „crush” z dzieciństwa (postać z bajki też się liczy)."
    ],
    wyjazd: [
      "1|R|sf|Dowiedz się, kto pierwszy zasnął poprzedniej nocy.",
      "2|R|sf|Ustal, kto najwięcej wydał na tym wyjeździe."
    ],
    firmowka: [
      "1|R|sf|Dowiedz się, kto najdłużej pracuje w firmie.",
      "2|R|sf|Dowiedz się od 2 osób, jaki był ich pierwszy projekt tutaj.",
      "1|R|sf|Zapytaj kogoś z innego działu, jak wygląda jego/jej typowy poniedziałek."
    ]
  },

  modes: [
    {id:"domowka", name:"Domówka", min:5, max:20, paid:false, desc:"Klasyczne zasady. Najlepiej na start.", pools:["base"], gFilter:""},
    {id:"posiadowka", name:"Posiadówka", min:4, max:8, paid:false, desc:"Mniejsza ekipa przy stole. Jeden agent, jeden żeton oskarżenia.", pools:["posiadowka","base"], gFilter:"s"},
    {id:"osiemnastka", name:"Osiemnastka", min:8, max:20, paid:true, desc:"Rola Solenizanta: część misji dotyczy jego. Opcjonalne warianty z alkoholem.", pools:["osiemnastka","base"], gFilter:""},
    {id:"wesele", name:"Wesele", min:10, max:20, paid:true, desc:"Misje przy stole i na parkiecie. Na koniec Księga rad dla pary młodej.", pools:["wesele","base"], gFilter:"f"},
    {id:"pikantne", name:"Pikantne 18+", min:5, max:16, paid:true, adult:true, desc:"Śmiałe i flirciarskie misje. Każdy potwierdza 18+. Zawsze można powiedzieć „pas”.", pools:["pikantne","base"], gFilter:""},
    {id:"wyjazd", name:"Wyjazd", min:5, max:15, paid:true, desc:"Kilka rund w ciągu dnia i ranking całego wyjazdu.", pools:["wyjazd","base"], gFilter:""},
    {id:"firmowka", name:"Firmówka", min:6, max:20, paid:true, desc:"Bezpieczne misje: bez alkoholu, flirtu i pytań o życie prywatne.", pools:["firmowka","base"], gFilter:"f"}
  ],

  events: [
    {id:"zakazane", name:"Zakazane słowo", dur:90, text:"Przez 90 sekund nikt nie może powiedzieć „tak”. Kto się pomyli, traci punkt — zgłoś go niżej."},
    {id:"sad", name:"Szybki sąd", dur:45, text:"Masz chwilę, żeby anonimowo wskazać podejrzanego. Gra pokaże tylko, kto dostał najwięcej głosów."},
    {id:"zmiana", name:"Zmiana miejsc", dur:60, text:"Wszyscy w ciągu minuty muszą usiąść lub stanąć obok kogoś innego niż teraz."},
    {id:"alibi", name:"Alibi", dur:90, text:"Dwie wskazane osoby mają minutę, żeby się nawzajem przesłuchać. Reszta słucha i głosuje, kto był bardziej podejrzany."},
    {id:"cisza", name:"Cisza agentów", dur:120, text:"Przez 2 minuty agenci nie mogą wykonywać misji. Obserwuj, kto nagle przestał się kręcić."},
    {id:"podwojna", name:"Podwójna stawka", dur:120, text:"Przez 2 minuty każde zadanie gościa jest warte podwójnie. Cała impreza robi dziwne rzeczy."}
  ],

  cats: {S:"Słowo", R:"Rozmowa", M:"Ruch i miejsce", Z:"Zdjęcie lub dowód"}
};
