// 주석 편집기입니다. 딥줌 뷰어(OpenSeadragon)와 사각형 그리기(Annotorious)는 DOM을 직접 다루는 라이브러리라, React의 상태(목록)와 맞추는 일이 이 파일의 중심입니다.

"use client";

import "@annotorious/openseadragon/annotorious-openseadragon.css";

import { fromWebAnnotations, toAnnotationPage, type Annotation, type DeepZoomImage, type Region } from "@rizer/domain";
import type { OpenSeadragonAnnotator } from "@annotorious/openseadragon";
import {
  ArrowDown,
  ArrowUp,
  Crosshair,
  Download,
  Home,
  Loader2,
  PenSquare,
  Plus,
  Redo2,
  Save,
  Trash2,
  Undo2,
  Upload,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type OpenSeadragon from "openseadragon";
import { useEffect, useEffectEvent, useId, useReducer, useRef, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@rizer/ui/components/badge";
import { Button } from "@rizer/ui/components/button";
import { Field, FieldGroup, FieldLabel } from "@rizer/ui/components/field";
import { Input } from "@rizer/ui/components/input";
import { Textarea } from "@rizer/ui/components/textarea";

import { useGuardedAction } from "@/shared/lib/use-guarded-action";
import { useUnsavedChangesWarning } from "@/shared/lib/use-unsaved-changes";

import { saveAnnotationsAction } from "../api/actions";
import { historyReducer, type Item, startHistory } from "../model/history";
import { pixelsToRegion, regionFromViewport, toAnnotoriousShape, type PixelRect } from "../model/region";

// Annotorious가 이벤트로 넘겨 주는 주석 가운데 우리가 읽는 부분
type Shape = { id: string; target: { selector: { geometry: PixelRect } } };

// 새 주석의 임시 id. 저장하면 서버가 진짜 id(ann_…)를 줍니다.
let counter = 0;
const tempId = () => `new_${Date.now().toString(36)}_${counter++}`;
/** 변경 시각(실행 취소 묶음 판단용). 이벤트 처리기에서만 부릅니다(렌더 중에 시각을 읽으면 그릴 때마다 값이 달라집니다). */
const eventTime = () => Date.now();

/**
 * 딥줌 이미지 위에 사각형 주석을 그리고 설명을 답니다.
 * - 마우스: "영역 그리기"를 켜고 끌어서 그립니다. 그린 영역은 모서리를 끌어 고칩니다.
 * - 키보드: 뷰어에서 화살표·+/-로 움직인 뒤 "보이는 영역으로 추가"를 누르고, 목록에서 x·y·너비·높이를 숫자로 고칩니다.
 * - 실행 취소·다시 실행: 버튼이나 Ctrl(⌘)+Z, Ctrl(⌘)+Shift+Z(글 칸 안에서는 브라우저의 글자 실행 취소).
 * 저장은 목록 전체를 한 번에 보냅니다. 편집기를 연 뒤 다른 곳에서 먼저 저장했으면 덮어쓰지 않습니다(version, 낙관적 잠금).
 * 저장하지 않은 변경이 있으면 새로 고침·창 닫기·Dock 이동 전에 묻습니다.
 */
export function AnnotationEditor({
  artifactId,
  image,
  imageAlt,
  initial,
  version,
  readOnly,
  disabledReason,
}: {
  artifactId: string;
  image: DeepZoomImage;
  imageAlt: string;
  initial: Annotation[];
  /** 편집기가 읽은 주석 목록의 버전(낙관적 잠금 기준) */
  version: number;
  readOnly: boolean;
  /** 저장을 끈 이유(운영 DB가 끊긴 데모 모드). 있으면 꺼진 저장 단추와 이 문구를 보여 줍니다. */
  disabledReason?: string;
}) {
  const reasonId = useId();
  // 뷰어가 그릴 자리, 뷰어, Annotorious를 기억하는 ref들
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<OpenSeadragon.Viewer | null>(null);
  const annoRef = useRef<OpenSeadragonAnnotator | null>(null);
  // 뷰어가 준비됐는지, 타일을 받지 못했는지
  const [ready, setReady] = useState(false);
  const [tilesFailed, setTilesFailed] = useState(false);
  // 목록은 실행 취소 기록과 함께 리듀서로 다룹니다. 셋째 인수는 처음 상태를 만드는 함수입니다(처음 한 번만 실행).
  const [history, dispatch] = useReducer(historyReducer, initial, (list) =>
    startHistory(list.map((a) => ({ id: a.id, title: a.title, body: a.body, region: a.region }))),
  );
  const items = history.present;
  // 마지막으로 저장한(또는 처음 읽은) 목록. 지금 목록과 다르면 저장하지 않은 변경이 있습니다(실행 취소로 돌아오면 없음).
  const [saved, setSaved] = useState(() => JSON.stringify(items));
  const dirty = JSON.stringify(items) !== saved;
  // 고른 주석의 id, 그리기 모드인지
  const [selected, setSelected] = useState<string | null>(null);
  const [drawing, setDrawing] = useState(false);
  const { pending: saving, run: runSave } = useGuardedAction();
  const hintId = useId();
  // 아래 effect의 의존성 배열에 객체(image)가 아니라 값(글자·숫자)을 넣으려고 꺼내 둡니다.
  const { dziUrl, width, height } = image;
  const size = { width, height };
  // 다음 저장의 낙관적 잠금 기준. 편집기가 들고 있는 목록의 버전이라 저장에 성공했을 때만 서버가 돌려준 새 버전으로 바꿉니다.
  // 화면을 다시 읽어도(저장 뒤 revalidatePath) 목록은 처음 읽은 것을 계속 고치므로 props의 새 버전을 따르지 않습니다.
  // 따르면 그사이 다른 곳이 저장한 목록을 이 편집기의 예전 목록으로 덮어씁니다.
  const versionRef = useRef(version);
  useUnsavedChangesWarning(dirty && !readOnly);

  /** 목록을 바꿉니다(실행 취소 기록에 남깁니다). coalesce가 같은 변경은 1초 안이면 하나로 묶습니다(글자 입력). */
  const apply = (update: (list: Item[]) => Item[], coalesce?: string) => dispatch({ type: "apply", update, coalesce, at: eventTime() });
  /** Annotorious의 사각형을 목록과 맞춥니다(실행 취소·가져오기처럼 목록을 통째로 바꿀 때). */
  const syncShapes = (list: Item[]) =>
    annoRef.current?.setAnnotations(list.map((i) => toAnnotoriousShape(i.id, i.region, size)) as never, true);

  // 뷰어를 만들 때 한 번 읽는 값들. 읽기만 하고, 바뀌어도 뷰어를 다시 만들지 않습니다(주석 목록은 처음 값만 씁니다).
  // useEffectEvent(React 19.2)로 만든 함수는 effect 안에서 부르되 의존성으로 치지 않습니다.
  const mountOptions = useEffectEvent(() => ({ readOnly, shapes: initial.map((a) => toAnnotoriousShape(a.id, a.region, size)) }));

  // 뷰어와 Annotorious는 브라우저에서만 돕니다. 한 번 만들고 화면을 떠날 때 정리합니다.
  useEffect(() => {
    let disposed = false;
    const sizeAtMount = { width, height };
    (async () => {
      // 두 라이브러리를 이 화면에서만, 동시에 내려받습니다(동적 import).
      const [{ default: OSD }, { createOSDAnnotator, UserSelectAction }] = await Promise.all([
        import("openseadragon"),
        import("@annotorious/openseadragon"),
      ]);
      if (disposed || !containerRef.current) return;
      const viewer = OSD({
        element: containerRef.current,
        tileSources: dziUrl,
        crossOriginPolicy: "Anonymous",
        showNavigationControl: false,
        gestureSettingsMouse: { clickToZoom: false },
        maxZoomPixelRatio: 2,
        visibilityRatio: 0.5,
      });
      // 타일을 내보내는 곳(공개 사이트·스토리지)에 닿지 못하면 알립니다. 영역 좌표가 원본 크기 기준이라
      // 저해상도 사진으로 바꿔 열지 않고(편집하면 좌표가 어긋날 수 있습니다), 주석 글만 고칠 수 있게 둡니다.
      viewer.addHandler("open-failed", () => setTilesFailed(true));
      const options = mountOptions();
      // 사각형 그리기 도구를 뷰어에 얹습니다. 읽기 전용이면 고르기만, 아니면 모서리를 끌어 고칠 수 있습니다.
      const anno = createOSDAnnotator(viewer, {
        drawingEnabled: false,
        userSelectAction: options.readOnly ? UserSelectAction.SELECT : UserSelectAction.EDIT,
        style: { fill: "#e11d48", fillOpacity: 0.15, stroke: "#e11d48", strokeWidth: 2 },
      });
      anno.setDrawingTool("rectangle");
      anno.setAnnotations(options.shapes as never, true);
      // 사용자가 사각형을 새로 그렸을 때: 목록 끝에 더하고 그 주석을 고릅니다.
      anno.on("createAnnotation", (created) => {
        const shape = created as unknown as Shape;
        const region = pixelsToRegion(shape.target.selector.geometry, sizeAtMount);
        dispatch({
          type: "apply",
          at: Date.now(),
          update: (list) => [...list, { id: shape.id, title: `새 주석 ${list.length + 1}`, body: "", region }],
        });
        setSelected(shape.id);
      });
      // 사각형을 끌어 고쳤을 때: 그 주석의 영역만 바꿉니다.
      anno.on("updateAnnotation", (updated) => {
        const shape = updated as unknown as Shape;
        const region = pixelsToRegion(shape.target.selector.geometry, sizeAtMount);
        dispatch({ type: "apply", at: Date.now(), update: (list) => list.map((i) => (i.id === shape.id ? { ...i, region } : i)) });
      });
      // 사진에서 다른 사각형을 골랐을 때: 목록에서도 그 주석을 펼칩니다.
      anno.on("selectionChanged", (selection) => {
        setSelected((selection[0] as unknown as Shape | undefined)?.id ?? null);
      });
      viewerRef.current = viewer;
      annoRef.current = anno;
      setReady(true);
    })();
    // 정리 함수: 화면을 떠나면 두 라이브러리가 만든 것을 없앱니다.
    return () => {
      disposed = true;
      annoRef.current?.destroy();
      viewerRef.current?.destroy();
      annoRef.current = null;
      viewerRef.current = null;
    };
    // 이미지가 바뀌면(새로 올림) 다시 만듭니다. 같은 이미지면 세 값이 모두 그대로입니다.
  }, [dziUrl, width, height]);

  /** 실행 취소·다시 실행. 돌아갈 목록으로 기록을 옮기고, 사진 위의 사각형과 고른 주석도 그 목록에 맞춥니다. */
  const travel = (type: "undo" | "redo") => {
    const target = type === "undo" ? history.past.at(-1) : history.future[0];
    if (!target) return;
    dispatch({ type });
    syncShapes(target);
    if (selected && !target.some((i) => i.id === selected)) setSelected(null);
  };
  const undo = () => travel("undo");
  const redo = () => travel("redo");

  // Ctrl(⌘)+Z 실행 취소, Ctrl(⌘)+Shift+Z·Ctrl+Y 다시 실행. 글 칸 안에서는 브라우저의 글자 실행 취소를 그대로 둡니다.
  // 처리 함수는 부를 때의 기록(history)을 읽어야 하므로 Effect Event로 두고, 리스너는 한 번만 답니다.
  const onShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable='true']")) return;
    const key = event.key.toLowerCase();
    if (key === "z" && !event.shiftKey) {
      event.preventDefault();
      travel("undo");
    } else if ((key === "z" && event.shiftKey) || key === "y") {
      event.preventDefault();
      travel("redo");
    }
  });
  // 읽기 전용이 아닐 때만 단축키를 듣습니다. Effect Event는 effect 안에서 불러야 해서 한 번 감싼 함수를 리스너로 답니다.
  useEffect(() => {
    if (readOnly) return;
    const onKeyDown = (event: KeyboardEvent) => onShortcut(event);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [readOnly]);

  // 그리기 모드를 켜고 끕니다(라이브러리와 상태를 함께 바꿉니다).
  const toggleDrawing = () => {
    const next = !drawing;
    annoRef.current?.setDrawingEnabled(next);
    setDrawing(next);
  };

  // 목록에서 주석을 누르면 고르고, 사진에서 그 영역이 보이게 옮깁니다.
  const focusItem = (id: string) => {
    setSelected(id);
    annoRef.current?.setSelected(id, !readOnly);
    annoRef.current?.fitBounds({ id }, { padding: 40 } as never);
  };

  // 지금 보이는 화면의 가운데 영역으로 새 주석을 만듭니다(끌지 않고 만드는 방법, 키보드 사용자용).
  const addFromViewport = () => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    const rect = viewer.viewport.viewportToImageRectangle(viewer.viewport.getBounds());
    const region = regionFromViewport({ x: rect.x, y: rect.y, w: rect.width, h: rect.height }, size);
    const id = tempId();
    annoRef.current?.addAnnotation(toAnnotoriousShape(id, region, size) as never);
    apply((list) => [...list, { id, title: `새 주석 ${list.length + 1}`, body: "", region }]);
    setSelected(id);
  };

  /** 한 주석을 고칩니다. coalesce로 같은 칸의 연속 입력을 한 번의 실행 취소로 묶습니다. */
  const update = (id: string, patch: Partial<Item>, coalesce?: string) => {
    apply((list) => list.map((i) => (i.id === id ? { ...i, ...patch } : i)), coalesce);
    if (patch.region) annoRef.current?.updateAnnotation(toAnnotoriousShape(id, patch.region, size) as never);
  };

  // 주석을 지웁니다(사진의 사각형과 목록에서 함께).
  const remove = (id: string) => {
    annoRef.current?.removeAnnotation(id);
    apply((list) => list.filter((i) => i.id !== id));
    if (selected === id) setSelected(null);
  };

  // 목록에서 한 칸 위·아래로 옮깁니다. 복사한 배열에서 꺼냈다가(splice) 새 자리에 끼웁니다.
  const move = (index: number, delta: -1 | 1) => {
    apply((list) => {
      const next = [...list];
      const [item] = next.splice(index, 1);
      next.splice(index + delta, 0, item!);
      return next;
    });
  };

  /** W3C Web Annotation JSON 파일로 내려받습니다. 읽기 전용 계정도 쓸 수 있습니다. */
  const exportJson = () => {
    const page = toAnnotationPage(
      items.map((i, order) => ({ ...i, order, artifactId })),
      dziUrl,
    );
    // 메모리의 글자를 파일처럼 내려받게 하는 방법: 임시 주소를 만들고, 보이지 않는 링크를 눌러 받은 뒤 주소를 치웁니다.
    const url = URL.createObjectURL(new Blob([JSON.stringify(page, null, 2)], { type: "application/ld+json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${artifactId}-annotations.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const fileRef = useRef<HTMLInputElement>(null);
  /** 파일의 주석으로 목록을 바꿉니다. 저장을 눌러야 반영되므로, 잘못 가져와도 새로 고치면 되돌아갑니다. */
  const importJson = async (file: File | undefined) => {
    if (!file) return;
    try {
      const imported = fromWebAnnotations(JSON.parse(await file.text()), size).map((a) => ({ id: tempId(), ...a }));
      syncShapes(imported);
      apply(() => imported);
      setSelected(null);
      toast.success(`주석 ${imported.length}개를 가져왔습니다. 저장을 눌러야 반영됩니다.`);
    } catch (error) {
      toast.error(
        error instanceof SyntaxError ? "JSON 파일을 읽지 못했습니다." : error instanceof Error ? error.message : "가져오지 못했습니다.",
      );
    } finally {
      // 같은 파일을 다시 골라도 change 이벤트가 나도록 입력을 비웁니다.
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  // 저장이 실패해도(연결 끊김 등) 편집 중인 목록은 그대로 두고 알림만 띄웁니다.
  const save = () =>
    runSave(async () => {
      // 보낼 때의 목록을 적어 둡니다. 저장하는 사이에 더 고쳤다면 그 변경은 "아직 저장 안 됨"으로 남습니다.
      const snapshot = JSON.stringify(items);
      const payload = items.map((i, order) => ({
        // 서버가 준 id만 보냅니다. 임시 id의 주석은 서버가 새 id를 줍니다.
        id: i.id.startsWith("ann_") ? i.id : undefined,
        title: i.title,
        body: i.body,
        region: i.region,
        order,
      }));
      const result = await saveAnnotationsAction(artifactId, payload, versionRef.current);
      if (result.ok) {
        toast.success(result.message);
        if (result.version !== undefined) versionRef.current = result.version;
        setSaved(snapshot);
      } else toast.error(result.message);
    });

  // 확대·축소 버튼
  const zoom = (factor: number) => viewerRef.current?.viewport.zoomBy(factor).applyConstraints();

  // 영역의 숫자 칸 하나(왼쪽·위·너비·높이)를 그리는 함수
  const regionField = (item: Item, key: keyof Region, label: string) => (
    <Field>
      <FieldLabel htmlFor={`${item.id}-${key}`} className="text-xs">
        {label}(%)
      </FieldLabel>
      <Input
        id={`${item.id}-${key}`}
        type="number"
        inputMode="decimal"
        min={0}
        max={100}
        step={0.1}
        value={item.region[key]}
        readOnly={readOnly}
        // 숫자로 읽을 수 있는 값일 때만 반영합니다(지우는 중의 빈 값 등은 넘어갑니다). `[key]: value`는 변수의 값을 키로 쓰는 문법입니다.
        onChange={(e) => {
          const value = Number(e.target.value);
          if (Number.isFinite(value)) update(item.id, { region: { ...item.region, [key]: value } }, `region:${item.id}:${key}`);
        }}
      />
    </Field>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section aria-label="이미지와 주석 영역" className="flex min-w-0 flex-col gap-2">
        {/* 도구 막대. role과 이름으로 화면 낭독기에 묶음을 알립니다. */}
        <div role="toolbar" aria-label="뷰어 도구" className="flex flex-wrap items-center gap-2">
          {!readOnly && (
            <>
              <Button
                type="button"
                variant={drawing ? "default" : "outline"}
                size="sm"
                onClick={toggleDrawing}
                // 켜고 끄는 버튼은 aria-pressed로 상태를 알립니다.
                aria-pressed={drawing}
                disabled={!ready || tilesFailed}
              >
                <PenSquare aria-hidden />
                영역 그리기
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={addFromViewport} disabled={!ready || tilesFailed}>
                <Crosshair aria-hidden />
                보이는 영역으로 추가
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={undo}
                disabled={history.past.length === 0}
                aria-label="실행 취소"
                // 단축키를 보조 기술에 알리는 속성
                aria-keyshortcuts="Control+Z Meta+Z"
                title="실행 취소 (Ctrl+Z)"
              >
                <Undo2 aria-hidden />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={redo}
                disabled={history.future.length === 0}
                aria-label="다시 실행"
                aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y"
                title="다시 실행 (Ctrl+Shift+Z)"
              >
                <Redo2 aria-hidden />
              </Button>
            </>
          )}
          <div className="ml-auto flex gap-1">
            <Button type="button" variant="ghost" size="icon-sm" onClick={() => zoom(1.5)} aria-label="확대" disabled={!ready}>
              <ZoomIn aria-hidden />
            </Button>
            <Button type="button" variant="ghost" size="icon-sm" onClick={() => zoom(1 / 1.5)} aria-label="축소" disabled={!ready}>
              <ZoomOut aria-hidden />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => viewerRef.current?.viewport.goHome()}
              aria-label="전체 보기"
              disabled={!ready}
            >
              <Home aria-hidden />
            </Button>
          </div>
        </div>
        {/* 뷰어 안에 초점을 받는 캔버스가 있어 role="img"를 쓰지 않습니다(자식이 장식으로 바뀝니다). 사진 설명은 글로 둡니다. */}
        <p className="sr-only">사진: {imageAlt}</p>
        {/* 타일을 받지 못했을 때의 안내. 알림 영역은 처음부터 두고 내용만 바꿉니다. */}
        <p role="alert" className={tilesFailed ? "rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm" : "sr-only"}>
          {tilesFailed
            ? "딥줌 타일을 불러오지 못해 흐린 미리보기만 보입니다. 주석 글은 고칠 수 있고, 영역은 타일이 다시 보일 때 고칩니다."
            : ""}
        </p>
        {/* 뷰어가 그릴 자리. 타일을 받지 못하면 흐린 미리보기를 바탕으로 보입니다. */}
        <div
          ref={containerRef}
          aria-describedby={hintId}
          className="relative h-[60vh] min-h-80 overflow-hidden rounded-lg border bg-neutral-900 bg-contain bg-center bg-no-repeat lg:h-[calc(100vh-14rem)]"
          style={{ backgroundColor: image.dominantColor, backgroundImage: tilesFailed ? `url(${image.lqip})` : undefined }}
        />
        <p id={hintId} className="text-xs text-muted-foreground">
          {drawing
            ? "이미지 위를 끌어 사각형을 그립니다. 다 그렸으면 '영역 그리기'를 다시 눌러 끕니다."
            : "끌어서 움직이고, 휠이나 두 손가락으로 확대합니다."}
        </p>
      </section>

      <section aria-labelledby="annotation-list-title" className="flex min-w-0 flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="annotation-list-title" className="font-semibold">
            주석 <Badge variant="secondary">{items.length}</Badge>
          </h2>
          {/* 저장 버튼. 바뀐 것이 없으면 "저장됨"으로 꺼 둡니다. */}
          {!readOnly && (
            <Button type="button" onClick={save} disabled={saving || !dirty}>
              {saving ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
              {dirty ? "저장" : "저장됨"}
            </Button>
          )}
          {/* 데모 모드: 꺼진 저장 버튼과 그 까닭 */}
          {disabledReason && (
            <Button type="button" disabled aria-describedby={reasonId}>
              <Save aria-hidden />
              저장
            </Button>
          )}
        </div>
        {disabledReason && (
          <p id={reasonId} className="text-sm text-black/70">
            {disabledReason}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={exportJson} disabled={items.length === 0}>
            <Download aria-hidden />
            JSON 내보내기
          </Button>
          {!readOnly && (
            <>
              <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                <Upload aria-hidden />
                JSON 가져오기
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept=".json,.jsonld,application/json,application/ld+json"
                // 파일 입력은 숨기고, 위의 버튼이 대신 누릅니다.
                hidden
                onChange={(e) => importJson(e.target.files?.[0])}
              />
            </>
          )}
        </div>
        {items.length === 0 && (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            아직 주석이 없습니다.{!readOnly && " 이미지에 영역을 그리거나 '보이는 영역으로 추가'를 눌러 시작하세요."}
          </p>
        )}
        {/* 주석 목록. 순서가 곧 안내 투어의 순서라 ol(순서 있는 목록)입니다. */}
        <ol className="flex flex-col gap-2">
          {items.map((item, index) => {
            const open = selected === item.id;
            return (
              <li key={item.id} className={`rounded-lg border p-3 ${open ? "border-primary ring-2 ring-primary/20" : ""}`}>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-auto min-h-6 flex-1 justify-start px-1 text-left font-medium whitespace-normal"
                    onClick={() => focusItem(item.id)}
                    // 펼침 버튼: 펼쳐졌는지(aria-expanded)와 무엇을 펼치는지(aria-controls)를 알립니다.
                    aria-expanded={open}
                    aria-controls={`${item.id}-panel`}
                  >
                    <span className="mr-1 text-muted-foreground tabular-nums">{index + 1}.</span>
                    {item.title || "(제목 없음)"}
                  </Button>
                  {!readOnly && (
                    <div className="flex shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => move(index, -1)}
                        disabled={index === 0}
                        // 아이콘만 있는 버튼이라 "몇 번 주석을 어떻게"까지 이름에 담습니다.
                        aria-label={`${index + 1}번 주석을 위로`}
                      >
                        <ArrowUp aria-hidden />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => move(index, 1)}
                        disabled={index === items.length - 1}
                        aria-label={`${index + 1}번 주석을 아래로`}
                      >
                        <ArrowDown aria-hidden />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => remove(item.id)}
                        aria-label={`${index + 1}번 주석 삭제`}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </div>
                  )}
                </div>
                {/* 고른 주석만 펼칩니다. hidden이면 화면에도 화면 낭독기에도 보이지 않습니다. */}
                <div id={`${item.id}-panel`} hidden={!open} className="mt-2">
                  <FieldGroup className="gap-3">
                    <Field>
                      <FieldLabel htmlFor={`${item.id}-title`}>제목</FieldLabel>
                      <Input
                        id={`${item.id}-title`}
                        value={item.title}
                        readOnly={readOnly}
                        maxLength={80}
                        onChange={(e) => update(item.id, { title: e.target.value }, `title:${item.id}`)}
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor={`${item.id}-body`}>설명</FieldLabel>
                      <Textarea
                        id={`${item.id}-body`}
                        value={item.body}
                        readOnly={readOnly}
                        rows={4}
                        maxLength={1200}
                        onChange={(e) => update(item.id, { body: e.target.value }, `body:${item.id}`)}
                      />
                    </Field>
                    {/* 영역의 네 숫자를 fieldset과 legend로 한 묶음으로 알립니다. */}
                    <fieldset className="grid grid-cols-4 gap-2">
                      <legend className="mb-1 text-xs text-muted-foreground">영역(이미지 크기에 대한 백분율)</legend>
                      {regionField(item, "x", "왼쪽")}
                      {regionField(item, "y", "위")}
                      {regionField(item, "w", "너비")}
                      {regionField(item, "h", "높이")}
                    </fieldset>
                  </FieldGroup>
                </div>
              </li>
            );
          })}
        </ol>
        {!readOnly && items.length > 0 && (
          <Button type="button" variant="outline" onClick={addFromViewport} disabled={!ready || tilesFailed} className="self-start">
            <Plus aria-hidden />
            주석 추가
          </Button>
        )}
      </section>
    </div>
  );
}
