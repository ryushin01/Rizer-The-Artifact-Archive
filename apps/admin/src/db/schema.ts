// DB 테이블의 모양(스키마)입니다. Drizzle이 이 정의에서 TypeScript 타입과 마이그레이션 SQL을 만들어 냅니다.
// 이 파일을 고치면 `pnpm --filter @rizer/admin db:generate`로 마이그레이션을 만들어 함께 커밋합니다.

import type { ArtifactSource, GalleryId, KindId } from "@rizer/domain";
import { boolean, index, integer, jsonb, pgTable, real, text, timestamp } from "drizzle-orm/pg-core";

import type { StoredImage } from "@/entities/artifact";

/** 사용자. `text("email")`의 글자는 DB의 열 이름이고, 왼쪽의 키는 코드에서 쓰는 이름입니다. */
export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  /** curator: 편집 가능, guest: 둘러보기만(포트폴리오 데모용) */
  role: text("role", { enum: ["curator", "guest"] }).notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** 로그인 연속 실패 잠금 (이메일별) */
export const loginAttempts = pgTable("login_attempts", {
  email: text("email").primaryKey(),
  failures: integer("failures").notNull(),
  lastFailedAt: timestamp("last_failed_at", { withTimezone: true }).notNull(),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
});

/** 유물. 셋째 인수의 함수는 색인(index)을 만듭니다. 자주 거르는 열(상태·전시실)에 걸어 검색을 빠르게 합니다. */
export const artifacts = pgTable(
  "artifacts",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    titleOriginal: text("title_original").notNull().default(""),
    // `$type<…>()`는 DB에는 글자로 저장하되 TypeScript에서는 더 좁은 타입으로 다루게 합니다.
    gallery: text("gallery").$type<GalleryId>().notNull(),
    kind: text("kind").$type<KindId>().notNull(),
    owner: text("owner").notNull().default(""),
    maker: text("maker").notNull().default(""),
    power: text("power").notNull(),
    firstRecord: text("first_record").notNull(),
    recordYear: integer("record_year").notNull(),
    summary: text("summary").notNull(),
    story: text("story").notNull(),
    imageAlt: text("image_alt").notNull(),
    status: text("status", { enum: ["draft", "published"] })
      .notNull()
      .default("draft"),
    featured: boolean("featured").notNull().default(false),
    // jsonb는 JSON을 그대로 저장하는 열입니다. 사진 출처와 이미지 정보처럼 덩어리로 다루는 값에 씁니다.
    source: jsonb("source").$type<ArtifactSource>().notNull(),
    image: jsonb("image").$type<StoredImage | null>(),
    /**
     * 낙관적 잠금 버전. 유물 폼의 내용은 contentVersion, 주석 목록은 annotationsVersion으로 따로 셉니다.
     * 저장할 때 화면이 읽은 버전과 같아야 쓰고 1을 올립니다. 공개 전환·이미지 교체는 폼·주석 내용이 아니라서 올리지 않습니다
     * (수정 시각 하나로 세면 자기 화면의 이미지 교체 뒤 폼 저장이 충돌로 막힙니다).
     */
    contentVersion: integer("content_version").notNull().default(0),
    annotationsVersion: integer("annotations_version").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("artifacts_status_idx").on(t.status), index("artifacts_gallery_idx").on(t.gallery)],
);

/**
 * 큐레이터가 지운 시드 유물의 주소. 서버가 켜질 때 카탈로그에 새로 더한 시드 유물만 넣고(insertMissingSeedArtifacts),
 * 여기 있는 주소는 다시 넣지 않습니다. 되살리려면 이 줄을 지웁니다.
 */
export const deletedSeedSlugs = pgTable("deleted_seed_slugs", {
  slug: text("slug").primaryKey(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }).notNull().defaultNow(),
});

/** 주석. 영역(x·y·w·h)은 이미지 크기에 대한 백분율이고, order가 안내 투어의 순서입니다. */
export const annotations = pgTable(
  "annotations",
  {
    id: text("id").primaryKey(),
    artifactId: text("artifact_id")
      .notNull()
      // 외래 키: 유물이 지워지면 그 주석도 함께 지워집니다(cascade).
      .references(() => artifacts.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    body: text("body").notNull(),
    x: real("x").notNull(),
    y: real("y").notNull(),
    w: real("w").notNull(),
    h: real("h").notNull(),
    order: integer("order").notNull(),
  },
  (t) => [index("annotations_artifact_idx").on(t.artifactId)],
);
