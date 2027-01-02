// 감정할 물건을 확대해 보는 딥줌 사진입니다. 단서 영역을 크게 들여다보면 바깥(미션 화면)에 알립니다.

"use client";

import { type DeepZoomImage, imageSources, type Region } from "@rizer/domain";
import type OpenSeadragon from "openseadragon";
import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState, type Ref } from "react";
import { useSelector } from "react-redux";
import styled from "styled-components";

import { imageRectToViewport, padRect, regionToImageRect } from "@/entities/artifact";
import { selectReducedMotion } from "@/features/motion-preference";
import { media } from "@/shared/config";
import { useMessages } from "@/shared/i18n";
import { IconArrowLeft, IconArrowRight, IconButton, IconHome, IconMinus, IconPlus } from "@/shared/ui";

/** 미션 화면이 "그곳으로 확대" 버튼에서 부르는 조작 */
export type ClueViewerHandle = { zoomTo: (region: Region) => void };

type Props = {
  image: DeepZoomImage;
  alt: string;
  /** 지금 보이는 부분(이미지 크기에 대한 백분율)이 멈출 때마다 부릅니다. */
  onLook: (view: Region) => void;
  ref?: Ref<ClueViewerHandle>;
};

/**
 * 유물 상세의 뷰어와 달리 주석 번호를 보이지 않습니다. 어디에 단서가 있는지는 스스로 찾아야 하기 때문입니다.
 * 끌기·휠·두 손가락 말고도 버튼과 키보드(화살표, +, -, 0)로 움직일 수 있습니다.
 */
