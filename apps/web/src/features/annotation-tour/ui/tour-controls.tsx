// 뷰어 위쪽에 놓이는 투어 조작 버튼들입니다.

"use client";

import { useDispatch, useSelector } from "react-redux";
import styled from "styled-components";

import { IconArrowLeft, IconArrowRight, IconButton, IconPause, IconPin, IconPlay, MonoLabel } from "@/shared/ui";
import { useMessages } from "@/shared/i18n";
import { pad2 } from "@/shared/lib/format";

import { markersToggled, next, paused, played, prev, selectTour } from "../model/slice";

/** 안내 투어 조작: 재생·멈춤, 이전·다음, 주석 표시 켜기·끄기 */
export function TourControls() {
  const dispatch = useDispatch();
  const t = useMessages().tour;
  // 스토어의 투어 상태를 구독합니다. 이 값들이 바뀌면 다시 그려집니다.
  const { ids, activeId, playing, markersVisible } = useSelector(selectTour);
  // 주석이 없는 유물에는 조작 버튼을 그리지 않습니다.
  if (ids.length === 0) return null;
  // 지금 고른 주석이 몇 번째인지(없으면 -1)
  const index = activeId ? ids.indexOf(activeId) : -1;

  return (
    // role="group"과 aria-label로 "이 버튼들은 한 묶음"임을 화면 낭독기에 알립니다.
    <Bar role="group" aria-label={t.label}>
      {/* 아이콘만 있는 버튼이라 aria-label로 이름을 줍니다. 재생 중이면 "멈춤", 아니면 "재생" */}
      <IconButton type="button" aria-label={playing ? t.pause : t.play} onClick={() => dispatch(playing ? paused() : played())}>
        {playing ? <IconPause /> : <IconPlay />}
      </IconButton>
      {/* 처음이거나 고른 것이 없으면 이전 버튼을 끕니다. */}
      <IconButton type="button" aria-label={t.prev} onClick={() => dispatch(prev())} disabled={index <= 0}>
        <IconArrowLeft />
      </IconButton>
      {/* 고른 주석은 해설 패널(ArtifactDossier)의 알림 영역이 제목·설명으로 알립니다. 번호까지 알리면 두 번 읽힙니다. */}
      <Counter>{index >= 0 ? `${pad2(index + 1)} / ${pad2(ids.length)}` : t.count(ids.length)}</Counter>
      {/* 마지막 주석이면 다음 버튼을 끕니다. */}
      <IconButton type="button" aria-label={t.next} onClick={() => dispatch(next())} disabled={index >= ids.length - 1}>
        <IconArrowRight />
      </IconButton>
      {/* 켜고 끄는 버튼은 aria-pressed로 눌림 상태를 알립니다. `$active`는 스타일에만 쓰는 속성입니다. */}
      <IconButton
        type="button"
        aria-label={t.markers}
        aria-pressed={markersVisible}
        $active={markersVisible}
        onClick={() => dispatch(markersToggled())}
      >
        <IconPin />
      </IconButton>
    </Bar>
  );
}

const Bar = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;
const Counter = styled(MonoLabel)`
  min-width: 76px;
  text-align: center;
  color: ${({ theme }) => theme.color.text};
`;
