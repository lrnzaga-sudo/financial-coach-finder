import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Google sign-in needs this when testing on http://localhost.
  server: { headers: { "Referrer-Policy": "no-referrer-when-downgrade", "Cross-Origin-Opener-Policy": "same-origin-allow-popups" } },
});