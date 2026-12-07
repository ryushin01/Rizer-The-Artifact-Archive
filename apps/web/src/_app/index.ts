// `_app` 계층의 공개 API입니다(FSD). 바깥(src/app의 라우트 파일)은 이 파일에서만 가져오고 안쪽 파일을 직접 가리키지 않습니다.
// Next.js의 `app` 폴더와 이름이 겹치지 않도록 계층 이름 앞에 밑줄을 붙였습니다.

export { metadata, metadataEn, RootLayout, RootLayoutEn, viewport } from "./layouts/root-layout";
export { makeStore } from "./model/make-store";
export { PageTransitions as TransitionLayout } from "./layouts/page-transitions";
