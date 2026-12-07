// 서버에서만 쓰는 공개 API(공유 이미지)입니다. sharp 같은 서버 전용 코드가 브라우저 번들에 섞이지 않게 따로 둡니다.

export { ArtifactOgImage, ArtifactOgImageEn } from "./ui/og-route";
export { alt, altEn, contentType, size } from "./ui/opengraph-image";
