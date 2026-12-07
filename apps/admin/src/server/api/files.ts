// 로컬 스토리지의 파일을 내보내는 라우트(/files/…)의 처리 함수입니다.

import "server-only";

import { Readable } from "node:stream";

import { contentTypeOf } from "@rizer/tiles";
import type { LocalStorage } from "@rizer/storage";
import type { NextRequest } from "next/server";

import { getBaseStorage } from "@/server/storage";

/**
 * 로컬 스토리지 파일을 내보냅니다(개발·E2E). 운영(R2)에서는 공개 도메인이 직접 내보내므로 404.
 * 캐시 헤더는 next.config의 headers()가 붙입니다.
 */
export async function filesHandler(_request: NextRequest, { params }: { params: Promise<{ key: string[] }> }) {
  // instanceof 대신 driver로 고릅니다. 개발 서버가 모듈을 다시 불러오면 globalThis에 남은 인스턴스는 옛 클래스라 instanceof가 틀립니다.
  const storage = getBaseStorage();
  if (storage.driver !== "local") return new Response("Not Found", { status: 404 });
  const local = storage as LocalStorage;
  const { key } = await params;
  // 주소의 조각들([...key])을 다시 경로로 잇습니다. %20 같은 표기는 원래 글자로 되돌립니다.
  const path = key.map(decodeURIComponent).join("/");
  let file;
  try {
    // 파일을 통째로 메모리에 올리지 않고 흘려보냅니다(스트림). 경로가 스토리지 밖을 가리키면(../) 던지므로 400으로 답합니다.
    file = await local.stream(path);
  } catch {
    return new Response("Bad Request", { status: 400 });
  }
  if (!file) return new Response("Not Found", { status: 404 });
  // Node의 스트림을 웹 표준 스트림으로 바꿔 응답 본문으로 씁니다.
  return new Response(Readable.toWeb(file.stream) as ReadableStream, {
    headers: { "content-type": contentTypeOf(path), "content-length": String(file.size) },
  });
}
