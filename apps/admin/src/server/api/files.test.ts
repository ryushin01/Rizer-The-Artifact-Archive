// @vitest-environment node
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { LocalStorage, type Storage } from "@rizer/storage";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getBaseStorage } from "@/server/storage";

import { filesHandler } from "./files";

vi.mock("server-only", () => ({}));
vi.mock("@/server/storage", () => ({ getBaseStorage: vi.fn() }));

let root: string;
let local: LocalStorage;

const get = (...key: string[]) =>
  filesHandler(new NextRequest(`http://admin.test/files/${key.join("/")}`), { params: Promise.resolve({ key }) });

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "rizer-files-test-"));
  local = new LocalStorage(root, "http://admin.test/files");
  vi.mocked(getBaseStorage).mockReturnValue(local);
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("filesHandler", () => {
  it("로컬 스토리지의 파일을 형식·크기와 함께 내보낸다", async () => {
    await local.put("artifacts/a/v1/image_files/0/0_0.webp", Buffer.from("tile-bytes"));
    const response = await get("artifacts", "a", "v1", "image_files", "0", "0_0.webp");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/webp");
    expect(response.headers.get("content-length")).toBe("10");
    expect(await response.text()).toBe("tile-bytes");
  });

  it("주소에 인코딩된 글자가 있어도 같은 파일을 찾는다", async () => {
    await local.put("artifacts/a/original copy.png", Buffer.from("png"));
    const response = await get("artifacts", "a", encodeURIComponent("original copy.png"));
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("png");
  });

  it("없는 파일은 404", async () => {
    const response = await get("artifacts", "missing.webp");
    expect(response.status).toBe(404);
  });

  it("스토리지 밖을 가리키는 경로는 400으로 거절한다", async () => {
    const response = await get("..", "secret.txt");
    expect(response.status).toBe(400);
  });

  it("운영 스토리지(R2·Blob)에서는 이 주소로 내보내지 않는다", async () => {
    const remote: Storage = {
      driver: "s3",
      put: vi.fn(),
      putFiles: vi.fn(),
      size: vi.fn(),
      get: vi.fn(),
      removePrefix: vi.fn(),
      publicUrl: (key) => `https://tiles.example/${key}`,
      presignUpload: vi.fn(),
    };
    vi.mocked(getBaseStorage).mockReturnValue(remote);
    const response = await get("artifacts", "a", "original.jpg");
    expect(response.status).toBe(404);
    expect(remote.get).not.toHaveBeenCalled();
  });
});
