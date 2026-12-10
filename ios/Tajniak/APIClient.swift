import Foundation

struct APIError: LocalizedError {
    let code: String
    let message: String
    var errorDescription: String? { message }
}

// Klient HTTP serwera Tajniaka. Adres serwera ustawiasz w aplikacji (koło zębate na ekranie startowym).
struct APIClient {
    var baseURL: URL
    var token: String?

    private static let decoder = JSONDecoder()
    private static let encoder = JSONEncoder()

    private func request<T: Decodable>(_ method: String, _ path: String, body: [String: Any]? = nil) async throws -> T {
        guard let url = URL(string: path, relativeTo: baseURL) else {
            throw APIError(code: "bad_url", message: "Niepoprawny adres serwera.")
        }
        var req = URLRequest(url: url.absoluteURL)
        req.httpMethod = method
        req.timeoutInterval = 10
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if let token { req.setValue(token, forHTTPHeaderField: "X-Player-Token") }
        if let body { req.httpBody = try JSONSerialization.data(withJSONObject: body) }

        let data: Data
        let response: URLResponse
        do {
            (data, response) = try await URLSession.shared.data(for: req)
        } catch {
            throw APIError(code: "offline", message: "Brak połączenia z serwerem. Sprawdź adres serwera i internet.")
        }
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        guard (200..<300).contains(status) else {
            if let err = try? Self.decoder.decode(APIErrorBody.self, from: data) {
                throw APIError(code: err.error, message: err.message)
            }
            throw APIError(code: "http_\(status)", message: "Serwer odpowiedział błędem \(status).")
        }
        do {
            return try Self.decoder.decode(T.self, from: data)
        } catch {
            throw APIError(code: "decode", message: "Nie rozumiem odpowiedzi serwera. Zaktualizuj aplikację lub serwer.")
        }
    }

    func createGame(name: String, gender: Gender) async throws -> JoinResponse {
        try await request("POST", "/api/games", body: ["name": name, "gender": gender.rawValue])
    }

    func joinGame(code: String, name: String, gender: Gender) async throws -> JoinResponse {
        try await request("POST", "/api/games/\(code)/join", body: ["name": name, "gender": gender.rawValue])
    }

    func state(code: String) async throws -> GameState {
        try await request("GET", "/api/games/\(code)")
    }

    func settings(code: String, level: String, playersAsSuspects: Bool, durationMinutes: Int) async throws -> GameState {
        try await request("POST", "/api/games/\(code)/settings",
                          body: ["level": level, "playersAsSuspects": playersAsSuspects, "durationMinutes": durationMinutes])
    }

    func start(code: String) async throws -> GameState {
        try await request("POST", "/api/games/\(code)/start", body: [:])
    }

    func shoot(code: String, targetPlayerId: String) async throws -> GameState {
        try await request("POST", "/api/games/\(code)/shot", body: ["targetPlayerId": targetPlayerId])
    }

    func vote(code: String, vote: Vote) async throws -> GameState {
        try await request("POST", "/api/games/\(code)/vote",
                          body: ["kto": vote.kto, "jak": vote.jak, "dlaczego": vote.dlaczego])
    }

    func finish(code: String) async throws -> GameState {
        try await request("POST", "/api/games/\(code)/finish", body: [:])
    }

    func backToLobby(code: String) async throws -> GameState {
        try await request("POST", "/api/games/\(code)/lobby", body: [:])
    }

    struct OK: Decodable { let ok: Bool }
    func leave(code: String) async throws {
        let _: OK = try await request("POST", "/api/games/\(code)/leave", body: [:])
    }

    struct Health: Decodable { let ok: Bool; let scenarios: Int }
    func health() async throws -> Health {
        try await request("GET", "/health")
    }
}
