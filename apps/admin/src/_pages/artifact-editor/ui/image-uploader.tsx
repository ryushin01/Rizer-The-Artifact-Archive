// 원본 이미지를 올리는 버튼과 진행 표시입니다.

"use client";

import { ImageUp, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ChangeEvent, useId, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@rizer/ui/components/button";
import { Field, FieldDescription, FieldLabel } from "@rizer/ui/components/field";

import { ACTION_ERROR_MESSAGE, isNavigationSignal } from "@/shared/lib/use-guarded-action";

import { processUploadAction, requestUploadAction } from "../api/upload-actions";

/** 큐레이터에게 그대로 보여 줄 안내. 그 밖의 오류(서버 액션 호출 실패 등)는 공통 안내로 바꿉니다. */
class UploadError extends Error {}

// 진행 단계: 쉬는 중, 올리는 중(%), 타일로 자르는 중
type Phase = { kind: "idle" } | { kind: "uploading"; percent: number } | { kind: "tiling" };

/** XMLHttpRequest로 올려 진행률을 보여 줍니다(fetch는 업로드 진행률을 주지 않습니다). 콜백 방식의 API를 Promise로 감쌉니다. */
function send(method: "PUT" | "POST", url: string, body: Blob | FormData, contentType: string | null, onProgress: (p: number) => void) {
  return new Promise<{ status: number; text: string }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    if (contentType) xhr.setRequestHeader("content-type", contentType);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => resolve({ status: xhr.status, text: xhr.responseText });
    xhr.onerror = () => reject(new UploadError("네트워크 오류로 올리지 못했습니다."));
    xhr.send(body);
  });
}

/**
 * 원본 이미지를 올려 딥줌 타일로 자릅니다.
 * 운영(R2)은 서명된 주소로 스토리지에 바로 올린 뒤 타일링을 요청하고, 개발은 업로드 라우트가 한 번에 처리합니다.
 */
export function ImageUploader({ artifactId, hasImage, disabled }: { artifactId: string; hasImage: boolean; disabled: boolean }) {
  const router = useRouter();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const busy = phase.kind !== "idle";
  const label = hasImage ? "원본 이미지 바꾸기" : "원본 이미지 올리기";

  // 한 파일을 올리는 전체 과정. 성공하면 안내 문구를 돌려주고, 실패하면 UploadError를 던집니다.
  async function upload(file: File) {
    // 먼저 서버에 "어떻게 올릴지"를 묻습니다(권한·형식·크기도 이때 확인합니다).
    const ticket = await requestUploadAction(artifactId, file.type, file.size);
    if (!ticket.ok) throw new UploadError(ticket.message);
    setPhase({ kind: "uploading", percent: 0 });
    const progress = (percent: number) => setPhase(percent >= 100 ? { kind: "tiling" } : { kind: "uploading", percent });

    // 운영: 스토리지에 직접 올리고(PUT), 다 올리면 서버에 타일링을 요청합니다.
    if (ticket.mode === "presigned") {
      const res = await send("PUT", ticket.url, file, file.type, progress);
      if (res.status >= 300) throw new UploadError(`스토리지가 업로드를 거절했습니다(${res.status}).`);
      setPhase({ kind: "tiling" });
      const result = await processUploadAction(artifactId, ticket.key);
      if (!result.ok) throw new UploadError(result.message);
      return result.message;
    }
    // 개발: 어드민의 업로드 라우트로 보냅니다(POST). 라우트가 저장과 타일링을 한 번에 합니다.
    const data = new FormData();
    data.append("file", file);
    const res = await send("POST", ticket.url, data, null, progress);
    let body: { message?: string } = {};
    try {
      body = JSON.parse(res.text || "{}") as { message?: string };
    } catch {
      // JSON이 아닌 응답(프록시 오류 화면 등)은 상태 코드로 안내합니다.
    }
    if (res.status >= 300) throw new UploadError(body.message ?? `업로드에 실패했습니다(${res.status}).`);
    return body.message ?? "이미지를 올렸습니다.";
  }

  // 올리는 중에 또 고르지 못하게 잠급니다.
  const locked = useRef(false);
  async function onChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // 같은 파일을 다시 골라도 change 이벤트가 나도록 입력을 비웁니다.
    event.target.value = "";
    if (!file || locked.current) return;
    locked.current = true;
    try {
      toast.success(await upload(file));
      router.refresh();
    } catch (error) {
      // 로그인이 만료돼 로그인 화면으로 보내는 신호 등은 Next.js가 이미 화면을 옮기고 있습니다.
      if (isNavigationSignal(error)) return;
      if (!(error instanceof UploadError)) console.error(error);
      toast.error(error instanceof UploadError ? error.message : ACTION_ERROR_MESSAGE);
    } finally {
      // 성공하든 실패하든 진행 표시를 지우고 잠금을 풉니다.
      setPhase({ kind: "idle" });
      locked.current = false;
    }
  }

  return (
    <Field>
      <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/tiff"
        className="sr-only"
        // 키보드 초점은 아래 버튼이 받습니다(탭 정지가 두 번 생기지 않게).
        tabIndex={-1}
        onChange={onChange}
        disabled={disabled || busy}
      />
      <Button
        type="button"
        variant="outline"
        // 버튼을 누르면 숨겨 둔 파일 입력을 대신 눌러 파일 고르기 창을 엽니다.
        onClick={() => inputRef.current?.click()}
        disabled={disabled || busy}
        className="w-fit"
        aria-label={`${label}, 파일 선택`}
        aria-describedby={`${inputId}-help`}
      >
        {busy ? <Loader2 className="animate-spin" aria-hidden /> : <ImageUp aria-hidden />}
        파일 선택
      </Button>
      {/* 진행 상황이 바뀔 때마다 화면 낭독기가 읽어 줍니다(aria-live). */}
      <FieldDescription id={`${inputId}-help`} aria-live="polite">
        {phase.kind === "uploading"
          ? `올리는 중… ${phase.percent}%`
          : phase.kind === "tiling"
            ? "딥줌 타일로 자르는 중입니다. 큰 이미지는 1분까지 걸립니다."
            : "JPG, PNG, WebP, TIFF · 80MB까지. 더 큰 원본은 pnpm tiles 명령으로 자릅니다."}
      </FieldDescription>
    </Field>
  );
}
