import { afterEach, describe, expect, it, vi } from "vitest";

import { safeStorage, sessionFlag } from "./safe-storage";

describe("막힐 수 있는 브라우저 저장소", () => {
  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it("설정을 저장하고 다시 읽는다", () => {
    safeStorage.set("rizer:motion", "reduce");
    expect(safeStorage.get("rizer:motion")).toBe("reduce");
    expect(safeStorage.get("rizer:없음")).toBeNull();
  });

  it("같은 탭에서 한 번 지난 표시를 기억한다", () => {
    expect(sessionFlag.get("rizer:gate")).toBe(false);
    sessionFlag.set("rizer:gate");
    expect(sessionFlag.get("rizer:gate")).toBe(true);
  });

  it("사생활 보호 모드처럼 저장소가 막혀도 오류 없이 기본값으로 지나간다", () => {
    const blocked = () => {
      throw new DOMException("막힘", "SecurityError");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
    expect(() => safeStorage.set("rizer:motion", "full")).not.toThrow();
    expect(safeStorage.get("rizer:motion")).toBeNull();
    expect(() => sessionFlag.set("rizer:gate")).not.toThrow();
    expect(sessionFlag.get("rizer:gate")).toBe(false);
  });
});
