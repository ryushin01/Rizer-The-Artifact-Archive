// 첫 화면 맨 위의 큰 영역(히어로)입니다.

"use client";

import { type ArtifactSummary, imageSources, recoverBrokenImage, showNextImage } from "@rizer/domain";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import styled, { css, keyframes } from "styled-components";

import { selectReducedMotion } from "@/features/motion-preference";
import { useLocalePath, useMessages } from "@/shared/i18n";
import { media } from "@/shared/config";
import { Display, IconArrowRight, LinkButton, MonoLabel } from "@/shared/ui";

// 사진 한 장을 보여 주는 시간(밀리초)
const ROTATE_MS = 6500;

/**
 * 첫 화면. 둥근 액자 안에서 대표 유물 사진이 천천히 확대되며 바뀝니다.
 * 사진은 장식이라 대체 텍스트를 비우고, 지금 보이는 유물 이름은 아래 링크로 알립니다.
 */
export function Hero({ featured }: { featured: ArtifactSummary[] }) {
  const t = useMessages().hero;
  const path = useLocalePath();
  const reduced = useSelector(selectReducedMotion);
  // 사진이 있는 유물만 슬라이드로 씁니다.
  const slides = featured.filter((a) => a.image);
  // 슬라이드는 겹쳐 있어 lazy가 듣지 않습니다. 첫 장만 먼저 받고, 나머지는 바뀌기 직전에 하나씩 받습니다.
  // index는 지금 보이는 장, mounted는 "앞에서 몇 장까지 img를 그렸는지"입니다. 두 값이 함께 바뀌므로 한 상태로 묶었습니다.
  const [{ index, mounted }, setRotation] = useState({ index: 0, mounted: 1 });

  // 움직임을 줄였거나 사진이 한 장뿐이면 돌리지 않습니다.
  useEffect(() => {
    if (reduced || slides.length < 2) return;
    const total = slides.length;
    // 절반쯤 지났을 때 둘째 장을 미리 그려(받아) 둡니다. `setRotation((s) => …)`처럼 함수를 넘기면 가장 최근 상태를 받아 계산합니다.
    const warm = window.setTimeout(() => setRotation((s) => ({ ...s, mounted: Math.max(s.mounted, 2) })), ROTATE_MS / 2);
    // 일정 시간마다 다음 장으로. 마지막 다음은 처음으로 돌아가고(% total), 그다음 장을 미리 그려 둡니다.
    const id = window.setInterval(() => {
      setRotation((s) => {
        const next = (s.index + 1) % total;
        return { index: next, mounted: Math.min(total, Math.max(s.mounted, next + 2)) };
      });
    }, ROTATE_MS);
    // 정리 함수: 타이머를 지웁니다. 지우지 않으면 화면을 떠난 뒤에도 계속 돕니다.
    return () => {
      window.clearTimeout(warm);
      window.clearInterval(id);
    };
  }, [reduced, slides.length]);

  // 지금 보이는 유물(아래 링크의 이름과 주소에 씁니다)
  const current = slides[index];

  return (
    // 섹션의 이름을 제목(h1)으로 잇습니다.
    <Section aria-labelledby="hero-title">
      <Frame>
        {slides.map((a, i) => (
          // 모든 슬라이드를 겹쳐 두고 지금 것만 불투명하게 합니다. 사진이 오기 전에는 대표 색이 보입니다.
          <Slide key={a.id} $active={i === index} $reduced={reduced} style={{ backgroundColor: a.image!.dominantColor }}>
            {/* 이미지 저장소에 닿지 못하면 흐린 저해상도 이미지(LQIP)로 바꿔 그려 깨진 이미지가 남지 않게 합니다. */}
            {i < mounted && (
              // eslint-disable-next-line @next/next/no-img-element -- 타일 서버의 미리보기
              <img
                src={a.image!.previewUrl}
                alt=""
                // 첫 장은 가장 먼저 받도록 우선순위를 높입니다(첫 화면의 가장 큰 그림 = LCP).
                fetchPriority={i === 0 ? "high" : "low"}
                ref={(img) => {
                  if (img) recoverBrokenImage(img, imageSources(a.image!, "preview"));
                }}
                onError={(event) => showNextImage(event.currentTarget, imageSources(a.image!, "preview"))}
              />
            )}
          </Slide>
        ))}
        {/* 글자가 읽히도록 사진 위에 어두운 그러데이션을 덮습니다. */}
        <Shade aria-hidden />
        <Content>
          <MonoLabel>[ RIZER · THE ARTIFACT ARCHIVE ]</MonoLabel>
          {/* `as="h1"`: 스타일은 Display 그대로, 태그만 h1로 바꿉니다. 화면마다 h1은 하나입니다. */}
          <Display as="h1" id="hero-title" $size="xl">
            Legends
            <br />
            Archived
          </Display>
          <Lead>{t.lead}</Lead>
          <Actions>
            <LinkButton href={path("/artifacts")} $variant="light">
              {t.enter}
              <IconArrowRight width={18} />
            </LinkButton>
            {/* 지금 보이는 유물로 가는 링크. 사진이 바뀌면 이름도 바뀝니다. */}
            {current && (
              <LinkButton href={path(`/artifacts/${current.slug}`)} $variant="ghost">
                {t.nowViewing(current.title)}
              </LinkButton>
            )}
          </Actions>
        </Content>
        <Footnote>
          <MonoLabel>CRAFTED FROM MYTH</MonoLabel>
          <MonoLabel>ARCHIVED IN DETAIL</MonoLabel>
        </Footnote>
        <Scroll aria-hidden>
          <MonoLabel>SCROLL TO DISCOVER →</MonoLabel>
        </Scroll>
      </Frame>
    </Section>
  );
}

