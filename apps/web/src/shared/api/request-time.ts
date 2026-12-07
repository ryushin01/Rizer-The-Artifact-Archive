// 요청 때 만들 응답(사이트맵·RSS 피드)이 부릅니다. Next.js의 connection()은 "여기부터는 요청이 와야 실행한다"는 표시입니다.
// 정적 데모는 빌드 때 만듭니다(request-time.demo.ts).

export { connection as atRequestTime } from "next/server";
