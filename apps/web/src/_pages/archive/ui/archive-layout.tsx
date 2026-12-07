// 아카이브 본문의 세로 배치입니다. 서버 컴포넌트(archive-page)는 styled-components를 직접 쓸 수 없어, 스타일만 담은 클라이언트 파일로 뺐습니다.

"use client";

import styled from "styled-components";

export const ArchiveLayout = styled.div`
  display: grid;
  gap: 40px;
  padding-bottom: 160px;
`;
