/**
 * 운영 DB(Neon)에 닿는지에 따라 관리 화면을 원래대로(live) 또는 읽기 전용 데모 모드(demo)로 연다.
 * 판정은 서버에서 짧은 시간 제한으로 하고, 잠시 기억해 요청마다 기다리지 않게 한다.
 */
export type DbMode = "live" | "demo";

/** 운영 DB에 닿는지 볼 때 기다리는 시간. 넘으면 데모 모드로 연다. */
export const DB_PROBE_TIMEOUT_MS = 3_000;
/** 판정을 기억하는 시간. 지나면 다시 확인해, DB가 돌아오면 원래 화면으로 돌아간다. */
export const DB_MODE_TTL_MS = 15_000;

/** 시간 안에 끝나지 않으면 실패로 본다. 원래 작업은 멈추지 못하므로 뒤에서 끝나게 둔다. */
export function withTimeout<T>(work: PromiseLike<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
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
 * 판정 함수. probe가 true면 live, false·실패·시간 초과면 demo.
 * 동시에 여러 요청이 와도 확인은 한 번만 하고(같은 결과를 나눔), ttl 동안은 확인하지 않는다.
 */
export function createDbModeCache(
  probe: () => Promise<boolean>,
  { ttl = DB_MODE_TTL_MS, timeout = DB_PROBE_TIMEOUT_MS, now = Date.now }: { ttl?: number; timeout?: number; now?: () => number } = {},
) {
  let cached: { mode: DbMode; until: number } | undefined;
  let pending: Promise<DbMode> | undefined;
  return function mode(): Promise<DbMode> {
    if (cached && cached.until > now()) return Promise.resolve(cached.mode);
    pending ??= withTimeout(probe(), timeout)
      .then((ok): DbMode => (ok ? "live" : "demo"))
      .catch((): DbMode => "demo")
      .then((result) => {
        cached = { mode: result, until: now() + ttl };
        pending = undefined;
        return result;
      });
    return pending;
  };
}
