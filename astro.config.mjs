import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

// O Astro não carrega o .env dentro deste arquivo, então carregamos aqui.
if (existsSync('.env')) loadEnvFile('.env');

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'http://localhost:4321',
  integrations: [sitemap()],
});
