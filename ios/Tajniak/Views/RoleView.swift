import SwiftUI

struct RoleView: View {
    let game: GameInfo
    let onContinue: () -> Void

    private var info: (title: String, color: Color, text: String) {
        switch game.myRole {
        case "tajniak":
            return ("Tajniak", Theme.stamp,
                    "Znasz rozwiązanie. Wrzuć do rozmowy fałszywy fakt i prowadź śledztwo na manowce. Od 2. minuty masz jeden strzał: zgadnij, kto jest Geniuszem.")
        case "geniusz":
            return ("Geniusz", Color(hex: 0x8A6A1E),
                    "Co 2 minuty dostaniesz podpowiedź. Przemycaj ją w rozmowie tak, żeby Tajniak nie odgadł, że to ty.")
        default:
            return ("Detektyw", Theme.ink,
                    "Razem z resztą ustal, kto zabił, jak i dlaczego. Dziel się faktami, porównuj i skreślaj.")
        }
    }

    var body: some View {
        VStack(spacing: 20) {
            Text("NIE POKAZUJ NIKOMU EKRANU")
                .font(Theme.mono(14)).tracking(3)
                .foregroundStyle(Theme.textFaint)
                .padding(.top, 24)

            PaperCard {
                Text("TECZKA OSOBOWA · \(game.title.uppercased())")
                    .font(Theme.mono(12)).foregroundStyle(Theme.inkMuted)
                    .lineLimit(1)
                Text(info.title)
                    .font(Theme.title(44))
                    .foregroundStyle(info.color)
                Stamp(text: "ZATWIERDZONO")
                    .padding(.vertical, 4)
                Text(info.text).font(Theme.body(16)).lineSpacing(3)
                Divider().overlay(Color(hex: 0xC9BDA3))
                VStack(alignment: .leading, spacing: 10) {
                    point("01", "Wśród was jest Tajniak. Zna rozwiązanie i podrzuci fałszywy fakt.")
                    point("02", "Jest też ukryty Geniusz, który od 2. minuty dostaje podpowiedzi.")
                    point("03", "Koperty z dowodami otwierają się w 3. i 6. minucie.")
                }
            }

            Spacer()
            Button("Otwórz akta sprawy", action: onContinue)
                .buttonStyle(PrimaryButtonStyle())
        }
        .padding(20)
    }

    private func point(_ n: String, _ t: String) -> some View {
        HStack(alignment: .top, spacing: 10) {
            Text(n).font(Theme.mono(14, bold: true)).foregroundStyle(Theme.stamp)
            Text(t).font(Theme.body(14))
        }
    }
}
