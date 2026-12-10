import Foundation

// Modele odpowiadające JSON-owi z serwera (GET /api/games/{kod}).

struct GameState: Decodable, Equatable {
    let code: String
    let status: String              // "lobby" | "playing" | "finished"
    let level: String
    let playersAsSuspects: Bool
    let durationMinutes: Int
    let serverNow: Double
    let me: Me
    let players: [PlayerInfo]
    let game: GameInfo?
    let result: ResultInfo?
}

struct Me: Decodable, Equatable {
    let id: String
    let name: String
    let gender: String
    let isHost: Bool
}

struct PlayerInfo: Decodable, Equatable, Identifiable {
    let id: String
    let name: String
    let gender: String
    let isHost: Bool
    let hasVoted: Bool
}

struct GameInfo: Decodable, Equatable {
    let caseId: String
    let title: String
    let level: String
    let briefing: String
    let startedAt: Double
    let endsAt: Double
    let minuteMs: Double
    let suspects: [Suspect]
    let methods: [String]
    let motives: [String]
    let myRole: String              // "detektyw" | "geniusz" | "tajniak"
    let myFacts: [String]
    let envelopes: [Envelope]
    let shot: ShotPublic
    let myVote: Vote?
    let votesCast: Int
    let secret: Secret?
}

struct Suspect: Decodable, Equatable, Identifiable {
    let slot: String
    let name: String
    let role: String
    let isPlayer: Bool
    let traits: [Trait]
    var id: String { slot }
}

struct Trait: Decodable, Equatable, Hashable {
    let label: String
    let value: String
}

struct Envelope: Decodable, Equatable, Identifiable {
    let key: String
    let unlockAt: Double
    let text: String?
    var id: String { key }
}

/// Publicznie widać tylko pudło Tajniaka (wtedy jest superpodpowiedź). Trafienie jest ciche.
struct ShotPublic: Decodable, Equatable {
    let missed: Bool
    let superHint: String?
}

struct Vote: Codable, Equatable {
    let kto: String
    let jak: String
    let dlaczego: String
}

struct Secret: Decodable, Equatable {
    let kind: String                // "geniusz" | "tajniak"
    let hints: [Hint]?
    let solution: TajniakSolution?
    let fakeFact: String?
    let arguments: [String]?
    let shotAvailableAt: Double?
    let canShoot: Bool?
    let shotTarget: String?
    let shotHit: Bool?
}

struct Hint: Decodable, Equatable, Identifiable {
    let minute: Int
    let unlockAt: Double
    let text: String?
    var id: Int { minute }
}

struct TajniakSolution: Decodable, Equatable {
    let kto: String
    let jak: String
    let dlaczego: String
}

struct ResultInfo: Decodable, Equatable {
    let winner: String              // "detektywi" | "tajniak"
    let score: Int
    let accused: Accused
    let correct: Correct
    let votesCast: Int
    let solution: FullSolution
    let tajniak: String?
    let geniusz: String?
    let shot: ResultShot?
}

struct Accused: Decodable, Equatable {
    let kto: String?
    let ktoName: String?
    let jak: String?
    let dlaczego: String?
    let tie: Bool
}

struct Correct: Decodable, Equatable {
    let kto: Bool
    let jak: Bool
    let dlaczego: Bool
}

struct FullSolution: Decodable, Equatable {
    let kto: String
    let ktoName: String
    let jak: String
    let dlaczego: String
    let opis: String
    let tok: String
}

struct ResultShot: Decodable, Equatable {
    let target: String?
    let hit: Bool
}

struct JoinResponse: Decodable {
    let code: String
    let playerId: String
    let token: String
}

struct APIErrorBody: Decodable {
    let error: String
    let message: String
}

enum Gender: String, CaseIterable, Identifiable {
    case m, f
    var id: String { rawValue }
    var label: String { self == .m ? "On" : "Ona" }
}

enum Level: String, CaseIterable, Identifiable {
    case latwa = "łatwa", srednia = "średnia", trudna = "trudna", ekspert = "ekspert"
    var id: String { rawValue }
    var label: String { rawValue.prefix(1).uppercased() + rawValue.dropFirst() }
}
