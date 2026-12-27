import { Bootstrap, Injectable } from '../config/bootstrap';
import { ApiResponse, BaseService } from './base.service';
import { AppService } from './app.service';
import { AuthService } from './auth.service';

import { LeagueRepository } from '../repository/league.repository';
import { LeagueMembershipRepository } from '../repository/league-membership.repository';
import { LeagueAddRequestRepository } from '../repository/league-add-request.repository';
import { MahjSessionRepository } from '../repository/mahj-session.repository';
import { GameRepository } from '../repository/game.repository';

import { League, LeagueMembership, LeagueSessionPermission, LeagueVisibility, LeagueStats, LeagueMemberStat, LeagueSessionGames, LeagueGameEdit } from '../../model/league.model';
import { GameRecord } from '../../model/game.model';
import { authid, uniqueid } from '../../model/id.model';
import { Common } from '../../utility/common';

@Injectable()
@Bootstrap()
export class LeagueService extends BaseService {
    constructor(
        protected appService: AppService,
        private authService: AuthService,
        private leagueRepository: LeagueRepository,
        private leagueMembershipRepository: LeagueMembershipRepository,
        private leagueAddRequestRepository: LeagueAddRequestRepository,
        private mahjSessionRepository: MahjSessionRepository,
        private gameRepository: GameRepository,
    ) {
        super(appService);
    }

    async createLeague(ownerId: authid, input: { title: string; description?: string; visibility: LeagueVisibility; sessionPermission: LeagueSessionPermission }): Promise<ApiResponse<League>> {
        if (!input.title || !input.title.trim()) {
            return new ApiResponse(false, null, 'title is required');
        }

        const league: League = {
            oid: Common.uniqueId(),
            ownerId,
            title: input.title.trim(),
            description: input.description?.trim() || undefined,
            visibility: input.visibility === LeagueVisibility.Private ? LeagueVisibility.Private : LeagueVisibility.Public,
            sessionPermission: input.sessionPermission ?? LeagueSessionPermission.OwnerOnly,
            joinCode: await this.generateJoinCode(),
            memberCount: 1,
        };

        await this.leagueRepository.save(league);
        await this.leagueMembershipRepository.save({
            oid: Common.uniqueId(),
            leagueId: league.oid,
            userId: ownerId,
            role: 'owner',
            joinedAt: Date.now(),
        });

        return new ApiResponse(true, league);
    }

    async updateLeague(leagueId: string, ownerId: authid, patch: Partial<Pick<League, 'title' | 'description' | 'visibility' | 'sessionPermission'>>): Promise<ApiResponse<League>> {
        const league = await this.leagueRepository.getByOid(leagueId);
        if (!league) return new ApiResponse(false, null, 'league not found');
        if (league.ownerId !== ownerId) return new ApiResponse(false, null, 'forbidden');

        if (patch.title !== undefined) {
            if (!patch.title.trim()) return new ApiResponse(false, null, 'title is required');
            league.title = patch.title.trim();
        }
        if (patch.description !== undefined) league.description = patch.description?.trim() || null;
        if (patch.visibility !== undefined) league.visibility = patch.visibility;
        if (patch.sessionPermission !== undefined) league.sessionPermission = patch.sessionPermission;

        await this.leagueRepository.save(league);
        return new ApiResponse(true, league);
    }

    async deleteLeague(leagueId: string, ownerId: authid): Promise<ApiResponse<null>> {
        const league = await this.leagueRepository.getByOid(leagueId);
        if (!league) return new ApiResponse(false, null, 'league not found');
        if (league.ownerId !== ownerId) return new ApiResponse(false, null, 'forbidden');

        const sessions = await this.mahjSessionRepository.getByLeague(leagueId);
        await Promise.all(sessions.map(s => this.mahjSessionRepository.save({ ...s, leagueId: null, leagueRequestStatus: null })));

        await this.leagueMembershipRepository.removeByLeague(leagueId);
        await this.leagueRepository.remove(leagueId);
        return new ApiResponse(true, null);
    }

    async listPublicLeagues(): Promise<ApiResponse<League[]>> {
        const leagues = await this.leagueRepository.getPublic();
        leagues.sort((a, b) => (b.memberCount ?? 0) - (a.memberCount ?? 0));
        return new ApiResponse(true, leagues);
    }

