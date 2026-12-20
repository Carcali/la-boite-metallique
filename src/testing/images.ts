// Synthetic images for tests (Vitest and Playwright): no real family photo
// ever goes into the repository.

import sharp from "sharp";

type TestJpegOptions = {
  width: number;
  height: number;
  /** EXIF orientation (6: the camera was turned, the image must be rotated). */
  orientation?: number;
};

/** A JPEG of the given size: a gradient, so it compresses like a photo. */
export async function createTestJpeg({
  width,
  height,
  orientation,
}: TestJpegOptions): Promise<Buffer> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs><linearGradient id="g"><stop offset="0" stop-color="#8a6d3b"/><stop offset="1" stop-color="#e8dcc0"/></linearGradient></defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
  </svg>`;
  const image = sharp(Buffer.from(svg)).jpeg({ quality: 85 });
  return orientation
    ? image.withMetadata({ orientation }).toBuffer()
    : image.toBuffer();
}

/**
 * A one-page PDF holding a JPEG, like a photo scanned to PDF. The page has
 * the image's size in points (1/72 inch).
 */
export function createTestPdf(
  jpeg: Buffer,
  { width, height }: { width: number; height: number },
): Buffer {
  const content = `q ${width} 0 0 ${height} 0 0 cm /Im0 Do Q`;
  const objects: (string | Buffer)[][] = [
    ["<< /Type /Catalog /Pages 2 0 R >>"],
    ["<< /Type /Pages /Kids [3 0 R] /Count 1 >>"],
    [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] ` +
        "/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>",
    ],
    [
      `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
      jpeg,
      "\nendstream",
    ],
    [`<< /Length ${content.length} >>\nstream\n${content}\nendstream`],
  ];

  const parts: Buffer[] = [Buffer.from("%PDF-1.4\n")];
  const offsets: number[] = [];
  let length = parts[0].length;
  objects.forEach((pieces, index) => {
    offsets.push(length);
    const chunk = Buffer.concat([
      Buffer.from(`${index + 1} 0 obj\n`),
      ...pieces.map((piece) =>
        typeof piece === "string" ? Buffer.from(piece) : piece,
      ),
      Buffer.from("\nendobj\n"),
    ]);
    parts.push(chunk);
    length += chunk.length;
  });
  const xref = [
    "xref",
    `0 ${objects.length + 1}`,
    "0000000000 65535 f ",
    ...offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n `),
    "trailer",
    `<< /Size ${objects.length + 1} /Root 1 0 R >>`,
    "startxref",
    String(length),
    "%%EOF",
  ].join("\n");
  parts.push(Buffer.from(`${xref}\n`));
  return Buffer.concat(parts);
}
