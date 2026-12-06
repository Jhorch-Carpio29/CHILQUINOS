import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// En desarrollo, /v1 se reenvía al API local (wrangler dev en :8787).
// En producción, el Worker del web lo reenvía al API por service binding.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, proxy: { "/v1": "http://localhost:8787" } },
});
