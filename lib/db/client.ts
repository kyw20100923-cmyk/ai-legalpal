import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

function createDb() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL 환경변수가 설정되지 않았습니다.");
  }
  const sql = neon(connectionString);
  return drizzle(sql, { schema });
}

let cached: ReturnType<typeof createDb> | undefined;

export function getDb() {
  if (!cached) {
    cached = createDb();
  }
  return cached;
}
