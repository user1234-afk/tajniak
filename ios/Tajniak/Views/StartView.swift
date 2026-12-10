import SwiftUI

struct StartView: View {
    @Environment(GameStore.self) private var store
    @State private var joinCode = ""
    @State private var showSettings = false
    @State private var showRules = false
    @FocusState private var focused: Bool

    var body: some View {
        @Bindable var store = store
        ScrollView {
            VStack(spacing: 24) {
                HStack {
                    Spacer()
                    Button { showSettings = true } label: {
                        Image(systemName: "gearshape")
                            .font(.system(size: 20))
                            .foregroundStyle(Theme.textFaint)
                            .frame(width: 44, height: 44)
                    }
                    .accessibilityLabel("Ustawienia serwera")
                }

                VStack(spacing: 16) {
                    Image(systemName: "magnifyingglass")
                        .font(.system(size: 64, weight: .thin))
                        .foregroundStyle(Theme.gold)
                    Text("TAJNIAK")
                        .font(Theme.title(56))
                        .tracking(4)
                        .foregroundStyle(Theme.text)
                    Stamp(text: "ŚCIŚLE TAJNE", color: Theme.redBright, size: 15)
                    Text("Jeden z was zna rozwiązanie.\nI będzie kłamał do końca.")
                        .font(Theme.mono(17))
                        .multilineTextAlignment(.center)
                        .foregroundStyle(Theme.textMuted)
                        .padding(.top, 8)
                }

                VStack(alignment: .leading, spacing: 10) {
                    SectionLabel(text: "Kim jesteś?")
                    TextField("", text: $store.playerName, prompt: Text("Twoje imię").foregroundStyle(Theme.textFaint))
                        .textInputAutocapitalization(.words)
                        .autocorrectionDisabled()
                        .focused($focused)
                        .font(Theme.body(17))
                        .foregroundStyle(Theme.text)
                        .padding(.horizontal, 16)
                        .frame(height: 52)
                        .background(Theme.surface, in: RoundedRectangle(cornerRadius: 10))
                        .overlay(RoundedRectangle(cornerRadius: 10).stroke(Theme.lineStrong))
                    Picker("Płeć", selection: $store.gender) {
                        ForEach(Gender.allCases) { g in Text(g.label).tag(g) }
                    }
                    .pickerStyle(.segmented)
                    Text("Płeć dobiera formy w aktach, np. „był” albo „była”.")
                        .font(Theme.body(12))
                        .foregroundStyle(Theme.textFaint)
                }

                if let err = store.errorMessage { ErrorBanner(message: err) }

                VStack(spacing: 12) {
                    Button("Załóż śledztwo") {
                        focused = false
                        Task { await store.createGame() }
                    }
                    .buttonStyle(PrimaryButtonStyle())
                    .disabled(!canPlay || store.isBusy)
                    .opacity(canPlay ? 1 : 0.5)

                    HStack(spacing: 10) {
                        TextField("", text: $joinCode, prompt: Text("Kod gry").foregroundStyle(Theme.textFaint))
                            .textInputAutocapitalization(.characters)
                            .autocorrectionDisabled()
                            .focused($focused)
                            .font(Theme.mono(18, bold: true))
                            .foregroundStyle(Theme.text)
                            .padding(.horizontal, 16)
                            .frame(height: 56)
                            .background(Theme.surface, in: RoundedRectangle(cornerRadius: 10))
                            .overlay(RoundedRectangle(cornerRadius: 10).stroke(Theme.lineStrong))
                            .onChange(of: joinCode) { _, new in
                                let cleaned = String(new.uppercased().filter { $0.isLetter || $0.isNumber }.prefix(4))
                                if cleaned != new { joinCode = cleaned }
                            }
                        Button("Dołącz") {
                            focused = false
                            Task { await store.joinGame(code: joinCode) }
                        }
                        .font(Theme.body(16, weight: .semibold))
                        .foregroundStyle(Theme.gold)
                        .frame(width: 96, height: 56)
                        .overlay(RoundedRectangle(cornerRadius: 10).stroke(Theme.gold))
                        .disabled(!canPlay || joinCode.count != 4 || store.isBusy)
                        .opacity(canPlay && joinCode.count == 4 ? 1 : 0.5)
                    }
                }

                Button("Zasady gry") { showRules = true }
                    .buttonStyle(OutlineButtonStyle(color: Theme.textMuted))

                Text("3–10 graczy · ok. 20 minut · 60 spraw")
                    .font(Theme.body(13))
                    .foregroundStyle(Theme.textFaint)
            }
            .padding(.horizontal, 24)
            .padding(.bottom, 32)
        }
        .scrollDismissesKeyboard(.interactively)
        .sheet(isPresented: $showSettings) { SettingsView() }
        .sheet(isPresented: $showRules) { RulesView() }
    }

    private var canPlay: Bool {
        !store.playerName.trimmingCharacters(in: .whitespaces).isEmpty
    }
}

struct SettingsView: View {
    @Environment(GameStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var testResult: String?

    var body: some View {
        @Bindable var store = store
        NavigationStack {
            Form {
                Section {
                    TextField("http://192.168.1.10:3000", text: $store.serverAddress)
                        .keyboardType(.URL)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                    Button("Sprawdź połączenie") {
                        Task { testResult = await store.testServer() }
                    }
                    if let testResult { Text(testResult).font(.footnote) }
                } header: {
                    Text("Adres serwera")
                } footer: {
                    Text("Domyślnie: serwer w chmurze. Symulator z serwerem na Macu: http://localhost:3000. Telefon w tej samej sieci Wi-Fi: adres IP Maca, np. http://192.168.1.10:3000. Serwer w chmurze: jego adres https://…")
                }
                Section {
                    Button("Przywróć domyślny") { store.serverAddress = GameStore.defaultServer }
                }
            }
            .navigationTitle("Serwer")
            .toolbar {
                ToolbarItem(placement: .confirmationAction) { Button("Gotowe") { dismiss() } }
            }
        }
    }
}

struct RulesView: View {
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    rule("Cel", "Razem ustalcie, kto zabił, jak i dlaczego. Każdy dostaje karty faktów i dzieli się nimi w rozmowie.")
                    rule("Tajniak", "Jedna osoba zna rozwiązanie. Ma fałszywy fakt i argumenty, którymi zwodzi resztę. Od 2. minuty może raz strzelić, kto jest Geniuszem.")
                    rule("Geniusz", "Co 2 minuty dostaje podpowiedź i musi ją przemycić w rozmowie. Jeśli Tajniak go trafi, następne podpowiedzi są fałszywe, a Geniusz o tym nie wie.")
                    rule("Pudło Tajniaka", "Gdy Tajniak nie trafi, wszyscy dostają superpodpowiedź.")
                    rule("Koperty", "Koperta A jest otwarta od startu, B w 3. minucie, C w 6. minucie. Na poziomie Ekspert jeden świadek kłamie.")
                    rule("Oskarżenie", "Każdy głosuje: kto, jak, dlaczego. Decyduje większość. Detektywi wygrywają tylko przy 3 z 3.")
                }
                .padding(24)
            }
            .background(Theme.background)
            .navigationTitle("Zasady")
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Zamknij") { dismiss() } } }
        }
    }

    private func rule(_ title: String, _ text: String) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title).font(Theme.title(22)).foregroundStyle(Theme.gold)
            Text(text).font(Theme.body(16)).foregroundStyle(Theme.textMuted)
        }
    }
}
