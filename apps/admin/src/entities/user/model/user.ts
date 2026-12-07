// 사용자와 권한에 관한 타입·문구입니다.

// 역할은 둘뿐입니다.
export type Role = "curator" | "guest";

export type User = {
  id: string;
  email: string;
  name: string;
  role: Role;
};

// 역할의 화면 표기. Record<Role, string>이라 역할을 더하면 여기도 채워야 타입 오류가 사라집니다.
export const ROLE_LABEL: Record<Role, string> = {
  curator: "큐레이터",
  guest: "게스트(읽기 전용)",
};

/** 편집(저장·삭제·업로드·공개)은 큐레이터만 할 수 있습니다. 게스트는 모든 화면을 둘러보기만 합니다. */
export const canEdit = (user: Pick<User, "role"> | null | undefined) => user?.role === "curator";

/** 게스트가 편집하려 할 때 보여 주는 안내 */
export const READ_ONLY_MESSAGE = "게스트 계정은 둘러보기만 할 수 있습니다. 변경 내용은 저장되지 않았습니다.";

/** 운영 DB가 끊겨 읽기 전용 데모 모드로 열렸을 때의 안내(관리 화면 위쪽) */
export const OFFLINE_NOTICE = "데이터베이스에 연결할 수 없어 저장해 둔 사본을 읽기 전용으로 보여 줍니다";
/** 데모 모드에서 저장·삭제 단추를 끈 이유(단추 옆) */
export const OFFLINE_DISABLED_REASON = "데이터베이스에 연결할 수 없어 지금은 저장·삭제할 수 없습니다. 연결이 돌아오면 다시 할 수 있습니다.";
