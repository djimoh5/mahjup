import { BaseService } from './base.service';
import type { League, LeagueMembership, LeagueStats, LeagueSessionGames, LeagueGameEdit, LeagueVisibility, LeagueSessionPermission } from '../../model/league.model';
import type { UserSummary } from '../../model/user.model';
import type { GameRecord } from '../../model/game.model';
import type { MahjSession } from '../../model/mahj-session.model';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  msg?: string;
}

export interface LeagueMember extends UserSummary {
  role: 'owner' | 'member';
  joinedAt: number;
}

export interface LeagueAddRequestView {
  request: { oid: string; leagueId: string; sessionId: string; requestedBy: string; status: string };
  session?: MahjSession;
  requestedByUser?: UserSummary;
}

export class LeagueService extends BaseService {
  async getPublic(): Promise<{ leagues: League[]; error?: string }> {
    try {
      const res = await this.get<ApiResponse<League[]>>('/league/public');
      if (res.success && res.data) return { leagues: res.data };
      return { leagues: [], error: res.msg ?? 'Failed to load leagues' };
    } catch {
      return { leagues: [], error: 'Unable to connect, please try again' };
    }
  }

  async getMine(): Promise<{ leagues: League[]; error?: string }> {
    try {
      const res = await this.get<ApiResponse<League[]>>('/league/mine');
      if (res.success && res.data) return { leagues: res.data };
      return { leagues: [], error: res.msg ?? 'Failed to load leagues' };
    } catch {
      return { leagues: [], error: 'Unable to connect, please try again' };
    }
  }

  async getLeague(id: string): Promise<{ league: League | null; membership: LeagueMembership | null; error?: string }> {
    try {
      const res = await this.get<ApiResponse<{ league: League; membership: LeagueMembership | null }>>(`/league/${id}`);
      if (res.success && res.data) return { league: res.data.league, membership: res.data.membership };
      return { league: null, membership: null, error: res.msg ?? 'Failed to load league' };
    } catch {
      return { league: null, membership: null, error: 'Unable to connect, please try again' };
    }
  }

  async getMembers(id: string): Promise<{ members: LeagueMember[]; error?: string }> {
    try {
      const res = await this.get<ApiResponse<LeagueMember[]>>(`/league/${id}/members`);
      if (res.success && res.data) return { members: res.data };
      return { members: [], error: res.msg ?? 'Failed to load members' };
    } catch {
      return { members: [], error: 'Unable to connect, please try again' };
    }
  }

  async create(input: { title: string; description?: string; visibility: LeagueVisibility; sessionPermission: LeagueSessionPermission }): Promise<{ league: League | null; error?: string }> {
    try {
      const res = await this.post<ApiResponse<League>>('/league', input);
      if (res.success && res.data) return { league: res.data };
      return { league: null, error: res.msg ?? 'Failed to create league' };
    } catch {
      return { league: null, error: 'Unable to connect, please try again' };
    }
  }

  async update(id: string, patch: Partial<Pick<League, 'title' | 'description' | 'visibility' | 'sessionPermission'>>): Promise<{ league: League | null; error?: string }> {
    try {
      const res = await this.post<ApiResponse<League>>(`/league/${id}/update`, patch);
      if (res.success && res.data) return { league: res.data };
      return { league: null, error: res.msg ?? 'Failed to update league' };
    } catch {
      return { league: null, error: 'Unable to connect, please try again' };
    }
  }

  async remove(id: string): Promise<{ error?: string }> {
    try {
      const res = await this.delete<ApiResponse<null>>(`/league/${id}`);
      if (res.success) return {};
      return { error: res.msg ?? 'Failed to delete league' };
    } catch {
      return { error: 'Unable to connect, please try again' };
    }
  }

  async joinByCode(code: string): Promise<{ league: League | null; error?: string }> {
    try {
      const res = await this.post<ApiResponse<League>>('/league/join', { code });
      if (res.success && res.data) return { league: res.data };
      return { league: null, error: res.msg ?? 'Failed to join league' };
    } catch {
      return { league: null, error: 'Unable to connect, please try again' };
    }
  }

  async joinPublic(id: string): Promise<{ league: League | null; error?: string }> {
    try {
      const res = await this.post<ApiResponse<League>>(`/league/${id}/join`);
      if (res.success && res.data) return { league: res.data };
      return { league: null, error: res.msg ?? 'Failed to join league' };
    } catch {
      return { league: null, error: 'Unable to connect, please try again' };
    }
  }

