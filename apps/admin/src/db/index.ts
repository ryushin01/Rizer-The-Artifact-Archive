// DB를 여는 함수들입니다. 개발·테스트는 PGlite(Node 안에서 도는 PostgreSQL), 운영은 진짜 PostgreSQL(Neon)을 씁니다.
// 쿼리는 Drizzle ORM으로 쓰므로 둘 다 같은 코드로 다룹니다.

import { mkdirSync } from "node:fs";
import path from "node:path";

import { PGlite } from "@electric-sql/pglite";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import { migrate as migratePostgres } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

import * as schema from "./schema";

/** PGlite·PostgreSQL 어느 쪽이든 같은 쿼리를 씁니다. */
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

/** 마이그레이션 SQL 위치 (앱 폴더에서 실행한다고 가정: next dev·start, vitest, tsx 모두 apps/admin이 작업 폴더) */
const MIGRATIONS = path.join(process.cwd(), "src/db/migrations");

/**
 * Node 안에서 도는 PostgreSQL(PGlite). 개발·테스트용.
 * dataDir: 폴더 경로면 파일로 남고, "memory://"면 메모리에만 둡니다.
 */
export async function openPglite(dataDir = "memory://"): Promise<Database> {
  // PGlite는 상위 폴더까지 만들어 주지 않습니다.
  if (!dataDir.includes("://")) mkdirSync(dataDir, { recursive: true });
  const db = drizzlePglite({ client: new PGlite(dataDir), schema });
  // 열 때마다 마이그레이션을 적용합니다(이미 적용한 것은 건너뜁니다). 그래서 스키마를 바꾸고 배포하면 운영 DB에도 바로 적용됩니다.
  await migratePglite(db, { migrationsFolder: MIGRATIONS });
  // 두 드라이버의 타입이 서로 달라, 공통 타입으로 맞춰 돌려줍니다(이 파일에서만 쓰는 타입 변환).
  return db as unknown as Database;
}

/** 실제 PostgreSQL(Neon 등). DATABASE_URL로 연결합니다. */
export async function openPostgres(url: string): Promise<Database> {
  // 서버리스에서는 함수 인스턴스가 많아지므로 연결 수를 작게 둡니다.
  // onnotice: 마이그레이션의 "already exists, skipping" 같은 NOTICE가 요청마다 로그에 쌓이지 않게 합니다.
  const db = drizzlePostgres({ client: postgres(url, { max: 3, prepare: false, onnotice: () => {} }), schema });
  await migratePostgres(db, { migrationsFolder: MIGRATIONS });
  return db as unknown as Database;
}
