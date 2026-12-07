// 없는 화면과 오류 화면이 함께 쓰는 틀입니다.

"use client";

import styled from "styled-components";

import { useLocalePath, useMessages } from "@/shared/i18n";
import { Container, Display, LinkButton, MonoLabel } from "@/shared/ui";

/** 없는 주소. 오류 화면과 같은 틀을 씁니다(오류 화면은 표시를 "[ ERROR ]"로 바꿉니다). props의 기본값이 곧 404 화면의 내용입니다. */
export function NotFoundPage({
  code = "404",
  title = "Lost Relic",
  message,
  action,
}: {
  code?: string;
  title?: string;
  message?: string;
  action?: React.ReactNode;
}) {
  const t = useMessages().notFound;
  const path = useLocalePath();
  return (
    <main id="main" tabIndex={-1}>
      <Container>
        <Wrap>
          <MonoLabel $tone="accent">[ {code} ]</MonoLabel>
          <Display as="h1" $size="lg">
            {title}
          </Display>
          {/* 문구를 넘기지 않으면 기본 안내를 씁니다. */}
          <p>{message ?? t.message}</p>
          {/* 버튼을 넘기지 않으면 아카이브로 가는 링크를 둡니다. */}
          {action ?? (
            <LinkButton href={path("/artifacts")} $variant="light">
              {t.action}
            </LinkButton>
          )}
        </Wrap>
      </Container>
    </main>
  );
}

const Wrap = styled.div`
  display: grid;
  justify-items: start;
  gap: 24px;
  min-height: 80vh;
  align-content: center;
  p {
    color: ${({ theme }) => theme.color.muted};
    max-width: 32em;
  }
`;
