// 유물 사진을 확대해 보는 딥줌 뷰어입니다. OpenSeadragon이라는 라이브러리가 DOM을 직접 다루므로, React와 만나는 지점을 effect와 ref로 정리해 둔 파일입니다.

"use client";

import { type Annotation, type DeepZoomImage, imageSources } from "@rizer/domain";
import type OpenSeadragon from "openseadragon";
import { useEffect, useEffectEvent, useId, useRef, useState, useSyncExternalStore, ViewTransition } from "react";
import { useDispatch, useSelector } from "react-redux";
import styled from "styled-components";

import { ARTIFACT_MORPH_CLASS, artifactMorphName } from "@/entities/artifact";
import { selected, selectTour, TourControls } from "@/features/annotation-tour";
import { selectReducedMotion } from "@/features/motion-preference";
import { media, theme } from "@/shared/config";
import { useMessages } from "@/shared/i18n";
import { IconArrowLeft, IconArrowRight, IconButton, IconExpand, IconHome, IconMinus, IconPlus, MonoLabel } from "@/shared/ui";

import { boxesOverlap, imageRectToViewport, padRect, regionToImageRect } from "../model/geometry";

// 뷰어가 받는 값
type Props = {
  title: string;
  image: DeepZoomImage;
  imageAlt: string;
  annotations: Annotation[];
  /** 유물 카드 사진에서 이 뷰어로 커지는 화면 전환(공유 요소)에 쓸 slug. 없으면 전환에 참여하지 않습니다. */
  transitionKey?: string;
};

// 전체 화면 상태가 바뀔 때 알려 주는 구독 함수. 돌려주는 함수가 구독을 끊습니다.
const subscribeFullscreen = (onChange: () => void) => {
  document.addEventListener("fullscreenchange", onChange);
  return () => document.removeEventListener("fullscreenchange", onChange);
};
/** 요소 전체 화면을 쓸 수 있는지. 서버에서는 알 수 없으므로 있다고 보고, 없는 브라우저는 하이드레이션 뒤 숨깁니다. */
const useFullscreenEnabled = () =>
  useSyncExternalStore(
    subscribeFullscreen,
    () => Boolean(document.fullscreenEnabled),
    () => true,
  );

/**
 * 딥줌 뷰어(OpenSeadragon). 화면에 보이는 타일만 내려받습니다.
 * - 주석은 사진 위에 번호 버튼으로 얹습니다. 실제 <button>이라 Tab으로 차례로 지나가며 고를 수 있습니다.
 * - 고른 주석(스토어의 activeId)으로 확대합니다. 안내 투어(사가)도 같은 값을 바꿉니다.
 * - 키보드: 사진에 초점을 두고 화살표로 움직이고, +/-로 확대·축소, 0으로 전체 보기.
 * - 끌기 없이 한 번 누르기로도 옮길 수 있게 이동 버튼을 둡니다(KWCAG 6.5.1 단일 포인터).
 * - 전체 화면은 사진만이 아니라 뷰어 틀 전체(도구 막대·이동 버튼 포함)를 표준 Fullscreen API로 띄웁니다.
 *   요소 전체 화면을 지원하지 않는 브라우저(iPhone Safari)에서는 버튼을 숨깁니다. OpenSeadragon의 setFullScreen은
 *   그런 브라우저에서 빠져나올 버튼이 없는 "전체 페이지" 모드로 바꾸기 때문입니다.
 * - 타일 저장소에 닿지 못하면(설명 파일·타일을 받지 못함) 미리보기 사진, 그것도 안 되면 흐린 저해상도 이미지(LQIP, 데이터 URI)를
 *   한 장짜리 이미지로 열어 화면이 비지 않게 합니다. 주석·확대·투어는 원본 크기 기준 좌표라 그대로 씁니다.
 */
