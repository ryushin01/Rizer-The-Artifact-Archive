// 스토리지(파일 보관소) 패키지입니다. 로컬 폴더, S3 호환(R2), Vercel Blob을 같은 모양(인터페이스)으로 다뤄, 쓰는 쪽은 어디에 저장되는지 몰라도 됩니다.

import { createReadStream } from "node:fs";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

import {
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { del as blobDel, head as blobHead, issueSignedToken, list as blobList, presignUrl, put as blobPut } from "@vercel/blob";
import ky from "ky";

/**
 * 원본 이미지와 딥줌 타일을 두는 곳.
 * - local: 개발·테스트. 앱의 .data/storage 폴더에 두고, 어드민의 /files 경로로 내보냅니다.
 * - s3: Cloudflare R2 같은 S3 호환 스토리지에 두고, 공개 도메인(CDN)으로 내보냅니다.
 * - blob: Vercel Blob. 공개 저장소의 고정 경로(addRandomSuffix: false)에 두고 Blob CDN으로 내보냅니다.
 */
export interface Storage {
  readonly driver: "local" | "s3" | "blob";
  put(key: string, body: Buffer, contentType: string, cacheControl?: string): Promise<void>;
  /** 로컬 폴더 안의 파일들을 prefix 아래로 올립니다. 타일처럼 파일이 많을 때 씁니다. */
  putFiles(localDir: string, files: string[], prefix: string, contentTypeOf: (file: string) => string): Promise<void>;
  /** 내용을 받지 않고 크기(바이트)만 봅니다. 파일이 없거나 크기를 알 수 없으면 null. */
  size(key: string): Promise<number | null>;
  get(key: string): Promise<Buffer | null>;
  removePrefix(prefix: string): Promise<void>;
  /** 공개 주소 */
  publicUrl(key: string): string;
  /** 브라우저가 직접 올릴 수 있는 서명된 주소. local이면 null(어드민 API로 올립니다). */
  presignUpload(key: string, contentType: string): Promise<string | null>;
}

/** 타일·미리보기는 내용이 바뀌면 경로(버전)가 바뀌므로 오래 캐시합니다. */
export const IMMUTABLE = "public, max-age=31536000, immutable";

/** 경로 조작(../)을 막습니다. 키를 정리(normalize)한 뒤 폴더 밖을 가리키면 오류를 던집니다. */
export function safeKey(key: string): string {
  const normalized = path.posix.normalize(key).replace(/^\/+/, "");
  if (!normalized || normalized.startsWith("..") || normalized.includes("/../")) {
    throw new Error(`잘못된 스토리지 키: ${key}`);
  }
  return normalized;
}

/** 공개 주소: 기준 주소 뒤에 키를 붙입니다. 기준 주소 끝의 /는 떼고, 키는 경로 조작이 없는지 확인합니다. */
const urlOf = (base: string, key: string) => `${base.replace(/\/$/, "")}/${safeKey(key)}`;

// 여러 일을 동시에 하되 한 번에 limit개까지만 합니다. 일꾼(worker) limit개가 같은 번호표(next)를 차례로 뽑아 갑니다.
async function mapLimit<T>(items: T[], limit: number, fn: (item: T) => Promise<void>) {
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) await fn(items[next++]!);
  });
  await Promise.all(workers);
}

/** 로컬 폴더 스토리지. `implements Storage`는 이 클래스가 위 인터페이스의 모든 기능을 갖췄는지 검사하게 합니다. */
export class LocalStorage implements Storage {
  readonly driver = "local" as const;
  constructor(
    private readonly root: string,
    private readonly baseUrl: string,
  ) {}

  private file(key: string) {
    return path.join(/*turbopackIgnore: true*/ this.root, safeKey(key));
  }

  // 로컬 파일은 확장자로 Content-Type을 정하므로(어드민의 /files 라우트) 받은 값은 쓰지 않습니다.
  async put(key: string, body: Buffer, _contentType?: string) {
    const file = this.file(key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, body);
  }

  async putFiles(localDir: string, files: string[], prefix: string, _contentTypeOf?: (file: string) => string) {
    await mapLimit(files, 32, async (f) => this.put(`${prefix}/${f}`, await readFile(path.join(/*turbopackIgnore: true*/ localDir, f))));
  }

