// 유물 화면의 배치(뷰어 칸과 해설 칸)와, 유물을 읽지 못했을 때의 안내입니다.

"use client";

import styled from "styled-components";

import { media } from "@/shared/config";
import { useLocalePath, useMessages } from "@/shared/i18n";
import { Display, LinkButton } from "@/shared/ui";

/** 넓은 화면: 왼쪽에 뷰어를 고정하고 오른쪽 해설을 스크롤합니다. 좁은 화면: 뷰어 아래에 해설. */
export const ArtifactLayout = styled.div`
  display: grid;
  ${media.md} {
    grid-template-columns: minmax(0, 1.5fr) minmax(360px, 1fr);
  }
`;

/**
 * 아카이브(어드민 API)에 닿지 못했고 저장해 둔 사본에도 없는 유물일 때(사본을 만든 뒤 새로 공개한 유물 등).
 * 빈 화면 대신 제목과 안내를 두고, 사본으로 볼 수 있는 아카이브로 가는 길을 줍니다.
 */
export function Offline() {
  const t = useMessages().artifact;
  const path = useLocalePath();
  return (
    <OfflineBox>
      <Display as="h1" $size="md">
        {t.offlineTitle}
      </Display>
      {/* role="alert": 중요한 안내라 화면 낭독기가 바로 읽어 줍니다. */}
      <div role="alert">
        <p>{t.offline}</p>
        <p>{t.offlineSnapshot}</p>
      </div>
      <LinkButton href={path("/artifacts")} $variant="light">
        {t.offlineArchive}
      </LinkButton>
    </OfflineBox>
  );
}

const OfflineBox = styled.div`
  min-height: 60vh;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 20px;
  padding: 24px;
  text-align: center;
  color: ${({ theme }) => theme.color.muted};
`;

/** 뷰어 칸. 넓은 화면에서는 화면에 붙어 있고(sticky) 높이가 화면과 같습니다. svh는 주소창을 뺀 "작은 화면 높이" 단위입니다. */
export const ViewerColumn = styled.div`
  height: 72svh;
  padding: 12px;
  ${media.md} {
    position: sticky;
    top: 0;
    height: 100svh;
    padding: 20px;
  }
`;
