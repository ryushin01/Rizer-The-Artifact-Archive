import type { ArtifactSummary } from "@rizer/domain";
import { expectSaga } from "redux-saga-test-plan";
import * as matchers from "redux-saga-test-plan/matchers";
import { throwError } from "redux-saga-test-plan/providers";
import { describe, expect, it } from "vitest";

import { requestArtifacts } from "@/shared/api";

import { loadArchive, loadMore, syncUrl } from "./saga";
import {
  ARCHIVE_PAGE_SIZE,
  archiveSlice,
  fetchFailed,
  fetchSucceeded,
  hasActiveFilters,
  hydrated,
  moreFailed,
  moreSucceeded,
  queryChanged,
  retried,
} from "./slice";

const item = { id: "a", slug: "excalibur", title: "엑스칼리버" } as ArtifactSummary;

describe("archive slice", () => {
  it("조건을 합치고 빈 값은 지운다", () => {
    let state = archiveSlice.reducer(undefined, queryChanged({ gallery: "norse", q: "망치" }));
    state = archiveSlice.reducer(state, queryChanged({ q: "" }));
    expect(state.query).toEqual({ sort: "featured", gallery: "norse" });
    expect(state.status).toBe("loading");
    expect(hasActiveFilters(state.query)).toBe(true);
    expect(hasActiveFilters({ sort: "featured" })).toBe(false);
  });

  it("서버가 공개 API에 닿지 못한 첫 목록은 '결과 없음'이 아니라 오류로 둔다", () => {
    const query = { sort: "featured" as const };
    const offline = archiveSlice.reducer(undefined, hydrated({ query, items: [], total: 0, error: "불러오지 못했습니다." }));
    expect(offline).toMatchObject({ status: "error", error: "불러오지 못했습니다.", items: [] });
    expect(offline).not.toHaveProperty("query.error");
    const ok = archiveSlice.reducer(offline, hydrated({ query, items: [item], total: 1 }));
    expect(ok).toMatchObject({ status: "idle", error: null, total: 1 });
  });
});

describe("loadArchive", () => {
  const state = { archive: { ...archiveSlice.getInitialState(), query: { sort: "featured" as const, gallery: "greek" as const } } };

  it("버튼 필터는 바로 불러오고 주소를 맞춘다", async () => {
    const result = await expectSaga(loadArchive, queryChanged({ gallery: "greek" }))
      .withState(state)
      .provide([
        [matchers.call.fn(requestArtifacts), { items: [item], total: 1 }],
        [matchers.call.fn(syncUrl), undefined],
      ])
      .put(fetchSucceeded({ items: [item], total: 1 }))
      .call(syncUrl, state.archive.query)
      .run();
    // delay(ms)는 call 효과로 나타난다. 300ms를 기다리는 호출이 없어야 한다.
    expect(result.effects.call?.some((e) => e.payload.args[0] === 300)).toBe(false);
  });

  it("검색어 입력은 잠시 기다린 뒤에 불러온다", async () => {
    const result = await expectSaga(loadArchive, queryChanged({ q: "엑" }))
      .withState(state)
      .provide([
        // delay(ms)는 안에서 call(delayP, ms)가 된다. 실제로 0.3초를 기다리면 테스트 도구의 제한(250ms)에 걸려
        // 경고와 함께 사가가 중간에 끊기므로, 기다림만 바로 끝난 것으로 흉내 낸다.
        { call: (effect, next) => (effect.fn.name === "delayP" ? null : next()) },
        [matchers.call.fn(requestArtifacts), { items: [], total: 0 }],
        [matchers.call.fn(syncUrl), undefined],
      ])
      .delay(300)
      // 기다림이 끝난 뒤 목록을 받아 저장하고 주소를 맞추는 데까지 간다.
      .put(fetchSucceeded({ items: [], total: 0 }))
      .call(syncUrl, state.archive.query)
      .run();
    // 0.3초 기다림 → 요청 순서인지 확인한다.
    const calls = result.effects.call ?? [];
    const waited = calls.findIndex((e) => e.payload.args[0] === 300);
    const requested = calls.findIndex((e) => e.payload.fn === requestArtifacts);
    expect(waited).toBeGreaterThanOrEqual(0);
    expect(requested).toBeGreaterThan(waited);
  });

  it("실패하면 안내 문구를 남긴다", async () => {
    const result = await expectSaga(loadArchive, retried())
      .withState(state)
      .provide([[matchers.call.fn(requestArtifacts), throwError(new Error("down"))]])
      .run();
    expect(result.effects.put?.[0]?.payload.action).toEqual(fetchFailed("유물 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."));
  });
});

describe("더 보기", () => {
  const other = { id: "b", slug: "gram", title: "그람" } as ArtifactSummary;
  const query = { sort: "featured" as const };
  const state = { archive: { ...archiveSlice.getInitialState(), query, items: [item], total: 2 } };

  it("보이는 개수 뒤의 다음 묶음을 읽어 붙인다", async () => {
    const result = await expectSaga(loadMore)
      .withState(state)
      .provide([[matchers.call.fn(requestArtifacts), { items: [other], total: 2 }]])
      .put(moreSucceeded({ query, items: [other], total: 2 }))
      .run();
    expect(result.effects.call?.[0]?.payload.args[1]).toEqual({ ...query, limit: ARCHIVE_PAGE_SIZE, offset: 1 });
  });

  it("실패하면 상태만 바꾸고 보이는 목록은 그대로 둔다", () =>
    expectSaga(loadMore)
      .withState(state)
      .provide([[matchers.call.fn(requestArtifacts), throwError(new Error("down"))]])
      .put(moreFailed())
      .run());

  it("그사이 조건이 바뀌었으면 옛 결과를 버리고, 겹치는 카드는 한 번만 붙인다", () => {
    let s = archiveSlice.reducer(state.archive, moreSucceeded({ query: { sort: "title" }, items: [other], total: 2 }));
    expect(s.items).toEqual([item]);
    s = archiveSlice.reducer(s, moreSucceeded({ query, items: [item, other], total: 2 }));
    expect(s.items.map((a) => a.id)).toEqual(["a", "b"]);
    expect(s.more).toBe("idle");
  });
});
