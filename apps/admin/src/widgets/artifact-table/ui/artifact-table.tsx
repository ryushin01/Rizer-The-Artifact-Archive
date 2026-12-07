// 유물 목록 표입니다.

import { galleryOf, imageSources, kindLabel, type ArtifactSummary } from "@rizer/domain";
import { FileSearch } from "lucide-react";
import Link from "next/link";

import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@rizer/ui/components/empty";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@rizer/ui/components/table";

import { ArtifactThumb, StatusBadge } from "@/entities/artifact";

// 수정일 포매터(한국 시간 기준). 서버와 브라우저의 시간대가 달라도 같은 날짜가 나오게 시간대를 고정합니다.
const formatDate = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeZone: "Asia/Seoul" });

/**
 * 유물 목록 표. 이름이 편집 화면으로 가는 링크입니다. 결과가 없으면 안내를 그립니다.
 * selectFormId를 주면 맨 앞에 고르기 칸이 생깁니다. 체크박스는 HTML form 속성으로 표 밖의 그 폼(일괄 공개)에 속합니다.
 */
export function ArtifactTable({ items, selectFormId }: { items: ArtifactSummary[]; selectFormId?: string }) {
  if (items.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileSearch />
          </EmptyMedia>
          <EmptyTitle>조건에 맞는 유물이 없습니다</EmptyTitle>
          <EmptyDescription>검색어나 전시실을 바꿔 보세요.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        {/* 표의 설명(화면 낭독기용). 열 제목에는 scope="col"로 "이 칸은 열의 제목"임을 알립니다. */}
        <TableCaption className="sr-only">유물 {items.length}점</TableCaption>
        <TableHeader>
          <TableRow>
            {/* 고르기 칸의 머리글은 보이지 않게 이름만 둡니다(표 머리글이 비지 않게). */}
            {selectFormId && (
              <TableHead scope="col" className="w-10">
                <span className="sr-only">고르기</span>
              </TableHead>
            )}
            <TableHead scope="col">유물</TableHead>
            <TableHead scope="col">전시실</TableHead>
            <TableHead scope="col">종류</TableHead>
            <TableHead scope="col" className="text-right">
              주석
            </TableHead>
            <TableHead scope="col">상태</TableHead>
            <TableHead scope="col">수정일</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((a) => (
            <TableRow key={a.id}>
              {selectFormId && (
                <TableCell>
                  {/* 누르기 쉽게 칸 전체를 레이블로 씁니다(44px). 접근 이름은 "<유물 이름> 고르기" */}
                  <label className="flex size-11 cursor-pointer items-center justify-center">
                    <input type="checkbox" name="ids" value={a.id} form={selectFormId} className="size-4 accent-primary" />
                    <span className="sr-only">{a.title} 고르기</span>
                  </label>
                </TableCell>
              )}
              <TableCell>
                <div className="flex items-center gap-3">
                  {/* 사진은 꾸밈입니다(바로 옆에 이름이 있어 alt를 비웁니다). */}
                  <ArtifactThumb sources={a.image ? imageSources(a.image, "thumb") : undefined} alt="" color={a.image?.dominantColor} />
                  <div className="flex min-w-0 flex-col">
                    <Link href={`/artifacts/${a.id}`} className="font-medium underline-offset-4 hover:underline">
                      {a.title}
                    </Link>
                    <span className="truncate text-xs text-muted-foreground">{a.titleOriginal}</span>
                  </div>
                </div>
              </TableCell>
              <TableCell>{galleryOf(a.gallery).label}</TableCell>
              <TableCell>{kindLabel(a.kind)}</TableCell>
              <TableCell className="text-right tabular-nums">{a.annotationCount}</TableCell>
              <TableCell>
                <StatusBadge status={a.status} />
              </TableCell>
              <TableCell className="whitespace-nowrap text-muted-foreground">
                {/* time 태그의 dateTime에는 기계가 읽는 값(ISO)을, 안에는 사람이 읽는 날짜를 둡니다. */}
                <time dateTime={a.updatedAt}>{formatDate.format(new Date(a.updatedAt))}</time>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
