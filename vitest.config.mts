import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    // Resolve the "@/..." alias declared in tsconfig.json.
    tsconfigPaths: true,
  },
  test: {
    // Pure logic runs in Node. A component test opts into a browser-like
    // environment with a `// @vitest-environment jsdom` comment at its top.
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
