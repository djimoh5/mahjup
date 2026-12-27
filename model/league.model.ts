import { authid, uniqueid } from './id.model';

export enum LeagueVisibility {
    Public = 'public',
    Private = 'private',
}

// Who is allowed to attach a session/game to the league
export enum LeagueSessionPermission {
    OwnerOnly = 1,        // only the league owner can add sessions/games
    RequiresApproval = 2, // any member can propose; owner approves/rejects
    Open = 3,             // any member can add, no approval needed
}

export interface League {
    oid: uniqueid;
    ownerId: authid;
    title: string;
    description?: string;
    visibility: LeagueVisibility;
    sessionPermission: LeagueSessionPermission;
    joinCode: string;
    memberCount: number;
    _ts?: number;
    _tsu?: number;
}

export interface LeagueMembership {
    oid: uniqueid;
    leagueId: uniqueid;
    userId: authid;
    role: 'owner' | 'member';
    joinedAt: number;
    bonusPoints?: number; // manual adjustment by the owner, may be negative
    bonusNote?: string;
}

export type LeagueAddRequestStatus = 'pending' | 'approved' | 'rejected';

// Pending "add session" proposals under LeagueSessionPermission.RequiresApproval
export interface LeagueAddRequest {
    oid: uniqueid;
    leagueId: uniqueid;
    sessionId: uniqueid;
    requestedBy: authid;
    status: LeagueAddRequestStatus;
    _ts?: number;
    _tsu?: number;
}

export interface LeagueMemberStat {
    userId: authid;
    username: string;
    firstName?: string;
    lastName?: string;
    gamesPlayed: number;
    wins: number;
    winRate: number;
    avgWinPoints: number;
    points: number;       // winning scores plus bonusPoints
    bonusPoints?: number;
    bonusNote?: string;
}

export interface LeagueStats {
    leagueId: uniqueid;
    sessionCount: number;
    gameCount: number;
    members: LeagueMemberStat[];
}

// Deliberately minimal: what league members may see of each other's games
export interface LeagueGame {
    oid: uniqueid;
    players: { userId: string; name: string }[];
    winner?: { name: string; category: string; hand: string; variant?: 's2'; score: number };
}

// What a league owner can correct on a game
export interface LeagueGameEdit {
    winnerId: string | null;
    category: string;
    hand: string;
    variant?: 's2';
    jokers: number;
    score: number;
}

export interface LeagueSessionGames {
    sessionId: uniqueid;
    title?: string;
    dateTime: string;
    games: LeagueGame[];
}

// Data model only for now — no bracket/standings logic yet
export interface Competition {
    oid: uniqueid;
    leagueId: uniqueid;
    title: string;
    description?: string;
    type: 'tournament';
    startDate?: string;
    endDate?: string;
    sessionIds: uniqueid[];
    createdBy: authid;
    _ts?: number;
    _tsu?: number;
}