  async size(key: string) {
    try {
      return (await stat(this.file(key))).size;
    } catch {
      return null;
    }
  }

  async get(key: string) {
    try {
      return await readFile(this.file(key));
    } catch {
      return null;
    }
  }

  /** 큰 파일을 스트림으로 읽습니다(어드민의 /files 라우트). */
  async stream(key: string) {
    const file = this.file(key);
    try {
      const info = await stat(file);
      return info.isFile() ? { stream: createReadStream(file), size: info.size } : null;
    } catch {
      return null;
    }
  }

  async removePrefix(prefix: string) {
    await rm(this.file(prefix), { recursive: true, force: true });
  }

  publicUrl(key: string) {
    return urlOf(this.baseUrl, key);
  }

  async presignUpload() {
    return null;
  }
}

// S3 호환 스토리지에 접속하는 데 필요한 값
export type S3Config = {
  endpoint: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicUrl: string;
  region?: string;
};

/** S3 호환 스토리지(Cloudflare R2 등) */
export class S3Storage implements Storage {
  readonly driver = "s3" as const;
  private readonly client: S3Client;
  constructor(private readonly config: S3Config) {
    this.client = new S3Client({
      region: config.region ?? "auto",
      endpoint: config.endpoint,
      credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
    });
  }

  async put(key: string, body: Buffer, contentType: string, cacheControl = IMMUTABLE) {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.config.bucket,
        Key: safeKey(key),
        Body: body,
        ContentType: contentType,
        CacheControl: cacheControl,
      }),
    );
  }

  async putFiles(localDir: string, files: string[], prefix: string, contentTypeOf: (file: string) => string) {
    await mapLimit(files, 24, async (f) =>
      this.put(`${prefix}/${f}`, await readFile(path.join(/*turbopackIgnore: true*/ localDir, f)), contentTypeOf(f)),
    );
  }

  async size(key: string) {
    try {
      const res = await this.client.send(new HeadObjectCommand({ Bucket: this.config.bucket, Key: safeKey(key) }));
      return res.ContentLength ?? null;
    } catch {
      return null;
    }
  }

  async get(key: string) {
    try {
      const res = await this.client.send(new GetObjectCommand({ Bucket: this.config.bucket, Key: safeKey(key) }));
      return res.Body ? Buffer.from(await res.Body.transformToByteArray()) : null;
    } catch {
      return null;
    }
  }

  async removePrefix(prefix: string) {
    const Prefix = `${safeKey(prefix)}/`;
    // 목록은 한 번에 1,000개까지만 오므로, 이어 받을 표(token)가 없을 때까지 되풀이해 지웁니다.
    let token: string | undefined;
    do {
      const list = await this.client.send(new ListObjectsV2Command({ Bucket: this.config.bucket, Prefix, ContinuationToken: token }));
      const keys = (list.Contents ?? []).map((o) => ({ Key: o.Key! }));
      if (keys.length) {
        await this.client.send(new DeleteObjectsCommand({ Bucket: this.config.bucket, Delete: { Objects: keys } }));
      }
      token = list.IsTruncated ? list.NextContinuationToken : undefined;
    } while (token);
  }

  publicUrl(key: string) {
    return urlOf(this.config.publicUrl, key);
  }

  async presignUpload(key: string, contentType: string) {
    // 10분 동안만 쓸 수 있는 업로드 주소를 만듭니다. 브라우저가 이 주소로 직접 PUT합니다.
    return getSignedUrl(this.client, new PutObjectCommand({ Bucket: this.config.bucket, Key: safeKey(key), ContentType: contentType }), {
      expiresIn: 600,
    });
  }
}

/** Blob 읽기·쓰기 토큰(vercel_blob_rw_<storeId>_<secret>)에서 공개 주소를 만듭니다. */
export function blobPublicUrlFromToken(token: string): string {
  const storeId = token.match(/^vercel_blob_rw_([A-Za-z0-9]+)_/)?.[1];
  if (!storeId) throw new Error("BLOB_READ_WRITE_TOKEN 형식을 알 수 없습니다.");
  return `https://${storeId.toLowerCase()}.public.blob.vercel-storage.com`;
}

// Vercel Blob에 접속하는 데 필요한 값
export type BlobConfig = { token: string; publicUrl: string };

/** Vercel Blob 스토리지 */
export class BlobStorage implements Storage {
  readonly driver = "blob" as const;
  constructor(private readonly config: BlobConfig) {}

