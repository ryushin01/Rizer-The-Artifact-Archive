// 읽기 전용 안내입니다.

import { DatabaseZap, Eye } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@rizer/ui/components/alert";

import { OFFLINE_NOTICE } from "@/entities/user";

/**
 * 읽기 전용 안내.
 * - 기본: 게스트 계정에게 둘러보기만 된다고 알립니다.
 * - offline: 운영 DB에 닿지 못해 저장해 둔 사본(시드)을 읽기 전용 데모 모드로 보여 줄 때. 화면 전환 없이 알리는 안내라 role="status".
 */
export function ReadOnlyBanner({ offline = false }: { offline?: boolean }) {
  if (offline) {
    return (
      <Alert role="status">
        <DatabaseZap aria-hidden />
        <AlertTitle>읽기 전용 데모 모드</AlertTitle>
        <AlertDescription>
          {OFFLINE_NOTICE}. 게스트로 목록·상세·주석을 볼 수 있고, 저장·삭제·업로드는 연결이 돌아오면 다시 할 수 있습니다.
        </AlertDescription>
      </Alert>
    );
  }
  return (
    <Alert>
      <Eye />
      <AlertTitle>게스트로 둘러보는 중입니다</AlertTitle>
      <AlertDescription>모든 화면을 볼 수 있지만, 저장·삭제·업로드는 큐레이터 계정만 할 수 있습니다.</AlertDescription>
    </Alert>
  );
}
