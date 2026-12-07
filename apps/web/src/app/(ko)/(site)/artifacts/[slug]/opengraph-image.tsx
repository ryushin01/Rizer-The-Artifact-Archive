// 유물 화면의 공유 이미지 라우트입니다(파일 이름이 약속: opengraph-image). 실제 구현은 _pages/artifact에 있고 여기서는 다시 내보내기만 합니다.
// 폴더 이름의 괄호 (ko)·(site)는 "라우트 그룹"으로, 주소에는 나타나지 않고 레이아웃을 나누는 데만 씁니다. [slug]는 주소의 바뀌는 부분입니다.

export { ArtifactOgImage as default, alt, contentType, size } from "@/_pages/artifact/index.server";
export { generateOgParams as generateStaticParams } from "@/_pages/artifact";