    async listMine(userId: authid): Promise<ApiResponse<League[]>> {
        const memberships = await this.leagueMembershipRepository.getByUser(userId);
        if (!memberships.length) return new ApiResponse(true, []);
        const leagues = await this.leagueRepository.getByOids(memberships.map(m => m.leagueId as string));
        return new ApiResponse(true, leagues);
    }

    async getLeague(leagueId: string, userId: authid): Promise<ApiResponse<{ league: League; membership: LeagueMembership | null }>> {
        const league = await this.leagueRepository.getByOid(leagueId);
        if (!league) return new ApiResponse(false, null, 'league not found');

        const membership = await this.leagueMembershipRepository.getByLeagueAndUser(leagueId, userId) ?? null;
        if (league.visibility === LeagueVisibility.Private && !membership) {
            return new ApiResponse(false, null, 'forbidden');
        }

        return new ApiResponse(true, { league, membership });
    }

    async getMembers(leagueId: string, userId: authid) {
        const membership = await this.leagueMembershipRepository.getByLeagueAndUser(leagueId, userId);
        if (!membership) return new ApiResponse(false, null, 'forbidden');

        const memberships = await this.leagueMembershipRepository.getByLeague(leagueId);
        const usersResult = await this.authService.getUsersByOids(memberships.map(m => m.userId as string));
        const userMap = Common.arrayToHashTable(usersResult.data ?? [], 'oid');

        const members = memberships.map(m => ({
            ...userMap[m.userId as string],
            oid: m.userId,
            role: m.role,
            joinedAt: m.joinedAt,
        }));

        return new ApiResponse(true, members);
    }

    async joinByCode(userId: authid, code: string): Promise<ApiResponse<League>> {
        const league = await this.leagueRepository.getByJoinCode(code?.trim().toUpperCase());
        if (!league) return new ApiResponse(false, null, 'invalid join code');

        await this.addMember(league, userId);
        return new ApiResponse(true, league);
    }

    async joinPublic(userId: authid, leagueId: string): Promise<ApiResponse<League>> {
        const league = await this.leagueRepository.getByOid(leagueId);
        if (!league) return new ApiResponse(false, null, 'league not found');
        if (league.visibility !== LeagueVisibility.Public) return new ApiResponse(false, null, 'this league requires a join code or invite');

        await this.addMember(league, userId);
        return new ApiResponse(true, league);
    }

    async joinViaInvite(userId: authid, leagueId: uniqueid): Promise<void> {
        const league = await this.leagueRepository.getByOid(leagueId as string);
        if (!league) return;
        await this.addMember(league, userId);
    }

    private async addMember(league: League, userId: authid): Promise<void> {
        const existing = await this.leagueMembershipRepository.getByLeagueAndUser(league.oid as string, userId);
        if (existing) return;

        await this.leagueMembershipRepository.save({
            oid: Common.uniqueId(),
            leagueId: league.oid,
            userId,
            role: 'member',
            joinedAt: Date.now(),
        });

        league.memberCount = (league.memberCount ?? 0) + 1;
        await this.leagueRepository.save(league);
    }

    async leaveLeague(userId: authid, leagueId: string): Promise<ApiResponse<null>> {
        const league = await this.leagueRepository.getByOid(leagueId);
        if (!league) return new ApiResponse(false, null, 'league not found');
        if (league.ownerId === userId) return new ApiResponse(false, null, 'the owner cannot leave — delete the league instead');

        const membership = await this.leagueMembershipRepository.getByLeagueAndUser(leagueId, userId);
        if (!membership) return new ApiResponse(false, null, 'not a member');

        await this.leagueMembershipRepository.removeByLeagueAndUser(leagueId, userId);
        league.memberCount = Math.max(0, (league.memberCount ?? 1) - 1);
        await this.leagueRepository.save(league);
        return new ApiResponse(true, null);
    }

    async inviteToLeague(ownerId: authid, ownerName: string, leagueId: string, email: string): Promise<ApiResponse<{ oid: string }>> {
        const league = await this.leagueRepository.getByOid(leagueId);
        if (!league) return new ApiResponse(false, null, 'league not found');
        if (league.ownerId !== ownerId) return new ApiResponse(false, null, 'forbidden');

        return this.authService.invite(email, ownerId, ownerName, true, league.oid, league.title);
    }