// 사진이 천천히 커지며 옆으로 흐르는 움직임(켄 번스 효과)
const kenburns = keyframes`
  from { transform: scale(1.02) translate3d(0, 0, 0); }
  to { transform: scale(1.14) translate3d(-1.5%, -2%, 0); }
`;

const Section = styled.section`
  padding: 12px;
  height: 100svh;
  min-height: 620px;
  ${media.md} {
    padding: 20px;
  }
`;
const Frame = styled.div`
  position: relative;
  height: 100%;
  border-radius: ${({ theme }) => theme.radius.lg};
  overflow: hidden;
  background: ${({ theme }) => theme.color.surface};
  isolation: isolate;
`;
// 지금 장일 때, 그리고 움직임을 줄이지 않았을 때만 애니메이션을 겁니다.
const Slide = styled.div<{ $active: boolean; $reduced: boolean }>`
  position: absolute;
  inset: 0;
  opacity: ${({ $active }) => ($active ? 1 : 0)};
  transition: opacity 1.4s ease;
  img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    object-position: 78% 50%;
    /* 소장품 사진의 밝은 배경이 네모난 판처럼 보이지 않도록 가장자리를 어둠 속으로 감춘다. */
    mask-image: radial-gradient(ellipse 34% 52% at 78% 50%, #000 55%, transparent 100%);
    filter: brightness(0.92) contrast(1.05);
    ${({ $active, $reduced }) =>
      $active &&
      !$reduced &&
      css`
        animation: ${kenburns} ${ROTATE_MS + 1400}ms linear forwards;
      `}
  }
`;
const Shade = styled.div`
  position: absolute;
  inset: 0;
  background:
    linear-gradient(90deg, rgba(5, 5, 5, 0.92) 0%, rgba(5, 5, 5, 0.55) 45%, rgba(5, 5, 5, 0.1) 75%),
    linear-gradient(0deg, rgba(5, 5, 5, 0.7), transparent 40%);
`;
const Content = styled.div`
  position: relative;
  z-index: 1;
  display: grid;
  gap: 24px;
  align-content: center;
  height: 100%;
  padding: 32px 20px;
  max-width: 1000px;
  ${media.md} {
    padding: 64px;
  }
`;
const Lead = styled.p`
  max-width: 34em;
  font-size: clamp(15px, 1.4vw, 18px);
  color: ${({ theme }) => theme.color.muted};
`;
const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
`;
const Footnote = styled.div`
  position: absolute;
  left: 20px;
  bottom: 96px;
  display: grid;
  ${media.md} {
    left: 64px;
    bottom: 40px;
  }
`;
const Scroll = styled.div`
  position: absolute;
  right: 18px;
  top: 50%;
  writing-mode: vertical-rl;
  transform: translateY(-50%);
  display: none;
  ${media.md} {
    display: block;
  }
`;
