// 유물 엔티티의 공개 API입니다. 유물 카드와 스토리·테스트용 가상 유물을 내보냅니다.

export { ARTIFACT_FIXTURES, makeArtifactDetailFixture, makeArtifactFixture } from "./model/fixtures";
export { ArtifactCard } from "./ui/artifact-card";
export { ARTIFACT_MORPH_CLASS, artifactMorphName } from "./model/morph";
// 딥줌 사진의 좌표 계산(유물 상세의 뷰어와 감정 미션이 함께 씁니다)
export { boxesOverlap, imageRectToViewport, padRect, regionToImageRect } from "./model/geometry";