    async requestAddSession(userId: authid, leagueId: string, sessionId: string): Promise<ApiResponse<null>> {
        const league = await this.leagueRepository.getByOid(leagueId);
        if (!league) return new ApiResponse(false, null, 'league not found');

        const isOwner = league.ownerId === userId;
        const membership = await this.leagueMembershipRepository.getByLeagueAndUser(leagueId, userId);
        if (!isOwner && !membership) return new ApiResponse(false, null, 'forbidden');

        const session = await this.mahjSessionRepository.getByOid(sessionId);
        if (!session) return new ApiResponse(false, null, 'session not found');
        if (session.userId !== userId) return new ApiResponse(false, null, 'only the session creator can add it to a league');
        if (session.leagueId) return new ApiResponse(false, null, 'session already belongs to a league');

        if (!isOwner && league.sessionPermission === LeagueSessionPermission.OwnerOnly) {
            return new ApiResponse(false, null, 'only the league owner can add sessions to this league');
        }

        if (!isOwner && league.sessionPermission === LeagueSessionPermission.RequiresApproval) {
            await this.leagueAddRequestRepository.save({
                oid: Common.uniqueId(),
                leagueId: league.oid,
                sessionId: session.oid,
                requestedBy: userId,
                status: 'pending',
            });
            session.leagueId = league.oid;
            session.leagueRequestStatus = 'pending';
            await this.mahjSessionRepository.save(session);
            return new ApiResponse(true, null, 'Request sent — waiting on the league owner to approve.');
        }

        session.leagueId = league.oid;
        session.leagueRequestStatus = null;
        await this.mahjSessionRepository.save(session);
        return new ApiResponse(true, null);
    }

    async removeSessionFromLeague(userId: authid, sessionId: string): Promise<ApiResponse<null>> {
        const session = await this.mahjSessionRepository.getByOid(sessionId);
        if (!session) return new ApiResponse(false, null, 'session not found');
        if (!session.leagueId) return new ApiResponse(true, null);

        const league = await this.leagueRepository.getByOid(session.leagueId as string);
        if (session.userId !== userId && league?.ownerId !== userId) {
            return new ApiResponse(false, null, 'forbidden');
        }

        const pendingRequest = await this.leagueAddRequestRepository.getBySession(sessionId);
        if (pendingRequest) {
            pendingRequest.status = 'rejected';
            await this.leagueAddRequestRepository.save(pendingRequest);
        }

        session.leagueId = null; // null, not undefined: the Mongo client ignores undefined, so the old value would stay
        session.leagueRequestStatus = null;
        await this.mahjSessionRepository.save(session);
        return new ApiResponse(true, null);
    }

    async getPendingRequests(leagueId: string, ownerId: authid) {
        const league = await this.leagueRepository.getByOid(leagueId);
        if (!league) return new ApiResponse(false, null, 'league not found');
        if (league.ownerId !== ownerId) return new ApiResponse(false, null, 'forbidden');

        const requests = await this.leagueAddRequestRepository.getPendingByLeague(leagueId);
        if (!requests.length) return new ApiResponse(true, []);

        const sessions = await this.mahjSessionRepository.getByOids(requests.map(r => r.sessionId as string));
        const sessionMap = Common.arrayToHashTable(sessions, 'oid');
        const usersResult = await this.authService.getUsersByOids(requests.map(r => r.requestedBy as string));
        const userMap = Common.arrayToHashTable(usersResult.data ?? [], 'oid');

        const enriched = requests.map(r => ({
            request: r,
            session: sessionMap[r.sessionId as string],
            requestedByUser: userMap[r.requestedBy as string],
        }));

        return new ApiResponse(true, enriched);
    }

    async approveAddRequest(requestId: string, ownerId: authid): Promise<ApiResponse<null>> {
        const request = await this.leagueAddRequestRepository.getByOid(requestId);
        if (!request || request.status !== 'pending') return new ApiResponse(false, null, 'request not found');

        const league = await this.leagueRepository.getByOid(request.leagueId as string);
        if (!league || league.ownerId !== ownerId) return new ApiResponse(false, null, 'forbidden');

        request.status = 'approved';
        await this.leagueAddRequestRepository.save(request);

        const session = await this.mahjSessionRepository.getByOid(request.sessionId as string);
        if (session) {
            session.leagueRequestStatus = 'approved';
            await this.mahjSessionRepository.save(session);
        }

        return new ApiResponse(true, null);
    }

