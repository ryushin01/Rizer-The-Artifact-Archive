// 운영 DB가 살아 있는지 판정하고 그 결과를 잠시 기억하는 코드입니다. DB나 프레임워크와 상관없는 순수한 로직이라 테스트하기 쉽습니다.

/**
 * 운영 DB(Neon)에 닿는지에 따라 관리 화면을 원래대로(live) 또는 읽기 전용 데모 모드(demo)로 엽니다.
 * 판정은 서버에서 짧은 시간 제한으로 하고, 잠시 기억해 요청마다 기다리지 않게 합니다.
 */
export type DbMode = "live" | "demo";

/** 운영 DB에 닿는지 볼 때 기다리는 시간. 넘으면 데모 모드로 엽니다. `3_000`의 밑줄은 자릿수를 읽기 쉽게 하는 구분자입니다. */
export const DB_PROBE_TIMEOUT_MS = 3_000;
/** 판정을 기억하는 시간. 지나면 다시 확인해, DB가 돌아오면 원래 화면으로 돌아갑니다. */
export const DB_MODE_TTL_MS = 15_000;

/**
 * 시간 안에 끝나지 않으면 실패로 봅니다. 원래 작업은 멈추지 못하므로 뒤에서 끝나게 둡니다.
 * `<T>`는 제네릭: 어떤 타입의 Promise를 넣든 같은 타입의 Promise가 나옵니다. PromiseLike는 then만 있으면 되는 느슨한 타입입니다.
 */
export function withTimeout<T>(work: PromiseLike<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    // 시간이 다 되면 거절합니다. 작업이 먼저 끝나면(성공이든 실패든) 아래에서 타이머를 지웁니다.
    const timer = setTimeout(() => reject(new Error(`${ms}ms 안에 응답이 없습니다`)), ms);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/**
 * 판정 함수를 만들어 돌려줍니다. probe가 true면 live, false·실패·시간 초과면 demo.
 * 동시에 여러 요청이 와도 확인은 한 번만 하고(같은 결과를 나눔), ttl 동안은 확인하지 않습니다.
 * 시간(now)을 인수로 받을 수 있게 해 두어, 테스트에서 시계를 마음대로 돌립니다.
 */
export function createDbModeCache(
  probe: () => Promise<boolean>,
  { ttl = DB_MODE_TTL_MS, timeout = DB_PROBE_TIMEOUT_MS, now = Date.now }: { ttl?: number; timeout?: number; now?: () => number } = {},
) {
  // cached는 기억한 판정과 그 유효 시각, pending은 지금 진행 중인 확인입니다. 함수가 끝나도 남는 변수라(클로저) 호출 사이에 기억이 이어집니다.
  let cached: { mode: DbMode; until: number } | undefined;
  let pending: Promise<DbMode> | undefined;
  return function mode(): Promise<DbMode> {
    // 기억이 아직 유효하면 바로 답합니다.
    if (cached && cached.until > now()) return Promise.resolve(cached.mode);
    // 진행 중인 확인이 없을 때만 새로 시작합니다. 있으면 그 약속을 함께 기다립니다.
    pending ??= withTimeout(probe(), timeout)
      .then((ok): DbMode => (ok ? "live" : "demo"))
      .catch((): DbMode => "demo")
      // 결과를 기억하고 "진행 중" 표시를 지웁니다.
      .then((result) => {
        cached = { mode: result, until: now() + ttl };
        pending = undefined;
        return result;
      });
    return pending;
  };
}
