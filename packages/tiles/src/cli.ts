// 딥줌 타일 생성 CLI. 서버리스 함수의 메모리·시간 제한을 넘는 큰 이미지는 이 명령으로 로컬이나 CI에서 자릅니다.
// 사용법: pnpm tiles <원본 이미지> <출력 폴더> [이름]

import path from "node:path";

import { generateDeepZoom } from "./index";

// 명령 뒤에 적은 값들을 꺼냅니다(argv의 앞 두 개는 node와 스크립트 경로). 이름은 없으면 "image"
const [input, outDir, name = "image"] = process.argv.slice(2);
if (!input || !outDir) {
  console.error("사용법: pnpm tiles <원본 이미지> <출력 폴더> [이름]");
  process.exit(1);
}

// 걸린 시간을 재서 결과와 함께 보여 줍니다.
const started = performance.now();
const result = await generateDeepZoom(path.resolve(input), path.resolve(outDir), { name });
const seconds = ((performance.now() - started) / 1000).toFixed(1);
console.log(
  `${result.width}×${result.height}px → 타일 ${result.tileCount}개 (${seconds}초)\n` +
    `DZI: ${path.join(outDir, result.dziPath)}\n대표 색: ${result.dominantColor}`,
);