    async rejectAddRequest(requestId: string, ownerId: authid): Promise<ApiResponse<null>> {
        const request = await this.leagueAddRequestRepository.getByOid(requestId);
        if (!request || request.status !== 'pending') return new ApiResponse(false, null, 'request not found');

        const league = await this.leagueRepository.getByOid(request.leagueId as string);
        if (!league || league.ownerId !== ownerId) return new ApiResponse(false, null, 'forbidden');

        request.status = 'rejected';
        await this.leagueAddRequestRepository.save(request);

        const session = await this.mahjSessionRepository.getByOid(request.sessionId as string);
        if (session) {
            session.leagueId = null; // null, not undefined: the Mongo client ignores undefined, so the old value would stay
            session.leagueRequestStatus = null;
            await this.mahjSessionRepository.save(session);
        }

        return new ApiResponse(true, null);
    }

    async getLeagueStats(leagueId: string, userId: authid): Promise<ApiResponse<LeagueStats>> {
        const league = await this.leagueRepository.getByOid(leagueId);
        if (!league) return new ApiResponse(false, null, 'league not found');
        const membership = await this.leagueMembershipRepository.getByLeagueAndUser(leagueId, userId);
        if (!membership) return new ApiResponse(false, null, 'forbidden');

        const sessions = await this.getCountedSessions(leagueId);
        const sessionIds = sessions.map(s => s.oid as string);
        const records = sessionIds.length ? await this.gameRepository.getBySessions(sessionIds) : [];

        const memberships = await this.leagueMembershipRepository.getByLeague(leagueId);
        const usersResult = await this.authService.getUsersByOids(memberships.map(m => m.userId as string));
        const userMap = Common.arrayToHashTable(usersResult.data ?? [], 'oid');

        const members: LeagueMemberStat[] = memberships.map(m => {
            const user = userMap[m.userId as string];
            const played = records.filter(r => (r.players ?? []).some(p => p.userId === m.userId));
            const wins = played.filter(r => (r.players ?? []).some(p => p.userId === m.userId && p.isWinner));
            const winPoints = wins.map(r => r.players.find(p => p.userId === m.userId && p.isWinner)?.score ?? 0);
            const avgWinPoints = winPoints.length ? Math.round(winPoints.reduce((a, b) => a + b, 0) / winPoints.length) : 0;

            return {
                userId: m.userId,
                username: user?.username ?? 'Unknown',
                firstName: user?.firstName,
                lastName: user?.lastName,
                gamesPlayed: played.length,
                wins: wins.length,
                winRate: played.length ? Math.round((wins.length / played.length) * 100) : 0,
                avgWinPoints,
                points: winPoints.reduce((a, b) => a + b, 0) + (m.bonusPoints ?? 0),
                bonusPoints: m.bonusPoints,
                bonusNote: m.bonusNote,
            };
        });

        members.sort((a, b) => b.points - a.points || b.wins - a.wins || b.winRate - a.winRate);

        return new ApiResponse(true, { leagueId: league.oid, sessionCount: sessions.length, gameCount: records.length, members });
    }

