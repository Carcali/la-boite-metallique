import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Loaded by Node.js as they are, not bundled: the PDF renderer starts a
  // worker from its own files, and the canvas is a native module (like sharp,
  // which Next.js already leaves out).
  serverExternalPackages: ["pdfjs-dist", "@napi-rs/canvas"],
  sassOptions: {
    // Lets any .scss file write `@use "mixins" as *;` instead of a relative path.
    loadPaths: [path.join(process.cwd(), "src/styles")],
  },
};

export default nextConfig;
