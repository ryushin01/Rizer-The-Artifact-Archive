// @vitest-environment node
import { SEED_ARTIFACTS } from "@rizer/domain/seed";
import { count } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { authenticate } from "@/server/auth/authenticate";

import { artifacts } from "./schema";
import { GUEST_PASSWORD, SEED_USERS } from "./seed";
import { getConsoleDb, getDbMode } from "./server";

vi.mock("server-only", () => ({}));

/** 서버 전체가 globalThis에 들고 있는 연결·판정. 테스트마다 비운다. */
const CACHED = ["dbPromise", "demoDbPromise", "dbMode", "probeClient"];

describe("운영 DB가 끊긴 관리 화면(읽기 전용 데모 모드)", () => {
  beforeEach(() => {
    for (const key of CACHED) Reflect.deleteProperty(globalThis, key);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("DATABASE_URL이 없으면(PGlite) 끊길 일이 없어 늘 원래대로 연다", async () => {
    vi.stubEnv("DATABASE_URL", "");
    await expect(getDbMode()).resolves.toBe("live");
  });

  it("운영 DB에 닿지 못하면 데모 모드로 열고, 시드(유물 300점)와 게스트 계정만 있는 DB를 준다", async () => {
    // 아무도 듣지 않는 로컬 주소: 연결이 바로 거절된다(접속 정보가 아니다).
    vi.stubEnv("DATABASE_URL", "postgres://rizer:rizer@localhost:3199/rizer");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(getDbMode()).resolves.toBe("demo");

    const db = await getConsoleDb();
    const [row] = await db.select({ n: count() }).from(artifacts);
    expect(row?.n).toBe(SEED_ARTIFACTS.length);
    await expect(authenticate(db, SEED_USERS.guest.email, GUEST_PASSWORD)).resolves.toMatchObject({ ok: true, user: { role: "guest" } });
    await expect(authenticate(db, SEED_USERS.curator.email, "anything")).resolves.toMatchObject({ ok: false });
    // 같은 데모 DB를 다시 쓴다(요청마다 시드를 넣지 않는다).
    await expect(getConsoleDb()).resolves.toBe(db);
  }, 60_000);
});
