import SwiftUI

// MARK: Geniusz

struct GeniuszView: View {
    @Environment(GameStore.self) private var store
    let game: GameInfo
    let secret: Secret

    var body: some View {
        HStack(spacing: 14) {
            Image(systemName: "lightbulb")
                .font(.system(size: 26))
                .foregroundStyle(Theme.gold)
                .frame(width: 56, height: 56)
                .overlay(Circle().stroke(Theme.gold, lineWidth: 2))
            VStack(alignment: .leading, spacing: 2) {
                Text("TWOJA ROLA").font(Theme.mono(12)).tracking(2).foregroundStyle(Theme.textFaint)
                Text("Geniusz").font(Theme.title(32)).foregroundStyle(Theme.gold)
            }
        }
        Text("Co dwie minuty dostajesz podpowiedź. Przemyć ją w rozmowie tak, żeby Tajniak nie zorientował się, że to ty.")
            .font(Theme.body(15)).foregroundStyle(Theme.textMuted)

        SectionLabel(text: "Podpowiedzi").padding(.top, 4)
        TimelineView(.periodic(from: .now, by: 1)) { ctx in
            VStack(spacing: 10) {
                ForEach(secret.hints ?? []) { h in
                    hintRow(h, now: store.serverNow(ctx.date))
                }
            }
        }

        Text("Jeśli Tajniak cię rozpozna, kolejne podpowiedzi będą fałszywe. Nie dowiesz się o tym.")
            .font(Theme.body(13))
            .foregroundStyle(Color(hex: 0xE8C9C3))
            .padding(12)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Theme.surfaceRed, in: RoundedRectangle(cornerRadius: 8))
    }

    @ViewBuilder
    private func hintRow(_ h: Hint, now: Double) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: 12) {
            Text("\(h.minute) MIN")
                .font(Theme.mono(13, bold: true))
                .frame(width: 52, alignment: .leading)
                .foregroundStyle(h.text == nil ? Theme.textFaint : Color(hex: 0x8A6A1E))
            if let text = h.text {
                Text(text).font(Theme.mono(16)).foregroundStyle(Theme.ink)
            } else {
                Text(now < h.unlockAt ? "Odblokuje się za \(clock((h.unlockAt - now) / 1000))" : "Za chwilę…")
                    .font(Theme.body(14)).foregroundStyle(Theme.textFaint)
            }
            Spacer(minLength: 0)
        }
        .padding(14)
        .background(h.text == nil ? Color.clear : Theme.paper, in: RoundedRectangle(cornerRadius: 4))
        .overlay(RoundedRectangle(cornerRadius: 4).stroke(h.text == nil ? Theme.lineStrong : Color.clear, style: StrokeStyle(lineWidth: 1, dash: [4, 3])))
    }
}

// MARK: Tajniak

struct TajniakView: View {
    @Environment(GameStore.self) private var store
    let state: GameState
    let game: GameInfo
    let secret: Secret
    @State private var target: PlayerInfo?
    @State private var confirming = false

    var body: some View {
        HStack(alignment: .firstTextBaseline) {
            Text("Tajniak").font(Theme.title(32)).foregroundStyle(Theme.redBright)
            Spacer()
            Text("TYLKO DLA CIEBIE").font(Theme.mono(12)).tracking(2).foregroundStyle(Color(hex: 0xB9A49E))
        }

        if let sol = secret.solution {
            VStack(alignment: .leading, spacing: 4) {
                Text("ZNASZ PRAWDĘ").font(Theme.body(12, weight: .semibold)).tracking(1).foregroundStyle(Theme.redBright)
                Text("\(sol.kto) · \(sol.jak) · \(sol.dlaczego)").font(Theme.body(15))
            }
            .padding(14)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Theme.surfaceRed, in: RoundedRectangle(cornerRadius: 8))
        }