  async invite(id: string, email: string): Promise<{ error?: string }> {
    try {
      const res = await this.post<ApiResponse<{ oid: string }>>(`/league/${id}/invite`, { email });
      if (res.success) return {};
      return { error: res.msg ?? 'Failed to send invite' };
    } catch {
      return { error: 'Unable to connect, please try again' };
    }
  }

  async leave(id: string): Promise<{ error?: string }> {
    try {
      const res = await this.post<ApiResponse<null>>(`/league/${id}/leave`);
      if (res.success) return {};
      return { error: res.msg ?? 'Failed to leave league' };
    } catch {
      return { error: 'Unable to connect, please try again' };
    }
  }

  async getStats(id: string): Promise<{ stats: LeagueStats | null; error?: string }> {
    try {
      const res = await this.get<ApiResponse<LeagueStats>>(`/league/${id}/stats`);
      if (res.success && res.data) return { stats: res.data };
      return { stats: null, error: res.msg ?? 'Failed to load stats' };
    } catch {
      return { stats: null, error: 'Unable to connect, please try again' };
    }
  }

  async getGames(id: string): Promise<{ sessions: LeagueSessionGames[]; error?: string }> {
    try {
      const res = await this.get<ApiResponse<LeagueSessionGames[]>>(`/league/${id}/games`);
      if (res.success && res.data) return { sessions: res.data };
      return { sessions: [], error: res.msg ?? 'Failed to load games' };
    } catch {
      return { sessions: [], error: 'Unable to connect, please try again' };
    }
  }

  async updateGame(id: string, gameId: string, edit: LeagueGameEdit): Promise<{ record: GameRecord | null; error?: string }> {
    try {
      const res = await this.post<ApiResponse<GameRecord>>(`/league/${id}/games/${gameId}`, edit);
      if (res.success && res.data) return { record: res.data };
      return { record: null, error: res.msg ?? 'Failed to save game' };
    } catch {
      return { record: null, error: 'Unable to connect, please try again' };
    }
  }

  async adjustPoints(id: string, userId: string, points: number, note: string): Promise<{ error?: string }> {
    try {
      const res = await this.post<ApiResponse<null>>(`/league/${id}/members/${userId}/points`, { points, note });
      if (res.success) return {};
      return { error: res.msg ?? 'Failed to adjust points' };
    } catch {
      return { error: 'Unable to connect, please try again' };
    }
  }

  async removeMember(id: string, userId: string): Promise<{ error?: string }> {
    try {
      const res = await this.delete<ApiResponse<null>>(`/league/${id}/members/${userId}`);
      if (res.success) return {};
      return { error: res.msg ?? 'Failed to remove member' };
    } catch {
      return { error: 'Unable to connect, please try again' };
    }
  }

  async getRequests(id: string): Promise<{ requests: LeagueAddRequestView[]; error?: string }> {
    try {
      const res = await this.get<ApiResponse<LeagueAddRequestView[]>>(`/league/${id}/requests`);
      if (res.success && res.data) return { requests: res.data };
      return { requests: [], error: res.msg ?? 'Failed to load requests' };
    } catch {
      return { requests: [], error: 'Unable to connect, please try again' };
    }
  }

  async approveRequest(id: string, requestId: string): Promise<{ error?: string }> {
    try {
      const res = await this.post<ApiResponse<null>>(`/league/${id}/requests/${requestId}/approve`);
      if (res.success) return {};
      return { error: res.msg ?? 'Failed to approve request' };
    } catch {
      return { error: 'Unable to connect, please try again' };
    }
  }

  async rejectRequest(id: string, requestId: string): Promise<{ error?: string }> {
    try {
      const res = await this.post<ApiResponse<null>>(`/league/${id}/requests/${requestId}/reject`);
      if (res.success) return {};
      return { error: res.msg ?? 'Failed to reject request' };
    } catch {
      return { error: 'Unable to connect, please try again' };
    }
  }

  async addSession(leagueId: string, sessionId: string): Promise<{ error?: string; msg?: string }> {
    try {
      const res = await this.post<ApiResponse<null>>(`/league/${leagueId}/sessions`, { sessionId });
      if (res.success) return { msg: res.msg };
      return { error: res.msg ?? 'Failed to add session to league' };
    } catch {
      return { error: 'Unable to connect, please try again' };
    }
  }

  async removeSession(sessionId: string): Promise<{ error?: string }> {
    try {
      const res = await this.delete<ApiResponse<null>>(`/league/session/${sessionId}`);
      if (res.success) return {};
      return { error: res.msg ?? 'Failed to remove session from league' };
    } catch {
      return { error: 'Unable to connect, please try again' };
    }
  }
}

export const leagueService = new LeagueService();
