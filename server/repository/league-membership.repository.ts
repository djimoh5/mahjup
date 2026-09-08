import { Bootstrap, Injectable } from '../config/bootstrap';
import { BaseRepository } from './base.repository';
import { LeagueMembership } from '../../model/league.model';

@Injectable()
@Bootstrap()
export class LeagueMembershipRepository extends BaseRepository {
    constructor() {
        super('league_membership');
    }

    getByLeagueAndUser(leagueId: string, userId: string): Promise<LeagueMembership> {
        return this.context.findOne({ leagueId, userId });
    }

    getByLeague(leagueId: string): Promise<LeagueMembership[]> {
        return this.context.find({ leagueId });
    }

    getByUser(userId: string): Promise<LeagueMembership[]> {
        return this.context.find({ userId });
    }

    save(membership: LeagueMembership): Promise<LeagueMembership> {
        return super.updateObject(membership);
    }

    remove(oid: string): Promise<boolean> {
        return super.removeObject(oid);
    }

    removeByLeagueAndUser(leagueId: string, userId: string): Promise<boolean> {
        return this.context.remove({ leagueId, userId }, null);
    }

    removeByLeague(leagueId: string): Promise<boolean> {
        return this.context.remove({ leagueId }, null);
    }
}
