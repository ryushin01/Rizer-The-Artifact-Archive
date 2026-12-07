// 브라우저 저장소(localStorage·sessionStorage)를 안전하게 쓰는 도우미입니다.

/**
 * localStorage 읽기·쓰기. 사생활 보호 모드 등에서 막혀도 화면이 깨지지 않게 오류를 삼킵니다.
 * localStorage는 탭을 닫아도 남는 저장소입니다(움직임 설정을 기억하는 데 씁니다).
 */
export const safeStorage = {
  get(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      // 저장소에 접근하는 것만으로 오류가 나는 브라우저 설정이 있습니다. 그때는 "값 없음"으로 답합니다.
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // 저장하지 못해도 기능에는 지장이 없으므로 오류를 조용히 넘깁니다.
    }
  },
};

/** sessionStorage에 "했다"는 표시("1")만 남기고 읽습니다. sessionStorage는 탭을 닫으면 사라집니다(입장 화면을 탭마다 한 번만 보이는 데 씁니다). */
export const sessionFlag = {
  get(key: string): boolean {
    try {
      return window.sessionStorage.getItem(key) === "1";
    } catch {
      return false;
    }
  },
  set(key: string) {
    try {
      window.sessionStorage.setItem(key, "1");
    } catch {
      // 표시를 남기지 못하면 다음에 입장 화면이 한 번 더 보일 뿐이라 조용히 넘깁니다.
    }
  },
};
