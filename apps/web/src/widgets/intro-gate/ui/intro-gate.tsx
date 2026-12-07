// 첫 화면을 열면 보이는 입장 화면입니다. 모달 대화상자처럼 동작합니다(초점 가두기, Esc로 닫기, 닫힌 뒤 초점 옮기기).

"use client";

import { useEffect, useRef, useState } from "react";
import { useMessages } from "@/shared/i18n";
import styled, { css, keyframes } from "styled-components";

import { media } from "@/shared/config";
import { useClientValue } from "@/shared/lib/hooks";
import { sessionFlag } from "@/shared/lib/safe-storage";
import { MonoLabel } from "@/shared/ui";

/**
 * 입장 화면. 한 번 지나가면 같은 탭에서는 다시 보이지 않습니다(sessionStorage).
 * 돌아온 방문자에게 깜박이지 않도록, 루트 레이아웃의 인라인 스크립트가 그리기 전에 html[data-gate="seen"]을 붙입니다.
 * 열려 있는 동안 입장 화면 말고는 모두 inert로 막고(본문만이 아니라 바로가기 링크·아래쪽 메뉴도),
 * 입장 버튼에 초점을 둡니다. Esc로도 들어갑니다.
 */
const GATE_KEY = "rizer:gate";

/** 이번 탭에서 이미 지나갔는지. 서버에서는 알 수 없으므로 false(입장 화면은 CSS가 숨깁니다). */
const useSeenOnLoad = () => useClientValue(() => document.documentElement.dataset.gate === "seen", false);

/**
 * 입장 화면을 품은 body의 자식만 남기고 나머지를 inert로 막습니다. 이미 inert였던 요소는 건드리지 않습니다.
 * 돌려주는 함수가 막은 것만 풉니다. inert는 그 요소 안을 누를 수도, 초점을 줄 수도, 화면 낭독기로 읽을 수도 없게 하는 HTML 속성입니다.
 */
function blockOutside(overlay: HTMLElement): () => void {
  // 입장 화면에서 위로 올라가 body 바로 아래의 조상을 찾습니다. 그 조상만 빼고 막아야 입장 화면이 살아 있습니다.
  let top: HTMLElement = overlay;
  while (top.parentElement && top.parentElement !== document.body) top = top.parentElement;
  // children은 배열이 아니라서 `[...]`로 배열로 바꾼 뒤 filter를 씁니다.
  const blocked = [...document.body.children].filter((el) => el !== top && !el.hasAttribute("inert"));
  for (const el of blocked) el.setAttribute("inert", "");
  // 푸는 함수. splice(0)으로 목록을 비우므로 두 번 불러도 한 번만 풉니다.
  return () => {
    for (const el of blocked.splice(0)) el.removeAttribute("inert");
  };
}

/** 입장 화면 */
export function IntroGate() {
  const t = useMessages().gate;
  const seen = useSeenOnLoad();
  // 열림 → 떠나는 중(사라지는 움직임) → 없음의 세 단계
  const [phase, setPhase] = useState<"open" | "leaving" | "gone">("open");
  const overlayRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  // 바깥 막기를 푸는 함수를 기억합니다. ref는 값이 바뀌어도 다시 그리지 않는 보관함입니다(화면에 보이는 값이 아니라서 상태로 두지 않습니다).
  const releaseRef = useRef<(() => void) | null>(null);

  // 입장 화면이 보이는 동안: 바깥을 막고, 뒤 화면이 스크롤되지 않게 하고, 입장 버튼에 초점을 줍니다.
  useEffect(() => {
    if (seen || !overlayRef.current) return;
    const release = blockOutside(overlayRef.current);
    releaseRef.current = release;
    document.body.style.overflow = "hidden";
    buttonRef.current?.focus();
    // 정리 함수: 입장 화면이 떼어질 때(다른 화면으로 옮김 등) 막은 것을 모두 되돌립니다.
    return () => {
      release();
      releaseRef.current = null;
      document.body.style.overflow = "";
    };
  }, [seen]);

  // 입장: 지나갔다고 표시하고, 막은 것을 풀고, 사라지는 움직임을 시작한 뒤 본문으로 초점을 옮깁니다.
  const enter = () => {
    if (phase !== "open") return;
    sessionFlag.set(GATE_KEY);
    document.documentElement.dataset.gate = "seen";
    releaseRef.current?.();
    releaseRef.current = null;
    document.body.style.overflow = "";
    // 움직임을 줄였으면 사라지는 움직임 없이 바로 없앱니다. 아니면 CSS 전환(1.1초)이 끝난 뒤 없앱니다.
    const reduced = document.documentElement.dataset.motion === "reduce";
    setPhase(reduced ? "gone" : "leaving");
    if (!reduced) window.setTimeout(() => setPhase("gone"), 1100);
    // 대화상자가 닫히면 초점이 갈 곳이 있어야 합니다. 본문(main)으로 옮기되 그 때문에 화면이 스크롤되지는 않게 합니다.
    document.getElementById("main")?.focus({ preventScroll: true });
  };

  // 이미 지나갔으면 아무것도 그리지 않습니다.
  if (phase === "gone" || (seen && phase === "open")) return null;
  return (
    // role="dialog"·aria-modal: 화면 낭독기에 "지금은 이 대화상자만 쓸 수 있다"고 알립니다. aria-labelledby로 제목을 잇습니다.
    <Overlay
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="gate-title"
      data-gate
      $leaving={phase === "leaving"}
      // Esc로도 들어갑니다(키보드로 닫을 수 있어야 합니다).
      onKeyDown={(e) => e.key === "Escape" && enter()}
    >
      {/* 꾸밈(빛나는 고리)은 화면 낭독기에서 숨깁니다. */}
      <Rings aria-hidden />
      {/* 눈에는 보이지 않고 화면 낭독기에만 읽히는 대화상자 제목 */}
      <h2 id="gate-title" className="sr-gate-title">
        {t.title}
      </h2>
      <Row>
        <Word aria-hidden>RIZER</Word>
        {/* React 19에서는 ref가 보통의 prop이라 forwardRef 없이 그대로 넘깁니다. */}
        <EnterButton ref={buttonRef} type="button" onClick={enter}>
          <span>ENTER</span>
          <span>ARCHIVE</span>
          <span className="ko">{t.enter}</span>
        </EnterButton>
        <Word aria-hidden>ARCHIVE</Word>
      </Row>
      <Caption>
        <MonoLabel>[ THE ARTIFACT ARCHIVE OF LEGENDS ]</MonoLabel>
      </Caption>
    </Overlay>
  );
}

