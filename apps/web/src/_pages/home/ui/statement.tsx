// 첫 화면의 "스크롤하면 단어가 바뀌는 문장" 섹션입니다.

"use client";

import { useRef, useState } from "react";
import styled from "styled-components";

import { useMessages } from "@/shared/i18n";
import { pad2 } from "@/shared/lib/format";
import { useScrollFrame } from "@/shared/lib/hooks";
import { GlowBackdrop, MonoLabel, RedDot } from "@/shared/ui";

// 차례로 바뀌는 단어들
const WORDS = ["A BLADE", "A VESSEL", "A RELIC"];

/**
 * 화면에 고정된 채 스크롤에 따라 단어가 바뀌는 문장.
 * 화면 낭독기에는 문장 전체를 한 번에 읽히고, 바뀌는 단어는 숨깁니다.
 */
export function Statement() {
  const t = useMessages().statement;
  const ref = useRef<HTMLElement>(null);
  // 지금 보일 단어의 번호
  const [index, setIndex] = useState(0);

  // 스크롤할 때마다(한 프레임에 한 번) 이 섹션을 얼마나 지나왔는지 재서 단어를 고릅니다.
  useScrollFrame(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    // 섹션 높이(화면의 3배)에서 화면 높이를 뺀 것이 "고정된 채 스크롤되는 길이"입니다.
    const total = rect.height - window.innerHeight;
    // 0~0.999로 자릅니다. 1이 되면 아래에서 배열 밖의 번호가 나오기 때문입니다.
    const progress = total > 0 ? Math.min(Math.max(-rect.top / total, 0), 0.999) : 0;
    // 진행률을 단어 수로 나눈 구간의 번호. 같은 값으로 setIndex를 불러도 React는 다시 그리지 않습니다.
    setIndex(Math.floor(progress * WORDS.length));
  });

  return (
    // 섹션의 이름은 화면 낭독기용 제목(sr-only)으로 잇습니다.
    <Section ref={ref} aria-labelledby="statement-title">
      <Sticky>
        <GlowBackdrop $intensity={0.55} />
        <h2 id="statement-title" className="sr-only">
          {t.title}
        </h2>
        {/* 바뀌는 단어는 화면 낭독기에서 숨깁니다(위의 제목이 문장 전체를 한 번에 읽어 줍니다). */}
        <Inner aria-hidden>
          <MonoLabel>WHAT IF A LEGEND LEFT BEHIND…</MonoLabel>
          {/* key가 바뀌면 요소가 새로 만들어져, 들어오는 애니메이션(rise)이 단어마다 다시 실행됩니다. */}
          <Word key={index}>
            {WORDS[index]}
            <Dot />
          </Word>
          <Ko>{t.words[index]}</Ko>
          <Pager>
            {WORDS.map((w, i) => (
              <span key={w} data-active={i === index} />
            ))}
          </Pager>
          <MonoLabel>
            {pad2(index + 1)} / {pad2(WORDS.length)}
          </MonoLabel>
        </Inner>
      </Sticky>
    </Section>
  );
}

// 섹션은 화면 높이의 3배이고, 안의 Sticky가 화면에 붙어 있습니다(position: sticky). 그래서 스크롤하는 동안 문장이 제자리에 머뭅니다.
const Section = styled.section`
  position: relative;
  height: 300vh;
`;
const Sticky = styled.div`
  position: sticky;
  top: 0;
  height: 100vh;
  display: grid;
  place-items: center;
  overflow: hidden;
`;
const Inner = styled.div`
  position: relative;
  display: grid;
  justify-items: center;
  gap: 18px;
  text-align: center;
  padding-inline: 16px;
`;
const Word = styled.p`
  position: relative;
  font-family: ${({ theme }) => theme.font.display};
  font-weight: 800;
  font-size: clamp(40px, 9vw, 140px);
  line-height: 1;
  letter-spacing: 0.02em;
  animation: rise 0.7s ${({ theme }) => theme.ease.out};
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(24px);
      filter: blur(8px);
    }
  }
`;
const Dot = styled(RedDot)`
  position: absolute;
  left: 50%;
  top: 50%;
  width: 14px;
  height: 14px;
  transform: translate(-50%, -50%);
`;
const Ko = styled.p`
  font-size: clamp(16px, 2vw, 22px);
  color: ${({ theme }) => theme.color.muted};
`;
const Pager = styled.div`
  display: flex;
  gap: 6px;
  span {
    width: 18px;
    height: 3px;
    border-radius: 2px;
    background: ${({ theme }) => theme.color.lineStrong};
    transition:
      width 0.4s,
      background 0.4s;
  }
  span[data-active="true"] {
    width: 36px;
    background: ${({ theme }) => theme.color.text};
  }
`;
