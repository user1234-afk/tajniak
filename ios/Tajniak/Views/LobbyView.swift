import SwiftUI

struct LobbyView: View {
    @Environment(GameStore.self) private var store
    let state: GameState

    private var isHost: Bool { state.me.isHost }

    var body: some View {
        VStack(spacing: 0) {
            HStack {
                Button {
                    Task { await store.leave() }
                } label: {
                    Image(systemName: "chevron.left")
                        .font(.system(size: 20, weight: .semibold))
                        .foregroundStyle(Theme.textMuted)
                        .frame(width: 44, height: 44)
                }
                .accessibilityLabel("Wyjdź z gry")
                Spacer()
                Text(isHost ? "Nowe śledztwo" : "Lobby")
                    .font(Theme.title(24))
                Spacer()
                Color.clear.frame(width: 44, height: 44)
            }
            .padding(.horizontal, 12)

            ScrollView {
                VStack(spacing: 18) {
                    codeCard
                    players
                    if isHost { hostSettings } else { guestSettings }
                    if let err = store.errorMessage { ErrorBanner(message: err) }
                }
                .padding(20)
            }

            VStack(spacing: 8) {
                if isHost {
                    Button("Rozpocznij śledztwo") { Task { await store.startRound() } }
                        .buttonStyle(PrimaryButtonStyle())
                        .disabled(state.players.count < 3 || store.isBusy)
                        .opacity(state.players.count < 3 ? 0.5 : 1)
                    if state.players.count < 3 {
                        Text("Potrzeba co najmniej 3 graczy.")
                            .font(Theme.body(13)).foregroundStyle(Theme.textFaint)
                    }
                } else {
                    Text("Czekamy, aż host rozpocznie śledztwo…")
                        .font(Theme.mono(15))
                        .foregroundStyle(Theme.textFaint)
                        .frame(maxWidth: .infinity, minHeight: 56)
                }
            }
            .padding(.horizontal, 20)
            .padding(.bottom, 12)
        }
    }

    private var codeCard: some View {
        HStack {
            VStack(alignment: .leading, spacing: 2) {
                Text("KOD GRY").font(Theme.body(12)).tracking(1).foregroundStyle(Theme.inkMuted)
                Text(state.code).font(Theme.mono(34, bold: true)).tracking(6).foregroundStyle(Theme.ink)
            }
            Spacer()
            ShareLink(item: "Dołącz do śledztwa w Tajniaku! Kod gry: \(state.code)") {
                Text("Udostępnij")
                    .font(Theme.body(14, weight: .semibold))
                    .foregroundStyle(Theme.paper)
                    .padding(.horizontal, 16)
                    .frame(height: 44)
                    .background(Theme.ink, in: RoundedRectangle(cornerRadius: 8))
            }
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 14)
        .background(Theme.paper, in: RoundedRectangle(cornerRadius: 6))
    }

    private var players: some View {
        VStack(spacing: 8) {
            HStack(alignment: .firstTextBaseline) {
                SectionLabel(text: "Gracze (\(state.players.count))")
                Text("maks. 10").font(Theme.body(12)).foregroundStyle(Theme.textFaint)
            }
            ForEach(state.players) { p in
                HStack(spacing: 12) {
                    Text(p.name).font(Theme.body(16))
                    if p.isHost { Text("· host").font(Theme.body(12)).foregroundStyle(Theme.gold) }
                    if p.id == state.me.id { Text("· ty").font(Theme.body(12)).foregroundStyle(Theme.textFaint) }
                    Spacer()
                    Text(p.gender == "f" ? "Ona" : "On")
                        .font(Theme.body(13))
                        .padding(.horizontal, 10).padding(.vertical, 4)
                        .background(Theme.lineStrong, in: RoundedRectangle(cornerRadius: 6))
                }
                .padding(.horizontal, 12)
                .frame(height: 46)
                .background(Theme.surface, in: RoundedRectangle(cornerRadius: 8))
            }
        }
    }

    private var hostSettings: some View {
        VStack(spacing: 16) {
            VStack(spacing: 8) {
                SectionLabel(text: "Poziom trudności")
                HStack(spacing: 6) {
                    ForEach(Level.allCases) { l in
                        ChoiceButton(label: l.label, selected: state.level == l.rawValue) {
                            Task { await store.saveSettings(level: l.rawValue) }
                        }
                    }
                }
            }
            Toggle(isOn: Binding(
                get: { state.playersAsSuspects },
                set: { v in Task { await store.saveSettings(playersAsSuspects: v) } })) {
                VStack(alignment: .leading, spacing: 2) {
                    Text("Gracze jako podejrzani").font(Theme.body(15, weight: .semibold))
                    Text("Wasze imiona trafią do akt. Ofiara zawsze fikcyjna.")
                        .font(Theme.body(12)).foregroundStyle(Theme.textFaint)
                }
            }
            .tint(Theme.red)
            .padding(12)
            .background(Theme.surface, in: RoundedRectangle(cornerRadius: 8))

            Stepper(value: Binding(
                get: { state.durationMinutes },
                set: { v in Task { await store.saveSettings(durationMinutes: v) } }), in: 10...40, step: 5) {
                Text("Czas rundy: \(state.durationMinutes) min").font(Theme.body(15))
            }
            .padding(12)
            .background(Theme.surface, in: RoundedRectangle(cornerRadius: 8))
        }
    }

    private var guestSettings: some View {
        VStack(alignment: .leading, spacing: 6) {
            SectionLabel(text: "Ustawienia hosta")
            Text("Poziom: \(state.level) · \(state.durationMinutes) min · \(state.playersAsSuspects ? "gracze w aktach" : "tylko postacie")")
                .font(Theme.body(14))
                .foregroundStyle(Theme.textMuted)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}
