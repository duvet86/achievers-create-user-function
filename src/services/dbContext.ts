import type { Connection } from "mysql2/promise";

import { createConnection } from "mysql2/promise";
import invariant from "tiny-invariant";

invariant(process.env.DATABASE_HOST);
invariant(process.env.DATABASE_USER);
invariant(process.env.DATABASE_PASSWORD);
invariant(process.env.DATABASE_NAME);

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "::1"];

// SSL is on by default (Azure Database for MySQL requires it) and off for a
// local database. DATABASE_SSL="true" | "false" overrides either way.
const useSsl = process.env.DATABASE_SSL
  ? process.env.DATABASE_SSL.toLowerCase() === "true"
  : !LOCAL_HOSTS.includes(process.env.DATABASE_HOST.toLowerCase());

// Azure MySQL chains to DigiCert Global Root G2 / Microsoft RSA Root CA 2017,
// both in Node's default trust store, so no custom CA is needed.
const ssl = useSsl ? { rejectUnauthorized: true } : undefined;

export async function getConnectionAsync(): Promise<Connection> {
  const connection = await createConnection({
    host: process.env.DATABASE_HOST,
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_NAME,
    ssl,
  });

  return connection;
}
