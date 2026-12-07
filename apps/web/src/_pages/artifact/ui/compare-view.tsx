// 유물 두 점의 딥줌 사진을 나란히 놓고 함께 확대·이동해 보는 "나란히 보기"입니다. 유물 화면의 관련 유물 영역에서 엽니다.

"use client";

import { type ArtifactSummary, type DeepZoomImage, imageSources } from "@rizer/domain";
import type OpenSeadragon from "openseadragon";
import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import styled from "styled-components";

import { media } from "@/shared/config";
import { useMessages } from "@/shared/i18n";
import { Button, IconButton, IconHome, IconMinus, IconPlus, MonoLabel } from "@/shared/ui";

/** 나란히 볼 유물 하나에 필요한 값(관련 유물 요약에도 그대로 들어 있습니다) */
type CompareItem = { slug: string; title: string; imageAlt: string; image: DeepZoomImage };

/**
 * 나란히 보기. 버튼을 누르면 화면을 덮는 네이티브 `<dialog>`가 열리고, 왼쪽에 지금 유물, 오른쪽에 고른 관련 유물을 딥줌으로 보입니다.
 *
 * - `<dialog>`의 showModal()은 브라우저가 초점을 대화 상자 안에 가두고 Escape로 닫아 줍니다(KWCAG 6.1.1·모달). 닫히면 연 버튼으로 초점을 돌려놓습니다.
 * - "확대·이동 맞추기"를 켜 두면 한쪽을 확대하거나 옮길 때 다른 쪽도 같은 자리로 갑니다. OpenSeadragon의 뷰포트 좌표는
 *   사진 너비를 1로 둔 비율이라, 같은 중심·배율을 주면 두 사진의 "같은 비율의 자리"를 보게 됩니다.
 * - 딥줌 타일을 받지 못하면 유물 화면의 뷰어처럼 미리보기 → 흐린 이미지 순서로 한 장짜리 이미지를 엽니다(오프라인 대체).
 * - 사진은 대화 상자가 열린 동안에만 만듭니다(OpenSeadragon과 타일은 열 때 받음).
 */
