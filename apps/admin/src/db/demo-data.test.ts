// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";
import { z } from "zod";

import { createArtifactRepository } from "@/server/artifacts/repository";

import { createTestDb } from "./testing";

/** 전시실이 관리 화면 대신 쓰는 사본(apps/web). 같은 시드에서 만든다. */
const SNAPSHOT = path.join(process.cwd(), "../web/src/shared/api/snapshot/archive-snapshot.json");
const snapshotSchema = z.object({
  ko: z.object({
    list: z.array(z.object({ slug: z.string(), title: z.string() })),
    details: z.record(z.string(), z.object({ annotations: z.array(z.object({ title: z.string(), body: z.string() })) })),
  }),
});

/**
 * 운영 DB가 끊기면 관리 화면은 시드를 넣은 메모리 DB를 읽기 전용으로 보여 준다(db/server.ts의 getConsoleDb).
 * 그 데이터가 전시실이 쓰는 사본과 같은지 본다: 사본에 있는 유물과 이름, 주석이 모두 같다.
 */
describe("읽기 전용 데모 DB", () => {
  it("전시실 사본과 같은 유물·이름·주석을 가진다", async () => {
    const snapshot = snapshotSchema.parse(JSON.parse(readFileSync(SNAPSHOT, "utf8")));
    const repo = createArtifactRepository(await createTestDb());
    const published = await repo.list({ status: "published" });
    expect(published.map((row) => row.slug).sort()).toEqual(snapshot.ko.list.map((item) => item.slug).sort());

    const titleOf = new Map(published.map((row) => [row.slug, row.title]));
    for (const item of snapshot.ko.list) expect(titleOf.get(item.slug), item.slug).toBe(item.title);

    for (const row of published) {
      const notes = (await repo.listAnnotations(row.id)).map(({ title, body }) => ({ title, body }));
      expect(notes, row.slug).toEqual(snapshot.ko.details[row.slug]?.annotations.map(({ title, body }) => ({ title, body })));
    }
  }, 60_000);
});
