import "server-only";

import {
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  NotFound,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// File storage: Cloudflare R2 in production, RustFS (an S3 emulator in
// Docker, see compose.yaml) in development. Both speak the S3 API.
// The bucket is private (CLAUDE.md, rule 7): files are only reached through
// signed URLs that expire.

/** An upload URL is valid for 10 minutes. */
const UPLOAD_URL_SECONDS = 10 * 60;
/** Read URLs are signed per hour (see createReadUrl). */
const READ_URL_WINDOW_MS = 60 * 60 * 1000;

type StorageConfig = { client: S3Client; bucket: string };

let config: StorageConfig | undefined;

// Read on first use, not when the module loads: the build (CI) imports this
// module without any storage variable set.
/** The S3 client and bucket name (also used by scripts/setup-storage.mts). */
export function getStorage(): StorageConfig {
  if (config) return config;
  const {
    R2_ENDPOINT: endpoint,
    R2_REGION: region,
    R2_ACCESS_KEY_ID: accessKeyId,
    R2_SECRET_ACCESS_KEY: secretAccessKey,
    R2_BUCKET: bucket,
  } = process.env;
  if (!endpoint || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error(
      "Storage is not configured: set R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and R2_BUCKET (see .env.example).",
    );
  }
  const client = new S3Client({
    endpoint,
    // Empty or missing: "auto", the region R2 expects.
    region: region || "auto",
    // Bucket in the path (http://host/bucket/key): RustFS needs it, R2 accepts it.
    forcePathStyle: true,
    credentials: { accessKeyId, secretAccessKey },
    // Recent SDK versions add a checksum to every request, which RustFS
    // refuses on signed uploads; checksums only where the API requires one.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  config = { client, bucket };
  return config;
}

/**
 * URL to send one file straight from the browser to storage. The signature
 * locks the key, the type and the exact size: any other file is refused.
 */
export async function createUploadUrl({
  key,
  contentType,
  contentLength,
}: {
  key: string;
  contentType: string;
  contentLength: number;
}): Promise<string> {
  const { client, bucket } = getStorage();
  return getSignedUrl(
    client,
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
      ContentLength: contentLength,
    }),
    // content-type is not signed by default: the browser could send another.
    {
      expiresIn: UPLOAD_URL_SECONDS,
      signableHeaders: new Set(["content-type"]),
    },
  );
}

/**
 * URL to show a file, valid for one to two hours. Signed with the start of
 * the current hour: the URL stays the same for an hour, so the browser can
 * keep the image in its cache instead of downloading it on every page.
 */
export async function createReadUrl(key: string): Promise<string> {
  const { client, bucket } = getStorage();
  const now = Date.now();
  return getSignedUrl(
    client,
    new GetObjectCommand({ Bucket: bucket, Key: key }),
    {
      signingDate: new Date(now - (now % READ_URL_WINDOW_MS)),
      expiresIn: (2 * READ_URL_WINDOW_MS) / 1000,
    },
  );
}

/** Size and type of a stored file; null when there is none. */
export async function getObjectInfo(
  key: string,
): Promise<{ size: number; contentType: string | undefined } | null> {
  const { client, bucket } = getStorage();
  try {
    const head = await client.send(
      new HeadObjectCommand({ Bucket: bucket, Key: key }),
    );
    return { size: head.ContentLength ?? 0, contentType: head.ContentType };
  } catch (error) {
    if (error instanceof NotFound) return null;
    throw error;
  }
}

export async function readObject(key: string): Promise<Buffer> {
  const { client, bucket } = getStorage();
  const object = await client.send(
    new GetObjectCommand({ Bucket: bucket, Key: key }),
  );
  if (!object.Body) throw new Error(`Empty object: ${key}`);
  return Buffer.from(await object.Body.transformToByteArray());
}

export async function writeObject(
  key: string,
  body: Buffer,
  contentType: string,
): Promise<void> {
  const { client, bucket } = getStorage();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
}

/** Deletes files; keys that do not exist are ignored. */
export async function deleteObjects(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  const { client, bucket } = getStorage();
  await client.send(
    new DeleteObjectsCommand({
      Bucket: bucket,
      Delete: { Objects: keys.map((key) => ({ Key: key })), Quiet: true },
    }),
  );
}