        if let fake = secret.fakeFact {
            VStack(alignment: .leading, spacing: 6) {
                Text("TWÓJ FAŁSZYWY FAKT · WRZUĆ GO DO ROZMOWY").font(Theme.mono(12, bold: true)).foregroundStyle(Theme.stamp)
                Text(fake).font(Theme.mono(15)).foregroundStyle(Theme.ink)
            }
            .padding(14)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Theme.paper, in: RoundedRectangle(cornerRadius: 4))
            .overlay(RoundedRectangle(cornerRadius: 4).stroke(Theme.stamp, style: StrokeStyle(lineWidth: 2, dash: [6, 4])))
        }

        SectionLabel(text: "Argumenty na zmyłkę", color: Theme.redBright)
        VStack(alignment: .leading, spacing: 8) {
            ForEach(secret.arguments ?? [], id: \.self) { a in
                Text("• " + a).font(Theme.body(14)).foregroundStyle(Color(hex: 0xE3D6D1))
            }
        }

        Rectangle().fill(Color(hex: 0x3A211C)).frame(height: 1).padding(.vertical, 4)
        SectionLabel(text: "Strzał w Geniusza · masz jeden", color: Theme.redBright)
        shotSection
    }

    @ViewBuilder
    private var shotSection: some View {
        if let hit = secret.shotHit {
            Text(hit
                 ? "Trafienie: \(secret.shotTarget ?? "") to Geniusz. Kolejne podpowiedzi Geniusza są fałszywe."
                 : "Pudło: \(secret.shotTarget ?? "") nie jest Geniuszem. Detektywi dostali superpodpowiedź.")
                .font(Theme.body(15))
                .foregroundStyle(hit ? Theme.green : Color(hex: 0xE8C9C3))
                .padding(14)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(Theme.surfaceRed, in: RoundedRectangle(cornerRadius: 8))
        } else if secret.canShoot == true {
            Text("Trafisz: jego kolejne podpowiedzi będą fałszywe. Pudło: detektywi dostaną superpodpowiedź.")
                .font(Theme.body(13)).foregroundStyle(Color(hex: 0xB9A49E))
            LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 8) {
                ForEach(state.players.filter { $0.id != state.me.id }) { p in
                    Button {
                        target = p
                    } label: {
                        Text(p.name)
                            .font(Theme.body(15, weight: target?.id == p.id ? .semibold : .regular))
                            .foregroundStyle(target?.id == p.id ? Color(hex: 0x1C0F0C) : Theme.text)
                            .frame(maxWidth: .infinity, minHeight: 44)
                            .background(target?.id == p.id ? Theme.redBright : Color.clear, in: RoundedRectangle(cornerRadius: 8))
                            .overlay(RoundedRectangle(cornerRadius: 8).stroke(target?.id == p.id ? Theme.redBright : Color(hex: 0x4A2E28)))
                    }
                    .buttonStyle(.plain)
                }
            }
            Button(target.map { "Oddaj strzał: \($0.name)" } ?? "Wybierz cel") { confirming = true }
                .buttonStyle(PrimaryButtonStyle())
                .disabled(target == nil || store.isBusy)
                .opacity(target == nil ? 0.5 : 1)
                .confirmationDialog("Strzał jest tylko jeden. Na pewno \(target?.name ?? "")?", isPresented: $confirming, titleVisibility: .visible) {
                    Button("Strzelam", role: .destructive) {
                        if let t = target { Task { await store.shoot(at: t.id) } }
                    }
                    Button("Jeszcze nie", role: .cancel) {}
                }
        } else if let at = secret.shotAvailableAt {
            TimelineView(.periodic(from: .now, by: 1)) { ctx in
                Text("Strzał odblokuje się za \(clock((at - store.serverNow(ctx.date)) / 1000)).")
                    .font(Theme.body(14)).foregroundStyle(Color(hex: 0xB9A49E))
            }
        }
        if let err = store.errorMessage { ErrorBanner(message: err) }
    }
}
