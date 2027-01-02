// 화면 아래에 떠 있는 메뉴와 맨 위의 스크롤 진행선입니다.

"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import styled from "styled-components";

import { MotionToggle } from "@/features/motion-preference";
import { media } from "@/shared/config";
import { useScrollFrame } from "@/shared/lib/hooks";
import { otherLocalePath, stripLocale, useLocale, useLocalePath, useMessages } from "@/shared/i18n";

// 첫 화면의 섹션 id들. 메뉴의 순서이자 문구 객체의 키입니다.
const SECTIONS = ["collection", "realms", "timeline", "faq"] as const;

/**
 * 화면 아래에 떠 있는 알약 모양 메뉴와 맨 위의 스크롤 진행선.
 * 첫 화면에서는 지금 보고 있는 섹션을 aria-current로 표시하고, 다른 화면에서는 첫 화면의 섹션으로 보냅니다.
 */
export function SiteNav() {
  const pathname = usePathname();
  const locale = useLocale();
  const t = useMessages().nav;
  const path = useLocalePath();
  // 지금 첫 화면인지(영어판 /en 포함)
  const home = stripLocale(pathname) === "/";
  // 지금 보고 있는 섹션의 id와, 진행선 막대 요소
  const [active, setActive] = useState<string | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  // 스크롤 진행선: 렌더링 없이 transform만 바꿉니다. 화면을 옮기면(pathname) 새 화면의 길이로 다시 잽니다.
  // 진행률 = 지금 스크롤 위치 ÷ 스크롤할 수 있는 전체 길이. scaleX(0~1)로 막대를 왼쪽부터 늘립니다.
  useScrollFrame(() => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? window.scrollY / max : 0;
    if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`;
  }, pathname);

  // 첫 화면에서만: 어느 섹션이 화면 가운데에 와 있는지 지켜봅니다.
  useEffect(() => {
    if (!home) return;
    // IntersectionObserver는 요소가 보이는 영역에 들어오고 나가는 것을 알려 줍니다(스크롤 이벤트마다 위치를 재는 것보다 가볍습니다).
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      // 보이는 영역을 위에서 45%, 아래에서 50% 줄여 "화면 가운데의 얇은 띠"로 만듭니다. 그 띠에 걸린 섹션이 지금 보는 섹션입니다.
      { rootMargin: "-45% 0px -50% 0px" },
    );
    for (const s of SECTIONS) {
      const el = document.getElementById(s);
      if (el) observer.observe(el);
    }
    // 첫 화면을 떠나면 지켜보기를 끝냅니다.
    return () => observer.disconnect();
  }, [home]);

  return (
    <>
      {/* 진행선은 꾸밈이라 화면 낭독기에서 숨깁니다. */}
      <Progress aria-hidden>
        <div ref={barRef} />
      </Progress>
      {/* nav에 이름을 붙여 "주 메뉴"임을 알립니다. */}
      <Nav aria-label={t.label}>
        <Logo href={path("/")} aria-label={t.home}>
          {/* 로고 그림의 alt는 비웁니다. 링크의 이름은 aria-label("Rizer 첫 화면")이 전합니다. */}
          <Image src="/brand/logo.png" alt="" width={30} height={30} />
        </Logo>
        <Links>
          {SECTIONS.map((id) => (
            <li key={id}>
              {/* 첫 화면에서는 같은 문서 안의 섹션으로(#id), 다른 화면에서는 첫 화면의 그 섹션으로 갑니다. */}
              {/* aria-current로 지금 보고 있는 메뉴를 알립니다. */}
              <a href={home ? `#${id}` : path(`/#${id}`)} aria-current={home && active === id ? "true" : undefined}>
                {t[id]}
              </a>
            </li>
          ))}
          <li>
            {/* 아카이브로 가는 링크. 아카이브와 유물 상세에서는 aria-current="page"로 표시합니다. */}
            <Link
              href={path("/artifacts")}
              aria-current={stripLocale(pathname).startsWith("/artifacts") ? "page" : undefined}
              className="archive"
            >
              {t.archive}
            </Link>
          </li>
          <li>
            <Link href={path("/appraisals")} aria-current={stripLocale(pathname).startsWith("/appraisals") ? "page" : undefined}>
              {t.appraisals}
            </Link>
          </li>
          <li>
            <Link href={path("/lost")} aria-current={stripLocale(pathname).startsWith("/lost") ? "page" : undefined}>
              {t.lost}
            </Link>
          </li>
          <li>
            {/* 언어판은 루트 레이아웃이 달라 전체 페이지로 옮겨 갑니다(그래서 Link가 아니라 a). */}
            <a href={otherLocalePath(locale, pathname)} lang={locale === "en" ? "ko" : "en"} className="lang">
              {t.switchTo}
            </a>
          </li>
        </Links>
        <MotionToggle />
      </Nav>
    </>
  );
}

const Progress = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  z-index: ${({ theme }) => theme.z.nav};
  pointer-events: none;
  div {
    height: 100%;
    transform-origin: left;
    transform: scaleX(0);
    background: linear-gradient(90deg, #2846c8, ${({ theme }) => theme.color.accent});
  }
`;
const Nav = styled.nav`
  position: fixed;
  left: 50%;
  bottom: 16px;
  transform: translateX(-50%);
  z-index: ${({ theme }) => theme.z.nav};
  display: flex;
  align-items: center;
  gap: 6px;
  max-width: calc(100vw - 24px);
  padding: 6px;
  border-radius: ${({ theme }) => theme.radius.md};
  background: rgba(14, 14, 16, 0.82);
  border: 1px solid ${({ theme }) => theme.color.line};
  backdrop-filter: blur(16px);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.5);
  ${media.md} {
    bottom: 24px;
  }
`;
const Logo = styled(Link)`
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  flex: none;
  border-radius: 10px;
  background: ${({ theme }) => theme.color.text};
  color: ${({ theme }) => theme.color.ink};
  text-decoration: none;
  font-family: ${({ theme }) => theme.font.display};
  font-weight: 800;
`;
// 좁은 화면에서는 앞의 네 개(섹션 메뉴)를 숨기고 아카이브·감정·연재·언어만 보입니다.
const Links = styled.ul`
  display: flex;
  list-style: none;
  overflow-x: auto;
  scrollbar-width: none;
  a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    /* 휴대폰(360px)의 영어 메뉴도 잘리지 않고 한 줄에 들어가는 간격입니다. */
    padding: 0 6px;
    border-radius: 10px;
    text-decoration: none;
    white-space: nowrap;
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 12px;
    letter-spacing: 0;
    ${media.md} {
      padding: 0 12px;
      letter-spacing: 0.08em;
    }
    color: ${({ theme }) => theme.color.muted};
    transition:
      background 0.2s,
      color 0.2s;
    &:hover {
      color: ${({ theme }) => theme.color.text};
    }
    &[aria-current] {
      background: rgba(255, 255, 255, 0.1);
      color: ${({ theme }) => theme.color.text};
    }
    &.archive {
      color: ${({ theme }) => theme.color.text};
    }
  }
  li:nth-child(-n + 4) {
    display: none;
    ${media.md} {
      display: block;
    }
  }
`;
