import SwiftUI

/// Notatnik śledczego: co gracz skreślił u siebie. Żyje tylko na tym telefonie.
@Observable
final class Notebook {
    var round: String = ""
    var suspects: Set<String> = []
    var methods: Set<String> = []
    var motives: Set<String> = []

    func reset(for round: String) {
        guard round != self.round else { return }
        self.round = round
        suspects = []; methods = []; motives = []
    }

    static func toggle(_ value: String, in set: inout Set<String>) {
        if set.contains(value) { set.remove(value) } else { set.insert(value) }
    }
}

enum GameTab: Hashable { case akta, fakty, koperty, tajne, oskarzenie }

struct GameTabView: View {
    @Environment(GameStore.self) private var store
    let state: GameState
    @State private var tab: GameTab = .akta
    @State private var notebook = Notebook()

    var body: some View {
        if let game = state.game {
            TabView(selection: $tab) {
                screen { AktaView(game: game) }
                    .tabItem { Label("Akta", systemImage: "folder") }
                    .tag(GameTab.akta)
                screen { FaktyView(game: game, notebook: notebook) }
                    .tabItem { Label("Fakty", systemImage: "doc.text") }
                    .tag(GameTab.fakty)
                screen { KopertyView(game: game) }
                    .tabItem { Label("Koperty", systemImage: "envelope") }
                    .tag(GameTab.koperty)
                if let secret = game.secret {
                    screen {
                        if secret.kind == "tajniak" {
                            TajniakView(state: state, game: game, secret: secret)
                        } else {
                            GeniuszView(game: game, secret: secret)
                        }
                    }
                    .tabItem {
                        Label(secret.kind == "tajniak" ? "Tajniak" : "Geniusz",
                              systemImage: secret.kind == "tajniak" ? "eye.slash" : "lightbulb")
                    }
                    .tag(GameTab.tajne)
                }
                screen { OskarzenieView(state: state, game: game) }
                    .tabItem { Label("Oskarżenie", systemImage: "hammer") }
                    .tag(GameTab.oskarzenie)
            }
            .toolbarBackground(Color(hex: 0x1B1914), for: .tabBar)
            .toolbarBackground(.visible, for: .tabBar)
            .onAppear { notebook.reset(for: store.roundKey ?? "") }
            .onChange(of: store.roundKey) { _, key in notebook.reset(for: key ?? "") }
        }
    }

    private func screen<Content: View>(@ViewBuilder _ content: () -> Content) -> some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) { content() }
                .padding(20)
        }
        .background(state.game?.myRole == "tajniak" && tab == .tajne ? Theme.backgroundRed : Theme.background)
        .safeAreaInset(edge: .top, spacing: 0) { TimerHeader(game: state.game!) }
    }
}

struct TimerHeader: View {
    @Environment(GameStore.self) private var store
    let game: GameInfo

    var body: some View {
        TimelineView(.periodic(from: .now, by: 1)) { ctx in
            let left = (game.endsAt - store.serverNow(ctx.date)) / 1000
            HStack {
                Text("SPRAWA \(game.caseId) · \(game.level.uppercased())")
                    .font(Theme.mono(13)).tracking(1)
                    .foregroundStyle(Theme.textFaint)
                Spacer()
                if store.isOffline {
                    Image(systemName: "wifi.exclamationmark").foregroundStyle(Theme.redBright)
                        .accessibilityLabel("Brak połączenia")
                }
                Text(clock(left))
                    .font(Theme.mono(22, bold: true))
                    .monospacedDigit()
                    .foregroundStyle(left < 120 ? Theme.redBright : Theme.gold)
            }
            .padding(.horizontal, 20)
            .padding(.vertical, 12)
            .background(Theme.background)
            .overlay(alignment: .bottom) { Rectangle().fill(Color(hex: 0x2E2A23)).frame(height: 1) }
        }
    }
}

// MARK: Akta

struct AktaView: View {
    let game: GameInfo

