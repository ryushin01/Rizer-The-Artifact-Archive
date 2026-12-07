// 요청마다 읽어야 하는 서버 코드(관리 화면의 DB 조회)가 부릅니다. Next.js의 connection()은 "여기부터는 요청이 와야 실행한다"는 표시입니다.
// 정적 데모는 빌드 때 읽습니다(request-time.demo.ts).

export { connection as atRequestTime } from "next/server";
