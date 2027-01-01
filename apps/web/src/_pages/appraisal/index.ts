// 유물 감정 미션 화면의 공개 API입니다.

import { MISSIONS } from "./model/missions";

export {
  AppraisalsPage,
  AppraisalsPageEn,
  generateMetadata,
  generateMetadataEn,
  generateStaticParams,
  metadata,
  metadataEn,
  MissionPage,
  MissionPageEn,
} from "./ui/appraisal-page";
/** 사이트맵에 넣을 미션 주소 */
export const MISSION_SLUGS = MISSIONS.map(({ slug }) => slug);
