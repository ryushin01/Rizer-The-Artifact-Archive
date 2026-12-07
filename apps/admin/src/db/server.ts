// 서버가 쓰는 DB 연결을 관리합니다. "운영 DB가 끊기면 읽기 전용 데모 DB로 대신한다"는 오프라인 대체가 여기 있습니다.

import "server-only";

import { hash } from "bcryptjs";
import postgres from "postgres";

import { getStorage } from "@/server/storage";
import { SEED_MANIFEST_KEY, type SeedImageManifest } from "@/entities/artifact";

import bundledSeedImages from "./seed-images.json";

import { createDbModeCache, DB_PROBE_TIMEOUT_MS, type DbMode } from "./health";
import { type Database, openPglite, openPostgres } from "./index";
import {
  DEV_CURATOR_PASSWORD,
  GUEST_PASSWORD,
  insertMissingSeedArtifacts,
  insertSeedData,
  isEmpty,
  refreshUntouchedSeedArtifacts,
  syncSeedImages,
} from "./seed";

/**
 * 서버 전체가 함께 쓰는 DB 연결.
 * - DATABASE_URL이 있으면 PostgreSQL, 없으면 PGlite(PGLITE_DATA_DIR, 기본 .data/pglite).
 * - 처음 열 때 마이그레이션을 적용하고, 비어 있으면 시드를 넣습니다(운영에서는 SEED_DEMO=1일 때만).
 * - 시드 이미지(pnpm seed:images가 만든 manifest)가 있으면 이미지가 빈 시드 유물에 붙입니다.
 * 개발 서버 HMR로 모듈이 다시 로드돼도 연결을 유지하도록 globalThis에 보관합니다(모듈 변수는 다시 로드되면 사라집니다).
 */
const globalForDb = globalThis as {
  dbPromise?: Promise<Database>;
  demoDbPromise?: Promise<Database>;
  dbMode?: () => Promise<DbMode>;
  probeClient?: postgres.Sql;
};

/** 운영 DB. 여는 약속을 기억해 한 번만 엽니다. 여는 데 실패하면 기억을 지워 다음 요청에서 다시 시도합니다. */
export function getDb(): Promise<Database> {
  return (globalForDb.dbPromise ??= open().catch((error) => {
    globalForDb.dbPromise = undefined;
    throw error;
  }));
}

/**
 * 관리 화면이 운영 DB(DATABASE_URL)에 닿는지. 닿지 못하면 "demo"(읽기 전용 데모 모드).
 * - 짧은 시간(DB_PROBE_TIMEOUT_MS) 안에 `select 1`이 돌아오지 않으면 demo로 보고, 잠시(DB_MODE_TTL_MS) 기억합니다.
 *   지나면 다시 확인하므로 DB가 돌아오면 원래 화면으로 돌아갑니다.
 * - 확인은 연결 하나짜리 가벼운 클라이언트로 합니다. 닿으면 getDb()를 쓰므로 정상일 때 동작은 그대로입니다.
 * - PGlite(DATABASE_URL 없음)는 같은 프로세스 안의 DB라 끊기지 않으므로 늘 live.
 */
export function getDbMode(): Promise<DbMode> {
  const url = process.env.DATABASE_URL;
  if (!url) return Promise.resolve("live");
  globalForDb.dbMode ??= createDbModeCache(async () => {
    const client = (globalForDb.probeClient ??= postgres(url, {
      max: 1,
      prepare: false,
      connect_timeout: DB_PROBE_TIMEOUT_MS / 1000,
      idle_timeout: 30,
      onnotice: () => {},
    }));
    try {
      // 가장 가벼운 쿼리로 연결을 확인합니다. 함수 이름 뒤에 백틱을 붙이는 것은 "태그드 템플릿" 문법으로, postgres 라이브러리가 SQL을 받는 방식입니다.
      await client`select 1`;
      return true;
    } catch (error) {
      console.warn("[db] 운영 DB에 닿지 못해 관리 화면을 읽기 전용 데모 모드로 엽니다:", error instanceof Error ? error.message : error);
      return false;
    }
  });
  return globalForDb.dbMode();
}

/**
 * 관리 화면(로그인·목록·상세·주석 보기)이 읽는 DB. 운영 DB에 닿지 못하면 읽기 전용 데모 DB를 줍니다.
 * 공개 API는 이 함수를 쓰지 않습니다(끊기면 실패하고, 공개 사이트가 자기 사본으로 대신합니다).
 */
export async function getConsoleDb(): Promise<Database> {
  return (await getDbMode()) === "live" ? getDb() : getDemoDb();
}

