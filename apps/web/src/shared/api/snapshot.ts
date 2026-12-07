// 사본(약 2.9MB)이 브라우저 번들에 들어가지 않게 서버 모드는 이 파일로만 읽습니다(`server-only`가 브라우저 번들에 들어가면 빌드를 실패시킵니다).

import "server-only";

export { snapshotDetail, snapshotList } from "./snapshot-search";
