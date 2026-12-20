import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { createTestJpeg, createTestPdf } from "@/testing/images";

import {
  processImage,
  THUMB_SIZE,
  UnreadableImageError,
  WEB_SIZE,
} from "./images";

async function sizeOf(image: Buffer) {
  const { width, height, format } = await sharp(image).metadata();
  return { width, height, format };
}

describe("processImage", () => {
  it("makes a 400 px thumbnail and a 1600 px web image in WebP", async () => {
    const jpeg = await createTestJpeg({ width: 3000, height: 2000 });
    const result = await processImage(jpeg, "jpg");

    expect(result).toMatchObject({ width: 3000, height: 2000 });
    expect(await sizeOf(result.thumb)).toEqual({
      width: THUMB_SIZE,
      height: 267,
      format: "webp",
    });
    expect(await sizeOf(result.web)).toEqual({
      width: WEB_SIZE,
      height: 1067,
      format: "webp",
    });
  });

  it("applies the EXIF orientation (a scan saved turned)", async () => {
    // Stored 3000 × 2000, orientation 6: shown upright as 2000 × 3000.
    const jpeg = await createTestJpeg({
      width: 3000,
      height: 2000,
      orientation: 6,
    });
    const result = await processImage(jpeg, "jpg");

    expect(result).toMatchObject({ width: 2000, height: 3000 });
    expect(await sizeOf(result.thumb)).toMatchObject({
      width: 267,
      height: THUMB_SIZE,
    });
  });

  it("never enlarges a small scan", async () => {
    const jpeg = await createTestJpeg({ width: 300, height: 200 });
    const result = await processImage(jpeg, "jpg");

    expect(await sizeOf(result.thumb)).toMatchObject({
      width: 300,
      height: 200,
    });
    expect(await sizeOf(result.web)).toMatchObject({ width: 300, height: 200 });
  });

  it("renders the page of a PDF scan", async () => {
    const jpeg = await createTestJpeg({ width: 300, height: 200 });
    const pdf = createTestPdf(jpeg, { width: 300, height: 200 });
    const result = await processImage(pdf, "pdf");

    // Rendered at 3000 px on its longest side, keeping the page's proportions.
    expect(result).toMatchObject({ width: 3000, height: 2000 });
    expect(await sizeOf(result.web)).toMatchObject({
      width: WEB_SIZE,
      height: 1067,
    });
    // The photo was drawn, not a blank page: its colours are there.
    const { channels } = await sharp(result.thumb).stats();
    expect(channels[0].mean).toBeGreaterThan(120);
    expect(channels[0].mean).toBeLessThan(230);
  });

  it("refuses a damaged file", async () => {
    const jpeg = await createTestJpeg({ width: 300, height: 200 });
    await expect(processImage(jpeg.subarray(0, 100), "jpg")).rejects.toThrow(
      UnreadableImageError,
    );
    await expect(
      processImage(Buffer.from("%PDF-1.4 broken"), "pdf"),
    ).rejects.toThrow(UnreadableImageError);
  });
});
