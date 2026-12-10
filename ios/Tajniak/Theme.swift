import SwiftUI

// Kolory i czcionki z projektu (styl noir). Zmień tu, a zmieni się w całej aplikacji.
enum Theme {
    static let background = Color(hex: 0x15130F)
    static let backgroundRed = Color(hex: 0x170F0D)
    static let surface = Color(hex: 0x221F19)
    static let surfaceRed = Color(hex: 0x2A1714)
    static let surfaceGold = Color(hex: 0x2A2414)
    static let line = Color(hex: 0x3A352C)
    static let lineStrong = Color(hex: 0x4A4337)
    static let paper = Color(hex: 0xEFE6D2)
    static let paperDim = Color(hex: 0xD8CFBB)
    static let ink = Color(hex: 0x1C1914)
    static let inkMuted = Color(hex: 0x5C5345)
    static let text = Color(hex: 0xF2EBDD)
    static let textMuted = Color(hex: 0xCFC5B0)
    static let textFaint = Color(hex: 0xA89F8C)
    static let gold = Color(hex: 0xD9A441)
    static let red = Color(hex: 0x9E2A20)
    static let redBright = Color(hex: 0xE2554A)
    static let stamp = Color(hex: 0xA8281C)
    static let green = Color(hex: 0x6FAF6A)
    static let kraft = Color(hex: 0xC9A46A)
    static let kraftDark = Color(hex: 0xB8925A)
    static let kraftSealed = Color(hex: 0x8C734E)

    static func title(_ size: CGFloat) -> Font { .system(size: size, weight: .black, design: .serif) }
    static func mono(_ size: CGFloat, bold: Bool = false) -> Font { .system(size: size, weight: bold ? .bold : .regular, design: .monospaced) }
    static func body(_ size: CGFloat, weight: Font.Weight = .regular) -> Font { .system(size: size, weight: weight) }
}

extension Color {
    init(hex: UInt32) {
        self.init(.sRGB,
                  red: Double((hex >> 16) & 0xFF) / 255,
                  green: Double((hex >> 8) & 0xFF) / 255,
                  blue: Double(hex & 0xFF) / 255,
                  opacity: 1)
    }
}

// MARK: Wspólne elementy

struct PrimaryButtonStyle: ButtonStyle {
    var color: Color = Theme.red
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(Theme.body(17, weight: .semibold))
            .foregroundStyle(Color(hex: 0xF5EEDC))
            .frame(maxWidth: .infinity, minHeight: 56)
            .background(color.opacity(configuration.isPressed ? 0.8 : 1), in: RoundedRectangle(cornerRadius: 10))
    }
}

struct OutlineButtonStyle: ButtonStyle {
    var color: Color = Theme.gold
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(Theme.body(16, weight: .semibold))
            .foregroundStyle(color)
            .frame(maxWidth: .infinity, minHeight: 52)
            .background(RoundedRectangle(cornerRadius: 10).stroke(color, lineWidth: 1))
            .opacity(configuration.isPressed ? 0.7 : 1)
    }
}

struct ChoiceButton: View {
    let label: String
    let selected: Bool
    var struck: Bool = false
    let action: () -> Void
    var body: some View {
        Button(action: action) {
            Text(label)
                .font(Theme.body(15, weight: selected ? .semibold : .regular))
                .strikethrough(struck)
                .multilineTextAlignment(.center)
                .foregroundStyle(selected ? Theme.ink : (struck ? Color(hex: 0x8A8273) : Theme.text))
                .padding(.horizontal, 10)
                .frame(maxWidth: .infinity, minHeight: 44)
                .background(selected ? Theme.paper : Color.clear, in: RoundedRectangle(cornerRadius: 8))
                .overlay(RoundedRectangle(cornerRadius: 8).stroke(selected ? Theme.paper : Theme.lineStrong, lineWidth: 1))
        }
        .buttonStyle(.plain)
    }
}

struct Stamp: View {
    let text: String
    var color: Color = Theme.stamp
    var size: CGFloat = 14
    var angle: Double = -4
    var body: some View {
        Text(text)
            .font(Theme.mono(size, bold: true))
            .tracking(2)
            .foregroundStyle(color)
            .padding(.horizontal, 10)
            .padding(.vertical, 3)
            .overlay(Rectangle().stroke(color, lineWidth: 3))
            .rotationEffect(.degrees(angle))
    }
}

struct SectionLabel: View {
    let text: String
    var color: Color = Theme.gold
    var body: some View {
        Text(text.uppercased())
            .font(Theme.body(13, weight: .semibold))
            .tracking(1)
            .foregroundStyle(color)
            .frame(maxWidth: .infinity, alignment: .leading)
    }
}

struct PaperCard<Content: View>: View {
    var tilt: Double = 0
    @ViewBuilder var content: Content
    var body: some View {
        VStack(alignment: .leading, spacing: 8) { content }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .foregroundStyle(Theme.ink)
            .background(Theme.paper, in: RoundedRectangle(cornerRadius: 4))
            .rotationEffect(.degrees(tilt))
    }
}

struct ErrorBanner: View {
    let message: String
    var body: some View {
        Text(message)
            .font(Theme.body(14))
            .foregroundStyle(Color(hex: 0xE8C9C3))
            .padding(12)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Theme.surfaceRed, in: RoundedRectangle(cornerRadius: 8))
    }
}

/// Formatuje sekundy jako mm:ss.
func clock(_ seconds: Double) -> String {
    let s = max(0, Int(seconds.rounded(.up)))
    return String(format: "%02d:%02d", s / 60, s % 60)
}
