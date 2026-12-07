import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  platform: "node",
  target: "node20",
  clean: true,
  // @montipie/shared ships TypeScript sources, so bundle it into the API build.
  noExternal: ["@montipie/shared"],
});
