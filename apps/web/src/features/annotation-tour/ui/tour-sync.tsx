// 화면에 아무것도 그리지 않고, 유물 화면과 스토어·주소를 맞추는 일만 하는 컴포넌트입니다.

"use client";

import { useEffect, useState } from "react";
import { useSelector, useStore } from "react-redux";

import { noteFromSearch, withNote } from "../model/note-link";
import { loaded, selected, selectTour } from "../model/slice";

/**
 * 유물 화면에 들어오면 그 유물의 주석 순서를 스토어에 넣고(서버 렌더링에도 반영되도록 처음 마운트할 때 바로),
 * 나가면 투어를 끝냅니다. 유물이 바뀌면 key로 다시 마운트합니다.
 * 주소의 `?note=N`으로 들어오면 그 주석을 열고, 주석을 고를 때마다 주소를 맞춥니다(기록은 쌓지 않습니다).
 */
export function TourSync({ ids }: { ids: string[] }) {
  // useStore는 스토어 자체를 줍니다(값을 구독하지 않으므로 이것만으로는 다시 그려지지 않습니다).
  const store = useStore();
  // useState의 초기화 함수는 처음 그릴 때 한 번만 실행됩니다. effect는 서버에서 실행되지 않으므로, 서버가 그린 HTML에도 주석 수가 들어가도록 여기서 넣습니다.
  useState(() => store.dispatch(loaded(ids)));
  // 배열은 렌더마다 새로 만들어져 의존성으로 쓰면 매번 "바뀐 것"이 됩니다. 내용이 같은지 알 수 있게 글자열 하나로 만듭니다.
  const key = ids.join(",");
  // 개발 모드(StrictMode)는 effect를 한 번 떼었다 다시 붙이므로, 붙일 때마다 다시 넣습니다.
  useEffect(() => {
    const list = key ? key.split(",") : [];
    store.dispatch(loaded(list));
    // 주소에 ?note=N이 있으면 그 주석을 엽니다.
    const fromUrl = noteFromSearch(window.location.search, list);
    if (fromUrl) store.dispatch(selected(fromUrl));
    // 화면을 떠날 때 투어를 비웁니다(재생 중이던 타이머도 사가가 멈춥니다).
    return () => void store.dispatch(loaded([]));
  }, [store, key]);

  // 고른 주석이 바뀔 때마다 주소를 맞춥니다.
  const { activeId, ids: loadedIds } = useSelector(selectTour);
  useEffect(() => {
    // 스토어의 주석이 아직 이 유물의 것이 아니면(화면을 옮기는 중) 주소를 건드리지 않습니다.
    if (loadedIds.join(",") !== key) return;
    const next = withNote(window.location.href, loadedIds, activeId);
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    // replaceState는 방문 기록을 쌓지 않고 주소만 바꿉니다. 그래서 주석을 여러 번 골라도 "뒤로"가 한 번에 이전 화면으로 갑니다.
    if (next !== current) window.history.replaceState(window.history.state, "", next);
  }, [activeId, loadedIds, key]);
  return null;
}
