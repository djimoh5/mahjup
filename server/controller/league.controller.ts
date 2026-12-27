import { BaseController, Post, Get, Delete, Request, Response } from './base.controller';

import { Bootstrap, Injectable } from '../config/bootstrap';

import { LeagueService } from '../service/league.service';
import { LeagueVisibility, LeagueSessionPermission } from '../../model/league.model';
import { authid } from '../../model/id.model';

@Injectable()
@Bootstrap()
export class LeagueController extends BaseController {
    constructor(private leagueService: LeagueService) {
        super();
    }

    async init(_req: Request) {

    }

    @Get('public')
    async publicLeagues(_req: Request, res: Response) {
        const data = await this.leagueService.listPublicLeagues();
        res.send(data);
    }

    @Get('mine')
    async mine(req: Request, res: Response) {
        const data = await this.leagueService.listMine(req.session.user.oid as authid);
        res.send(data);
    }

    @Post('index')
    async create(req: Request, res: Response) {
        const { title, description, visibility, sessionPermission } = req.body;
        if (!title) return this.sendError(res, 'title is required');

        const data = await this.leagueService.createLeague(req.session.user.oid as authid, {
            title,
            description,
            visibility: visibility === LeagueVisibility.Private ? LeagueVisibility.Private : LeagueVisibility.Public,
            sessionPermission: sessionPermission ?? LeagueSessionPermission.OwnerOnly,
        });
        res.send(data);
    }

    @Get(':id')
    async getLeague(req: Request, res: Response) {
        const data = await this.leagueService.getLeague(req.params.id, req.session.user.oid as authid);
        res.send(data);
    }

    @Post(':id/update')
    async update(req: Request, res: Response) {
        const data = await this.leagueService.updateLeague(req.params.id, req.session.user.oid as authid, req.body);
        res.send(data);
    }

    @Delete(':id')
    async remove(req: Request, res: Response) {
        const data = await this.leagueService.deleteLeague(req.params.id, req.session.user.oid as authid);
        res.send(data);
    }

    @Get(':id/members')
    async members(req: Request, res: Response) {
        const data = await this.leagueService.getMembers(req.params.id, req.session.user.oid as authid);
        res.send(data);
    }

    @Post('join')
    async joinByCode(req: Request, res: Response) {
        const { code } = req.body;
        if (!code) return this.sendError(res, 'code is required');
        const data = await this.leagueService.joinByCode(req.session.user.oid as authid, code);
        res.send(data);
    }

    @Post(':id/join')
    async join(req: Request, res: Response) {
        const data = await this.leagueService.joinPublic(req.session.user.oid as authid, req.params.id);
        res.send(data);
    }

    @Post(':id/invite')
    async invite(req: Request, res: Response) {
        const { email } = req.body;
        if (!email) return this.sendError(res, 'email is required');
        const data = await this.leagueService.inviteToLeague(req.session.user.oid as authid, req.session.user.username, req.params.id, email);
        res.send(data);
    }

    @Post(':id/leave')
    async leave(req: Request, res: Response) {
        const data = await this.leagueService.leaveLeague(req.session.user.oid as authid, req.params.id);
        res.send(data);
    }

    @Get(':id/stats')
    async stats(req: Request, res: Response) {
        const data = await this.leagueService.getLeagueStats(req.params.id, req.session.user.oid as authid);
        res.send(data);
    }

    @Get(':id/games')
    async games(req: Request, res: Response) {
        const data = await this.leagueService.getLeagueGames(req.params.id, req.session.user.oid as authid);
        res.send(data);
    }

    @Post(':id/games/:gameid')
    async updateGame(req: Request, res: Response) {
        const data = await this.leagueService.updateGame(req.session.user.oid as authid, req.params.id, req.params.gameid, req.body);
        res.send(data);
    }

    @Post(':id/members/:userid/points')
    async adjustPoints(req: Request, res: Response) {
        const data = await this.leagueService.adjustPoints(req.session.user.oid as authid, req.params.id, req.params.userid, req.body.points, req.body.note);
        res.send(data);
    }

    @Delete(':id/members/:userid')
    async removeMember(req: Request, res: Response) {
        const data = await this.leagueService.removeMember(req.session.user.oid as authid, req.params.id, req.params.userid);
        res.send(data);
    }

    @Get(':id/requests')
    async requests(req: Request, res: Response) {
        const data = await this.leagueService.getPendingRequests(req.params.id, req.session.user.oid as authid);
        res.send(data);
    }

    @Post(':id/requests/:reqid/approve')
    async approveRequest(req: Request, res: Response) {
        const data = await this.leagueService.approveAddRequest(req.params.reqid, req.session.user.oid as authid);
        res.send(data);
    }

    @Post(':id/requests/:reqid/reject')
    async rejectRequest(req: Request, res: Response) {
        const data = await this.leagueService.rejectAddRequest(req.params.reqid, req.session.user.oid as authid);
        res.send(data);
    }

    @Post(':id/sessions')
    async addSession(req: Request, res: Response) {
        const { sessionId } = req.body;
        if (!sessionId) return this.sendError(res, 'sessionId is required');
        const data = await this.leagueService.requestAddSession(req.session.user.oid as authid, req.params.id, sessionId);
        res.send(data);
    }

    @Delete('session/:sessionid')
    async removeSession(req: Request, res: Response) {
        const data = await this.leagueService.removeSessionFromLeague(req.session.user.oid as authid, req.params.sessionid);
        res.send(data);
    }
}
