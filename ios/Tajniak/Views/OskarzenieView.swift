import SwiftUI

struct OskarzenieView: View {
    @Environment(GameStore.self) private var store
    let state: GameState
    let game: GameInfo
    @State private var kto: String?
    @State private var jak: String?
    @State private var dlaczego: String?
    @State private var confirmFinish = false

    var body: some View {
        Text("Akt oskarżenia").font(Theme.title(28)).foregroundStyle(Theme.text)
        if let v = game.myVote {
            Text("Twój głos: \(name(v.kto)) · \(v.jak) · \(v.dlaczego). Możesz go zmienić do końca rundy.")
                .font(Theme.body(13)).foregroundStyle(Theme.green)
        }

        SectionLabel(text: "Kto?")
        LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 3), spacing: 8) {
            ForEach(game.suspects) { s in
                ChoiceButton(label: s.name, selected: kto == s.slot) { kto = s.slot }
            }
        }
        SectionLabel(text: "Jak?").padding(.top, 4)
        LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 2), spacing: 8) {
            ForEach(game.methods, id: \.self) { m in
                ChoiceButton(label: m, selected: jak == m) { jak = m }
            }
        }
        SectionLabel(text: "Dlaczego?").padding(.top, 4)
        LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 2), spacing: 8) {
            ForEach(game.motives, id: \.self) { m in
                ChoiceButton(label: m, selected: dlaczego == m) { dlaczego = m }
            }
        }

        Text("Głosowało \(game.votesCast) z \(state.players.count) · decyduje większość")
            .font(Theme.body(13)).foregroundStyle(Theme.textFaint)
            .frame(maxWidth: .infinity)
            .padding(.top, 8)

        if let err = store.errorMessage { ErrorBanner(message: err) }

        Button(game.myVote == nil ? "Złóż oskarżenie" : "Zmień głos") {
            guard let kto, let jak, let dlaczego else { return }
            Task { await store.vote(Vote(kto: kto, jak: jak, dlaczego: dlaczego)) }
        }
        .buttonStyle(PrimaryButtonStyle())
        .disabled(!complete || store.isBusy)
        .opacity(complete ? 1 : 0.5)

        if state.me.isHost {
            Button("Zakończ rundę teraz") { confirmFinish = true }
                .buttonStyle(OutlineButtonStyle(color: Theme.textFaint))
                .confirmationDialog("Zakończyć rundę i pokazać rozwiązanie?", isPresented: $confirmFinish, titleVisibility: .visible) {
                    Button("Zakończ", role: .destructive) { Task { await store.finishRound() } }
                    Button("Anuluj", role: .cancel) {}
                }
        }

        Color.clear.frame(height: 1)
            .onAppear {
                if let v = game.myVote, kto == nil {
                    kto = v.kto; jak = v.jak; dlaczego = v.dlaczego
                }
            }
    }

    private var complete: Bool { kto != nil && jak != nil && dlaczego != nil }

    private func name(_ slot: String) -> String {
        game.suspects.first { $0.slot == slot }?.name ?? slot
    }
}