// keyframes는 CSS 애니메이션의 단계를 정의합니다.
const pulse = keyframes`
  0%, 100% { transform: scale(1); opacity: 0.85; }
  50% { transform: scale(1.08); opacity: 1; }
`;

// 떠나는 중이면 투명해지며 살짝 커집니다. 돌아온 방문자(html[data-gate="seen"])에게는 React가 붙기 전에도 CSS만으로 숨깁니다.
const Overlay = styled.div<{ $leaving: boolean }>`
  position: fixed;
  inset: 0;
  z-index: ${({ theme }) => theme.z.gate};
  display: grid;
  place-items: center;
  overflow: hidden;
  background: ${({ theme }) => theme.color.bg};
  transition:
    opacity 0.9s ${({ theme }) => theme.ease.out} 0.2s,
    transform 1.1s ${({ theme }) => theme.ease.out};
  ${({ $leaving }) =>
    $leaving &&
    css`
      opacity: 0;
      transform: scale(1.08);
      pointer-events: none;
    `}
  /* 돌아온 방문자: 하이드레이션 전에도 보이지 않게 한다. */
  html[data-gate="seen"] & {
    display: ${({ $leaving }) => ($leaving ? "grid" : "none")};
  }
  .sr-gate-title {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }
`;
const Rings = styled.div`
  position: absolute;
  inset: -20%;
  background:
    radial-gradient(circle at 50% 50%, rgba(226, 40, 60, 0.55) 0 6%, transparent 18%),
    repeating-radial-gradient(circle at 50% 50%, rgba(170, 20, 40, 0.28) 0 2%, rgba(40, 60, 190, 0.18) 4%, transparent 9%);
  filter: blur(28px);
  animation: ${pulse} 4.5s ease-in-out infinite;
  ${media.reduced} {
    animation: none;
  }
`;
const Row = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: clamp(16px, 6vw, 96px);
  padding-inline: 16px;
`;
const Word = styled.span`
  font-family: ${({ theme }) => theme.font.display};
  font-weight: 800;
  font-size: clamp(22px, 6.4vw, 92px);
  letter-spacing: 0.02em;
  display: none;
  ${media.sm} {
    display: block;
  }
`;
const EnterButton = styled.button`
  display: grid;
  place-content: center;
  gap: 2px;
  width: clamp(132px, 16vw, 168px);
  aspect-ratio: 1;
  border-radius: 50%;
  border: 0;
  cursor: pointer;
  color: #fff;
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 15px;
  letter-spacing: 0.1em;
  line-height: 1.25;
  background: radial-gradient(circle at 40% 30%, #ff4a5c, ${({ theme }) => theme.color.accent} 55%, #8f0f1e);
  box-shadow:
    0 0 0 8px rgba(255, 255, 255, 0.06),
    0 0 0 9px rgba(0, 0, 0, 0.8),
    0 20px 60px rgba(226, 40, 60, 0.55),
    inset 0 -10px 24px rgba(0, 0, 0, 0.35);
  transition: transform 0.4s ${({ theme }) => theme.ease.out};
  &:hover {
    transform: scale(1.05);
  }
  &:focus-visible {
    outline: 3px solid ${({ theme }) => theme.color.focus};
    outline-offset: 10px;
  }
  .ko {
    margin-top: 6px;
    font-family: ${({ theme }) => theme.font.body};
    font-size: 12px;
    letter-spacing: 0;
  }
`;
const Caption = styled.div`
  position: absolute;
  bottom: 40px;
  left: 0;
  right: 0;
  text-align: center;
`;
