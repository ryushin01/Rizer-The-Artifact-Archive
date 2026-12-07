import { useEffect, useEffectEvent } from "react";

/**
 * 스크롤하거나 창 크기가 바뀔 때 onFrame을 부른다. 한 프레임에 한 번만 부르고(requestAnimationFrame),
 * 처음 붙을 때와 restartKey가 바뀔 때(다른 화면으로 옮겼을 때 등)도 한 번 부른다.
 */
export function useScrollFrame(onFrame: () => void, restartKey?: unknown) {
  const run = useEffectEvent(onFrame);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      run();
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    run();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      cancelAnimationFrame(frame);
    };
  }, [restartKey]);
}