  async put(key: string, body: Buffer, contentType: string, cacheControl = IMMUTABLE) {
    await blobPut(safeKey(key), body, {
      access: "public",
      token: this.config.token,
      contentType,
      addRandomSuffix: false,
      allowOverwrite: true,
      // Blob은 최소 60초. 목록(manifest)처럼 바뀌는 파일은 최소값을 씁니다.
      cacheControlMaxAge: cacheControl === IMMUTABLE ? 31_536_000 : 60,
    });
  }

  async putFiles(localDir: string, files: string[], prefix: string, contentTypeOf: (file: string) => string) {
    // Blob API의 요청 제한을 넘지 않도록 동시에 8개씩 올립니다.
    await mapLimit(files, 8, async (f) =>
      this.put(`${prefix}/${f}`, await readFile(path.join(/*turbopackIgnore: true*/ localDir, f)), contentTypeOf(f)),
    );
  }

  async size(key: string) {
    try {
      return (await blobHead(this.publicUrl(key), { token: this.config.token })).size;
    } catch {
      return null;
    }
  }

  async get(key: string) {
    // CDN 캐시를 건너뛰어 방금 쓴 목록도 읽습니다.
    // 시간 제한·다시 시도 없이 한 번 읽고, 없는 파일(2xx가 아님)은 null로 둡니다.
    const res = await ky.get(`${this.publicUrl(key)}?v=${Date.now()}`, {
      cache: "no-store",
      timeout: false,
      retry: 0,
      throwHttpErrors: false,
    });
    return res.ok ? Buffer.from(await res.arrayBuffer()) : null;
  }

  async removePrefix(prefix: string) {
    let cursor: string | undefined;
    do {
      const page = await blobList({ prefix: `${safeKey(prefix)}/`, cursor, limit: 1000, token: this.config.token });
      if (page.blobs.length)
        await blobDel(
          page.blobs.map((b) => b.url),
          { token: this.config.token },
        );
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
  }

  publicUrl(key: string) {
    return urlOf(this.config.publicUrl, key);
  }

  async presignUpload(key: string, contentType: string) {
    const pathname = safeKey(key);
    // 이 경로에, 이 형식으로, 10분 동안만 올릴 수 있는 토큰을 만든 뒤 업로드 주소로 바꿉니다.
    const signed = await issueSignedToken({
      token: this.config.token,
      pathname,
      operations: ["put"],
      allowedContentTypes: [contentType],
      validUntil: Date.now() + 10 * 60_000,
    });
    const { presignedUrl } = await presignUrl(signed, {
      operation: "put",
      pathname,
      access: "public",
      allowedContentTypes: [contentType],
      allowOverwrite: true,
      addRandomSuffix: false,
    });
    return presignedUrl;
  }
}

/** 환경 변수로 스토리지를 고릅니다. STORAGE_DRIVER=s3이면 S3_* 값이 모두 있어야 합니다. 빠진 값이 있으면 이름을 밝혀 오류를 냅니다. */
export function storageFromEnv(env: NodeJS.ProcessEnv, localRoot: string, localBaseUrl = "/files"): Storage {
  if (env.STORAGE_DRIVER === "blob") {
    const token = env.BLOB_READ_WRITE_TOKEN;
    if (!token) throw new Error("Blob 스토리지 설정이 없습니다: BLOB_READ_WRITE_TOKEN");
    return new BlobStorage({ token, publicUrl: env.STORAGE_PUBLIC_URL || blobPublicUrlFromToken(token) });
  }
  if (env.STORAGE_DRIVER !== "s3") return new LocalStorage(localRoot, env.STORAGE_PUBLIC_URL || localBaseUrl);
  const required = ["S3_ENDPOINT", "S3_BUCKET", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY", "STORAGE_PUBLIC_URL"];
  const missing = required.filter((k) => !env[k]);
  if (missing.length) throw new Error(`S3 스토리지 설정이 없습니다: ${missing.join(", ")}`);
  return new S3Storage({
    endpoint: env.S3_ENDPOINT!,
    bucket: env.S3_BUCKET!,
    accessKeyId: env.S3_ACCESS_KEY_ID!,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY!,
    publicUrl: env.STORAGE_PUBLIC_URL!,
  });
}
