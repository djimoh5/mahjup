import { Bootstrap, Injectable } from '../config/bootstrap';
import { AppService } from './app.service';
import { BaseService, ApiResponse } from './base.service';
import { LeagueService } from './league.service';
import { AuthRepository } from '../repository/auth.repository';
import { UserProfileRepository } from '../repository/user-profile.repository';
import { MahjSessionRepository } from '../repository/mahj-session.repository';
import { GameRepository } from '../repository/game.repository';
import { GameAnalysisRepository } from '../repository/game-analysis.repository';
import { InviteRepository } from '../repository/invite.repository';
import { LeagueMembershipRepository } from '../repository/league-membership.repository';
import { User, UserSummary } from '../../model/user.model';
import { MahjSession } from '../../model/mahj-session.model';
import { GameRecord } from '../../model/game.model';
import { GameAnalysis } from '../../model/game-analysis.model';
import { Invite } from '../../model/invite.model';
import { authid } from '../../model/id.model';
import { Common } from '../../utility/common';

// Hardcoded until MahjUp has real admin accounts/roles — move to Secrets Manager before production.
const ADMIN_EMAIL = 'admin@mahjup.ai';
const ADMIN_PASSWORD = 'm@h$upmb5$$$!';

export interface AdminData {
    users: UserSummary[];
    sessions: MahjSession[];
    records: GameRecord[];
    analyses: GameAnalysis[];
    invites: Invite[];
}

@Injectable()
@Bootstrap()
export class AdminService extends BaseService {
    constructor(
        protected appService: AppService,
        private authRepository: AuthRepository,
        private userProfileRepository: UserProfileRepository,
        private mahjSessionRepository: MahjSessionRepository,
        private gameRepository: GameRepository,
        private gameAnalysisRepository: GameAnalysisRepository,
        private inviteRepository: InviteRepository,
        private leagueMembershipRepository: LeagueMembershipRepository,
        private leagueService: LeagueService,
    ) {
        super(appService);
    }

    login(email: string, password: string): ApiResponse<User> {
        if (!email || email.trim().toLowerCase() !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
            return new ApiResponse(false, null, 'Invalid email or password');
        }
        return new ApiResponse(true, { oid: 'admin', username: ADMIN_EMAIL, isAdmin: true });
    }

    async getAllData(): Promise<ApiResponse<AdminData>> {
        const [auths, sessions, records, analyses, invites] = await Promise.all([
            this.authRepository.getAll(),
            this.mahjSessionRepository.getAll(),
            this.gameRepository.getAll(),
            this.gameAnalysisRepository.getAll(),
            this.inviteRepository.getAll(),
        ]);

        const profiles = await this.userProfileRepository.getByAuthOids(auths.map(a => a.oid));
        const profileMap = Common.arrayToHashTable(profiles, 'authOid');

        const users: UserSummary[] = auths.map(a => ({
            oid: a.oid,
            username: a.username,
            firstName: profileMap[a.oid]?.firstName,
            lastName: profileMap[a.oid]?.lastName,
            virtual: a.virtual,
            guest: !!a.guestOf,
            _ts: a._ts,
        }));

        return new ApiResponse(true, { users, sessions, records, analyses, invites });
    }

    // Deletes the account itself plus data that's exclusively theirs (AI summaries, invites,
    // league memberships). Sessions/games they created are left in place — those are shared
    // with other players and deleting the account shouldn't wipe out someone else's history.
    async deleteAccount(oid: string): Promise<ApiResponse<null>> {
        const auth = await this.authRepository.getByOid(oid);
        if (!auth) {
            return new ApiResponse(false, null, 'user not found');
        }

        await this.gameAnalysisRepository.removeAllByUser(oid);

        const [sentInvites, receivedInvites] = await Promise.all([
            this.inviteRepository.getByInvitedBy(oid),
            this.inviteRepository.getAllByUsername(auth.username),
        ]);
        const inviteOids = [...new Set([...sentInvites, ...receivedInvites].map(i => i.oid as string))];
        await Promise.all(inviteOids.map(inviteOid => this.inviteRepository.remove(inviteOid)));

        const memberships = await this.leagueMembershipRepository.getByUser(oid);
        await Promise.all(
            memberships
                .filter(m => m.role !== 'owner')
                .map(m => this.leagueService.leaveLeague(oid as authid, m.leagueId as string))
        );

        await this.userProfileRepository.removeByAuthOid(oid as authid);
        await this.authRepository.remove(oid);

        return new ApiResponse(true, null);
    }
}
