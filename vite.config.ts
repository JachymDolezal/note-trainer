import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Relative asset URLs, so the build works under https://<user>.github.io/<repo>/ whatever the repo is called.
  base: './',
  // VexFlow + embedded Bravura font is a ~1 MB lazy chunk, loaded only when notation is shown.
  build: { chunkSizeWarningLimit: 1100 },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
