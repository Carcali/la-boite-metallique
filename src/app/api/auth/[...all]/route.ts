import { toNextJsHandler } from "better-auth/next-js";

import { auth } from "@/lib/auth";

// Every Better Auth HTTP endpoint (/api/auth/*) goes through this handler.
export const { GET, POST } = toNextJsHandler(auth);