    var body: some View {
        Text(game.title).font(Theme.title(30)).foregroundStyle(Theme.text)
        Text(game.briefing).font(Theme.body(15)).foregroundStyle(Theme.textMuted).lineSpacing(3)

        if let hint = game.shot.superHint {
            VStack(alignment: .leading, spacing: 4) {
                Text("SUPERPODPOWIEDŹ · TAJNIAK SPUDŁOWAŁ").font(Theme.body(12, weight: .semibold)).tracking(1).foregroundStyle(Theme.green)
                Text(hint).font(Theme.mono(15)).foregroundStyle(Theme.text)
            }
            .padding(14)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color(hex: 0x1C2A1B), in: RoundedRectangle(cornerRadius: 8))
        }

        SectionLabel(text: "Podejrzani").padding(.top, 4)
        VStack(spacing: 6) {
            ForEach(game.suspects) { s in
                VStack(alignment: .leading, spacing: 6) {
                    HStack(alignment: .firstTextBaseline) {
                        Text(s.name).font(Theme.body(16, weight: .semibold))
                        if !s.isPlayer { Text("(postać)").font(Theme.body(11)).foregroundStyle(Theme.inkMuted) }
                        Spacer()
                        Text(s.role).font(Theme.body(12)).foregroundStyle(Theme.inkMuted).multilineTextAlignment(.trailing)
                    }
                    if !s.traits.isEmpty {
                        TraitGrid(traits: s.traits)
                    }
                }
                .padding(.horizontal, 12).padding(.vertical, 10)
                .foregroundStyle(Theme.ink)
                .background(s.isPlayer ? Theme.paper : Theme.paperDim, in: RoundedRectangle(cornerRadius: 4))
            }
        }

        HStack(alignment: .top, spacing: 10) {
            optionBox("Jak?", game.methods)
            optionBox("Dlaczego?", game.motives)
        }
    }

    private func optionBox(_ title: String, _ items: [String]) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title.uppercased()).font(Theme.body(12, weight: .semibold)).tracking(1).foregroundStyle(Theme.gold)
            Text(items.joined(separator: " · ")).font(Theme.body(13)).foregroundStyle(Theme.textMuted)
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .overlay(RoundedRectangle(cornerRadius: 6).stroke(Theme.line))
    }
}

struct TraitGrid: View {
    let traits: [Trait]
    var body: some View {
        LazyVGrid(columns: [GridItem(.flexible(), alignment: .leading), GridItem(.flexible(), alignment: .leading)], alignment: .leading, spacing: 4) {
            ForEach(traits, id: \.self) { t in
                (Text(t.label + ": ").foregroundStyle(Theme.inkMuted) + Text(t.value).bold())
                    .font(Theme.mono(11))
            }
        }
    }
}

// MARK: Fakty

struct FaktyView: View {
    let game: GameInfo
    @Bindable var notebook: Notebook

    var body: some View {
        Text("Twoje fakty").font(Theme.title(28)).foregroundStyle(Theme.text)
        Text("Każdy fakt ma jeszcze jedna osoba. Uważaj: jeden fakt w grze podrzucił Tajniak.")
            .font(Theme.body(14)).foregroundStyle(Theme.textFaint)

        ForEach(Array(game.myFacts.enumerated()), id: \.offset) { i, fact in
            PaperCard(tilt: i % 2 == 0 ? -0.8 : 0.6) {
                Text("FAKT NR \(i + 1)").font(Theme.mono(13, bold: true)).foregroundStyle(Theme.stamp)
                Text(fact).font(Theme.mono(16)).lineSpacing(3)
            }
            .padding(.vertical, 2)
        }

        SectionLabel(text: "Notatnik · stuknij, żeby skreślić").padding(.top, 6)
        chips(game.suspects.map { ChipItem(id: $0.slot, label: $0.name) }, struck: $notebook.suspects)
        chips(game.methods.map { ChipItem(id: $0, label: $0) }, struck: $notebook.methods)
        chips(game.motives.map { ChipItem(id: $0, label: $0) }, struck: $notebook.motives)
    }

    struct ChipItem: Identifiable {
        let id: String
        let label: String
    }

