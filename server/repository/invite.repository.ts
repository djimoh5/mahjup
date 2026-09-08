import { Bootstrap, Injectable } from '../config/bootstrap';
import { BaseRepository } from './base.repository';
import { Invite } from '../../model/invite.model';

@Injectable()
@Bootstrap()
export class InviteRepository extends BaseRepository {
    constructor() {
        super('invite');
    }

    getByCode(code: string): Promise<Invite> {
        return this.context.findOne({ inviteCode: code });
    }

    getByUsername(username: string): Promise<Invite> {
        return this.context.findOne({ username: username });
    }

    getAllByUsername(username: string): Promise<Invite[]> {
        return this.context.find({ username: username });
    }

    getByInvitedBy(invitedBy: string): Promise<Invite[]> {
        return this.context.find({ invitedBy: invitedBy });
    }

    getAll(): Promise<Invite[]> {
        return this.context.find({});
    }

    save(invite: Invite): Promise<Invite> {
        return super.updateObject(invite);
    }

    remove(oid: string): Promise<boolean> {
        return super.removeObject(oid);
    }
}
