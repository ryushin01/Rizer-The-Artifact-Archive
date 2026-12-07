// 유물 편집 화면(/artifacts/[id])의 라우트 파일입니다. `as`로 Next.js가 찾는 이름(default·generateStaticParams·generateMetadata)에 맞춰 내보냅니다.

export {
  EditArtifactPage as default,
  generateArtifactParams as generateStaticParams,
  generateEditMetadata as generateMetadata,
} from "@/_pages/artifact-editor";
