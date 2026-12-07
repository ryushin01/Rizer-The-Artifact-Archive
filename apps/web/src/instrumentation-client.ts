// Next.js가 브라우저에서 "화면을 그리기 전에" 가장 먼저 실행해 주는 파일입니다(파일 이름이 약속입니다).
// 오류·성능 모니터링처럼 앱 전체에 한 번만 켜야 하는 것을 여기서 시작합니다.

import { initMonitoring } from "@/shared/lib/monitoring";

initMonitoring();