export function CompareView({ current, candidates }: { current: CompareItem; candidates: ArtifactSummary[] }) {
  const t = useMessages().compare;
  const v = useMessages().viewer;
  // 이미지가 있는 관련 유물만 고를 수 있습니다. image가 null인 유물을 걸러 내며 타입도 CompareItem으로 좁힙니다.
  const options = candidates.flatMap((c) => (c.image ? [{ slug: c.slug, title: c.title, imageAlt: c.imageAlt, image: c.image }] : []));
  const [open, setOpen] = useState(false);
  const [otherSlug, setOtherSlug] = useState(options[0]?.slug ?? "");
  const [linked, setLinked] = useState(true);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  // 두 OpenSeadragon 뷰어. 화면에 보이는 값이 아니라 ref에 둡니다. [왼쪽, 오른쪽]
  const viewers = useRef<[OpenSeadragon.Viewer | null, OpenSeadragon.Viewer | null]>([null, null]);
  // 한쪽을 따라 다른 쪽을 움직이는 동안 그 움직임이 다시 첫 쪽을 움직이지 않게 막는 표시(서로 부르는 무한 반복 방지)
  const following = useRef(false);
  const titleId = useId();
  const other = options.find((o) => o.slug === otherSlug) ?? options[0];

  // open이 true가 되면 대화 상자를 모달로 엽니다. 닫기는 아래 close 이벤트가 상태를 되돌립니다.
  useEffect(() => {
    if (open) dialogRef.current?.showModal();
  }, [open]);

  if (!other) return null;

  /** 한쪽(index)의 화면이 바뀌면, 맞추기가 켜져 있을 때 다른 쪽을 같은 중심·배율로 바로(애니메이션 없이) 옮깁니다. */
  const follow = (index: 0 | 1) => {
    if (!linked || following.current) return;
    const source = viewers.current[index];
    const target = viewers.current[index === 0 ? 1 : 0];
    if (!source || !target) return;
    following.current = true;
    target.viewport.zoomTo(source.viewport.getZoom(), undefined, true);
    target.viewport.panTo(source.viewport.getCenter(), true);
    following.current = false;
  };

  /** 두 뷰어 모두에 같은 일을 합니다(확대·축소·전체 보기 버튼). 맞추기가 꺼져 있어도 버튼은 둘 다 움직입니다. */
  const both = (run: (viewer: OpenSeadragon.Viewer) => void) => {
    following.current = true;
    viewers.current.forEach((viewer) => viewer && run(viewer));
    following.current = false;
  };

  const close = () => dialogRef.current?.close();

  return (
    <>
      <Button ref={triggerRef} type="button" $variant="ghost" onClick={() => setOpen(true)}>
        {t.open}
      </Button>
      {/*
        네이티브 대화 상자. onClose는 닫기 버튼·Escape·form method="dialog" 어느 쪽으로 닫혀도 불립니다.
        닫히면 사진(뷰어)을 치우고, 연 버튼으로 초점을 돌려놓습니다(KWCAG 6.1.1).
      */}
      <Dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClose={() => {
          setOpen(false);
          triggerRef.current?.focus();
        }}
      >
        {open && (
          <Inner>
            <Head>
              <h2 id={titleId}>{t.title}</h2>
              <Controls>
                <label>
                  <MonoLabel>{t.pick}</MonoLabel>
                  <select value={other.slug} onChange={(e) => setOtherSlug(e.target.value)}>
                    {options.map((o) => (
                      <option key={o.slug} value={o.slug}>
                        {o.title}
                      </option>
                    ))}
                  </select>
                </label>
                <Check>
                  <input type="checkbox" checked={linked} onChange={(e) => setLinked(e.target.checked)} />
                  {t.link}
                </Check>
                {/* 두 사진을 함께 움직이는 버튼(이름은 화면 낭독기용 aria-label) */}
                <div role="group" aria-label={v.zoomGroup}>
                  <IconButton type="button" aria-label={v.zoomIn} onClick={() => both((viewer) => viewer.viewport.zoomBy(1.6))}>
                    <IconPlus />
                  </IconButton>
                  <IconButton type="button" aria-label={v.zoomOut} onClick={() => both((viewer) => viewer.viewport.zoomBy(1 / 1.6))}>
                    <IconMinus />
                  </IconButton>
                  <IconButton type="button" aria-label={v.home} onClick={() => both((viewer) => viewer.viewport.goHome())}>
                    <IconHome />
                  </IconButton>
                </div>
                <Button type="button" $variant="light" onClick={close}>
                  {t.close}
                </Button>
              </Controls>
            </Head>
            <Panes>
              <ComparePane
                item={current}
                onViewer={(viewer) => {
                  viewers.current[0] = viewer;
                }}
                onChange={() => follow(0)}
              />
              {/* key: 다른 유물을 고르면 오른쪽 뷰어를 새로 만듭니다. */}
              <ComparePane
                key={other.slug}
                item={other}
                onViewer={(viewer) => {
                  viewers.current[1] = viewer;
                }}
                onChange={() => follow(1)}
              />
            </Panes>
          </Inner>
        )}
      </Dialog>
    </>
  );
}

/**
 * 나란히 보기의 사진 한 칸. OpenSeadragon을 만들어 부모에게 넘기고(onViewer), 화면이 바뀔 때마다 알립니다(onChange).
 * onViewer·onChange는 useEffectEvent로 감싸 "최신 함수를 읽기만" 합니다. 바뀌어도 뷰어를 다시 만들지 않습니다.
 */
