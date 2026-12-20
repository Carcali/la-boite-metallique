// Image processing for imported scans (server only: sharp and the PDF
// renderer are native modules). Used by the import actions and the bulk import
// script, tested with Vitest on synthetic images.

import sharp from "sharp";

import type { StoredExtension } from "./photos/upload";

/** Longest side of the thumbnail (grid) and of the web image (viewer). */
export const THUMB_SIZE = 400;
export const WEB_SIZE = 1600;
/** Longest side of a PDF page once rendered, before resizing. */
const PDF_RENDER_SIZE = 3000;

export type ProcessedImage = {
  /** Size of the image as it is shown (EXIF orientation applied). */
  width: number;
  height: number;
  thumb: Buffer;
  web: Buffer;
};

/** The file could not be read as an image (damaged, or not a scan). */
export class UnreadableImageError extends Error {}

/**
 * Renders the first page of a PDF (a photo scanned to PDF) as a PNG.
 * pdfjs-dist draws it on a canvas from @napi-rs/canvas.
 */
async function renderPdfFirstPage(pdf: Buffer): Promise<Buffer> {
  const [pdfjs, { createCanvas }] = await Promise.all([
    import("pdfjs-dist/legacy/build/pdf.mjs"),
    import("@napi-rs/canvas"),
  ]);
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(pdf) });
  try {
    const document = await loadingTask.promise;
    const page = await document.getPage(1);
    const pageSize = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({
      scale: PDF_RENDER_SIZE / Math.max(pageSize.width, pageSize.height),
    });
    const canvas = createCanvas(
      Math.round(viewport.width),
      Math.round(viewport.height),
    );
    await page.render({
      // @napi-rs/canvas implements the part of the canvas API pdfjs uses.
      canvas: canvas as unknown as HTMLCanvasElement,
      viewport,
    }).promise;
    return canvas.toBuffer("image/png");
  } finally {
    await loadingTask.destroy();
  }
}

/**
 * Reads a scan (JPEG, or PDF of one page) and makes its WebP thumbnail and
 * web image. The original itself is kept untouched in storage.
 */
export async function processImage(
  input: Buffer,
  extension: StoredExtension,
): Promise<ProcessedImage> {
  try {
    const raster =
      extension === "pdf" ? await renderPdfFirstPage(input) : input;
    const { width, height, orientation } = await sharp(raster).metadata();
    if (!width || !height) throw new UnreadableImageError();
    // EXIF orientations 5 to 8 turn the image by a quarter: width and height swap.
    const isTurned = (orientation ?? 1) >= 5;

    // rotate() without an angle applies the EXIF orientation.
    const image = sharp(raster).rotate();
    const resize = (size: number) =>
      image
        .clone()
        .resize(size, size, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
    const [thumb, web] = await Promise.all([
      resize(THUMB_SIZE),
      resize(WEB_SIZE),
    ]);

    return {
      width: isTurned ? height : width,
      height: isTurned ? width : height,
      thumb,
      web,
    };
  } catch (error) {
    if (error instanceof UnreadableImageError) throw error;
    throw new UnreadableImageError("Unreadable image", { cause: error });
  }
}
