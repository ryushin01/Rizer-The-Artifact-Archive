// server.ts의 정적 데모용 짝입니다.

import "server-only";

import type { SeedImageManifest } from "@/entities/artifact";

import bundledSeedImages from "./seed-images.json";

import type { DbMode } from "./health";
import { type Database, openPglite } from "./index";
import { insertSeedData } from "./seed";

/**
 * 정적 데모(NEXT_PUBLIC_DEMO=1)의 server.ts. 빌드 때만 돕니다: 메모리 PGlite에 시드(유물 300점·해설·주석, 게스트 계정)를 넣어
 * 모든 화면을 미리 그립니다. 운영 DB에는 닿지 않습니다. 시드 시각을 고정해 빌드 작업자마다 같은 화면이 나옵니다.
 * 게스트 로그인은 브라우저에서 하므로(shared/auth/client.demo.ts) 비밀번호 해시는 넣지 않습니다.
 */
const SEEDED_AT = new Date("2026-12-06T00:00:00.000Z");

// DB를 여는 약속을 기억해, 빌드하는 동안 한 번만 엽니다.
let demoDb: Promise<Database> | undefined;

async function openDemo() {
  const db = await openPglite("memory://");
  await insertSeedData(db, { guest: "" }, bundledSeedImages as SeedImageManifest, SEEDED_AT);
  return db;
}

// 서버 모드와 같은 이름의 함수들을 내보냅니다. `??=`는 비어 있을 때만 넣는 문법입니다.
export const getDb = (): Promise<Database> => (demoDb ??= openDemo());
export const getConsoleDb = getDb;
/** 데모 데이터가 곧 원본이므로 "운영 DB 끊김" 안내를 띄우지 않습니다. */
export const getDbMode = async (): Promise<DbMode> => "live";
