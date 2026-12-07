// 유물 카드 사진이 상세 화면의 딥줌 뷰어로 커지는 화면 전환(공유 요소)에 쓰는 이름과 클래스를 한곳에 둡니다.
// 카드(출발점)와 뷰어(도착점)가 같은 이름을 써야 브라우저가 둘을 "같은 물건"으로 보고 이어서 움직입니다.

/**
 * 공유 요소 전환의 이름. React의 `<ViewTransition name>`에 넣으면 CSS의 `view-transition-name`이 됩니다.
 * 한 화면에 같은 이름이 둘 있으면 브라우저가 전환을 통째로 건너뛰므로, 유물마다 다른 slug로 만듭니다.
 */
export const artifactMorphName = (slug: string) => `artifact-${slug}`;

/**
 * 공유 요소 전환의 클래스. 전역 스타일의 `::view-transition-group(.artifact-morph)`가 이 이름으로 움직임을 정합니다.
 * (React는 이 값을 `view-transition-class`로 붙입니다.)
 */
export const ARTIFACT_MORPH_CLASS = "artifact-morph";
