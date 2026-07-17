import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema.ts";
import { MIGRATIONS } from "./schema.ts";

export type Db = LibSQLDatabase<typeof schema>;

export interface DbHandle {
  db: Db;
  client: Client;
}

/**
 * Create a libsql-backed Drizzle database. Defaults to an in-memory database
 * (tests / ephemeral runs); pass a `file:` URL for local dev persistence, or a
 * remote libsql/Turso URL. Postgres+pgvector for production swaps this factory.
 */
export function createDb(url = ":memory:"): DbHandle {
  const client = createClient({ url });
  const db = drizzle(client, { schema });
  return { db, client };
}

/** Apply the schema DDL (idempotent). Run once at startup / in tests. */
export async function migrate(handle: DbHandle): Promise<void> {
  for (const stmt of MIGRATIONS) {
    await handle.client.execute(stmt);
  }
}
