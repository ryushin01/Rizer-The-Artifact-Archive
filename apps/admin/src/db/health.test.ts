import { describe, expect, it, vi } from "vitest";

import { createDbModeCache, withTimeout } from "./health";

describe("운영 DB 판정(데모 모드)", () => {
  it("DB에 닿으면 live, 닿지 못하면 demo", async () => {
    await expect(createDbModeCache(async () => true)()).resolves.toBe("live");
    await expect(createDbModeCache(async () => false)()).resolves.toBe("demo");
    await expect(createDbModeCache(() => Promise.reject(new Error("ECONNREFUSED")))()).resolves.toBe("demo");
  });

  it("짧은 시간 안에 답이 없으면 기다리지 않고 demo", async () => {
    vi.useFakeTimers();
    try {
      const mode = createDbModeCache(() => new Promise<boolean>(() => {}), { timeout: 3_000 });
      const result = mode();
      await vi.advanceTimersByTimeAsync(3_000);
      await expect(result).resolves.toBe("demo");
    } finally {
      vi.useRealTimers();
    }
  });

  it("판정을 잠시 기억하고, 지나면 다시 확인해 DB가 돌아오면 live로 돌아간다", async () => {
    let now = 0;
    let up = false;
    const probe = vi.fn(async () => up);
    const mode = createDbModeCache(probe, { ttl: 15_000, now: () => now });
    expect(await mode()).toBe("demo");
    up = true;
    now = 14_999;
    expect(await mode()).toBe("demo");
    expect(probe).toHaveBeenCalledTimes(1);
    now = 15_000;
    expect(await mode()).toBe("live");
    expect(probe).toHaveBeenCalledTimes(2);
  });

  it("동시에 온 요청은 확인을 한 번만 하고 결과를 나눈다", async () => {
    const probe = vi.fn(async () => true);
    const mode = createDbModeCache(probe);
    await expect(Promise.all([mode(), mode(), mode()])).resolves.toEqual(["live", "live", "live"]);
    expect(probe).toHaveBeenCalledTimes(1);
  });

  it("withTimeout: 시간 안에 끝나면 값을, 넘으면 실패를 준다", async () => {
    await expect(withTimeout(Promise.resolve(1), 100)).resolves.toBe(1);
    await expect(withTimeout(new Promise(() => {}), 10)).rejects.toThrow("10ms");
  });
});
