import { configureStore } from "@reduxjs/toolkit";
import { render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { Provider } from "react-redux";
import { ThemeProvider } from "styled-components";
import { afterEach, describe, expect, it } from "vitest";

import { theme } from "@/shared/config";

import { archiveSlice, selectArchive } from "../model/slice";
import { ArchiveFiltersFromUrl } from "./archive-filters-from-url";

const makeStore = () => configureStore({ reducer: { archive: archiveSlice.reducer } });
type Store = ReturnType<typeof makeStore>;

const renderWith = (store: Store, ui: ReactNode) =>
  render(
    <Provider store={store}>
      <ThemeProvider theme={theme}>{ui}</ThemeProvider>
    </Provider>,
  );

describe("ArchiveFiltersFromUrl(정적 데모의 검색·필터)", () => {
  afterEach(() => window.history.replaceState(null, "", "/"));

  it("공유한 주소의 검색어·종류·정렬을 검색칸과 검색 조건에 넣는다", async () => {
    window.history.replaceState(null, "", "/artifacts?q=%ED%98%B8%EC%88%98&kind=weapon&sort=oldest");
    const store = makeStore();
    renderWith(store, <ArchiveFiltersFromUrl />);
    await waitFor(() => expect(screen.getByRole("searchbox")).toHaveValue("호수"));
    expect(selectArchive(store.getState()).query).toMatchObject({ q: "호수", kind: "weapon", sort: "oldest" });
  });

  it("주소에 조건이 없으면 빌드 때 그린 기본 조건을 그대로 둔다", () => {
    window.history.replaceState(null, "", "/artifacts");
    const store = makeStore();
    const before = selectArchive(store.getState()).query;
    renderWith(store, <ArchiveFiltersFromUrl />);
    expect(screen.getByRole("searchbox")).toHaveValue("");
    expect(selectArchive(store.getState()).query).toEqual(before);
  });
});
