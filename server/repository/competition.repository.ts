import { Bootstrap, Injectable } from '../config/bootstrap';
import { BaseRepository } from './base.repository';
import { Competition } from '../../model/league.model';

// Schema-only for now — no service/controller wired up yet. See .claude/plans/league-play.md phase 5.
@Injectable()
@Bootstrap()
export class CompetitionRepository extends BaseRepository {
    constructor() {
        super('competition');
    }

    getByOid(oid: string): Promise<Competition> {
        return this.context.findOne({ oid });
    }

    getByLeague(leagueId: string): Promise<Competition[]> {
        return this.context.find({ leagueId });
    }

    save(competition: Competition): Promise<Competition> {
        return super.updateObject(competition);
    }

    remove(oid: string): Promise<boolean> {
        return super.removeObject(oid);
    }
}
