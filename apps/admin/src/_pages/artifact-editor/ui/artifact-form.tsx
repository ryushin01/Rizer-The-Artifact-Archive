// 유물 정보 편집 폼입니다.

"use client";

import { type Artifact, GALLERIES, KINDS } from "@rizer/domain";
import { Loader2, Save } from "lucide-react";
import { type ReactNode, useEffect, useEffectEvent, useId, useRef, useState } from "react";

import { Alert, AlertDescription } from "@rizer/ui/components/alert";
import { Button } from "@rizer/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@rizer/ui/components/card";
import { Checkbox } from "@rizer/ui/components/checkbox";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@rizer/ui/components/field";
import { Input } from "@rizer/ui/components/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@rizer/ui/components/select";
import { Textarea } from "@rizer/ui/components/textarea";

import { FormErrorAlert } from "@/shared/ui/form-error-alert";
import { fieldA11y } from "@/shared/lib/field-a11y";
import { formDataToObject } from "@/shared/lib/form";
import { type FormDraft, useFormDraft } from "@/shared/lib/use-form-draft";
import { usePageForm } from "@/shared/lib/use-page-form";
import { useUnsavedChangesWarning } from "@/shared/lib/use-unsaved-changes";

import { saveArtifactAction } from "../api/actions";

// 폼에서 고치는 부분(이미지·주석 수·수정 시각은 폼에 없습니다)
type Editable = Omit<Artifact, "image" | "annotationCount" | "updatedAt">;

/** 임시 저장 시각을 "12월 8일 오후 3:04"처럼 보여 줍니다. */
const SAVED_AT = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });

// 셀렉트의 선택지
const GALLERY_ITEMS = GALLERIES.map((g) => ({ value: g.id, label: g.label }));
const KIND_ITEMS = KINDS.map((k) => ({ value: k.id, label: k.label }));

/** 유물 → 폼 칸의 처음 값(모두 글자). 출처는 칸 이름 앞에 source_를 붙입니다. 새 유물이면 몇 칸만 채워 둡니다. */
function toDefaults(artifact?: Editable): Record<string, string> {
  if (!artifact) return { gallery: "arthurian", kind: "weapon", recordYear: "", source_institution: "The Metropolitan Museum of Art" };
  const { source, recordYear, featured, ...rest } = artifact;
  return {
    ...Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, String(v ?? "")])),
    recordYear: String(recordYear),
    ...(featured ? { featured: "on" } : {}),
    ...Object.fromEntries(Object.entries(source).map(([k, v]) => [`source_${k}`, String(v ?? "")])),
  };
}

/**
 * 유물 정보 편집. 검증은 서버에서 zod 스키마 하나로 하고(noValidate), 오류는 칸 아래에 보여 줍니다.
 * 게스트는 읽기 전용으로 봅니다(readOnly). 저장 버튼은 보이지만 서버가 안내 문구로 거절합니다.
 * 오류 문구·설명은 칸에 잇고(fieldA11y), 실패하면 첫 오류 칸으로 초점을 옮깁니다(KWCAG 7.3.1).
 * 폼 전체 안내는 다시 마운트되는 폼 바깥의 알림 영역 하나로 알립니다(칸마다 알리지 않습니다).
 */
