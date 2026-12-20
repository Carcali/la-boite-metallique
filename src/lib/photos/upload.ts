import { z } from "zod";

// Rules for imported scans, shared by the import page (browser), the actions
// (server) and the bulk import script. Pure functions, tested with Vitest.

/** 25 Mo: the largest scan accepted. */
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

/** Accepted types and the extension of their storage key. */
export const ACCEPTED_TYPES = {
  "image/jpeg": "jpg",
  "application/pdf": "pdf",
} as const;

export type AcceptedType = keyof typeof ACCEPTED_TYPES;
export type StoredExtension = (typeof ACCEPTED_TYPES)[AcceptedType];

/** Accepted file name extensions, by type (react-dropzone's `accept` format). */
export const ACCEPTED_EXTENSIONS: Record<AcceptedType, string[]> = {
  "image/jpeg": [".jpg", ".jpeg"],
  "application/pdf": [".pdf"],
};

export const UNSUPPORTED_TYPE_MESSAGE =
  "Format non accepté : JPEG ou PDF uniquement.";

/** The file name tells scans apart: a second file with the same name is refused. */
export const DUPLICATE_NAME_MESSAGE =
  "Un fichier de ce nom est déjà importé : renommez-le s’il s’agit d’un autre scan.";

const sizeFormat = new Intl.NumberFormat("fr-FR", {
  maximumFractionDigits: 1,
});

/** "820 Ko", "12,4 Mo". */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${sizeFormat.format(bytes / (1024 * 1024))} Mo`;
}

export function tooLargeMessage(bytes: number): string {
  return `Fichier trop lourd (${formatFileSize(bytes)}) : ${formatFileSize(MAX_UPLOAD_BYTES)} maximum.`;
}

/** The accepted type of a file name, from its extension; null otherwise. */
export function typeFromFilename(filename: string): AcceptedType | null {
  const extension = filename.toLowerCase().match(/\.[^.]+$/)?.[0];
  if (!extension) return null;
  const entry = Object.entries(ACCEPTED_EXTENSIONS).find(([, extensions]) =>
    extensions.includes(extension),
  );
  return entry ? (entry[0] as AcceptedType) : null;
}

/** What the browser declares before sending a file. */
export const uploadRequestSchema = z.object({
  filename: z
    .string()
    .trim()
    .min(1, "Nom de fichier manquant.")
    .max(255, "Nom de fichier trop long : 255 caractères maximum."),
  type: z.enum(
    Object.keys(ACCEPTED_TYPES) as [AcceptedType, ...AcceptedType[]],
    {
      error: UNSUPPORTED_TYPE_MESSAGE,
    },
  ),
  size: z
    .number()
    .int()
    .positive("Ce fichier est vide.")
    .max(MAX_UPLOAD_BYTES, "Fichier trop lourd : 25 Mo maximum."),
});

export type UploadRequest = z.infer<typeof uploadRequestSchema>;

// --- Storage keys -------------------------------------------------------------
// Original: originals/<uuid>.<ext>; derived images: thumbs/<uuid>.webp (400 px)
// and web/<uuid>.webp (1600 px). The uuid is chosen by the server.

const ORIGINAL_KEY =
  /^originals\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(jpg|pdf)$/;

export function buildOriginalKey(type: AcceptedType, uuid: string): string {
  return `originals/${uuid}.${ACCEPTED_TYPES[type]}`;
}

/** Longest side of the thumbnail (grid) and of the web image (viewer). */
export const THUMB_SIZE = 400;
export const WEB_SIZE = 1600;

/** The parts of an original's key; null when it is not one (forged key…). */
export function parseOriginalKey(
  key: string,
): { uuid: string; extension: StoredExtension } | null {
  const match = ORIGINAL_KEY.exec(key);
  if (!match) return null;
  return { uuid: match[1], extension: match[2] as StoredExtension };
}

export function derivedKeys(uuid: string): { thumb: string; web: string } {
  return { thumb: `thumbs/${uuid}.webp`, web: `web/${uuid}.webp` };
}

/** Every stored file of these scans: each original and its derived images. */
export function listScanFileKeys(originalKeys: (string | null)[]): string[] {
  return originalKeys.flatMap((key) => {
    if (key === null) return [];
    const parsed = parseOriginalKey(key);
    if (!parsed) return [key];
    const derived = derivedKeys(parsed.uuid);
    return [key, derived.thumb, derived.web];
  });
}

const originalKeySchema = z
  .string()
  .refine((key) => parseOriginalKey(key) !== null, {
    message: "Clé de fichier invalide.",
  });

export const completeUploadSchema = z.object({
  key: originalKeySchema,
  filename: uploadRequestSchema.shape.filename,
});

/** The back scan: its file name is not kept. */
export const completeBackUploadSchema = z.object({ key: originalKeySchema });

/**
 * The real type of a file, read from its first bytes: the browser's word or
 * the file's extension are not trusted.
 */
export function detectStoredExtension(
  bytes: Uint8Array,
): StoredExtension | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  // "%PDF-"
  const pdfSignature = [0x25, 0x50, 0x44, 0x46, 0x2d];
  if (pdfSignature.every((byte, index) => bytes[index] === byte)) return "pdf";
  return null;
}