function ComparePane({
  item,
  onViewer,
  onChange,
}: {
  item: CompareItem;
  onViewer: (viewer: OpenSeadragon.Viewer | null) => void;
  onChange: () => void;
}) {
  const v = useMessages().viewer;
  const hostRef = useRef<HTMLDivElement>(null);
  const [degraded, setDegraded] = useState(false);
  const { dziUrl, dominantColor } = item.image;
  const register = useEffectEvent(onViewer);
  const changed = useEffectEvent(onChange);
  // 대체 이미지 주소들(미리보기 → 흐린 이미지). 처음 만들 때 한 번만 읽습니다.
  const fallbackSources = useEffectEvent(() => imageSources(item.image, "preview"));

  useEffect(() => {
    let disposed = false;
    let viewer: OpenSeadragon.Viewer | null = null;
    (async () => {
      // 유물 화면의 뷰어와 같은 라이브러리 조각이라, 이미 받아 두었으면 바로 옵니다.
      const { default: OSD } = await import("openseadragon");
      if (disposed || !hostRef.current) return;
      viewer = OSD({
        element: hostRef.current,
        tileSources: dziUrl,
        crossOriginPolicy: "Anonymous",
        showNavigationControl: false,
        visibilityRatio: 0.6,
        minZoomImageRatio: 0.7,
        maxZoomPixelRatio: 3,
        // 맞추기는 서로 따라 움직이므로, 움직임을 줄였거나 아니거나 바로 끝나는 편이 덜 어지럽습니다.
        animationTime: document.documentElement.dataset.motion === "reduce" ? 0 : 0.6,
        gestureSettingsMouse: { clickToZoom: false, scrollToZoom: true },
        placeholderFillStyle: dominantColor,
        drawer: "canvas",
      });
      // 딥줌 타일을 받지 못하면 대체 이미지를 차례로 엽니다(유물 화면의 뷰어와 같은 순서).
      const fallbacks = fallbackSources();
      let stage = -1;
      const degrade = () => {
        stage += 1;
        const url = fallbacks[stage];
        if (url === undefined || disposed || !viewer) return;
        setDegraded(true);
        viewer.open({ tileSource: { type: "image", url, buildPyramid: false, crossOriginPolicy: "Anonymous" } });
      };
      viewer.addHandler("open-failed", degrade);
      viewer.addHandler("tile-load-failed", () => {
        if (stage === -1) degrade();
      });
      // 확대·이동으로 화면이 바뀔 때마다 부모에게 알립니다(다른 쪽 맞추기).
      viewer.addHandler("viewport-change", () => changed());
      register(viewer);
    })();
    // 정리: 칸이 사라지면(닫기, 다른 유물 고르기) 뷰어를 없애고 부모의 참조도 비웁니다.
    return () => {
      disposed = true;
      viewer?.destroy();
      register(null);
    };
  }, [dziUrl, dominantColor]);

  return (
    <Pane>
      {/* 사진 설명은 글로 둡니다(뷰어 안에 초점을 받는 캔버스가 있어 role="img"를 쓰지 않음). */}
      <p className="sr-only">
        {v.photo}: {item.imageAlt}
      </p>
      <Stage ref={hostRef} aria-label={v.label(item.title)} role="group" style={{ backgroundColor: dominantColor }} />
      <Caption>
        <span>{item.title}</span>
        {degraded && <MonoLabel>{v.degradedShort}</MonoLabel>}
      </Caption>
    </Pane>
  );
}

/** 화면을 거의 다 덮는 대화 상자. ::backdrop은 모달 뒤를 덮는 막입니다. */
const Dialog = styled.dialog`
  width: min(1400px, calc(100vw - 24px));
  height: min(920px, calc(100dvh - 24px));
  max-width: none;
  max-height: none;
  padding: 0;
  border: 1px solid ${({ theme }) => theme.color.lineStrong};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.color.bg};
  color: ${({ theme }) => theme.color.text};
  &::backdrop {
    background: rgba(0, 0, 0, 0.72);
  }
`;
const Inner = styled.div`
  display: grid;
  grid-template-rows: auto 1fr;
  height: 100%;
`;
const Head = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 24px;
  padding: 16px 20px;
  border-bottom: 1px solid ${({ theme }) => theme.color.line};
  h2 {
    font-size: 20px;
    font-weight: 400;
  }
`;
const Controls = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 16px;
  label {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  select {
    min-height: 44px;
    padding: 0 12px;
    border: 1px solid ${({ theme }) => theme.color.lineStrong};
    border-radius: ${({ theme }) => theme.radius.sm};
    background: ${({ theme }) => theme.color.surface};
    color: inherit;
    font: inherit;
  }
  [role="group"] {
    display: inline-flex;
    gap: 6px;
  }
`;
/** 체크박스와 글자를 함께 누를 수 있는 레이블. 누르는 영역을 44px 높이로 둡니다. */
const Check = styled.label`
  min-height: 44px;
  cursor: pointer;
  input {
    width: 20px;
    height: 20px;
    accent-color: ${({ theme }) => theme.color.accent};
  }
`;
/** 두 칸: 좁은 화면은 위아래, 넓은 화면은 좌우 */
const Panes = styled.div`
  display: grid;
  grid-template-rows: 1fr 1fr;
  min-height: 0;
  ${media.md} {
    grid-template-rows: none;
    grid-template-columns: 1fr 1fr;
  }
`;
const Pane = styled.figure`
  position: relative;
  display: grid;
  grid-template-rows: 1fr auto;
  min-height: 0;
  border-top: 1px solid ${({ theme }) => theme.color.line};
  ${media.md} {
    border-top: none;
    & + & {
      border-left: 1px solid ${({ theme }) => theme.color.line};
    }
  }
`;
const Stage = styled.div`
  min-height: 0;
`;
const Caption = styled.figcaption`
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  align-items: baseline;
  padding: 10px 16px;
  font-size: 14px;
  color: ${({ theme }) => theme.color.muted};
`;
