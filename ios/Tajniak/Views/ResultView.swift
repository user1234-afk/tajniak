import SwiftUI

struct ResultView: View {
    @Environment(GameStore.self) private var store
    let state: GameState

    var body: some View {
        ScrollView {
            VStack(spacing: 14) {
                if let r = state.result {
                    content(r)
                } else {
                    ProgressView().tint(Theme.gold).padding(.top, 80)
                }
            }
            .padding(20)
        }
        .safeAreaInset(edge: .bottom) { buttons.padding(.horizontal, 20).padding(.bottom, 8).background(Theme.background) }
    }

    @ViewBuilder
    private func content(_ r: ResultInfo) -> some View {
        let won = r.winner == "detektywi"
        VStack(spacing: 10) {
            Stamp(text: "SPRAWA ZAMKNIĘTA", color: won ? Theme.green : Theme.redBright, size: 20)
                .padding(.top, 12)
            Text(won ? "Detektywi wygrywają" : "Tajniak wygrywa")
                .font(Theme.title(30)).multilineTextAlignment(.center)
            Text("Oskarżenie trafne w \(r.score) z 3 punktów · głosów: \(r.votesCast)")
                .font(Theme.body(14)).foregroundStyle(Theme.textFaint)
        }

        PaperCard {
            row("Kto", r.solution.ktoName, ok: r.correct.kto, voted: r.accused.ktoName)
            row("Jak", r.solution.jak, ok: r.correct.jak, voted: r.accused.jak)
            row("Dlaczego", r.solution.dlaczego, ok: r.correct.dlaczego, voted: r.accused.dlaczego)
            Divider().overlay(Color(hex: 0xC9BDA3))
            Text(r.solution.opis).font(Theme.mono(14)).lineSpacing(3)
        }

        SectionLabel(text: "Zdemaskowani")
        HStack(spacing: 10) {
            roleBox("TAJNIAK", r.tajniak ?? "—", Theme.redBright, Theme.surfaceRed,
                    r.shot.map { "strzał w: \($0.target ?? "?") · \($0.hit ? "trafienie" : "pudło")" } ?? "bez strzału")
            roleBox("GENIUSZ", r.geniusz ?? "—", Theme.gold, Theme.surfaceGold,
                    r.shot?.hit == true ? "podpowiedzi zatrute po trafieniu" : "podpowiedzi prawdziwe")
        }

        VStack(alignment: .leading, spacing: 4) {
            Text("TOK ROZUMOWANIA").font(Theme.body(12, weight: .semibold)).tracking(1).foregroundStyle(Theme.gold)
            Text(r.solution.tok).font(Theme.body(14)).foregroundStyle(Theme.textMuted)
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .overlay(RoundedRectangle(cornerRadius: 8).stroke(Theme.line))
    }

    private func row(_ label: String, _ value: String, ok: Bool, voted: String?) -> some View {
        HStack(alignment: .firstTextBaseline) {
            Text(label).foregroundStyle(Theme.inkMuted)
            Spacer()
            VStack(alignment: .trailing, spacing: 2) {
                Text(value + (ok ? "  ✓" : "")).fontWeight(.semibold)
                if !ok {
                    Text("wy: \(voted ?? "remis / brak głosów")").font(Theme.body(12)).foregroundStyle(Theme.stamp)
                }
            }
        }
        .font(Theme.body(15))
    }

    private func roleBox(_ title: String, _ name: String, _ color: Color, _ bg: Color, _ note: String) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title).font(Theme.body(12, weight: .semibold)).tracking(1).foregroundStyle(color)
            Text(name).font(Theme.body(18, weight: .semibold))
            Text(note).font(Theme.body(12)).foregroundStyle(Color(hex: 0xB9A49E))
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(bg, in: RoundedRectangle(cornerRadius: 8))
    }

    private var buttons: some View {
        HStack(spacing: 10) {
            Button("Wyjdź") { Task { await store.leave() } }
                .buttonStyle(OutlineButtonStyle(color: Theme.textMuted))
                .frame(maxWidth: 120)
            if state.me.isHost {
                Button("Następna sprawa") { Task { await store.backToLobby() } }
                    .buttonStyle(PrimaryButtonStyle())
            } else {
                Text("Host wybierze następną sprawę")
                    .font(Theme.body(13)).foregroundStyle(Theme.textFaint)
                    .frame(maxWidth: .infinity, minHeight: 52)
            }
        }
    }
}
