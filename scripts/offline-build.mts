// 인터넷 없이 두 앱이 빌드되는지 확인한다. 바깥으로 나가는 연결을 운영체제 수준에서 막고 `turbo run build --force`를 돌린다.
//
//   pnpm check offline              (CI의 offline 작업도 같은 단계)
//   node scripts/offline-build.mts  (단독)
//
// - macOS: sandbox-exec로 localhost·유닉스 소켓 밖의 연결을 막는다.
// - Linux: 새 네트워크 네임스페이스(unshare --net, 사용자 네임스페이스로 루트 권한 없이)에서 loopback만 켜고 돌린다. 바깥 인터페이스가 없다.
//   Ubuntu 24.04(GitHub Actions 러너)는 권한 없는 사용자 네임스페이스를 AppArmor로 막으므로 CI에서 먼저 풀어 준다.
// - Turbopack(Rust)의 요청까지 막으려고 Node 안이 아닌 운영체제에서 막는다.
// - 빌드 전에 같은 격리 안에서 바깥 주소에 실제로 연결해 보고, 연결되면(격리가 안 되면) 실패한다. 검사가 헛돌지 않게 한다.
// - 캐시된 결과를 되살리지 않도록 --force로 늘 다시 빌드한다(결과는 Turborepo 캐시에 남아 뒤의 build 단계가 그대로 쓴다).
import { spawnSync } from "node:child_process";
import path from "node:path";

const ROOT = path.join(import.meta.dirname, "..");

// 바깥 연결만 막는다. DNS 조회(mDNSResponder 유닉스 소켓)와 localhost는 둔다.
const MAC_PROFILE = `(version 1)
(allow default)
(deny network-outbound)
(allow network-outbound (remote unix-socket))
(allow network-outbound (remote ip "localhost:*"))`;

function isolated(command: string[]): string[] {
  if (process.platform === "darwin") return ["sandbox-exec", "-p", MAC_PROFILE, ...command];
  // 새 네임스페이스에는 loopback도 꺼져 있다. 인터넷만 끊긴 실제 컴퓨터처럼 localhost는 켠다
  // (꺼 두면 Next 빌드가 자기 작업자와 localhost로 주고받다가 멈춘다).
  if (process.platform === "linux") {
    return ["unshare", "--map-root-user", "--net", "--", "sh", "-c", 'ip link set lo up && exec "$@"', "sh", ...command];
  }
  console.error(`이 운영체제(${process.platform})에서는 네트워크를 막는 방법을 모릅니다. macOS나 Linux에서 돌립니다.`);
  process.exit(2);
}

function run(command: string[], env: NodeJS.ProcessEnv = process.env) {
  const [file = "node", ...args] = isolated(command);
  return spawnSync(file, args, { cwd: ROOT, env, stdio: "inherit" });
}

// 1) 격리가 실제로 바깥 연결을 막는지 본다. 바깥 주소에 연결되면 이 검사는 아무것도 증명하지 못하므로 실패한다.
const PROBE = `fetch("https://fonts.googleapis.com/css2?family=Song+Myung", { signal: AbortSignal.timeout(5000) })
  .then(() => { console.error("바깥 연결이 열려 있습니다."); process.exit(1); })
  .catch(() => process.exit(0));`;
const probe = run([process.execPath, "-e", PROBE]);
if (probe.status !== 0) {
  console.error("✗ 네트워크를 막지 못했습니다. 이 상태로는 오프라인 빌드를 확인할 수 없습니다.");
  process.exit(1);
}
console.log("· 바깥 연결이 막힌 것을 확인했습니다. 이 상태로 빌드합니다.");

// 2) 막힌 채로 빌드한다. 텔레메트리도 끈다(어차피 막히지만 기다리지 않게).
const build = run(["pnpm", "exec", "turbo", "run", "build", "--force"], {
  ...process.env,
  NEXT_TELEMETRY_DISABLED: "1",
  TURBO_TELEMETRY_DISABLED: "1",
  STORYBOOK_DISABLE_TELEMETRY: "1",
});
if (build.status !== 0) {
  console.error("✗ 인터넷 없이 빌드하지 못했습니다. 빌드 중 바깥에 요청하는 곳(글꼴·원격 스키마 등)을 찾아 없앱니다.");
  process.exit(build.status ?? 1);
}
console.log("✓ 인터넷 없이 두 앱을 빌드했습니다.");
