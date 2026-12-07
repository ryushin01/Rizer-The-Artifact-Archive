// 서버가 읽은 첫 목록을 스토어에 넣는 일만 하는 컴포넌트입니다.

"use client";

import type { ArtifactQuery, ArtifactSummary } from "@rizer/domain";
import { useState } from "react";
import { useStore } from "react-redux";

import { hydrated } from "../model/slice";

/**
 * 서버에서 읽은 첫 목록을 스토어에 넣습니다. 서버 렌더링 때 목록이 그려지도록 effect가 아니라
 * 처음 마운트할 때 한 번만 바로 넣습니다(아래 형제 컴포넌트보다 먼저 그려집니다). 조건이 바뀌면 key로 다시 마운트합니다.
 * 서버가 공개 API에 닿지 못했으면 error에 안내 문구를 넘깁니다.
 */
export function ArchiveHydrator(props: { query: ArtifactQuery; items: ArtifactSummary[]; total: number; error?: string }) {
  const store = useStore();
  // 값을 쓰려는 것이 아니라 "처음 그릴 때 한 번만 실행"하려고 useState의 초기화 함수를 씁니다.
  useState(() => store.dispatch(hydrated(props)));
  return null;
}
