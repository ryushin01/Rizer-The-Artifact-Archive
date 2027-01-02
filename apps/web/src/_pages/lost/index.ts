// 사라진 유물 연재 화면의 공개 API입니다.

import { LOST_STORIES } from "@/entities/lost";

export {
  generateMetadata,
  generateMetadataEn,
  generateStaticParams,
  LostPage,
  LostPageEn,
  LostStoryPage,
  LostStoryPageEn,
  metadata,
  metadataEn,
} from "./ui/lost-page";
/** 사이트맵에 넣을 연재 주소 */
export const LOST_SLUGS = LOST_STORIES.map(({ slug }) => slug);
