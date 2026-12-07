// 아카이브 아래쪽에 보이는 "최근 본 유물" 목록입니다. 기록은 이 브라우저(localStorage)에만 있습니다.

"use client";

import Link from "next/link";
import { useId, useState } from "react";
import styled from "styled-components";

import { useLocale, useLocalePath, useMessages } from "@/shared/i18n";
import { Button, MonoLabel, VisuallyHidden } from "@/shared/ui";

import { clearRecent, useRecentlyViewed } from "../model/recent";

/**
 * 최근 본 유물. 기록이 없으면 아무것도 그리지 않습니다(서버와 하이드레이션 때도 빈 목록이라 그리지 않음).
 * 목록은 화면 맨 아래에 두어, 수화 뒤에 나타나도 위쪽 내용을 밀지 않습니다(CLS 없음).
 * "기록 지우기"를 누르면 목록이 사라지므로, 알림 영역(role="status")으로 지웠다고 알립니다(KWCAG 7.2.1·4.1.3).
 */
export function RecentlyViewed() {
  const locale = useLocale();
  const t = useMessages().recent;
  const path = useLocalePath();
  const items = useRecentlyViewed(locale);
  const headingId = useId();
  // 지운 직후 알림 문구. 목록이 사라진 뒤에도 알림 영역은 남아 있어야 읽히므로 아래에서 늘 그립니다.
  const [announcement, setAnnouncement] = useState("");

  const clear = () => {
    clearRecent(locale);
    setAnnouncement(t.cleared);
  };

  return (
    <>
      {items.length > 0 && (
        // aria-labelledby: 이 영역의 이름을 제목(h2)에서 가져옵니다. 화면 낭독기의 "영역 목록"에 "최근 본 유물"로 나옵니다.
        <Section aria-labelledby={headingId}>
          <Head>
            <h2 id={headingId}>
              <MonoLabel>{t.title}</MonoLabel>
            </h2>
            <Note>{t.note}</Note>
          </Head>
          <List>
            {items.map((item) => (
              <li key={item.slug}>
                <Chip href={path(`/artifacts/${item.slug}`)}>{item.title}</Chip>
              </li>
            ))}
          </List>
          <Button type="button" $variant="ghost" onClick={clear}>
            {t.clear}
          </Button>
        </Section>
      )}
      <VisuallyHidden role="status">{announcement}</VisuallyHidden>
    </>
  );
}

const Section = styled.section`
  display: grid;
  justify-items: start;
  gap: 16px;
  padding-top: 32px;
  border-top: 1px solid ${({ theme }) => theme.color.line};
`;
const Head = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 12px;
  h2 {
    font-size: inherit;
    font-weight: inherit;
  }
`;
const Note = styled.p`
  font-size: 13px;
  color: ${({ theme }) => theme.color.muted};
`;
const List = styled.ul`
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;
/** 둥근 테두리 링크. 누르기 좋게 높이 44px(KWCAG 5.1.3 이상). */
const Chip = styled(Link)`
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 18px;
  border: 1px solid ${({ theme }) => theme.color.lineStrong};
  border-radius: ${({ theme }) => theme.radius.pill};
  text-decoration: none;
  &:hover {
    background: rgba(255, 255, 255, 0.08);
  }
`;
