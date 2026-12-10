import Foundation
import Observation

// Stan aplikacji: sesja gracza, odświeżanie stanu gry z serwera co 1,5 s i akcje gracza.
@MainActor
@Observable
final class GameStore {
    static let defaultServer = "https://tajniak-server.onrender.com"

    var serverAddress: String {
        didSet { UserDefaults.standard.set(serverAddress, forKey: "serverAddress") }
    }
    var playerName: String {
        didSet { UserDefaults.standard.set(playerName, forKey: "playerName") }
    }
    var gender: Gender {
        didSet { UserDefaults.standard.set(gender.rawValue, forKey: "gender") }
    }

    private(set) var code: String?
    private(set) var token: String?
    private(set) var state: GameState?
    var errorMessage: String?
    private(set) var isBusy = false
    private(set) var isOffline = false

    /// Różnica zegara serwera i telefonu (ms), żeby odliczanie było zgodne u wszystkich.
    private(set) var clockOffsetMs: Double = 0

    /// Runda, dla której gracz już zobaczył ekran roli.
    var seenRoleForRound: String? {
        didSet { UserDefaults.standard.set(seenRoleForRound, forKey: "seenRoleForRound") }
    }

    private var pollTask: Task<Void, Never>?

    init() {
        let d = UserDefaults.standard
        serverAddress = d.string(forKey: "serverAddress") ?? GameStore.defaultServer
        playerName = d.string(forKey: "playerName") ?? ""
        gender = Gender(rawValue: d.string(forKey: "gender") ?? "m") ?? .m
        code = d.string(forKey: "code")
        token = d.string(forKey: "token")
        seenRoleForRound = d.string(forKey: "seenRoleForRound")
        if code != nil, token != nil { startPolling() }
    }

    var inGame: Bool { code != nil && token != nil }

    var roundKey: String? {
        guard let g = state?.game else { return nil }
        return "\(state?.code ?? "")-\(g.caseId)-\(Int(g.startedAt))"
    }

    /// Aktualny czas serwera w ms.
    func serverNow(_ date: Date = Date()) -> Double {
        date.timeIntervalSince1970 * 1000 + clockOffsetMs
    }

    private var client: APIClient {
        let trimmed = serverAddress.trimmingCharacters(in: .whitespacesAndNewlines)
        let withScheme = trimmed.hasPrefix("http") ? trimmed : "http://\(trimmed)"
        let url = URL(string: withScheme) ?? URL(string: GameStore.defaultServer)!
        return APIClient(baseURL: url, token: token)
    }

    // MARK: Sesja

    func createGame() async {
        await perform {
            let r = try await self.client.createGame(name: self.cleanName, gender: self.gender)
            self.saveSession(code: r.code, token: r.token)
        }
    }

    func joinGame(code raw: String) async {
        let code = raw.uppercased().filter { $0.isLetter || $0.isNumber }
        guard code.count == 4 else {
            errorMessage = "Kod gry ma 4 znaki."
            return
        }
        await perform {
            let r = try await self.client.joinGame(code: code, name: self.cleanName, gender: self.gender)
            self.saveSession(code: r.code, token: r.token)
        }
    }

    func leave() async {
        if let code, state?.status != "playing" {
            try? await client.leave(code: code)
        }
        clearSession()
    }

    func clearSession() {
        pollTask?.cancel()
        pollTask = nil
        code = nil
        token = nil
        state = nil
        UserDefaults.standard.removeObject(forKey: "code")
        UserDefaults.standard.removeObject(forKey: "token")
    }

    private var cleanName: String {
        playerName.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    private func saveSession(code: String, token: String) {
        self.code = code
        self.token = token
        UserDefaults.standard.set(code, forKey: "code")
        UserDefaults.standard.set(token, forKey: "token")
        startPolling()
    }

    // MARK: Odświeżanie

    private func startPolling() {
        pollTask?.cancel()
        pollTask = Task { [weak self] in
            while !Task.isCancelled {
                guard let self else { return }
                await self.refresh()
                try? await Task.sleep(nanoseconds: 1_500_000_000)
            }
        }
    }

    func refresh() async {
        guard let code else { return }
        do {
            let sent = Date()
            let s = try await client.state(code: code)
            apply(s, sentAt: sent)
            isOffline = false
        } catch let e as APIError {
            if e.code == "bad_token" || e.code == "no_game" {
                clearSession()
                errorMessage = e.code == "no_game" ? "Ta gra już nie istnieje." : "Nie jesteś już w tej grze."
            } else {
                isOffline = true
            }
        } catch {
            isOffline = true
        }
    }

    private func apply(_ s: GameState, sentAt: Date? = nil) {
        if let sentAt {
            let localMid = (sentAt.timeIntervalSince1970 + Date().timeIntervalSince1970) / 2 * 1000
            clockOffsetMs = s.serverNow - localMid
        }
        if state != s { state = s }
    }

    // MARK: Akcje

    func saveSettings(level: String? = nil, playersAsSuspects: Bool? = nil, durationMinutes: Int? = nil) async {
        guard let code, let s = state else { return }
        await perform {
            let new = try await self.client.settings(
                code: code,
                level: level ?? s.level,
                playersAsSuspects: playersAsSuspects ?? s.playersAsSuspects,
                durationMinutes: durationMinutes ?? s.durationMinutes)
            self.apply(new)
        }
    }

    func startRound() async {
        guard let code else { return }
        await perform { self.apply(try await self.client.start(code: code)) }
    }

    func shoot(at playerId: String) async {
        guard let code else { return }
        await perform { self.apply(try await self.client.shoot(code: code, targetPlayerId: playerId)) }
    }

    func vote(_ v: Vote) async {
        guard let code else { return }
        await perform { self.apply(try await self.client.vote(code: code, vote: v)) }
    }

    func finishRound() async {
        guard let code else { return }
        await perform { self.apply(try await self.client.finish(code: code)) }
    }

    func backToLobby() async {
        guard let code else { return }
        await perform { self.apply(try await self.client.backToLobby(code: code)) }
    }

    func testServer() async -> String {
        do {
            let h = try await client.health()
            return "Połączono. Serwer ma \(h.scenarios) spraw."
        } catch {
            return error.localizedDescription
        }
    }

    private func perform(_ work: @escaping () async throws -> Void) async {
        isBusy = true
        defer { isBusy = false }
        do {
            try await work()
            errorMessage = nil
        } catch {
            errorMessage = error.localizedDescription
        }
    }
}
