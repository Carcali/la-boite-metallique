import { describe, expect, it } from "vitest";

import {
  buildOriginalKey,
  derivedKeys,
  detectStoredExtension,
  formatFileSize,
  listScanFileKeys,
  MAX_UPLOAD_BYTES,
  parseOriginalKey,
  tooLargeMessage,
  typeFromFilename,
  uploadRequestSchema,
} from "./upload";

const UUID = "0f8c2a5e-6b1d-4c3a-9e7f-1a2b3c4d5e6f";

describe("typeFromFilename", () => {
  it.each([
    ["scan_001.jpg", "image/jpeg"],
    ["Mariage 1958.JPEG", "image/jpeg"],
    ["papiers/photo.pdf", "application/pdf"],
    ["photo.PDF", "application/pdf"],
  ])("%s → %s", (filename, type) => {
    expect(typeFromFilename(filename)).toBe(type);
  });

  it.each(["photo.png", "photo.tiff", "photo", "jpg"])(
    "refuses %s",
    (filename) => {
      expect(typeFromFilename(filename)).toBeNull();
    },
  );
});

describe("uploadRequestSchema", () => {
  const valid = { filename: "scan.jpg", type: "image/jpeg", size: 1024 };

  it("accepts a JPEG or a PDF up to 25 Mo", () => {
    expect(uploadRequestSchema.safeParse(valid).success).toBe(true);
    expect(
      uploadRequestSchema.safeParse({
        ...valid,
        type: "application/pdf",
        size: MAX_UPLOAD_BYTES,
      }).success,
    ).toBe(true);
  });

  it("refuses another type, with a message in French", () => {
    const result = uploadRequestSchema.safeParse({
      ...valid,
      type: "image/png",
    });
    expect(result.error?.issues[0].message).toBe(
      "Format non accepté : JPEG ou PDF uniquement.",
    );
  });

  it("refuses a file over 25 Mo, and an empty file", () => {
    expect(
      uploadRequestSchema.safeParse({ ...valid, size: MAX_UPLOAD_BYTES + 1 })
        .success,
    ).toBe(false);
    expect(uploadRequestSchema.safeParse({ ...valid, size: 0 }).success).toBe(
      false,
    );
  });
});

describe("storage keys", () => {
  it("builds the original's key from the type", () => {
    expect(buildOriginalKey("image/jpeg", UUID)).toBe(`originals/${UUID}.jpg`);
    expect(buildOriginalKey("application/pdf", UUID)).toBe(
      `originals/${UUID}.pdf`,
    );
  });

  it("reads an original's key back", () => {
    expect(parseOriginalKey(`originals/${UUID}.pdf`)).toEqual({
      uuid: UUID,
      extension: "pdf",
    });
  });

  it.each([
    `thumbs/${UUID}.webp`,
    `originals/${UUID}.png`,
    "originals/not-a-uuid.jpg",
    `originals/../${UUID}.jpg`,
    `originals/${UUID}.jpg/extra`,
  ])("refuses a forged key: %s", (key) => {
    expect(parseOriginalKey(key)).toBeNull();
  });

  it("names the derived images after the original", () => {
    expect(derivedKeys(UUID)).toEqual({
      thumb: `thumbs/${UUID}.webp`,
      web: `web/${UUID}.webp`,
    });
  });

  it("lists every file of a front and back scan", () => {
    const back = "1a2b3c4d-0000-4000-8000-000000000001";
    expect(
      listScanFileKeys([`originals/${UUID}.jpg`, `originals/${back}.pdf`]),
    ).toEqual([
      `originals/${UUID}.jpg`,
      `thumbs/${UUID}.webp`,
      `web/${UUID}.webp`,
      `originals/${back}.pdf`,
      `thumbs/${back}.webp`,
      `web/${back}.webp`,
    ]);
    // No back scan; a key from elsewhere is deleted as it is.
    expect(listScanFileKeys([null, "other/key"])).toEqual(["other/key"]);
  });
});

describe("detectStoredExtension", () => {
  it("recognises a JPEG and a PDF by their first bytes", () => {
    expect(
      detectStoredExtension(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])),
    ).toBe("jpg");
    expect(detectStoredExtension(Buffer.from("%PDF-1.7\n"))).toBe("pdf");
  });

  it("recognises nothing else, whatever the file is called", () => {
    expect(
      detectStoredExtension(new Uint8Array([0x89, 0x50, 0x4e, 0x47])),
    ).toBeNull();
    expect(detectStoredExtension(Buffer.from("<html>"))).toBeNull();
  });
});

describe("file sizes", () => {
  it("writes sizes the French way", () => {
    expect(formatFileSize(820 * 1024)).toBe("820 Ko");
    expect(formatFileSize(12.4 * 1024 * 1024)).toBe("12,4 Mo");
    expect(formatFileSize(MAX_UPLOAD_BYTES)).toBe("25 Mo");
  });

  it("says how heavy a refused file is", () => {
    expect(tooLargeMessage(32 * 1024 * 1024)).toBe(
      "Fichier trop lourd (32 Mo) : 25 Mo maximum.",
    );
  });
});
