// 마우스를 따라오는 붉은 점입니다. React 상태를 쓰지 않고 요소의 스타일을 직접 고쳐, 마우스가 움직일 때마다 다시 그리지 않습니다.

"use client";

import { useSelector } from "react-redux";
import styled from "styled-components";

import { selectReducedMotion } from "@/features/motion-preference";
import { theme } from "@/shared/config";

/** 점이 포인터에 이만큼(px) 가까워지면 멈춥니다. */
const SETTLE_PX = 0.1;
// 누를 수 있는 요소의 CSS 선택자. 이 위에 올라가면 점이 커집니다.
const INTERACTIVE = "a, button, [role='button'], input, select, label";

/**
 * 마우스를 따라오는 붉은 점의 움직임. 시스템 커서는 그대로 두고 장식으로만 더합니다.
 * 포인터가 움직일 때만 프레임을 돌리고, 점이 포인터에 닿으면 멈춥니다(가만히 보는 동안 매 프레임 그리지 않습니다).
 *
 * 점이 화면에 붙을 때 포인터를 따라가기 시작하고, 돌려준 함수로 떼어질 때 멈춥니다(React 19의 ref 콜백 정리 함수).
 * 예전에는 useRef + useEffect로 하던 일입니다. 컴포넌트 밖에 두어 렌더마다 같은 함수가 넘어가게 합니다(함수가 바뀌면 React가 떼었다 다시 붙입니다).
 */
function followPointer(dot: HTMLDivElement) {
  // 정밀 포인터(마우스)일 때만 따라갑니다. 터치 화면에서는 아무 일도 하지 않습니다.
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  // x·y는 포인터의 위치(목표), cx·cy는 점의 지금 위치입니다. 처음에는 화면 가운데에 둡니다.
  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;
  let cx = x;
  let cy = y;
  // 예약한 프레임 번호(0이면 없음), 점이 보이는지, 누를 수 있는 요소 위인지
  let frame = 0;
  let visible = false;
  let hover = false;
  // 한 프레임의 일: 점을 목표 쪽으로 남은 거리의 18%만큼 옮깁니다. 가까워질수록 느려지는 부드러운 따라오기입니다.
  const step = () => {
    cx += (x - cx) * 0.18;
    cy += (y - cy) * 0.18;
    // 충분히 가까워졌으면 정확히 목표에 놓고 프레임을 그만 예약합니다.
    const settled = Math.abs(x - cx) < SETTLE_PX && Math.abs(y - cy) < SETTLE_PX;
    if (settled) {
      cx = x;
      cy = y;
    }
    // translate3d는 GPU로 옮겨 레이아웃을 다시 계산하지 않습니다.
    dot.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    frame = settled ? 0 : requestAnimationFrame(step);
  };
  // 포인터가 움직이면 목표를 바꾸고, 멈춰 있었다면 프레임을 다시 돌립니다.
  const onMove = (e: PointerEvent) => {
    x = e.clientX;
    y = e.clientY;
    if (!visible) {
      visible = true;
      dot.dataset.visible = "true";
    }
    // 속성은 바뀔 때만 씁니다(움직일 때마다 스타일을 다시 계산하지 않게).
    // e.target은 요소가 아닐 수도 있어(window 등) instanceof로 확인한 뒤 closest를 부릅니다. closest는 자신이나 조상 가운데 선택자에 맞는 것을 찾습니다.
    const over = e.target instanceof Element && e.target.closest(INTERACTIVE) !== null;
    if (over !== hover) {
      hover = over;
      dot.dataset.hover = String(over);
    }
    if (!frame) frame = requestAnimationFrame(step);
  };
  // 포인터가 창 밖으로 나가면 점을 숨깁니다.
  const onLeave = () => {
    visible = false;
    dot.dataset.visible = "false";
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("pointerleave", onLeave);
  // 정리 함수: 점이 화면에서 떼어질 때 React가 부릅니다. 리스너와 예약한 프레임을 치웁니다.
  return () => {
    window.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerleave", onLeave);
    cancelAnimationFrame(frame);
  };
}

/** 마우스를 따라오는 붉은 점. 움직임을 끄지 않았을 때만 보입니다. */
export function CursorDot() {
  const reduced = useSelector(selectReducedMotion);
  // 움직임을 끄면 점을 그리지 않습니다. 점이 떼어지면서 followPointer가 돌려준 정리 함수가 불립니다.
  if (reduced) return null;
  // aria-hidden: 장식이라 화면 낭독기에서 숨깁니다. data-visible은 CSS가 보이기·숨기기에 씁니다.
  return <Dot ref={followPointer} aria-hidden data-visible="false" />;
}

// pointer-events: none이라 점이 클릭을 가로채지 않습니다. 터치 화면에서는 CSS로도 숨깁니다.
const Dot = styled.div`
  position: fixed;
  top: -7px;
  left: -7px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: ${theme.color.accent};
  box-shadow: 0 0 18px ${theme.color.accent};
  pointer-events: none;
  z-index: ${theme.z.cursor};
  opacity: 0;
  transition:
    opacity 0.3s,
    width 0.3s,
    height 0.3s,
    top 0.3s,
    left 0.3s;
  &[data-visible="true"] {
    opacity: 1;
  }
  &[data-hover="true"] {
    width: 34px;
    height: 34px;
    top: -17px;
    left: -17px;
    background: rgba(226, 40, 60, 0.35);
  }
  @media (hover: none), (pointer: coarse) {
    display: none;
  }
`;
