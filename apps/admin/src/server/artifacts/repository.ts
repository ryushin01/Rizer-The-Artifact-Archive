// 유물·주석 테이블을 읽고 쓰는 함수 모음(리포지토리)입니다. SQL은 이 파일에만 있고, 다른 곳은 여기의 함수를 부릅니다.

import {
  type AnnotationInput,
  type ArtifactInput,
  type ArtifactQuery,
  type ArtifactSource,
  type ArtifactStatus,
  ERA_RANGES,
  type GalleryId,
} from "@rizer/domain";
import { SEED_ARTIFACTS } from "@rizer/domain/seed";
import { and, asc, count, desc, eq, getTableColumns, gte, ilike, inArray, lte, ne, or, sql, type SQL } from "drizzle-orm";

import type { Database } from "@/db/index";
import { newId } from "@/db/ids";
import { annotations, artifacts, deletedSeedSlugs } from "@/db/schema";
import type { StoredImage } from "@/entities/artifact";

// 테이블 정의에서 "읽은 줄"의 타입을 뽑습니다. 스키마를 고치면 타입도 따라 바뀝니다.
export type ArtifactRow = typeof artifacts.$inferSelect;
export type AnnotationRow = typeof annotations.$inferSelect;
export type ArtifactWithCount = ArtifactRow & { annotationCount: number };

/** 어드민 목록 조건. 공개 API 조건에 상태와 "최근 수정순"을 더합니다. `Omit<타입, "sort">`는 sort만 뺀 타입입니다. */
export type AdminArtifactQuery = Omit<Partial<ArtifactQuery>, "sort"> & {
  status?: ArtifactStatus;
  sort?: ArtifactQuery["sort"] | "updated";
  alsoSlugs?: string[];
  rankSlugs?: string[];
};

// 시드 유물의 주소 모음(지울 때 시드인지 확인)
const SEED_SLUGS = new Set(SEED_ARTIFACTS.map((a) => a.slug));

/** LIKE 패턴의 특수 문자를 그대로 찾도록 이스케이프합니다(검색어의 %나 _가 "아무 글자"로 읽히지 않게). */
const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

// 유물의 모든 열 + 주석 수(서브쿼리). 서브쿼리 안에서 artifacts.id가 따옴표 없는 "id"로 그려지면 annotations.id로 읽히므로 테이블 이름을 직접 씁니다.
const columns = {
  ...getTableColumns(artifacts),
  annotationCount: sql<number>`(select count(*)::int from "annotations" where "annotations"."artifact_id" = "artifacts"."id")`.as(
    "annotation_count",
  ),
};

/** 검색 결과에서 이름·원어가 맞은 유물을 먼저, 소유자·요약이 맞은 유물을 그다음, 본문·주석만 맞은 유물을 뒤에 둡니다. */
function relevance(q: string): SQL {
  const pattern = `%${escapeLike(q)}%`;
  return sql`case
    when ${artifacts.title} ilike ${pattern} or ${artifacts.titleOriginal} ilike ${pattern} then 0
    when ${artifacts.owner} ilike ${pattern} or ${artifacts.summary} ilike ${pattern} then 1
    else 2 end`;
}

