import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
export default defineConfig({output: 'static', integrations: [mdx()], trailingSlash: 'always', build: {inlineStylesheets: 'always', concurrency: 4}});
