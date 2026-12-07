// 타입 선언 파일(.d.ts)입니다. 실행되는 코드는 없고 TypeScript에게 타입 정보만 알려 줍니다.
// styled-components의 `${({ theme }) => theme.color.bg}`에서 theme의 타입을 우리 테마로 알게 해, 오타가 나면 바로 빨간 줄이 뜹니다.

import "styled-components";

import type { Theme } from "@/shared/config";

// `declare module`은 이미 있는 패키지의 타입에 내용을 "덧붙이는" 문법입니다(모듈 보강).
declare module "styled-components" {
  // styled-components가 비워 둔 DefaultTheme에 우리 Theme을 이어 붙입니다. 내용이 없는 인터페이스라 린트 규칙을 이 줄만 끕니다.
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- 테마 타입을 styled-components에 알린다.
  export interface DefaultTheme extends Theme {}
}
