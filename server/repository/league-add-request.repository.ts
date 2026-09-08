import { Bootstrap, Injectable } from '../config/bootstrap';
import { BaseRepository } from './base.repository';
import { LeagueAddRequest } from '../../model/league.model';

@Injectable()
@Bootstrap()
export class LeagueAddRequestRepository extends BaseRepository {
    constructor() {
        super('league_add_request');
    }

    getByOid(oid: string): Promise<LeagueAddRequest> {
        return this.context.findOne({ oid });
    }

    getPendingByLeague(leagueId: string): Promise<LeagueAddRequest[]> {
        return this.context.find({ leagueId, status: 'pending' });
    }

    getBySession(sessionId: string): Promise<LeagueAddRequest> {
        return this.context.findOne({ sessionId, status: 'pending' });
    }

    save(request: LeagueAddRequest): Promise<LeagueAddRequest> {
        return super.updateObject(request);
    }
}
