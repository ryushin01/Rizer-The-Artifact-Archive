// 요청마다 읽어야 하는 서버 코드(관리 화면의 DB 조회)가 부른다. 정적 데모는 빌드 때 읽는다(request-time.demo.ts).
export { connection as atRequestTime } from "next/server";