    private func chips(_ items: [ChipItem], struck: Binding<Set<String>>) -> some View {
        FlowLayout(spacing: 8) {
            ForEach(items) { item in
                let isStruck = struck.wrappedValue.contains(item.id)
                Button {
                    Notebook.toggle(item.id, in: &struck.wrappedValue)
                } label: {
                    Text(item.label)
                        .font(Theme.body(14))
                        .strikethrough(isStruck)
                        .foregroundStyle(isStruck ? Color(hex: 0x8A8273) : Theme.text)
                        .padding(.horizontal, 14)
                        .frame(minHeight: 40)
                        .background(isStruck ? Color.clear : Theme.surface, in: Capsule())
                        .overlay(Capsule().stroke(isStruck ? Color(hex: 0x2E2A23) : Theme.lineStrong))
                }
                .buttonStyle(.plain)
            }
        }
    }
}

/// Prosty układ „zawijany” dla chipów.
struct FlowLayout: Layout {
    var spacing: CGFloat = 8

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let maxW = proposal.width ?? .infinity
        var x: CGFloat = 0, y: CGFloat = 0, rowH: CGFloat = 0, widest: CGFloat = 0
        for v in subviews {
            let s = v.sizeThatFits(.unspecified)
            if x > 0 && x + s.width > maxW { x = 0; y += rowH + spacing; rowH = 0 }
            x += s.width + spacing
            rowH = max(rowH, s.height)
            widest = max(widest, x - spacing)
        }
        return CGSize(width: proposal.width ?? widest, height: y + rowH)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var x = bounds.minX, y = bounds.minY, rowH: CGFloat = 0
        for v in subviews {
            let s = v.sizeThatFits(.unspecified)
            if x > bounds.minX && x + s.width > bounds.maxX { x = bounds.minX; y += rowH + spacing; rowH = 0 }
            v.place(at: CGPoint(x: x, y: y), proposal: ProposedViewSize(s))
            x += s.width + spacing
            rowH = max(rowH, s.height)
        }
    }
}

// MARK: Koperty

struct KopertyView: View {
    @Environment(GameStore.self) private var store
    let game: GameInfo

    var body: some View {
        Text("Koperty z dowodami").font(Theme.title(28)).foregroundStyle(Theme.text)
        TimelineView(.periodic(from: .now, by: 1)) { ctx in
            VStack(spacing: 14) {
                ForEach(game.envelopes) { env in
                    envelope(env, now: store.serverNow(ctx.date))
                }
            }
        }
    }

    @ViewBuilder
    private func envelope(_ env: Envelope, now: Double) -> some View {
        let minute = Int(((env.unlockAt - game.startedAt) / game.minuteMs).rounded())
        if let text = env.text {
            VStack(alignment: .leading, spacing: 0) {
                HStack {
                    Text("KOPERTA \(env.key)").font(Theme.mono(15, bold: true))
                    Spacer()
                    Text(minute == 0 ? "otwarta na starcie" : "otwarta w \(minute). minucie").font(Theme.body(12, weight: .semibold))
                }
                .foregroundStyle(Color(hex: 0x2A2115))
                .padding(.horizontal, 14).padding(.vertical, 10)
                .background(Theme.kraftDark)
                Text(text)
                    .font(Theme.mono(14)).lineSpacing(3)
                    .foregroundStyle(Theme.ink)
                    .padding(12)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(Theme.paper)
                    .padding(14)
            }
            .background(Theme.kraft, in: RoundedRectangle(cornerRadius: 4))
        } else {
            VStack(spacing: 10) {
                Text("KOPERTA \(env.key)").font(Theme.mono(15, bold: true))
                Image(systemName: "lock.fill")
                    .font(.system(size: 18))
                    .frame(width: 44, height: 44)
                    .background(Theme.red, in: Circle())
                Text("Zapieczętowana. Otworzy się za \(clock((env.unlockAt - now) / 1000))")
                    .font(Theme.body(14))
            }
            .foregroundStyle(Color(hex: 0xF5EEDC))
            .padding(18)
            .frame(maxWidth: .infinity)
            .background(Theme.kraftSealed, in: RoundedRectangle(cornerRadius: 4))
        }
    }
}