export function ArtifactForm({
  artifact,
  version,
  readOnly,
  disabledReason,
}: {
  artifact?: Editable;
  version?: number;
  readOnly: boolean;
  /** 저장을 끈 이유(운영 DB가 끊긴 데모 모드). 있으면 저장 단추를 끄고 단추 옆에 이 문구를 보여 줍니다. */
  disabledReason?: string;
}) {
  const reasonId = useId();
  // 게스트(읽기 전용)는 고칠 수 없으니 임시 저장도 하지 않습니다. 새 유물은 "new" 한 칸을 씁니다.
  const draft = useFormDraft(readOnly ? null : `artifact:${artifact?.id ?? "new"}`);
  // 복원한 임시 저장본의 값. 있으면 칸의 처음 값으로 씁니다.
  const [restored, setRestored] = useState<FormDraft["values"] | null>(null);
  const form = usePageForm(saveArtifactAction, restored ?? toDefaults(artifact));
  useUnsavedChangesWarning(form.dirty && !readOnly);
  // 낙관적 잠금 기준: 폼이 그린 내용의 버전. 고친 것이 없으면 화면을 다시 읽을 때(공개 전환·이미지 교체 뒤) 새 버전을 따르고
  // 폼도 새 내용으로 다시 그립니다. 고치기 시작했거나 저장에 실패해 보낸 값을 다시 그리고 있으면 붙잡아 둡니다.
  // 그 값은 그 버전을 바탕으로 한 것이라, 그사이 다른 곳이 저장했으면 저장이 충돌로 막혀야 합니다
  // (새 버전을 보내면 남이 저장한 칸을 말없이 덮어씁니다).
  const [base, setBase] = useState(version);
  // 렌더 중에 상태를 맞추는 패턴입니다(effect에서 맞추면 한 번 더 그려야 합니다). React가 바로 다시 그립니다.
  if (!form.dirty && !form.failed && version !== base) setBase(version);
  const id = (name: string) => `artifact-${name}`;
  // 저장하는 동안에는 고칠 수 없게 합니다. 저장이 실패하면 보낸 값으로 폼을 다시 그리므로, 그사이 고친 내용이 사라집니다.
  const locked = readOnly || form.pending;
  const formRef = useRef<HTMLFormElement>(null);

  /** 지금 폼의 값(제출할 때와 같은 모양) */
  const currentValues = () => (formRef.current ? formDataToObject(new FormData(formRef.current)) : null);
  /** 고칠 때마다: 저장하지 않은 변경으로 기록하고, 잠시 뒤 임시 저장합니다. */
  const onChange = () => {
    form.onChange();
    // Base UI Select는 값을 바꾼 뒤에 숨은 입력칸을 고치므로, 바로 읽지 않고 잠시 뒤(save 안의 지연)에 읽습니다.
    draft.save(currentValues, base);
  };
  /** 찾은 임시 저장본을 칸에 채웁니다. 버전은 지금 화면의 것을 그대로 써(아래 안내 참고) 저장할 수 있게 합니다. */
  const restoreDraft = () => {
    const found = draft.restore();
    if (!found) return;
    setRestored(found.values);
    // 복원한 내용은 아직 저장하지 않은 변경이라, 떠나기 전에 묻게 합니다.
    form.onChange();
  };

  const { formKey, errorCount } = form;
  // 저장을 보낸 뒤: 실패했으면 다시 그린 값(보낸 값)을 곧바로 임시 저장하고, 성공했으면 제출할 때 지운 그대로 둡니다.
  const onSubmitted = useEffectEvent(() => {
    if (form.failed) draft.save(currentValues, base, 0);
  });
  useEffect(() => {
    if (formKey > 0) onSubmitted();
  }, [formKey]);
  // 서버 검증에 실패하면 폼이 다시 마운트됩니다. 그 뒤 첫 오류 칸으로 초점을 옮겨 레이블과 오류 문구를 읽힙니다.
  useEffect(() => {
    if (errorCount) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [formKey, errorCount]);

  /** 칸의 접근성 속성과, 설명·오류 요소 */
  const parts = (name: string, description?: ReactNode) => {
    const a11y = fieldA11y(id(name), { invalid: form.invalid(name), description: Boolean(description) });
    return {
      control: a11y.control,
      after: (
        <>
          {description && <FieldDescription id={a11y.descriptionId}>{description}</FieldDescription>}
          {/* 칸마다 알리지 않습니다(role 없음). 초점이 옮겨 오면 aria-describedby로 읽힙니다. */}
          <FieldError id={a11y.errorId} role={undefined} errors={form.errors(name)} />
        </>
      ),
    };
  };

  // 글자 입력 칸 하나를 그리는 함수. 같은 모양의 칸이 많아 컴포넌트 안의 작은 함수로 묶었습니다.
  const text = (
    name: string,
    label: string,
    opts: { description?: ReactNode; placeholder?: string; type?: string; className?: string } = {},
  ) => {
    const { control, after } = parts(name, opts.description);
    return (
      <Field data-invalid={form.invalid(name)} className={opts.className}>
        <FieldLabel htmlFor={id(name)}>{label}</FieldLabel>
        <Input
          id={id(name)}
          name={name}
          type={opts.type ?? "text"}
          defaultValue={form.text(name)}
          placeholder={opts.placeholder}
          readOnly={locked}
          {...control}
        />
        {after}
      </Field>
    );
  };

  // 여러 줄 입력 칸
  const area = (name: string, label: string, rows: number, description?: ReactNode) => {
    const { control, after } = parts(name, description);
    return (
      <Field data-invalid={form.invalid(name)}>
        <FieldLabel htmlFor={id(name)}>{label}</FieldLabel>
        <Textarea id={id(name)} name={name} rows={rows} defaultValue={form.text(name)} readOnly={locked} {...control} />
        {after}
      </Field>
    );
  };

  // 셀렉트 칸
  const select = (name: string, label: string, items: { value: string; label: string }[]) => {
    const { control, after } = parts(name);
    return (
      <Field data-invalid={form.invalid(name)}>
        <FieldLabel htmlFor={id(name)}>{label}</FieldLabel>
        {/* Base UI Select는 값을 바꿔도 폼에 change 이벤트를 내보내지 않으므로, 고쳤다는 기록을 직접 남깁니다. */}
        <Select name={name} items={items} defaultValue={form.text(name)} readOnly={locked} onValueChange={onChange}>
          <SelectTrigger id={id(name)} className="w-full" {...control}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {after}
      </Field>
    );
  };

  // 폼 맨 위의 안내: 서버의 안내가 있으면 그것, 없으면 틀린 칸의 수
  const summary = form.formError ?? (form.errorCount > 0 ? `입력값 ${form.errorCount}곳을 확인해 주세요.` : undefined);

  // 찾은 임시 저장본이 이 화면의 버전보다 오래되었으면(그사이 다른 곳에서 저장) 덮어쓸 수 있다고 알립니다.
  const staleDraft = draft.found && draft.found.version !== undefined && version !== undefined && draft.found.version !== version;

  return (
    <div className="flex flex-col gap-6">
      {draft.found && (
        <Alert>
          <AlertDescription className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span>
              저장하지 않고 떠난 임시 저장본이 있습니다({SAVED_AT.format(draft.found.savedAt)}). 복원하거나 버리기 전에는 새로 고친 내용을
              임시 저장하지 않습니다.
              {staleDraft && " 그 뒤에 이 유물이 저장되었으므로, 복원해 저장하면 그 내용을 덮어쓸 수 있습니다."}
            </span>
            <span className="flex gap-2">
              <Button type="button" size="sm" onClick={restoreDraft}>
                임시 저장본 복원
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={draft.discard}>
                임시 저장본 버리기
              </Button>
            </span>
          </AlertDescription>
        </Alert>
      )}
      <FormErrorAlert message={summary} />
      <form
        ref={formRef}
        // key가 바뀌면 폼을 새로 만들어 칸의 처음 값(defaultValue)을 다시 넣습니다(제출할 때마다, 새 버전을 따를 때, 임시 저장본을 복원할 때).
        key={`${form.formKey}:${base ?? "new"}:${restored ? "draft" : ""}`}
        action={form.formAction}
        onSubmit={(e) => {
          form.onSubmit(e);
          // 보내는 값은 서버가 받으므로 임시 저장본을 지웁니다. 실패하면 위의 effect가 다시 저장합니다.
          if (!e.defaultPrevented) draft.clear();
        }}
        onChange={onChange}
        noValidate
        className="flex flex-col gap-6"
      >
        {artifact && <input type="hidden" name="id" value={artifact.id} />}
        {/* 낙관적 잠금: 이 폼이 그린 내용의 버전(위의 base) */}
        {base !== undefined && <input type="hidden" name="expectedVersion" value={base} />}

        <Card>
          <CardHeader>
            <CardTitle>
              <h2>기본 정보</h2>
            </CardTitle>
            <CardDescription>공개 사이트의 제목, 주소, 필터에 쓰입니다.</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup className="grid gap-4 md:grid-cols-2">
              {text("title", "이름", { placeholder: "엑스칼리버" })}
              {text("titleOriginal", "원어 이름", { placeholder: "Excalibur" })}
              {text("slug", "주소", {
                placeholder: "excalibur",
                description: "공개 사이트 주소(/artifacts/주소)에 쓰입니다. 소문자, 숫자, 하이픈만 씁니다.",
              })}
              {text("recordYear", "첫 기록 연도", {
                type: "number",
                placeholder: "1136",
                description: "연표 정렬에 씁니다. 기원전은 음수로 적습니다(기원전 750년 → -750).",
              })}
              {select("gallery", "전시실", GALLERY_ITEMS)}
              {select("kind", "종류", KIND_ITEMS)}
              {text("owner", "소유자")}
              {text("maker", "만든 이")}
              {text("firstRecord", "첫 기록 문헌", { className: "md:col-span-2" })}
              {text("power", "권능", { className: "md:col-span-2", description: "전설 속 힘을 한 문장으로 적습니다." })}
              <Field orientation="horizontal" className="md:col-span-2">
                <Checkbox
                  id={id("featured")}
                  name="featured"
                  defaultChecked={form.text("featured") === "on"}
                  disabled={readOnly}
                  readOnly={form.pending}
                />
                <FieldLabel htmlFor={id("featured")} className="font-normal">
                  대표 유물로 첫 화면에 보이기
                </FieldLabel>
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              <h2>해설</h2>
            </CardTitle>
            <CardDescription>문단은 빈 줄로 나눕니다.</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              {area("summary", "요약", 2, "목록 카드와 검색 결과에 보이는 한두 문장입니다.")}
              {area("story", "본문", 14)}
              {area("imageAlt", "이미지 설명(대체 텍스트)", 2, "사진에 실제로 보이는 물건을 설명합니다. 화면 낭독기가 읽습니다.")}
            </FieldGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              <h2>이미지 출처</h2>
            </CardTitle>
            <CardDescription>전설 속 유물은 실물이 없으므로, 모습이 닮은 공개 도메인(CC0) 소장품 사진을 빌려 씁니다.</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup className="grid gap-4 md:grid-cols-2">
              {text("source_institution", "소장처")}
              {text("source_objectId", "소장품 번호")}
              {text("source_objectTitle", "사진 속 소장품 이름", { className: "md:col-span-2" })}
              {text("source_objectCulture", "문화권")}
              {text("source_objectDate", "제작 시기")}
              {text("source_url", "소장품 페이지", { type: "url", className: "md:col-span-2" })}
              {text("source_imageUrl", "원본 이미지 주소", { type: "url", className: "md:col-span-2" })}
              {text("source_accessionNumber", "등록 번호")}
              {text("source_creditLine", "기증·구입 정보")}
            </FieldGroup>
          </CardContent>
        </Card>

        {/* 공개 상태는 따로 바꿉니다(PublishToggle). 저장할 때는 지금 상태를 그대로 보냅니다. */}
        <input type="hidden" name="status" value={artifact?.status ?? "draft"} />
        {/* 저장 단추는 Dock 바로 위에 떠 있는 유리 막대에 둡니다. */}
        <div className="glass sticky bottom-24 z-30 ml-auto flex w-fit items-center justify-end gap-2 p-2">
          {disabledReason && (
            <p id={reasonId} className="max-w-xs px-2 text-sm text-black/70">
              {disabledReason}
            </p>
          )}
          <Button type="submit" disabled={form.pending || Boolean(disabledReason)} aria-describedby={disabledReason ? reasonId : undefined}>
            {form.pending ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
            {artifact ? "저장" : "만들기"}
          </Button>
        </div>
      </form>
    </div>
  );
}
