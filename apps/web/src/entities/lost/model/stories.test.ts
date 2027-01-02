// 연재의 모든 회가 실제 유물을 가리키고, 두 언어의 글을 빠짐없이 갖췄는지 검사합니다.

import { describe, expect, it } from "vitest";

import { SEED_ARTIFACTS } from "@rizer/domain/seed";

import { LOST_STORIES, lostStoryOf } from "./stories";

describe("사라진 유물 연재", () => {
  it("회마다 아카이브에 있는 유물 하나를 다루고 주소가 겹치지 않는다", () => {
    const slugs = LOST_STORIES.map(({ slug }) => slug);
    const known = new Set(SEED_ARTIFACTS.map(({ slug }) => slug));
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs.filter((slug) => !known.has(slug))).toEqual([]);
    expect(lostStoryOf("kusanagi")?.title.ko).toBe("바다에 가라앉은 검");
    expect(lostStoryOf("excalibur")).toBeUndefined();
  });

  it("두 언어의 글이 모두 있고, 영어 글에 한글이 섞이지 않는다", () => {
    for (const { slug, title, lead, body, trail, question, sources } of LOST_STORIES) {
      const texts = [title, lead, ...body, ...trail.flatMap(({ when, what }) => [when, what]), question, sources];
      expect(trail.length, slug).toBeGreaterThanOrEqual(3);
      for (const text of texts) {
        expect(text.ko, slug).not.toBe("");
        expect(text.en, slug).toMatch(/^[^가-힣]+$/);
      }
    }
  });
});
