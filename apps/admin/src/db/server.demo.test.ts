// @vitest-environment node
import { SEED_ARTIFACTS } from "@rizer/domain/seed";
import { describe, expect, it, vi } from "vitest";

import { getCurrentUser } from "@/server/auth/current-user.demo";
import { createArtifactRepository } from "@/server/artifacts/repository";
import { atRequestTime } from "@/server/request-time.demo";
import { createUserRepository } from "@/server/users/repository";

import { SEED_USERS } from "./seed";
import { getConsoleDb, getDb, getDbMode } from "./server.demo";

vi.mock("server-only", () => ({}));

// 정적 데모(NEXT_PUBLIC_DEMO=1)는 빌드 때 이 DB로 모든 화면을 게스트가 보는 대로 그린다.
describe("정적 데모의 빌드용 DB", () => {
  it("운영 DB 없이 시드 유물 전부와 게스트 계정만 넣고, 끊김 안내 없이 연다", async () => {
    const db = await getDb();
    expect(await getConsoleDb()).toBe(db);
    expect(await getDbMode()).toBe("live");
    const { total } = await createArtifactRepository(db).page({});
    expect(total).toBe(SEED_ARTIFACTS.length);
    const users = createUserRepository(db);
    expect(await users.get(SEED_USERS.guest.id)).toMatchObject({ role: "guest" });
    expect(await users.get(SEED_USERS.curator.id)).toBeNull();
  }, 60_000);

  it("화면은 게스트로 그리고 요청을 기다리지 않는다", async () => {
    expect(await getCurrentUser()).toEqual(SEED_USERS.guest);
    await expect(atRequestTime()).resolves.toBeUndefined();
  });
});