export function DeepZoomViewer({ title, image, imageAlt, annotations, transitionKey }: Props) {
  const t = useMessages().viewer;
  const dispatch = useDispatch();
  const { activeId, markersVisible } = useSelector(selectTour);
  const reduced = useSelector(selectReducedMotion);
  // 요소를 가리키는 ref들: 뷰어 틀, OpenSeadragon이 그릴 자리, 위쪽 도구 막대, 아래쪽 줄
  const wrapRef = useRef<HTMLElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  // OpenSeadragon 뷰어와 라이브러리 자체를 기억합니다. 화면에 보이는 값이 아니라 상태가 아닌 ref에 둡니다.
  const viewerRef = useRef<OpenSeadragon.Viewer | null>(null);
  const osdRef = useRef<typeof OpenSeadragon | null>(null);
  // ready: 사진이 열렸는지, degraded: 대체 이미지로 바꿨는지, zoomPercent: 지금 배율(%)
  const [ready, setReady] = useState(false);
  const [degraded, setDegraded] = useState(false);
  const [zoomPercent, setZoomPercent] = useState(100);
  const helpId = useId();
  const canFullscreen = useFullscreenEnabled();
  const [fullscreen, setFullscreen] = useState(false);
  // Esc 등 브라우저가 전체 화면을 끝내도 버튼의 눌림 상태를 맞춥니다. effect가 구독 함수의 "끊는 함수"를 그대로 정리 함수로 돌려줍니다.
  useEffect(
    () => subscribeFullscreen(() => setFullscreen(document.fullscreenElement !== null && document.fullscreenElement === wrapRef.current)),
    [],
  );
  // 아래 effect의 의존성 배열에 객체(image)가 아니라 값(글자·숫자)을 넣으려고 꺼내 둡니다.
  // 객체는 서버가 화면을 다시 보낼 때마다 새로 만들어져, 내용이 같아도 "바뀌었다"고 판단됩니다.
  const { dziUrl, dominantColor, width, height } = image;
  const size = { width, height };

  // 타일을 받지 못했을 때 차례로 열 대체 이미지. 뷰어를 만드는 effect가 부를 때의 image를 읽습니다.
  // useEffectEvent로 만든 함수는 effect 안에서 부르되 의존성으로 치지 않습니다("읽기만 하고, 바뀌어도 effect를 다시 돌리지는 않는" 값에 씁니다).
  const fallbackSources = useEffectEvent(() => imageSources(image, "preview"));

  // 주석 번호 버튼을 사진 위에 얹습니다. 주석·문구(t)·dispatch는 "읽기만" 하고, 바뀌어도 뷰어를 다시 만들지 않습니다.
  const placeMarkers = useEffectEvent((viewer: OpenSeadragon.Viewer, OSD: typeof OpenSeadragon) => {
    // 대체 이미지로 다시 열면 주석 표시를 새로 얹습니다.
    viewer.clearOverlays();
    annotations.forEach((a, i) => {
      // OpenSeadragon이 관리하는 영역이라 React(JSX)가 아니라 DOM API로 직접 만듭니다. 영역(div) 안에 번호 버튼을 넣습니다.
      const el = document.createElement("div");
      el.className = "rz-region";
      el.dataset.id = a.id;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "rz-marker";
      button.textContent = String(i + 1);
      // 버튼에는 숫자만 보이므로 화면 낭독기용 이름("주석 2: 제목")을 붙입니다.
      button.setAttribute("aria-label", t.marker(i + 1, a.title));
      // OpenSeadragon이 끌기로 가로채지 않도록 포인터 누름이 뷰어로 올라가지 않게 합니다.
      button.addEventListener("pointerdown", (e) => e.stopPropagation());
      button.addEventListener("click", () => dispatch(selected(a.id)));
      el.appendChild(button);
      // 백분율 영역 → 픽셀 → 뷰포트 좌표로 바꿔 그 자리에 얹습니다.
      const r = imageRectToViewport(regionToImageRect(a.region, size), size);
      viewer.addOverlay({ element: el, location: new OSD.Rect(r.x, r.y, r.width, r.height) });
    });
  });

  // 뷰어를 만들고, 떼어질 때 없앱니다. OpenSeadragon은 무거워 이 화면에서만 따로 내려받습니다(동적 import).
  useEffect(() => {
    // 내려받는 사이에 화면을 떠났는지의 표시와, 나중에 치울 것들
    let disposed = false;
    let unlisten = () => {};
    let unobserve = () => {};
    // effect 함수 자체는 async일 수 없어(정리 함수를 돌려줘야 함) 안에서 async 함수를 만들어 바로 부릅니다.
    (async () => {
      const { default: OSD } = await import("openseadragon");
      // 내려받는 동안 화면을 떠났으면 그만둡니다.
      if (disposed || !hostRef.current) return;
      // 넓은 화면인지(테마의 md 구간과 같은 값)
      const wideQuery = window.matchMedia(`(min-width: ${theme.bp.md})`);
      const viewer = OSD({
        element: hostRef.current,
        tileSources: dziUrl,
        crossOriginPolicy: "Anonymous",
        showNavigationControl: false,
        // 좁은 화면에서는 미니맵이 사진을 많이 가리므로 넓은 화면에서만 보입니다(아래에서 너비 변화에 맞춥니다).
        showNavigator: true,
        navigatorPosition: "BOTTOM_RIGHT",
        navigatorAutoFade: false,
        navigatorBackground: "#050505",
        navigatorBorderColor: "rgba(244,242,238,0.4)",
        navigatorDisplayRegionColor: "#e2283c",
        visibilityRatio: 0.6,
        minZoomImageRatio: 0.7,
        maxZoomPixelRatio: 3,
        // 움직임을 줄였으면 확대·이동을 바로 끝냅니다.
        animationTime: document.documentElement.dataset.motion === "reduce" ? 0 : 1.1,
        springStiffness: 8,
        gestureSettingsMouse: { clickToZoom: false, scrollToZoom: true },
        placeholderFillStyle: dominantColor,
        immediateRender: false,
        // 기본(WebGL)은 타일마다 텍스처를 올려, GPU가 없는 환경(소프트웨어 WebGL)에서는 본 뷰어와 미니맵이
        // 메인 스레드를 수백 ms씩 막습니다. 사진 한 장과 HTML 주석만 그리므로 캔버스로 충분합니다.
        drawer: "canvas",
      });

      // 딥줌 타일을 받지 못하면 대체 이미지를 차례로 엽니다. stage -1은 딥줌 타일, 0부터는 imageSources의 순서.
      const fallbacks = fallbackSources();
      let stage = -1;
      const degrade = () => {
        stage += 1;
        const url = fallbacks[stage];
        if (url === undefined || disposed) return;
        setDegraded(true);
        viewer.open({ tileSource: { type: "image", url, buildPyramid: false, crossOriginPolicy: "Anonymous" } });
      };
      viewer.addHandler("open-failed", degrade);
      // 설명 파일은 받았는데 타일을 받지 못하면(저장소가 도중에 끊김) 구멍 난 사진 대신 미리보기로 바꿉니다.
      viewer.addHandler("tile-load-failed", () => {
        if (stage === -1) degrade();
      });

      // 사진이 열리면 주석 번호를 얹고 조작 버튼을 켭니다.
      viewer.addHandler("open", () => {
        placeMarkers(viewer, OSD);
        setReady(true);
      });
      // 원본 크기 기준 배율(대체 이미지를 열어도 같은 값). 뷰포트 배율 1은 이미지 너비가 화면 너비와 같다는 뜻입니다.
      viewer.addHandler("zoom", () => {
        const z = (viewer.viewport.getZoom(true) * viewer.viewport.getContainerSize().x) / width;
        setZoomPercent(Math.round(z * 100));
      });
      // 위쪽 도구 막대와 아래쪽 줄(좁으면 두 줄로 넘어갑니다)에 사진과 주석 번호가 가리지 않게,
      // 실제 높이를 재서 여백으로 둡니다. 줄이 바뀌거나 창 크기가 바뀌면 다시 잽니다.
      const fitMargins = () => {
        const viewport = viewer.viewport;
        // 전체 보기였다면 새 여백으로 다시 맞추고, 사용자가 확대·이동해 둔 화면은 그대로 둡니다.
        // 애니메이션 중일 수 있으므로 지금 값이 아니라 목표 배율·중심으로 판단합니다.
        const home = viewport.getHomeZoom();
        const homeCenter = viewport.getHomeBounds().getCenter();
        const center = viewport.getCenter(false);
        const span = viewport.getBounds(false).width;
        const atHome =
          Math.abs(viewport.getZoom(false) - home) / home < 0.01 &&
          Math.abs(center.x - homeCenter.x) < span * 0.01 &&
          Math.abs(center.y - homeCenter.y) < span * 0.01;
        // 막대의 바깥 여백 12px + 사진과의 간격 8px. 주석 번호는 영역의 왼쪽 위에서 16px 밖으로 나오므로 위·왼쪽은 그만큼 더 둡니다.
        const gap = 20;
        const marker = 16;
        viewport.setMargins({
          top: (toolbarRef.current?.offsetHeight ?? 44) + gap + marker,
          bottom: (bottomRef.current?.offsetHeight ?? 44) + gap,
          left: 12 + marker,
          right: 12,
        });
        if (atHome) viewport.goHome(true);
        else viewport.applyConstraints(true);
      };
      fitMargins();
      // ResizeObserver는 요소의 크기가 바뀔 때 알려 줍니다(도구 막대가 두 줄이 되는 순간 등).
      const observer = new ResizeObserver(fitMargins);
      [toolbarRef.current, bottomRef.current].forEach((el) => el && observer.observe(el));
      unobserve = () => observer.disconnect();
      // 확대·이동하다 도구 막대·이동 버튼·미니맵 밑으로 들어간 주석 번호는 숨깁니다. 가려진 채 초점을 받거나(KWCAG 2.4.11)
      // 누를 자리가 모자라지 않게(2.5.8) 합니다. 그 주석은 투어 버튼과 해설의 주석 목록으로 고를 수 있습니다.
      const hideCovered = () => {
        const covers = [...(toolbarRef.current?.children ?? []), ...(bottomRef.current?.children ?? [])].map((el) =>
          el.getBoundingClientRect(),
        );
        if (viewer.navigator) covers.push(viewer.navigator.element.getBoundingClientRect());
        hostRef.current?.querySelectorAll<HTMLElement>(".rz-marker").forEach((marker) => {
          const box = marker.getBoundingClientRect();
          marker.dataset.covered = String(covers.some((cover) => boxesOverlap(box, cover)));
        });
      };
      viewer.addHandler("update-viewport", hideCovered);
      // 창 너비가 바뀌어도 미니맵과 아래쪽 해상도 표시가 겹치지 않게 미니맵 표시를 맞춥니다.
      const syncNavigator = () => viewer.navigator?.setVisible(wideQuery.matches);
      syncNavigator();
      wideQuery.addEventListener("change", syncNavigator);
      unlisten = () => wideQuery.removeEventListener("change", syncNavigator);
      // 다른 함수(확대·이동 버튼, 주석 확대)가 쓸 수 있게 기억해 둡니다.
      viewerRef.current = viewer;
      osdRef.current = OSD;
    })();
    // 정리 함수: 표시를 세우고, 지켜보던 것을 끊고, 뷰어를 없앱니다.
    return () => {
      disposed = true;
      unlisten();
      unobserve();
      viewerRef.current?.destroy();
      viewerRef.current = null;
    };
    // 이미지가 바뀔 때만 다시 만듭니다(같은 이미지면 세 값이 모두 그대로입니다). 주석은 그 이미지와 함께 옵니다.
  }, [dziUrl, dominantColor, width]);

  // 고른 주석으로 확대하고 표시를 바꿉니다. 주석 목록·이미지 크기·움직임 설정은 부를 때의 값을 읽기만 합니다.
  const focusAnnotation = useEffectEvent((id: string | null) => {
    const viewer = viewerRef.current;
    const OSD = osdRef.current;
    if (!viewer || !OSD) return;
    // 고른 주석의 영역에만 data-active="true"를 답니다(CSS가 테두리 색을 바꿉니다).
    hostRef.current?.querySelectorAll<HTMLElement>(".rz-region").forEach((el) => {
      el.dataset.active = String(el.dataset.id === id);
    });
    const target = annotations.find((a) => a.id === id);
    if (!target) return;
    const r = imageRectToViewport(padRect(regionToImageRect(target.region, size), size), size);
    // 그 영역(둘레에 여백을 더한 사각형)이 화면에 들어오게 확대합니다. 둘째 인수가 참이면 움직임 없이 바로 옮깁니다.
    viewer.viewport.fitBoundsWithConstraints(new OSD.Rect(r.x, r.y, r.width, r.height), reduced);
  });
  useEffect(() => {
    // 뷰어가 준비됐을 때와 고른 주석이 바뀔 때만 움직입니다.
    if (ready) focusAnnotation(activeId);
  }, [activeId, ready]);

  // 버튼용 조작들. 뷰어가 아직 없으면 `?.`로 조용히 넘어갑니다.
  const zoomBy = (factor: number) => viewerRef.current?.viewport.zoomBy(factor).applyConstraints(reduced);
  /** 보이는 폭·높이의 1/4만큼 옮깁니다. dx·dy는 -1·0·1. */
  const pan = (dx: number, dy: number) => {
    const viewport = viewerRef.current?.viewport;
    if (!viewport) return;
    const bounds = viewport.getBounds();
    const center = viewport.getCenter();
    center.x += bounds.width * 0.25 * dx;
    center.y += bounds.height * 0.25 * dy;
    viewport.panTo(center, reduced).applyConstraints(reduced);
  };
  // 전체 보기: 고른 주석도 풉니다.
  const home = () => {
    dispatch(selected(null));
    viewerRef.current?.viewport.goHome(reduced);
  };
  // 전체 화면을 켜고 끕니다. 브라우저가 거절해도(권한 등) 오류로 번지지 않게 catch로 받습니다.
  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void wrapRef.current?.requestFullscreen().catch(() => {});
  };

  return (
    // 유물 카드 사진에서 이 뷰어로 커지는 화면 전환의 도착점입니다. 카드와 같은 name을 달면 브라우저가 둘을 이어 움직입니다.
    // share는 사진이 열리기 전(ready가 false인, 화면에 막 들어온 때)에만 켭니다. 켜 둔 채로 두면 이 화면을 떠날 때
    // 이 뷰어가 다음 화면의 "관련 유물" 카드(같은 유물)와 짝이 되어, 큰 사진이 화면 밖 카드로 날아가는 움직임이 생깁니다.
    // (짝이 생길지는 떠나는 쪽의 share가 정합니다. 떠날 때 "none"이면 짝을 만들지 않습니다.)
    <ViewTransition
      name={transitionKey ? artifactMorphName(transitionKey) : undefined}
      share={transitionKey && !ready ? ARTIFACT_MORPH_CLASS : "none"}
      default="none"
    >
      <Wrap ref={wrapRef} aria-label={t.label(title)} $markers={markersVisible}>
        {/* 뷰어 안에 초점을 받는 캔버스와 주석 버튼이 있어 role="img"를 쓰지 않고, 사진 설명은 글로 둡니다. */}
        <p className="sr-only">
          {t.photo}: {imageAlt}
        </p>
        {/* OpenSeadragon이 그릴 자리. 사진이 열리기 전에는 대표 색과 흐린 저해상도 이미지를 바탕으로 보입니다. */}
        <Stage
          ref={hostRef}
          aria-describedby={helpId}
          style={{ backgroundColor: dominantColor, backgroundImage: ready ? undefined : `url(${image.lqip})` }}
        />
        {/* 키보드 조작 안내(화면 낭독기용). 위의 Stage가 aria-describedby로 이 글을 가리킵니다. */}
        <p id={helpId} className="sr-only">
          {t.hint}
        </p>
        {/* 대체 이미지로 바꾼 것을 화면 낭독기에도 알립니다. 상태 영역은 처음부터 두어야 바뀐 내용이 읽힙니다. */}
        <p role="status" className="sr-only">
          {degraded ? t.degraded : ""}
        </p>
        <Toolbar ref={toolbarRef}>
          <TourControls />
          <Zoom role="group" aria-label={t.zoomGroup}>
            <IconButton type="button" aria-label={t.zoomIn} onClick={() => zoomBy(1.6)} disabled={!ready}>
              <IconPlus />
            </IconButton>
            {/* 배율은 확대하는 내내 바뀌므로 화면 낭독기가 매번 읽지 않게 합니다. */}
            <ZoomLabel aria-live="off">{zoomPercent}%</ZoomLabel>
            <IconButton type="button" aria-label={t.zoomOut} onClick={() => zoomBy(1 / 1.6)} disabled={!ready}>
              <IconMinus />
            </IconButton>
            <IconButton type="button" aria-label={t.home} onClick={home} disabled={!ready}>
              <IconHome />
            </IconButton>
            {/* 전체 화면을 쓸 수 있는 브라우저에서만 버튼을 보입니다. */}
            {canFullscreen && (
              <IconButton type="button" aria-label={t.fullscreen} aria-pressed={fullscreen} onClick={toggleFullscreen} disabled={!ready}>
                <IconExpand />
              </IconButton>
            )}
          </Zoom>
          {/* 눈에 보이는 안내(같은 문구를 위의 status가 이미 읽어 주므로 여기는 낭독에서 뺍니다) */}
          {degraded && <Degraded aria-hidden>{t.degraded}</Degraded>}
        </Toolbar>
        <Bottom ref={bottomRef}>
          <Pan role="group" aria-label={t.panGroup}>
            <IconButton type="button" aria-label={t.panLeft} onClick={() => pan(-1, 0)} disabled={!ready}>
              <IconArrowLeft />
            </IconButton>
            <IconButton type="button" aria-label={t.panUp} onClick={() => pan(0, -1)} disabled={!ready}>
              {/* 위·아래 화살표는 오른쪽 화살표를 돌려 씁니다. */}
              <IconArrowRight style={{ transform: "rotate(-90deg)" }} />
            </IconButton>
            <IconButton type="button" aria-label={t.panDown} onClick={() => pan(0, 1)} disabled={!ready}>
              <IconArrowRight style={{ transform: "rotate(90deg)" }} />
            </IconButton>
            <IconButton type="button" aria-label={t.panRight} onClick={() => pan(1, 0)} disabled={!ready}>
              <IconArrowRight />
            </IconButton>
          </Pan>
          <Resolution>
            <MonoLabel>
              {/* 넓은 화면에는 "4,000 × 5,000 PX", 좁은 화면에는 "4000×5000"으로 짧게 보입니다(CSS가 하나만 보이게 합니다). */}
              <span className="full">
                {width.toLocaleString("ko-KR")} × {height.toLocaleString("ko-KR")} PX
              </span>
              <span className="short">
                {width}×{height}
              </span>
            </MonoLabel>
          </Resolution>
        </Bottom>
      </Wrap>
    </ViewTransition>
  );
}

