import { beforeEach, describe, expect, it, vi } from "vitest";

import { getDbMode } from "@/db/server";

import { getCurrentUser } from "./current-user";
import { getEditor } from "./guard";

vi.mock("server-only", () => ({}));
vi.mock("@/db/server", () => ({ getDbMode: vi.fn() }));
vi.mock("./current-user", () => ({ getCurrentUser: vi.fn() }));

const curator = { id: "usr_curator", email: "curator@rizer.dev", name: "큐레이터", role: "curator" } as const;
const guest = { id: "usr_guest", email: "guest@rizer.dev", name: "게스트", role: "guest" } as const;

describe("편집 권한", () => {
  beforeEach(() => {
    vi.mocked(getCurrentUser).mockResolvedValue(curator);
  });

  it("운영 DB가 정상이면 큐레이터만 편집할 수 있다", async () => {
    vi.mocked(getDbMode).mockResolvedValue("live");
    await expect(getEditor()).resolves.toEqual(curator);
    vi.mocked(getCurrentUser).mockResolvedValue(guest);
    await expect(getEditor()).resolves.toBeNull();
  });

  it("운영 DB가 끊긴 데모 모드에서는 누구도 저장·삭제할 수 없다", async () => {
    vi.mocked(getDbMode).mockResolvedValue("demo");
    await expect(getEditor()).resolves.toBeNull();
  });
});
