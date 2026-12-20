// Prepares the storage bucket: creates it if needed, and sets its CORS rule,
// without which the browser may not send files to it from the app.
//
//   pnpm storage:setup
//
// Safe to run again. In development it targets RustFS (pnpm db:up); with the
// production variables it would set the CORS rule of the R2 bucket, but the
// app token may not: production uses the Cloudflare dashboard (see README.md).

import { existsSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const {
  CreateBucketCommand,
  HeadBucketCommand,
  NotFound,
  PutBucketCorsCommand,
} = await import("@aws-sdk/client-s3");
// Imported after loading .env.local: the module reads the R2_* variables.
const { getStorage } = await import("../src/lib/storage");

async function main(): Promise<number> {
  const appUrl = process.env.BETTER_AUTH_URL;
  if (!appUrl) {
    console.error("BETTER_AUTH_URL manque : c’est l’adresse de l’application.");
    return 1;
  }
  const { client, bucket } = getStorage();

  // The storage server may still be starting (just after pnpm db:up).
  let exists = false;
  for (let attempt = 1; ; attempt++) {
    try {
      await client.send(new HeadBucketCommand({ Bucket: bucket }));
      exists = true;
      break;
    } catch (error) {
      if (error instanceof NotFound) break;
      if (attempt === 10) throw error;
      await sleep(1000);
    }
  }

  if (exists) {
    console.log(`Le bucket ${bucket} existe déjà.`);
  } else {
    await client.send(new CreateBucketCommand({ Bucket: bucket }));
    console.log(`Bucket ${bucket} créé.`);
  }

  // The browser sends files (PUT) and shows images (GET) from the app's address.
  const origin = new URL(appUrl).origin;
  await client.send(
    new PutBucketCorsCommand({
      Bucket: bucket,
      CORSConfiguration: {
        CORSRules: [
          {
            AllowedOrigins: [origin],
            AllowedMethods: ["PUT", "GET"],
            AllowedHeaders: ["content-type"],
            MaxAgeSeconds: 3600,
          },
        ],
      },
    }),
  );
  console.log(`Règle CORS appliquée : envois autorisés depuis ${origin}.`);
  return 0;
}

// exit(): the S3 client keeps idle connections open.
process.exit(await main());
