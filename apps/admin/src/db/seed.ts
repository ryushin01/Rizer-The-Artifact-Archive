// 시드(처음 넣는 데이터)를 다루는 코드입니다. 유물 카탈로그(@rizer/domain/seed)를 DB에 넣고, 나중에 카탈로그가 바뀌면 DB와 맞춥니다.

import { SEED_ANNOTATIONS, SEED_ARTIFACTS } from "@rizer/domain/seed";
import { and, count, eq, inArray, isNull, sql } from "drizzle-orm";

import type { SeedImageManifest } from "@/entities/artifact";
import { GUEST_ACCOUNT } from "@/shared/config";

import type { Database } from "./index";
import { annotations, artifacts, deletedSeedSlugs, users } from "./schema";

// 시드 계정 둘. `as const`로 role을 "curator"·"guest" 그대로의 타입으로 둡니다.
export const SEED_USERS = {
  curator: { id: "usr_curator", email: "curator@rizer.dev", name: "큐레이터", role: "curator" as const },
  guest: { id: "usr_guest", email: GUEST_ACCOUNT.email, name: "게스트", role: "guest" as const },
};

/** 게스트 계정 비밀번호. 포트폴리오 방문자가 둘러볼 수 있게 로그인 화면에 공개합니다(쓰기 권한 없음). */
export const GUEST_PASSWORD = GUEST_ACCOUNT.password;
/** 개발용 큐레이터 비밀번호. 운영에서는 CURATOR_PASSWORD 환경 변수를 씁니다. */
export const DEV_CURATOR_PASSWORD = "rizer1234";

/** 유물이 하나도 없는지(시드를 넣을지 판단) */
export async function isEmpty(db: Database) {
  const [row] = await db.select({ n: count() }).from(artifacts);
  return (row?.n ?? 0) === 0;
}

// 시드 유물의 id는 주소(slug)에서 만듭니다. 정해진 id라 여러 서버가 동시에 넣어도 한 번만 들어갑니다.
const seedArtifactId = (slug: string) => `art_${slug.replace(/-/g, "_")}`;

/**
 * 시드 데이터를 넣습니다.
 * - 계정: 게스트는 항상, 큐레이터는 비밀번호 해시가 있을 때만.
 * - 시드 유물과 주석. 이미지는 manifest에 있는 것만 붙이고, 나머지는 syncSeedImages가 나중에 채웁니다.
 */
export async function insertSeedData(
  db: Database,
  hashes: { guest: string; curator?: string },
  manifest: SeedImageManifest = {},
  now = new Date(),
) {
  await db
    .insert(users)
    .values([
      { ...SEED_USERS.guest, passwordHash: hashes.guest },
      ...(hashes.curator ? [{ ...SEED_USERS.curator, passwordHash: hashes.curator }] : []),
    ]);

  await insertSeedArtifacts(db, SEED_ARTIFACTS, manifest, now);
}

/** 시드 유물과 그 주석을 넣습니다. 최근 수정 순서가 카탈로그 순서와 같도록 1분씩 차이를 둡니다. */
async function insertSeedArtifacts(db: Database, list: typeof SEED_ARTIFACTS, manifest: SeedImageManifest, now: Date) {
  if (!list.length) return;
  await db.insert(artifacts).values(
    list.map((a, i) => ({
      ...a,
      id: seedArtifactId(a.slug),
      image: manifest[a.slug] ?? null,
      createdAt: new Date(now.getTime() - (list.length - i) * 60_000),
      updatedAt: new Date(now.getTime() - (list.length - i) * 60_000),
    })),
  );
  await insertSeedAnnotations(
    db,
    list.map((a) => a.slug),
  );
}

/**
 * 시드 주석을 넣습니다. 아이디가 정해져 있어 여러 인스턴스가 동시에 넣어도 한 번만 들어갑니다(늦은 쪽은 고유 키 위반).
 * 인수 타입 `Pick<Database, "insert">`는 "insert만 있으면 된다"는 뜻이라, DB도 트랜잭션(tx)도 넘길 수 있습니다.
 */
