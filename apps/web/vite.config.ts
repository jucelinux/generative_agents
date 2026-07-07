import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The `public/assets` and `public/replay` symlinks point at the original
// tracked game assets and compressed demo storage so we reuse them verbatim
// without duplicating ~1400 files. `fs.allow` keeps Vite happy serving them.
export default defineConfig({
  plugins: [react()],
  server: {
    fs: {
      allow: [".."],
    },
  },
});
