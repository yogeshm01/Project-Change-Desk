import { defineConfig } from "vitest/config";

// Unit tests import the database module but must never connect to the demo.
export default defineConfig({
  test: {
    env: {
      DATABASE_URL:
        process.env.DESK_TEST === "1" || process.env.LIVE_GROQ === "1"
          ? process.env.DATABASE_URL!
          : "postgresql://localhost:1/unit_tests",
    },
  },
});
