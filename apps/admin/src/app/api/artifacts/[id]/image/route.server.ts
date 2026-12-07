// 원본 이미지 업로드(POST /api/artifacts/[id]/image). `route.server.ts`는 서버 모드에서만 라우트로 칩니다.

export { uploadImageHandler as POST } from "@/server/api/upload-image";

// 큰 원본을 타일로 자르는 데 시간이 걸립니다(Vercel 함수 최대 실행 시간, 초).
export const maxDuration = 300;
