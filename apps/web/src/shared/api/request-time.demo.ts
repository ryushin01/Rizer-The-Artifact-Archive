// request-time.ts의 정적 데모용 짝입니다(next.config.ts가 데모 빌드에서 `.demo.ts`를 먼저 고릅니다).

/** 정적 데모(NEXT_PUBLIC_DEMO=1)는 사이트맵·피드를 빌드 때 만듭니다. 요청을 기다리지 않습니다. */
export async function atRequestTime(): Promise<void> {}
