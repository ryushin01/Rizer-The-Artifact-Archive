// DB에 넣을 새 줄의 id를 만듭니다.

import { randomUUID } from "node:crypto";

/** 사람이 알아보기 쉬운 접두사를 붙인 ID. 예: art_3f9c2a… (무작위 UUID에서 하이픈을 빼고 앞 16자) */
export const newId = (prefix: "art" | "ann" | "usr") => `${prefix}_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