export function ClueViewer({ image, alt, onLook, ref }: Props) {
  const t = useMessages().viewer;
  const reduced = useSelector(selectReducedMotion);
  const hostRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<OpenSeadragon.Viewer | null>(null);
  const osdRef = useRef<typeof OpenSeadragon | null>(null);
  const [ready, setReady] = useState(false);
  // 사진이 열리기 전에 "그곳으로 확대"를 누르면 여기 적어 두었다가 열린 뒤에 확대합니다.
  const waitingRef = useRef<Region | null>(null);
  const { dziUrl, dominantColor, width, height } = image;
  const fallbackSources = useEffectEvent(() => imageSources(image, "preview"));

  /** 뷰포트 좌표(이미지 너비가 1)를 백분율로 바꿔 알립니다. */
  const report = useEffectEvent((viewer: OpenSeadragon.Viewer) => {
    const bounds = viewer.viewport.getBounds(true);
    const tall = height / width;
    onLook({
      x: bounds.x * 100,
      y: (bounds.y / tall) * 100,
      w: bounds.width * 100,
      h: (bounds.height / tall) * 100,
    });
  });

  const fitRegion = (region: Region) => {
    const viewer = viewerRef.current;
    const OSD = osdRef.current;
    if (!viewer || !OSD) return;
    const size = { width, height };
    const r = imageRectToViewport(padRect(regionToImageRect(region, size), size), size);
    viewer.viewport.fitBounds(new OSD.Rect(r.x, r.y, r.width, r.height), reduced);
  };
  const focusRegion = useEffectEvent(fitRegion);

  useEffect(() => {
    let disposed = false;
    (async () => {
      const { default: OSD } = await import("openseadragon");
      if (disposed || !hostRef.current) return;
      const viewer = OSD({
        element: hostRef.current,
        tileSources: dziUrl,
        crossOriginPolicy: "Anonymous",
        showNavigationControl: false,
        visibilityRatio: 0.6,
        minZoomImageRatio: 0.7,
        maxZoomPixelRatio: 3,
        animationTime: document.documentElement.dataset.motion === "reduce" ? 0 : 1.1,
        springStiffness: 8,
        gestureSettingsMouse: { clickToZoom: false, scrollToZoom: true },
        placeholderFillStyle: dominantColor,
        drawer: "canvas",
      });
      // 타일 저장소에 닿지 못하면 미리보기, 그것도 안 되면 흐린 사진으로 바꿔 엽니다(유물 상세의 뷰어와 같은 차례).
      const fallbacks = fallbackSources();
      let stage = -1;
      const degrade = () => {
        stage += 1;
        const url = fallbacks[stage];
        if (url === undefined || disposed) return;
        viewer.open({ tileSource: { type: "image", url, buildPyramid: false, crossOriginPolicy: "Anonymous" } });
      };
      viewer.addHandler("open-failed", degrade);
      viewer.addHandler("tile-load-failed", () => {
        if (stage === -1) degrade();
      });
      viewer.addHandler("open", () => {
        setReady(true);
        const region = waitingRef.current;
        waitingRef.current = null;
        if (region) focusRegion(region);
      });
      // 움직이는 동안 스쳐 지나간 곳은 세지 않고, 멈춘 자리만 봅니다.
      viewer.addHandler("animation-finish", () => report(viewer));
      viewerRef.current = viewer;
      osdRef.current = OSD;
    })();
    return () => {
      disposed = true;
      viewerRef.current?.destroy();
      viewerRef.current = null;
    };
  }, [dziUrl, dominantColor]);

  useImperativeHandle(ref, () => ({
    zoomTo(region) {
      if (ready) fitRegion(region);
      else waitingRef.current = region;
    },
  }));

  const zoomBy = (factor: number) => viewerRef.current?.viewport.zoomBy(factor).applyConstraints(reduced);
  const pan = (dx: number, dy: number) => {
    const viewport = viewerRef.current?.viewport;
    if (!viewport) return;
    const bounds = viewport.getBounds();
    const center = viewport.getCenter();
    center.x += bounds.width * 0.25 * dx;
    center.y += bounds.height * 0.25 * dy;
    viewport.panTo(center, reduced).applyConstraints(reduced);
  };

  return (
    <Wrap>
      {/* 사진 자리. OpenSeadragon이 만드는 캔버스에는 이름이 없어 그림의 설명을 여기서 줍니다. */}
      <Host ref={hostRef} role="group" aria-label={alt} style={{ backgroundColor: dominantColor }} />
      <Controls>
        <div role="group" aria-label={t.panGroup}>
          <IconButton type="button" aria-label={t.panLeft} onClick={() => pan(-1, 0)} disabled={!ready}>
            <IconArrowLeft />
          </IconButton>
          <IconButton type="button" aria-label={t.panUp} onClick={() => pan(0, -1)} disabled={!ready}>
            <IconArrowRight style={{ transform: "rotate(-90deg)" }} />
          </IconButton>
          <IconButton type="button" aria-label={t.panDown} onClick={() => pan(0, 1)} disabled={!ready}>
            <IconArrowRight style={{ transform: "rotate(90deg)" }} />
          </IconButton>
          <IconButton type="button" aria-label={t.panRight} onClick={() => pan(1, 0)} disabled={!ready}>
            <IconArrowRight />
          </IconButton>
        </div>
        <div role="group" aria-label={t.zoomGroup}>
          <IconButton type="button" aria-label={t.zoomIn} onClick={() => zoomBy(1.6)} disabled={!ready}>
            <IconPlus />
          </IconButton>
          <IconButton type="button" aria-label={t.zoomOut} onClick={() => zoomBy(1 / 1.6)} disabled={!ready}>
            <IconMinus />
          </IconButton>
          <IconButton type="button" aria-label={t.home} onClick={() => viewerRef.current?.viewport.goHome(reduced)} disabled={!ready}>
            <IconHome />
          </IconButton>
        </div>
      </Controls>
    </Wrap>
  );
}

const Wrap = styled.div`
  position: relative;
  height: 62svh;
  min-height: 360px;
  overflow: hidden;
  border-radius: ${({ theme }) => theme.radius.lg};
  background: ${({ theme }) => theme.color.surface};
  ${media.md} {
    position: sticky;
    top: 20px;
    height: calc(100svh - 40px);
  }
`;
const Host = styled.div`
  position: absolute;
  inset: 0;
  .openseadragon-canvas:focus-visible {
    outline: 3px solid ${({ theme }) => theme.color.focus} !important;
    outline-offset: -3px;
  }
`;
const Controls = styled.div`
  position: absolute;
  inset: auto 12px 12px;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  pointer-events: none;
  > div {
    display: flex;
    gap: 4px;
    pointer-events: auto;
  }
  /* 화면 아래에 떠 있는 메뉴와 겹치지 않게 넓은 화면에서는 위로 올립니다. */
  ${media.md} {
    bottom: 88px;
  }
`;
