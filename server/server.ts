import * as express from 'express';
import * as fs from 'fs';
import * as path from 'path';
var cors = require('cors');
import { BaseRouter } from './router/base.router';
import { Config } from './config/config';

import { Injector } from './config/bootstrap';
import { BaseController } from './controller/base.controller';
import { AddressInfo } from 'net';
import { SecretManager } from './config/secret-manager';
import { UserHeaderKey } from '../model/user.model';
import { Database, DatabaseConnection } from './database/database';

export class Server {
    private app: express.Application;
    private server: any;
    routesInitialized: boolean;
    private hasStaticContent: boolean;

    constructor(private router: BaseRouter, hasStaticContent: boolean = true) {
        this.hasStaticContent = hasStaticContent;
        this.app = express();

        if(hasStaticContent) {
            this.initStatic();
        }

        if(Config.SERVERLESS) {
            this.initRoutes();
        }
        else {
            SecretManager.init().then(()=> {
                this.initDB().then(() => {
                    this.initRoutes();
                });
            });

            this.listen(Config.SERVER_PORT);
        }
    }

    private listen(port: number) {
        const server = this.app.listen(port, () => {
            const { address, port: boundPort } = <AddressInfo>server.address();

            console.log('cortex server listening at http://%s:%s', address, boundPort);

            if(Config.ENVIRONMENT === 'dev') {
                this.publishDevPort(boundPort);
            }
        });

        server.on('error', (err: NodeJS.ErrnoException) => {
            // Only the local default port falls back; deployed environments must bind their configured port.
            if(err.code === 'EADDRINUSE' && port === 8080) {
                console.warn('port %s is in use, trying %s', port, Config.FALLBACK_SERVER_PORT);
                this.listen(Config.FALLBACK_SERVER_PORT);
                return;
            }

            throw err;
        });

        this.server = server;
    }

    // vite.config.ts reads this file to proxy /api to whichever port we ended up on
    private publishDevPort(port: number) {
        try {
            fs.writeFileSync(path.resolve(__dirname, '../node_modules/.mahjup-api-port'), String(port));
        }
        catch(err) {
            console.warn('could not publish the API port for the Vite dev server', err);
        }
    }

    private async initDB() {
        await Database.openAll([DatabaseConnection.APP, DatabaseConnection.AUDIT, DatabaseConnection.LOG]);
    }

    private initRoutes() {
        if(!this.routesInitialized) {
            this.app.use(cors({ exposedHeaders: [UserHeaderKey.Authorization, UserHeaderKey.AppAuthorization, UserHeaderKey.CacheVersionId, UserHeaderKey.RateLimiter] }));

            this.router.init().forEach((route) => {
                this.app.use(route.path, (<BaseController>Injector.get(route.controller)).getRouter(route.path));
            });

            if (this.hasStaticContent) {
                this.app.get('*', (_req, res) => {
                    res.sendFile(path.resolve('../ui/dist/browser/index.html'));
                });
            }

            this.routesInitialized = true;
        }
    }

    private initStatic() {
        this.app.use('/', express.static('../ui/dist/browser', { index: '_' }));
    }

    getServer() {
        return this.server;
    }

    getApp(): express.Application {
        return this.app;
    }
}