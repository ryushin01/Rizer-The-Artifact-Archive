// 없는 주소를 모두 받는 라우트입니다([...missing]은 "나머지 전부"를 받는 폴더 이름). not-found 화면으로 보냅니다.

export { generateMissingParams as generateStaticParams, MissingPage as default } from "@/_pages/not-found";
