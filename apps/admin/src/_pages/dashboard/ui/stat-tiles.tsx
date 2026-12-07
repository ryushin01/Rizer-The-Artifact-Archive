// 대시보드 왼쪽의 숫자 위젯입니다.

// 리포지토리의 stats()가 돌려주는 모양
type Stats = { total: number; published: number; draft: number; withImage: number; annotations: number };

/** 숫자 하나씩 보여 주는 바탕 화면 위젯(유리 질감 정사각형) */
export function StatTiles({ stats }: { stats: Stats }) {
  const tiles = [
    { label: "전체 유물", value: stats.total, unit: "점" },
    { label: "공개", value: stats.published, unit: "점", note: `비공개 ${stats.draft}점` },
    { label: "딥줌 이미지", value: stats.withImage, unit: "점", note: `${stats.total - stats.withImage}점 없음` },
    { label: "주석", value: stats.annotations, unit: "개" },
  ];
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-2">
      {tiles.map((t) => (
        <li key={t.label} className="glass flex min-h-[120px] flex-col justify-between p-4 xl:size-[150px]">
          <p className="text-[11px] font-bold tracking-[0.06em] text-[#ff3700] uppercase">{t.label}</p>
          <div>
            <p className="text-[34px] leading-none font-semibold tracking-tight tabular-nums">
              {t.value.toLocaleString("ko-KR")}
              <span className="ml-1 text-sm font-medium text-black/60">{t.unit}</span>
            </p>
            {/* 설명이 없는 칸도 같은 높이를 비워 두어 숫자 줄이 나란히 섭니다. */}
            <p className="mt-1.5 min-h-4 text-[11px] font-medium text-black/60">{t.note}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