/**
 * 읽기 전용 데모 DB: 메모리 PGlite에 시드(유물 300점·해설·주석, 게스트 계정)를 넣습니다.
 * 공개 사이트의 사본(archive-snapshot.json)도 같은 시드에서 만들므로 같은 데이터입니다(seed.test.ts가 확인).
 * 큐레이터 계정은 넣지 않습니다(게스트만 입장, 저장·삭제는 막힘).
 */
function getDemoDb(): Promise<Database> {
  return (globalForDb.demoDbPromise ??= openDemo().catch((error) => {
    globalForDb.demoDbPromise = undefined;
    throw error;
  }));
}

// 메모리 DB를 열고 시드를 넣습니다. 비밀번호는 원문이 아니라 해시(bcrypt)로 저장합니다.
async function openDemo() {
  const db = await openPglite("memory://");
  await insertSeedData(db, { guest: await hash(GUEST_PASSWORD, 10) }, await readManifest());
  return db;
}

/**
 * 시드 이미지 목록. 로컬 스토리지에 있으면(pnpm seed:images로 만든 로컬 타일) 그것을,
 * 없으면 저장소에 넣은 목록(공개 사이트의 정적 타일, scripts/export-seed-tiles.mts)을 씁니다.
 * 운영 스토리지(Blob·R2)에서는 읽지 않습니다. 시드 타일은 정적 파일이라 목록도 저장소에 있고,
 * 원격에서 읽으면 서버가 켜질 때마다 요청이 하나 늘어 첫 응답이 늦어집니다.
 */
async function readManifest(): Promise<SeedImageManifest> {
  const storage = getStorage();
  const raw = storage.driver === "local" ? await storage.get(SEED_MANIFEST_KEY) : null;
  if (raw) {
    try {
      return JSON.parse(raw.toString("utf8")) as SeedImageManifest;
    } catch {
      // JSON이 깨져 있으면 아래의 저장소 목록을 씁니다.
    }
  }
  return bundledSeedImages as SeedImageManifest;
}

/** 운영 DB를 열고, 허용된 환경이면 시드를 넣거나 지금의 카탈로그와 맞춥니다. */
async function open() {
  const url = process.env.DATABASE_URL;
  const db = url ? await openPostgres(url) : await openPglite(process.env.PGLITE_DATA_DIR ?? ".data/pglite");
  const production = process.env.NODE_ENV === "production";
  // 개발에서는 늘, 운영에서는 SEED_DEMO=1일 때만 시드를 넣습니다.
  const seedAllowed = !production || process.env.SEED_DEMO === "1";
  if (!seedAllowed) return db;

  const manifest = await readManifest();
  // 빈 DB면 계정과 시드 유물을 모두 넣고, 아니면 새로 생긴 시드 유물만 넣고 손대지 않은 유물을 카탈로그와 맞춥니다.
  if (await isEmpty(db)) {
    const curatorPassword = production ? process.env.CURATOR_PASSWORD : DEV_CURATOR_PASSWORD;
    const hashes = {
      guest: await hash(GUEST_PASSWORD, 10),
      curator: curatorPassword ? await hash(curatorPassword, 10) : undefined,
    };
    await unlessAlreadyInserted(() => insertSeedData(db, hashes, manifest));
  } else {
    await unlessAlreadyInserted(() => insertMissingSeedArtifacts(db, manifest));
    await unlessAlreadyInserted(() => refreshUntouchedSeedArtifacts(db, manifest));
    await syncSeedImages(db, manifest);
  }
  return db;
}

/**
 * 시드를 넣는 일을 하되, 고유 키 위반(23505)은 넘어갑니다. 서버리스에서 함수 여러 개가 같은 DB에 동시에 시드를 넣으면
 * 늦은 쪽은 고유 키 위반이 납니다. 다른 인스턴스가 이미 넣은 것이므로 그대로 씁니다. 그 밖의 오류는 그대로 던집니다.
 */
async function unlessAlreadyInserted(work: () => Promise<unknown>) {
  try {
    await work();
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
  }
}

/** 오류 객체의 code와 cause를 읽습니다. `in`으로 속성이 있는지 확인하면 TypeScript가 그 속성을 읽게 해 줍니다(타입 단언 없이). */
const codeOf = (error: unknown) => (typeof error === "object" && error !== null && "code" in error ? error.code : undefined);
const causeOf = (error: unknown) => (typeof error === "object" && error !== null && "cause" in error ? error.cause : undefined);

/** PostgreSQL의 고유 키 위반인지. Drizzle은 원래 오류를 cause에 담아 감싸므로 둘 다 봅니다. */
function isUniqueViolation(error: unknown): boolean {
  return codeOf(error) === "23505" || codeOf(causeOf(error)) === "23505";
}
