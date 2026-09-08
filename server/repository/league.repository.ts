import { Bootstrap, Injectable } from '../config/bootstrap';
import { BaseRepository } from './base.repository';
import { League } from '../../model/league.model';

@Injectable()
@Bootstrap()
export class LeagueRepository extends BaseRepository {
    constructor() {
        super('league');
    }

    getByOid(oid: string): Promise<League> {
        return this.context.findOne({ oid });
    }

    getByOids(oids: string[]): Promise<League[]> {
        return this.context.find({ oid: { $in: oids } });
    }

    getByJoinCode(joinCode: string): Promise<League> {
        return this.context.findOne({ joinCode });
    }

    getPublic(): Promise<League[]> {
        return this.context.find({ visibility: 'public' });
    }

    getAll(): Promise<League[]> {
        return this.context.find({});
    }

    save(league: League): Promise<League> {
        return super.updateObject(league);
    }

    remove(oid: string): Promise<boolean> {
        return super.removeObject(oid);
    }
}
