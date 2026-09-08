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
}

export interface LeagueStats {
    leagueId: uniqueid;
    sessionCount: number;
    gameCount: number;
    members: LeagueMemberStat[];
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