// OpenSeadragon이 만든 요소(.openseadragon-…)와 위에서 직접 만든 주석 요소(.rz-…)는 React 밖에 있어, 클래스 이름으로 스타일을 줍니다.
const Wrap = styled.section<{ $markers: boolean }>`
  position: relative;
  height: 100%;
  min-height: 420px;
  overflow: hidden;
  border-radius: ${({ theme }) => theme.radius.lg};
  background: ${({ theme }) => theme.color.surface};
  /* 전체 화면에서는 화면 모서리까지 채운다. */
  &:fullscreen {
    border-radius: 0;
  }

  /* OpenSeadragon이 오버레이마다 감싸는 div. 영역이 겹치면(한 영역이 다른 영역 안) 바깥 영역의 감싸개가
     안쪽 번호 버튼의 클릭을 가로채므로, 감싸개와 영역은 포인터를 통과시키고 번호 버튼만 받는다. */
  .openseadragon-overlay-wrapper {
    pointer-events: none;
  }
  .rz-region {
    display: ${({ $markers }) => ($markers ? "block" : "none")};
    border: 1px dashed rgba(244, 242, 238, 0.35);
    border-radius: 6px;
    transition:
      border-color 0.3s,
      background 0.3s;
    pointer-events: none;
  }
  .rz-region[data-active="true"] {
    border: 2px solid ${({ theme }) => theme.color.accent};
    background: rgba(226, 40, 60, 0.08);
  }
  .rz-marker {
    pointer-events: auto;
    position: absolute;
    top: -16px;
    left: -16px;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    border: 2px solid #fff;
    background: ${({ theme }) => theme.color.accent};
    color: #fff;
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 13px;
    cursor: pointer;
    box-shadow:
      0 0 0 4px rgba(226, 40, 60, 0.3),
      0 4px 14px rgba(0, 0, 0, 0.5);
    transition: transform 0.2s;
    &:hover {
      transform: scale(1.12);
    }
    &:focus-visible {
      outline: 3px solid ${({ theme }) => theme.color.focus};
      outline-offset: 3px;
    }
  }
  .rz-marker[data-covered="true"] {
    visibility: hidden;
  }
  .rz-region[data-active="true"] .rz-marker {
    background: #fff;
    color: ${({ theme }) => theme.color.ink};
  }
`;
const Stage = styled.div`
  position: absolute;
  inset: 0;
  background-size: contain;
  background-repeat: no-repeat;
  background-position: center;
  .openseadragon-canvas:focus-visible {
    outline: 3px solid ${({ theme }) => theme.color.focus};
    outline-offset: -3px;
  }
`;
const Toolbar = styled.div`
  position: absolute;
  left: 12px;
  right: 12px;
  top: 12px;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  pointer-events: none;
  > * {
    pointer-events: auto;
  }
`;
/** 대체 이미지 안내. 도구 막대의 둘째 줄을 다 차지해, 막대 높이를 재는 여백 계산에 함께 들어갑니다. */
const Degraded = styled.p`
  flex-basis: 100%;
  padding: 6px 12px;
  border-radius: 6px;
  background: rgba(5, 5, 5, 0.75);
  color: ${({ theme }) => theme.color.text};
  font-size: 13px;
  line-height: 1.5;
`;
const Zoom = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
`;
const ZoomLabel = styled.span`
  min-width: 52px;
  text-align: center;
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 12px;
  padding: 4px 6px;
  border-radius: 6px;
  background: rgba(5, 5, 5, 0.6);
`;
/**
 * 아래쪽 줄: 왼쪽에 이동 버튼, 오른쪽에 해상도 표시. 자리가 모자라면(320px 등) 표시가 버튼 위로 올라갑니다.
 * 넓은 화면은 미니맵이 오른쪽 아래에 있으므로 표시를 늘 버튼 위에 둡니다.
 */
const Bottom = styled.div`
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 12px;
  display: flex;
  flex-wrap: wrap-reverse;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  pointer-events: none;
  ${media.md} {
    right: auto;
    flex-direction: column-reverse;
    align-items: flex-start;
  }
`;
const Pan = styled.div`
  display: flex;
  gap: 6px;
  pointer-events: auto;
`;
/** 아주 좁은 화면(640px 미만)에서는 짧게 씁니다. */
const Resolution = styled.div`
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(5, 5, 5, 0.7);
  .full {
    display: none;
  }
  ${media.sm} {
    .full {
      display: inline;
    }
    .short {
      display: none;
    }
  }
`;
