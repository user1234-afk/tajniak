import SwiftUI

@main
struct TajniakApp: App {
    @State private var store = GameStore()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(store)
                .preferredColorScheme(.dark)
                .tint(Theme.gold)
        }
    }
}

struct RootView: View {
    @Environment(GameStore.self) private var store

    var body: some View {
        ZStack {
            Theme.background.ignoresSafeArea()
            content
        }
        .animation(.easeInOut(duration: 0.25), value: store.state?.status)
    }

    @ViewBuilder private var content: some View {
        if !store.inGame {
            StartView()
        } else if let s = store.state {
            switch s.status {
            case "lobby":
                LobbyView(state: s)
            case "playing":
                if let key = store.roundKey, store.seenRoleForRound != key, let g = s.game {
                    RoleView(game: g) { store.seenRoleForRound = key }
                } else {
                    GameTabView(state: s)
                }
            default:
                ResultView(state: s)
            }
        } else {
            VStack(spacing: 16) {
                ProgressView().tint(Theme.gold)
                Text(store.isOffline ? "Łączę z serwerem…" : "Wczytuję śledztwo…")
                    .font(Theme.mono(15))
                    .foregroundStyle(Theme.textFaint)
                Button("Wyjdź z gry") { store.clearSession() }
                    .foregroundStyle(Theme.textFaint)
                    .padding(.top, 24)
            }
        }
    }
}
