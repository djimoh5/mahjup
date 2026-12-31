
import { Bootstrap, Injectable } from '../config/bootstrap';
import { AuthRepository } from '../repository/auth.repository';
import { InviteRepository } from '../repository/invite.repository';
import { LoginCodeRepository } from '../repository/login-code.repository';
import { UserProfileRepository } from '../repository/user-profile.repository';

import { ApiResponse, BaseService } from './base.service';
import { AppService } from './app.service';
import { EmailService } from './email.service';

import { UserAuth } from '../../model/auth.model';
import { UserProfile, UserSummary } from '../../model/user.model';
import { Invite } from '../../model/invite.model';
import { LoginCode, LoginCodePurpose } from '../../model/auth.model';
import { EmailTemplate, EmailTemplateTypes } from '../../model/email.model';
import { PasswordUtility } from '../../utility/password.utility';
import { Config } from '../config/config';
import { Common } from '../../utility/common';
import { authid, uniqueid } from '../../model/id.model';

const bcrypt = require('bcrypt');
const speakeasy = require('speakeasy');

@Injectable()
@Bootstrap()
export class AuthService extends BaseService {
    private readonly saltRounds: number;

    constructor(
        protected appService: AppService,
        protected authRepository: AuthRepository,
        protected inviteRepository: InviteRepository,
        protected loginCodeRepository: LoginCodeRepository,
        protected emailService: EmailService,
        protected userProfileRepository: UserProfileRepository
    ) {
        super(appService);

        this.saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS ?? 12);
    }

    private async attachProfile(auth: UserAuth): Promise<void> {
        const profile = await this.userProfileRepository.getByAuthOid(auth.oid);
        if (profile) {
            auth.profile = profile;
        }
    }

    async updateAuth(username: string, password: string, newPassword: string): Promise<ApiResponse<UserAuth>> {
        const existing = await this.authRepository.getByUsernameWithCredentials(username);
        if (existing) {
            const authenticated = await this.authenticate(username, password);
            if(!authenticated.success) {
                return new ApiResponse(false, null, 'unauthorized access');
            }

            if(!PasswordUtility.isPasswordSecure(newPassword)) {
                return new ApiResponse(false, null, PasswordUtility.insecurePasswordMessage(newPassword));
            }

            return this.persistAuth(username, newPassword);
        }

        return new ApiResponse(false, null, 'unauthorized access');
    }

    update(auth: UserAuth) {
        return this.authRepository.update(auth);
    }

    async authenticate(username: string, password: string, create?: boolean, bypassPassword?: boolean): Promise<ApiResponse<UserAuth>> {
        const auth = await this.authRepository.getByUsernameWithCredentials(username);

        if(create) {
            return this.register(auth, username, password);
        }

        return this.login(auth, password, bypassPassword);
    }

    private register(auth: UserAuth, username: string, password: string) {
        if (!auth || (auth.virtual && !auth.guestOf)) {
            if (PasswordUtility.isPasswordSecure(password)) {
                return this.persistAuth(username, password);
            }
            return new ApiResponse(false, null, PasswordUtility.insecurePasswordMessage(password));
        }
        return new ApiResponse(false, null, 'the user already exists');
    }

    private async login(auth: UserAuth, password: string, bypassPassword?: boolean): Promise<ApiResponse<UserAuth>> {
        if (!auth || auth.virtual) {
            return new ApiResponse(false, null, 'username or password incorrect');
        }

        let valid: boolean;
        
        try {
            valid = bypassPassword || await bcrypt.compare(password, auth.password);
        }
        catch(err) {}

        if (!valid) {
            return new ApiResponse(false, null, 'username or password incorrect');
        }
        delete auth.password;
        await this.attachProfile(auth);
        return new ApiResponse(true, auth);
    }

    async requestLoginCode(username: string): Promise<ApiResponse<null>> {
        const auth = await this.authRepository.getByUsername(username);

        if (!auth) {
            return new ApiResponse(true, null, 'If an account exists, a code has been sent.');
        }

        const secret = speakeasy.generateSecret();
        const code: string = speakeasy.totp({ secret: secret.base32, encoding: 'base32' });

        await this.loginCodeRepository.save(new LoginCode(username, secret.base32, LoginCodePurpose.Login));

        const email: EmailTemplate = {
            to: [username],
            subject: 'Your MahjUp login code',
            title: 'Your MahjUp login code',
            content: `<div style="font-size: 16px;">
                Your one-time login code is: <strong>${code}</strong><br><br>
                This code expires in 5 minutes.
            </div>`
        };

        await this.emailService.sendTemplate(email, auth.oid as string);

        return new ApiResponse(true, null, 'If an account exists, a code has been sent.');
    }

    async verifyLoginCode(username: string, code: string): Promise<ApiResponse<UserAuth>> {
        const EXPIRY_MS = 5 * 60 * 1000;
        const loginCode = await this.loginCodeRepository.getByUsername(username);

        if (!loginCode || (Date.now() - loginCode.createdAt) > EXPIRY_MS) {
            return new ApiResponse(false, null, 'Invalid or expired code.');
        }

        const isValid: boolean = speakeasy.totp.verify({
            secret: loginCode.secret,
            encoding: 'base32',
            token: code,
            window: 10
        });

        if (!isValid) {
            return new ApiResponse(false, null, 'Invalid or expired code.');
        }

        loginCode.used = true;
        await this.loginCodeRepository.save(loginCode);

        const auth = await this.authRepository.getByUsername(username);
        if (!auth) {
            return new ApiResponse(false, null, 'Invalid or expired code.');
        }

        await this.attachProfile(auth);
        return new ApiResponse(true, auth);
    }

    async requestPasswordReset(username: string): Promise<ApiResponse<null>> {
        const auth = await this.authRepository.getByUsername(username);

        if (!auth || auth.virtual) {
            return new ApiResponse(true, null, 'If an account exists, a reset code has been sent.');
        }

        const secret = speakeasy.generateSecret();
        const code: string = speakeasy.totp({ secret: secret.base32, encoding: 'base32' });

        await this.loginCodeRepository.save(new LoginCode(username, secret.base32, LoginCodePurpose.PasswordReset));

        console.log(code, secret.base32);
        
        const email: EmailTemplate = {
            to: [username],
            subject: 'Reset your MahjUp password',
            title: 'Reset your MahjUp password',
            content: `<div style="font-size: 16px;">
                Your password reset code is: <strong>${code}</strong><br><br>
                This code expires in 5 minutes. If you did not request a password reset, you can ignore this email.
            </div>`
        };

        await this.emailService.sendTemplate(email, auth.oid as string);

        return new ApiResponse(true, null, 'If an account exists, a reset code has been sent.');
    }

    async resetPassword(username: string, code: string, newPassword: string): Promise<ApiResponse<null>> {
        const EXPIRY_MS = 5 * 60 * 1000;
        const loginCode = await this.loginCodeRepository.getByUsernameForReset(username);

        console.log(loginCode, Date.now() - loginCode.createdAt, EXPIRY_MS);

        if (!loginCode || (Date.now() - loginCode.createdAt) > EXPIRY_MS) {
            return new ApiResponse(false, null, 'Invalid or expired code.');
        }

        const isValid: boolean = speakeasy.totp.verify({
            secret: loginCode.secret,
            encoding: 'base32',
            token: code,
            window: 10
        });

        console.log('isValid', isValid);

        if (!isValid) {
            return new ApiResponse(false, null, 'Invalid or expired code.');
        }

        console.log('newPassword', newPassword);

        if (!PasswordUtility.isPasswordSecure(newPassword)) {
            return new ApiResponse(false, null, PasswordUtility.insecurePasswordMessage(newPassword));
        }

        console.log('done', newPassword);

        loginCode.used = true;
        await this.loginCodeRepository.save(loginCode);
        
        await this.persistAuth(username, newPassword);

        return new ApiResponse(true, null, 'Password has been reset successfully.');
    }

    async invite(username: string, invitedBy: authid, invitedByName: string, sessionless = false, leagueId?: uniqueid, leagueTitle?: string): Promise<ApiResponse<{ oid: string }>> {
        let userAuth = await this.authRepository.getByUsername(username);

        if (!userAuth) {
            userAuth = new UserAuth(username, '');
            userAuth.virtual = true;
            await this.authRepository.update(userAuth);
        }

        const inviteCode = Common.uniqueId();
        const inviteExpiry = Date.now() + (7 * 24 * 60 * 60 * 1000);

        const invite = new Invite(username, inviteCode, inviteExpiry, invitedBy);
        if (leagueId) {
            invite.leagueId = leagueId;
        }
        await this.inviteRepository.save(invite);

        const inviter = await this.userProfileRepository.getByAuthOid(invitedBy);
        if(inviter && (inviter.firstName || inviter.lastName)) {
            invitedByName = `${inviter.firstName || ''} ${inviter.lastName || ''} (${invitedByName})`;
        }

        const joinText = leagueId
            ? `${invitedByName} has invited you to join the "${leagueTitle}" league on MahjUp!`
            : sessionless
                ? `${invitedByName} has invited you to join MahjUp!`
                : `${invitedByName} has invited you to join a session on MahjUp!`;

        const titleText = leagueId
            ? `You've been invited to a league on MahjUp!`
            : sessionless
                ? `You've been invited to MahjUp!`
                : `You've been invited to a game on MahjUp!`;

        const email: EmailTemplate = {
            template: EmailTemplateTypes.MainCTA,
            to: [username],
            subject: titleText,
            title: titleText,
            content: `<div style="text-align: center; font-size: 16px;">
                ${joinText}<br><br>
                Click the button below to get started.<br>
            </div>`,
            buttonText: 'Accept Invite',
            buttonLink: `${Config.APP_URL}/invite?code=${inviteCode}`
        };
        
        await this.emailService.sendTemplate(email, invitedBy);

        return new ApiResponse(true, { oid: userAuth.oid as string });
    }

    /** Adds a player who has no email. They can be picked for games, but can't sign in. */
    async addGuest(name: any, addedBy: authid): Promise<ApiResponse<UserSummary>> {
        name = typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : '';
        if (!name || name.length > 50) {
            return new ApiResponse(false, null, 'Enter a name of up to 50 characters');
        }

        const guest = new UserAuth(`guest-${Common.uniqueId()}`, '');
        guest.virtual = true;
        guest.guestOf = addedBy;
        await this.authRepository.update(guest);

        const [firstName, ...rest] = name.split(' ');
        const profile = new UserProfile();
        profile.oid = Common.uniqueId();
        profile.authOid = guest.oid;
        profile.firstName = firstName;
        profile.lastName = rest.join(' ');
        await this.userProfileRepository.save(profile);

        return new ApiResponse(true, { oid: guest.oid, username: guest.username, firstName, lastName: profile.lastName, virtual: true });
    }

    async getInviteAffiliatedOids(userId: string, username: string): Promise<string[]> {
        const [sentInvites, receivedInvites, guests] = await Promise.all([
            this.inviteRepository.getByInvitedBy(userId),
            this.inviteRepository.getAllByUsername(username),
            this.authRepository.getGuestsOf(userId),
        ]);

        const invitedUsernames = [...new Set((sentInvites ?? []).map(i => i.username))];
        const invitersOids = [...new Set((receivedInvites ?? []).map(i => i.invitedBy))];

        const invitedUsers = invitedUsernames.length
            ? await this.authRepository.getByUsernames(invitedUsernames)
            : [];

        return [...new Set([...invitedUsers.map(u => u.oid as string), ...invitersOids, ...(guests ?? []).map(g => g.oid as string)])];
    }

    async getUsersByOids(oids: string[]): Promise<ApiResponse<UserSummary[]>> {
        if (!oids.length) return new ApiResponse(true, []);
        const users = await this.authRepository.getByOids(oids);
        const profiles = await this.userProfileRepository.getByAuthOids(users.map(u => u.oid));
        const profileMap = Common.arrayToHashTable(profiles, 'authOid');
        const summaries: UserSummary[] = users.map(u => ({
            oid: u.oid,
            username: u.username,
            firstName: profileMap[u.oid]?.firstName,
            lastName: profileMap[u.oid]?.lastName,
            virtual: u.virtual,
        }));
        return new ApiResponse(true, summaries);
    }

    getInviteByCode(code: string): Promise<Invite> {
        return this.inviteRepository.getByCode(code);
    }

    async redeemInviteCode(code: string): Promise<ApiResponse<UserAuth>> {
        const invite = await this.inviteRepository.getByCode(code);
        if (!invite) {
            return new ApiResponse(false, null, 'invalid invite code');
        }
        if (Date.now() > invite.inviteExpiry) {
            return new ApiResponse(false, null, 'invite code has expired');
        }
        const auth = await this.authRepository.getByUsername(invite.username);
        if (!auth) {
            return new ApiResponse(false, null, 'invalid invite code');
        }
        delete auth.virtual;
        await this.authRepository.removeVirtualFlag(auth.oid as string);
        return new ApiResponse(true, auth);
    }

    private async persistAuth(username: string, password: string) {
        const hash = await bcrypt.hash(password, this.saltRounds);
        let auth: UserAuth;

        const existingAuth = await this.authRepository.getByUsernameWithCredentials(username);

        if (existingAuth) {
            existingAuth.password = hash;
            delete existingAuth.virtual;
            auth = await this.authRepository.update(existingAuth);
        } else {
            auth = await this.authRepository.update(new UserAuth(username, hash));
        }
        delete auth.password;
        return new ApiResponse(true, auth);
    }
}