/** 유물 리포지토리를 만듭니다. DB를 인수로 받아 운영 DB·데모 DB·테스트 DB 어느 것으로도 만들 수 있습니다. */
export function createArtifactRepository(db: Database) {
  /** 조건 객체 → SQL의 WHERE. 주어진 조건만 and로 잇습니다. sql`…` 안의 `${값}`은 글자로 끼워지지 않고 매개변수로 전달되어 SQL 주입에서 안전합니다. */
  function whereOf(query: AdminArtifactQuery): SQL | undefined {
    const where: SQL[] = [];
    if (query.status) where.push(eq(artifacts.status, query.status));
    if (query.gallery) where.push(eq(artifacts.gallery, query.gallery));
    if (query.kind) where.push(eq(artifacts.kind, query.kind));
    // 시대: 처음 기록된 해(record_year)가 그 시대의 범위 안. 끝이 없는 쪽은 조건을 두지 않습니다(gte: 이상, lte: 이하).
    if (query.era) {
      const { from, to } = ERA_RANGES[query.era];
      if (from !== undefined) where.push(gte(artifacts.recordYear, from));
      if (to !== undefined) where.push(lte(artifacts.recordYear, to));
    }
    if (query.q) {
      const pattern = `%${escapeLike(query.q)}%`;
      where.push(
        or(
          ilike(artifacts.title, pattern),
          ilike(artifacts.titleOriginal, pattern),
          ilike(artifacts.owner, pattern),
          ilike(artifacts.summary, pattern),
          ilike(artifacts.story, pattern),
          // 주석의 제목·설명에서도 찾습니다. 서브쿼리 안에서는 열 이름이 겹치므로 테이블 이름까지 직접 씁니다.
          sql`exists (select 1 from "annotations" where "annotations"."artifact_id" = "artifacts"."id" and ("annotations"."title" ilike ${pattern} or "annotations"."body" ilike ${pattern}))`,
          ...(query.alsoSlugs?.length ? [inArray(artifacts.slug, query.alsoSlugs)] : []),
        )!,
      );
    }
    return where.length ? and(...where) : undefined;
  }

  /** 조건에 맞는 유물. limit·offset을 주면 그만큼만 읽습니다. 페이지를 나눠도 순서가 흔들리지 않도록 마지막에 id로 정렬합니다. */
  async function list(query: AdminArtifactQuery = {}): Promise<ArtifactWithCount[]> {
    // 정렬 방법마다의 ORDER BY 열
    const order = {
      featured: [desc(artifacts.featured), asc(artifacts.createdAt)],
      oldest: [asc(artifacts.recordYear), asc(artifacts.title)],
      newest: [desc(artifacts.recordYear), asc(artifacts.title)],
      title: [asc(artifacts.title)],
      updated: [desc(artifacts.updatedAt)],
    }[query.sort ?? "featured"];

    const rows = db
      .select(columns)
      .from(artifacts)
      .where(whereOf(query))
      .orderBy(
        ...(query.rankSlugs?.length ? [sql`case when ${inArray(artifacts.slug, query.rankSlugs)} then 0 else 1 end`] : []),
        ...(query.q ? [relevance(query.q)] : []),
        ...order,
        asc(artifacts.id),
      )
      // 뒤에서 limit·offset을 조건에 따라 덧붙일 수 있게 "동적 쿼리"로 만듭니다.
      .$dynamic();
    if (query.limit !== undefined) rows.limit(query.limit);
    if (query.offset) rows.offset(query.offset);
    return rows;
  }

  /** 한 페이지와 조건에 맞는 전체 개수(두 쿼리를 동시에) */
  async function page(query: AdminArtifactQuery): Promise<{ rows: ArtifactWithCount[]; total: number }> {
    const [rows, [counted]] = await Promise.all([list(query), db.select({ n: count() }).from(artifacts).where(whereOf(query))]);
    return { rows, total: counted?.n ?? 0 };
  }

  return {
    list,
    page,

    /** 최근 수정한 순서로 limit개만 읽습니다. */
    recent: (limit: number) => list({ sort: "updated", limit }),

    /** id로 유물 하나. 없으면 null */
    async get(id: string): Promise<ArtifactWithCount | null> {
      const [row] = await db.select(columns).from(artifacts).where(eq(artifacts.id, id));
      return row ?? null;
    },

    /** 주소(slug)로 유물 하나. 없으면 null */
    async getBySlug(slug: string): Promise<ArtifactWithCount | null> {
      const [row] = await db.select(columns).from(artifacts).where(eq(artifacts.slug, slug));
      return row ?? null;
    },

    /** 그 주소를 이미 다른 유물이 쓰고 있는지(exceptId는 자기 자신을 빼는 데 씁니다) */
    async slugTaken(slug: string, exceptId?: string) {
      const [row] = await db
        .select({ id: artifacts.id })
        .from(artifacts)
        .where(exceptId ? and(eq(artifacts.slug, slug), ne(artifacts.id, exceptId)) : eq(artifacts.slug, slug));
      return Boolean(row);
    },

    /** 새 유물을 넣고 id를 돌려줍니다. */
    async create(input: ArtifactInput, source: ArtifactSource, now = new Date()) {
      const id = newId("art");
      await db.insert(artifacts).values({ ...input, source, id, createdAt: now, updatedAt: now });
      return id;
    },

    /**
     * 폼 내용을 고칩니다. expected(폼이 읽은 contentVersion)를 주면 그 뒤에 다른 곳이 폼을 저장하지 않았을 때만 쓰고
     * 버전을 1 올립니다(낙관적 잠금). 쓰지 않았으면 null입니다(없는 유물이거나 충돌).
     * 공개 상태는 쓰지 않습니다. 공개 전환(setStatus)만 바꾸므로, 오래된 폼이 다른 사람의 공개 전환을 되돌리지 않습니다.
     */
    async update(id: string, input: ArtifactInput, source: ArtifactSource, now = new Date(), expected?: number) {
      const { status: _status, ...fields } = input;
      const rows = await db
        .update(artifacts)
        .set({ ...fields, source, updatedAt: now, contentVersion: sql`${artifacts.contentVersion} + 1` })
        .where(expected === undefined ? eq(artifacts.id, id) : and(eq(artifacts.id, id), eq(artifacts.contentVersion, expected)))
        .returning({ slug: artifacts.slug, version: artifacts.contentVersion });
      return rows[0] ?? null;
    },

    /** 공개·비공개 전환. 내용 버전은 올리지 않습니다. */
    async setStatus(id: string, status: ArtifactStatus, now = new Date()) {
      const rows = await db
        .update(artifacts)
        .set({ status, updatedAt: now })
        .where(eq(artifacts.id, id))
        .returning({ slug: artifacts.slug });
      return rows[0] ?? null;
    },

    /** 딥줌 이미지를 바꿉니다(null이면 없앱니다). */
    async setImage(id: string, image: StoredImage | null, now = new Date()) {
      const rows = await db
        .update(artifacts)
        .set({ image, updatedAt: now })
        .where(eq(artifacts.id, id))
        .returning({ slug: artifacts.slug });
      return rows[0] ?? null;
    },

    /** 지웁니다(주석은 함께 지워집니다). 시드 유물이면 서버가 켜질 때 다시 넣지 않도록 주소를 남깁니다. 두 일을 트랜잭션으로 묶어 함께 성공하거나 함께 취소됩니다. */
    async remove(id: string) {
      return db.transaction(async (tx) => {
        const [removed] = await tx.delete(artifacts).where(eq(artifacts.id, id)).returning({ slug: artifacts.slug });
        if (removed && SEED_SLUGS.has(removed.slug)) {
          await tx.insert(deletedSeedSlugs).values({ slug: removed.slug }).onConflictDoNothing();
        }
        return removed ?? null;
      });
    },

    /** 같은 전시실의 다른 공개 유물 */
    async related(gallery: GalleryId, exceptId: string, limit = 4): Promise<ArtifactWithCount[]> {
      const rows = await db
        .select(columns)
        .from(artifacts)
        .where(and(eq(artifacts.gallery, gallery), eq(artifacts.status, "published"), ne(artifacts.id, exceptId)))
        .orderBy(desc(artifacts.featured), asc(artifacts.recordYear))
        .limit(limit);
      return rows;
    },

    /** 대시보드의 숫자: 전체·공개·비공개, 이미지가 있는 유물, 주석 수 */
    async stats() {
      const rows = await db
        .select({ status: artifacts.status, n: count(), withImage: sql<number>`count(${artifacts.image})::int` })
        .from(artifacts)
        .groupBy(artifacts.status);
      const [ann] = await db.select({ n: count() }).from(annotations);
      const published = rows.find((r) => r.status === "published");
      const draft = rows.find((r) => r.status === "draft");
      const total = (published?.n ?? 0) + (draft?.n ?? 0);
      return {
        total,
        published: published?.n ?? 0,
        draft: draft?.n ?? 0,
        withImage: (published?.withImage ?? 0) + (draft?.withImage ?? 0),
        annotations: ann?.n ?? 0,
      };
    },

    /** 유물 하나의 주석(투어 순서) */
    async listAnnotations(artifactId: string): Promise<AnnotationRow[]> {
      return db.select().from(annotations).where(eq(annotations.artifactId, artifactId)).orderBy(asc(annotations.order));
    },

    /**
     * 주석을 통째로 바꿉니다(편집기는 전체 목록을 저장합니다). 바꿨으면 새 annotationsVersion, expected(편집기가 읽은 버전) 뒤에
     * 다른 곳이 먼저 저장했거나 유물이 없으면 아무것도 바꾸지 않고 null입니다(낙관적 잠금).
     * 유물 행의 버전·수정 시각을 먼저 바꿔 행을 잠급니다. 서버가 켜질 때의 시드 주석 동기화도 같은 행을 잠그고 바꾸므로
     * 둘이 엇갈려 주석이 섞이지 않습니다(db/seed.ts의 refreshUntouchedSeedArtifacts).
     */
    async replaceAnnotations(
      artifactId: string,
      inputs: (AnnotationInput & { id?: string })[],
      now = new Date(),
      expected?: number,
    ): Promise<number | null> {
      return db.transaction(async (tx) => {
        const [locked] = await tx
          .update(artifacts)
          .set({ updatedAt: now, annotationsVersion: sql`${artifacts.annotationsVersion} + 1` })
          .where(
            expected === undefined
              ? eq(artifacts.id, artifactId)
              : and(eq(artifacts.id, artifactId), eq(artifacts.annotationsVersion, expected)),
          )
          .returning({ version: artifacts.annotationsVersion });
        if (!locked) return null;
        await tx.delete(annotations).where(eq(annotations.artifactId, artifactId));
        if (inputs.length) {
          await tx.insert(annotations).values(
            inputs.map((a, order) => ({
              // DB에 있던 주석(ann_로 시작)은 id를 지키고, 편집기에서 새로 만든 주석은 새 id를 줍니다.
              id: a.id?.startsWith("ann_") ? a.id : newId("ann"),
              artifactId,
              title: a.title,
              body: a.body,
              ...a.region,
              order,
            })),
          );
        }
        return locked.version;
      });
    },

    /** 여러 유물의 주석을 유물별로, 투어 순서대로 */
    async annotationsOf(artifactIds: string[]): Promise<Map<string, AnnotationRow[]>> {
      const byArtifact = new Map<string, AnnotationRow[]>();
      if (!artifactIds.length) return byArtifact;
      const rows = await db
        .select()
        .from(annotations)
        .where(inArray(annotations.artifactId, artifactIds))
        .orderBy(asc(annotations.artifactId), asc(annotations.order));
      for (const row of rows) {
        const list = byArtifact.get(row.artifactId);
        if (list) list.push(row);
        else byArtifact.set(row.artifactId, [row]);
      }
      return byArtifact;
    },

    /** 여러 유물의 주석 수 */
    async annotationCounts(ids: string[]) {
      if (!ids.length) return new Map<string, number>();
      const rows = await db
        .select({ id: annotations.artifactId, n: count() })
        .from(annotations)
        .where(inArray(annotations.artifactId, ids))
        .groupBy(annotations.artifactId);
      return new Map(rows.map((r) => [r.id, r.n]));
    },
  };
}

// 위 함수가 돌려주는 객체의 타입(다른 파일이 인수 타입으로 씁니다)
export type ArtifactRepository = ReturnType<typeof createArtifactRepository>;
