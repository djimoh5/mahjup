import { Common } from "../server/utility/common";
import { authid, uniqueid, AuthId } from "./id.model";
import { UserProfile } from "./user.model";

export class UserAuth {
    oid: authid;
    token?: string;
    virtual?: boolean;
    /** Set on players added by name only, who have no email and can't sign in: the user who added them */
    guestOf?: authid;
    profile?: UserProfile;
    _ts?: number;

    constructor(public username: string, public password: string) {
        this.oid = AuthId(Common.uniqueId());
    }
}

export enum LoginCodePurpose {
    Login = 'login',
    PasswordReset = 'password_reset'
}

export class LoginCode {
    oid: uniqueid;
    username: string;
    secret: string;    // base32 TOTP secret from speakeasy
    createdAt: number; // ms timestamp for 15-min expiry check
    used: boolean;
    purpose: LoginCodePurpose;

    constructor(username: string, secret: string, purpose: LoginCodePurpose) {
        this.oid = Common.uniqueId();
        this.username = username;
        this.secret = secret;
        this.createdAt = Date.now();
        this.used = false;
        this.purpose = purpose;
    }
}
