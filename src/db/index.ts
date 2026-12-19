import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export const createPool = () => {
  if (!global._postgresPool) {
    global._postgresPool = new Pool({
      host: process.env['SQL_HOST'],
      user: process.env['SQL_USER'],
      password: process.env['SQL_PASSWORD'],
      database: process.env['SQL_DB_NAME'],
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 15000,
      keepAlive: true,
      keepAliveInitialDelayMillis: 10000,
      allowExitOnIdle: true,
    });

    global._postgresPool.on('error', (err: NodeJS.ErrnoException) => {
      const msg = err?.message || '';
      const isIdleDisconnect =
        err?.code === 'ECONNRESET' ||
        err?.code === '57P01' ||
        msg.includes('Connection terminated unexpectedly') ||
        msg.includes('terminating connection');
      if (isIdleDisconnect) {
        // pg.Pool automatically discards terminated idle clients and reconnects on next query
        return;
      }
      console.error('Unexpected error on idle SQL pool client:', msg);
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });
