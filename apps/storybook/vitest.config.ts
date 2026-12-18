import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Unit tests for the docs search engine. Rendering and focus behavior are
    // checked in a browser (see the PR test plan), not here.
    include: ['.storybook/**/*.test.ts'],
    environment: 'node',
  },
});
