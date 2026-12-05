import "server-only";

// 사본(약 2.9MB)이 브라우저 번들에 들어가지 않게 서버 모드는 이 파일로만 읽는다.
export { snapshotDetail, snapshotList } from "./snapshot-search";
