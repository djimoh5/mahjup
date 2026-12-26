const serverless = require('serverless-http')
const { Database, DatabaseConnection } = require('../server/database/database');

const CONNECTIONS = [DatabaseConnection.APP, DatabaseConnection.AUDIT, DatabaseConnection.LOG];

module.exports = function (app) { //express app
    const handler = serverless(app);

    return async function (event, context) {
        // Wait for every connection, not just APP: Lambda freezes the process after each response,
        // which times out any connection still being opened. Already open connections return at once.
        const opened = await Database.openAll(CONNECTIONS);
        if (opened.includes(false)) {
            await Database.openAll(CONNECTIONS);
        }

        return handler(event, context);
    };
};