async function insertSeedAnnotations(db: Pick<Database, "insert">, slugs: string[]) {
  const wanted = new Set(slugs);
  const rows = Object.entries(SEED_ANNOTATIONS)
    .filter(([slug]) => wanted.has(slug))
    .flatMap(([slug, notes]) =>
      notes.map((a, order) => ({
        id: `ann_${slug.replace(/-/g, "_")}_${order}`,
        artifactId: seedArtifactId(slug),
        title: a.title,
        body: a.body,
        ...a.region,
        order,
      })),
    );
  if (rows.length) await db.insert(annotations).values(rows);
}

/** 키 순서(jsonb는 순서를 바꿉니다)와 부동소수 오차에 흔들리지 않는 비교용 문자열. 자기 자신을 다시 부르며(재귀) 안쪽까지 훑습니다. */
function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stable((value as Record<string, unknown>)[k])}`)
      .join(",")}}`;
  }
  if (typeof value === "number") return String(Math.round(value * 1000) / 1000);
  return JSON.stringify(value);
}

/**
 * 시드로 넣은 뒤 아무도 고치지 않은 유물(수정 시각 = 생성 시각)을 지금의 카탈로그와 맞춥니다.
 * 해설·사진 출처·대체 텍스트, 시드 이미지, 주석이 달라졌으면 바꿉니다. 수정 시각은 그대로 둬 계속 '손대지 않은' 상태로 남깁니다.
 * 큐레이터가 고치거나 이미지를 올리거나 주석을 저장한 유물은 수정 시각이 바뀌므로 건드리지 않습니다.
 * 달라진 것만 쓰므로, 바뀐 것이 없으면 읽기 두 번으로 끝납니다.
 */
export async function refreshUntouchedSeedArtifacts(db: Database, manifest: SeedImageManifest) {
  const bySlug = new Map(SEED_ARTIFACTS.map((a) => [a.slug, a]));
  // 손대지 않은 시드 유물을 읽습니다.
  const rows = (
    await db
      .select()
      .from(artifacts)
      .where(
        and(
          inArray(
            artifacts.id,
            SEED_ARTIFACTS.map((a) => seedArtifactId(a.slug)),
          ),
          eq(artifacts.updatedAt, artifacts.createdAt),
        ),
      )
  ).filter((r) => bySlug.has(r.slug));
  if (!rows.length) return { fields: 0, images: 0, annotations: 0 };

  // 그 유물들의 주석을 한 번에 읽습니다.
  const notes = await db
    .select()
    .from(annotations)
    .where(
      inArray(
        annotations.artifactId,
        rows.map((r) => r.id),
      ),
    )
    .orderBy(annotations.order);
  // 유물 하나의 주석을 비교하기 좋은 모양(값만 든 배열)으로
  const notesOf = (id: string) => notes.filter((n) => n.artifactId === id).map((n) => [n.title, n.body, n.x, n.y, n.w, n.h]);

  const counts = { fields: 0, images: 0, annotations: 0 };
  // 유물마다: 필드·이미지가 달라졌으면 고치고, 주석이 달라졌으면 통째로 바꿉니다.
  for (const row of rows) {
    const seed = bySlug.get(row.slug)!;
    const { slug: _slug, ...fields } = seed;
    const current = Object.fromEntries(Object.keys(fields).map((k) => [k, row[k as keyof typeof row]]));
    const patch: Partial<typeof artifacts.$inferInsert> = {};
    const fieldsChanged = stable(current) !== stable(fields);
    if (fieldsChanged) {
      Object.assign(patch, fields);
      counts.fields++;
    }
    const image = manifest[row.slug];
    if (image && (row.image?.dziKey !== image.dziKey || row.image?.thumbKey !== image.thumbKey)) {
      patch.image = image;
      counts.images++;
    }
    // 읽은 뒤에 큐레이터가 고쳤으면(수정 시각이 바뀜) 덮어쓰지 않도록 '손대지 않음' 조건을 다시 겁니다.
    const untouched = and(eq(artifacts.id, row.id), eq(artifacts.updatedAt, artifacts.createdAt));
    // 내용이 바뀌면 내용 버전도 올려, 그 전에 열어 둔 편집 폼이 예전 해설로 덮어쓰지 않고 충돌로 막히게 합니다.
    const bump = fieldsChanged ? { contentVersion: sql`${artifacts.contentVersion} + 1` } : {};
    if (Object.keys(patch).length)
      await db
        .update(artifacts)
        .set({ ...patch, ...bump })
        .where(untouched);

    const wanted = (SEED_ANNOTATIONS[row.slug] ?? []).map((a) => [a.title, a.body, a.region.x, a.region.y, a.region.w, a.region.h]);
    if (stable(notesOf(row.id)) !== stable(wanted)) {
      // 확인·지우기·넣기를 한 트랜잭션에서 유물 행을 잠그고 합니다. 큐레이터의 주석 저장(replaceAnnotations)도
      // 같은 행을 먼저 잠그므로 둘은 차례로 돕니다. 큐레이터가 먼저 저장했으면 잠금이 풀린 뒤 다시 읽은 행이
      // '손댄' 상태라 건너뛰고, 이쪽이 먼저면 큐레이터의 저장이 이 시드 주석까지 지우고 자기 목록을 넣습니다.
      const replaced = await db.transaction(async (tx) => {
        // 주석 버전도 올려, 그 전에 열어 둔 주석 편집기가 예전 목록으로 덮어쓰지 않고 충돌로 막히게 합니다.
        const [still] = await tx.select({ id: artifacts.id }).from(artifacts).where(untouched).for("update");
        if (!still) return false;
        await tx.delete(annotations).where(eq(annotations.artifactId, row.id));
        await insertSeedAnnotations(tx, [row.slug]);
        await tx
          .update(artifacts)
          .set({ annotationsVersion: sql`${artifacts.annotationsVersion} + 1` })
          .where(eq(artifacts.id, row.id));
        return true;
      });
      if (replaced) counts.annotations++;
    }
  }
  return counts;
}

