import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  sassOptions: {
    // Lets any .scss file write `@use "mixins" as *;` instead of a relative path.
    loadPaths: [path.join(process.cwd(), "src/styles")],
  },
};

export default nextConfig;
