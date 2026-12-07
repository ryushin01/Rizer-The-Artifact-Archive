// 스크롤에 맞춰 무언가를 고치는(진행선, 스크롤 문장) 화면들이 함께 쓰는 훅입니다.

import { useEffect, useEffectEvent } from "react";

/**
 * 스크롤하거나 창 크기가 바뀔 때 onFrame을 부릅니다. 한 프레임에 한 번만 부르고(requestAnimationFrame),
 * 처음 붙을 때와 restartKey가 바뀔 때(다른 화면으로 옮겼을 때 등)도 한 번 부릅니다.
 * 스크롤 이벤트는 1초에 수십~수백 번 오므로, 그때마다 계산하지 않고 "다음 화면을 그리기 직전에 한 번"으로 모읍니다.
 */
export function useScrollFrame(onFrame: () => void, restartKey?: unknown) {
  // useEffectEvent(React 19.2): effect 안에서 부르지만 의존성으로 치지 않는 함수를 만듭니다.
  // 부를 때마다 "가장 최근 렌더의 onFrame"이 실행되므로, onFrame이 렌더마다 새로 만들어져도 아래 effect는 리스너를 다시 달지 않습니다.
  const run = useEffectEvent(onFrame);
  useEffect(() => {
    // 예약해 둔 프레임의 번호입니다. 0이면 예약이 없다는 뜻입니다.
    let frame = 0;
    // 예약한 프레임이 오면 예약 표시를 지우고 실제 일을 합니다.
    const update = () => {
      frame = 0;
      run();
    };
    // 이미 예약이 있으면 또 예약하지 않습니다. 그래서 한 프레임에 한 번만 실행됩니다.
    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    // 붙자마자 한 번 실행해 처음 상태를 맞춥니다.
    run();
    // passive: true는 "이 리스너는 스크롤을 막지 않는다"는 약속입니다. 브라우저가 기다리지 않고 바로 스크롤해 부드럽습니다.
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    // 정리 함수: 컴포넌트가 떼어지거나 restartKey가 바뀌어 effect가 다시 걸리기 전에 불립니다. 리스너와 예약한 프레임을 치웁니다.
    return () => {
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      cancelAnimationFrame(frame);
    };
    // restartKey가 바뀔 때만 effect를 다시 겁니다. run은 Effect Event라 의존성에 넣지 않습니다.
  }, [restartKey]);
}