/**
 * 이미 시드가 들어간 DB에 새로 추가된 시드 유물을 넣습니다(카탈로그를 늘렸을 때 운영 DB에도 나타나게).
 * 같은 주소(slug)의 유물이 있으면 건드리지 않습니다. 큐레이터가 관리 화면에서 지운 시드 유물(deleted_seed_slugs)은
 * 다시 넣지 않습니다.
 */
export async function insertMissingSeedArtifacts(db: Database, manifest: SeedImageManifest, now = new Date()) {
  const [present, deleted] = await Promise.all([
    db.select({ slug: artifacts.slug }).from(artifacts),
    db.select({ slug: deletedSeedSlugs.slug }).from(deletedSeedSlugs),
  ]);
  const skip = new Set([...present, ...deleted].map((r) => r.slug));
  const missing = SEED_ARTIFACTS.filter((a) => !skip.has(a.slug));
  await insertSeedArtifacts(db, missing, manifest, now);
  return missing.length;
}

/**
 * 시드 유물 중 이미지가 비어 있는 것에 manifest의 이미지를 붙입니다. 이미 붙은 이미지는 건드리지 않습니다.
 * 서버가 켜질 때마다 돌므로, 빈 것을 한 번에 골라 그것만 고칩니다(보통 읽기 한 번으로 끝납니다).
 */
export async function syncSeedImages(db: Database, manifest: SeedImageManifest) {
  const slugs = Object.keys(manifest);
  if (!slugs.length) return 0;
  const empty = await db
    .select({ slug: artifacts.slug })
    .from(artifacts)
    .where(and(inArray(artifacts.slug, slugs), isNull(artifacts.image)));
  let updated = 0;
  for (const { slug } of empty) {
    const result = await db
      .update(artifacts)
      .set({ image: manifest[slug] })
      .where(and(eq(artifacts.slug, slug), isNull(artifacts.image)))
      .returning({ id: artifacts.id });
    updated += result.length;
  }
  return updated;
}