    /** Every counted game, newest session first, reduced to who played, who won and with what hand. Members only. */
    async getLeagueGames(leagueId: string, userId: authid): Promise<ApiResponse<LeagueSessionGames[]>> {
        const membership = await this.leagueMembershipRepository.getByLeagueAndUser(leagueId, userId);
        if (!membership) return new ApiResponse(false, null, 'forbidden');

        const sessions = await this.getCountedSessions(leagueId);
        if (!sessions.length) return new ApiResponse(true, []);

        const allRecords = await this.gameRepository.getBySessions(sessions.map(s => s.oid as string));
        const records = allRecords.filter(r => (r.players ?? []).some(p => p.userId)); // skip games nobody was added to
        const playerIds = [...new Set(records.flatMap(r => r.players.map(p => p.userId)).filter(id => !!id))];
        const usersResult = await this.authService.getUsersByOids(playerIds);
        const userMap = Common.arrayToHashTable(usersResult.data ?? [], 'oid');

        // Usernames are email addresses, so only ever send the part before the @
        const nameOf = (id: string): string => {
            const user = userMap[id];
            return [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.username?.split('@')[0] || 'Unknown player';
        };

        const data: LeagueSessionGames[] = sessions
            .sort((a, b) => b.dateTime.localeCompare(a.dateTime))
            .map(s => ({
                sessionId: s.oid,
                title: s.title,
                dateTime: s.dateTime,
                games: records
                    .filter(r => r.sessionId === s.oid)
                    .sort((a, b) => (a._ts ?? 0) - (b._ts ?? 0))
                    .map(r => {
                        const winner = r.players.find(p => p.isWinner);
                        return {
                            oid: r.oid,
                            players: r.players.filter(p => p.userId).map(p => ({ userId: p.userId, name: nameOf(p.userId) })),
                            winner: winner && { name: nameOf(winner.userId), category: winner.category, hand: winner.hand, variant: winner.variant, score: winner.score ?? 0 },
                        };
                    }),
            }))
            .filter(s => s.games.length > 0);

        return new ApiResponse(true, data);
    }

    async adjustPoints(ownerId: authid, leagueId: string, memberId: string, points: number, note?: string): Promise<ApiResponse<null>> {
        const league = await this.leagueRepository.getByOid(leagueId);
        if (!league) return new ApiResponse(false, null, 'league not found');
        if (league.ownerId !== ownerId) return new ApiResponse(false, null, 'forbidden');
        if (!Number.isInteger(points) || Math.abs(points) > 100000) return new ApiResponse(false, null, 'points must be a whole number');

        const membership = await this.leagueMembershipRepository.getByLeagueAndUser(leagueId, memberId);
        if (!membership) return new ApiResponse(false, null, 'not a member');

        membership.bonusPoints = points;
        membership.bonusNote = points && typeof note === 'string' ? note.trim().slice(0, 100) : '';
        await this.leagueMembershipRepository.save(membership);
        return new ApiResponse(true, null);
    }

    async removeMember(ownerId: authid, leagueId: string, memberId: string): Promise<ApiResponse<null>> {
        const league = await this.leagueRepository.getByOid(leagueId);
        if (!league) return new ApiResponse(false, null, 'league not found');
        if (league.ownerId !== ownerId) return new ApiResponse(false, null, 'forbidden');

        return this.leaveLeague(memberId as authid, leagueId); // also refuses to remove the owner
    }

    /** Lets the owner correct the result of any game that counts toward the league. Changes the game itself. */
    async updateGame(ownerId: authid, leagueId: string, gameId: string, edit: LeagueGameEdit): Promise<ApiResponse<GameRecord>> {
        const league = await this.leagueRepository.getByOid(leagueId);
        if (!league) return new ApiResponse(false, null, 'league not found');
        if (league.ownerId !== ownerId) return new ApiResponse(false, null, 'forbidden');

        const record = await this.gameRepository.getByOid(gameId);
        const sessions = await this.getCountedSessions(leagueId);
        if (!record || !sessions.some(s => s.oid === record.sessionId)) return new ApiResponse(false, null, 'game not found in this league');

        const { winnerId, category, hand, variant, jokers, score } = edit;
        if (winnerId) {
            if (!(record.players ?? []).some(p => p.userId === winnerId)) return new ApiResponse(false, null, 'the winner must be one of the players');
            if (typeof category !== 'string' || typeof hand !== 'string') return new ApiResponse(false, null, 'invalid hand');
            if (!Number.isInteger(jokers) || jokers < 0 || jokers > 8) return new ApiResponse(false, null, 'invalid number of jokers');
            if (!Number.isInteger(score) || score < 0 || score > 10000) return new ApiResponse(false, null, 'points must be a whole number');
        }

        record.players = (record.players ?? []).map(p => {
            if (winnerId && p.userId === winnerId) {
                return { ...p, isWinner: true, category, hand, variant: variant === 's2' ? 's2' : undefined, jokers, score };
            }
            return p.isWinner ? { ...p, isWinner: false, score: 0 } : p;
        });
        await this.gameRepository.save(record);
        return new ApiResponse(true, await this.gameRepository.getByOid(gameId));
    }

    // Sessions still waiting for the owner's approval don't count
    private async getCountedSessions(leagueId: string) {
        const sessions = await this.mahjSessionRepository.getByLeague(leagueId);
        return sessions.filter(s => !s.leagueRequestStatus || s.leagueRequestStatus === 'approved');
    }

    private async generateJoinCode(): Promise<string> {
        for (let attempt = 0; attempt < 5; attempt++) {
            const code = Common.uniqueId().split('-')[0].toUpperCase();
            const existing = await this.leagueRepository.getByJoinCode(code);
            if (!existing) return code;
        }
        return Common.uniqueId().toUpperCase();
    }
}
