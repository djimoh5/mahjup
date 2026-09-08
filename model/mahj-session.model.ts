import { authid, uniqueid } from './id.model';

export type LeagueSessionRequestStatus = 'pending' | 'approved' | 'rejected';

export interface MahjSession {
    oid: uniqueid;
    userId?: string;
    dateTime: string;     // YYYY-MM-DDTHH:mm
    title?: string;
    players: authid[];
    notes?: string;
    leagueId?: uniqueid;
    leagueRequestStatus?: LeagueSessionRequestStatus; // set when leagueId was attached via a RequiresApproval request
    _ts?: number;
    _tsu?: number;
}
