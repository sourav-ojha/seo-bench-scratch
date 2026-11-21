#!/usr/bin/env node
import { Command } from 'commander';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { stringify, parse } from 'yaml';
import { siteConfigSchema } from './config/schema.js';
import { discoverFromSitemaps } from './discovery/sitemap.js';

const cli = new Command().name('seo').description('Local SEO workflow orchestrator').version('0.1.0');
cli.command('init').description('Create a starter site configuration').action(async () => {
  const path = resolve('sites/sizetune.yaml');
  await mkdir('sites', { recursive: true });
  try { await readFile(path); console.error(`Configuration already exists: ${path}`); process.exitCode = 1; return; } catch {}
  await writeFile(path, stringify({ version: 1, site: { id: 'sizetune', name: 'SizeTune Staging', domain: 'https://sizetune-staging.subhamojha9.workers.dev/' }, discovery: { sitemap: { enabled: true, urls: ['https://sizetune-staging.subhamojha9.workers.dev/sitemap-index.xml'] }, maxPages: 50 }, storage: { type: 'local', path: '.seo-data' } }), { flag: 'wx' });
  console.log(`Created ${path}`);
});
const config = cli.command('config');
config.command('validate <file>').action(async (file: string) => {
  const result = siteConfigSchema.safeParse(parse(await readFile(file, 'utf8')));
  if (!result.success) { console.error(result.error.message); process.exitCode = 2; return; }
  console.log(`Configuration valid: ${result.data.site.id}`);
});
cli.command('discover <file>').description('Discover pages from configured sitemaps').action(async (file: string) => {
  const site = siteConfigSchema.parse(parse(await readFile(file, 'utf8')));
  const urls = site.discovery.sitemap.enabled ? await discoverFromSitemaps(site.discovery.sitemap.urls, site.site.domain, site.discovery.maxPages) : [];
  const runId = new Date().toISOString().replace(/[:.]/g, '-');
  const runDir = resolve(site.storage.path, site.site.id, 'runs', runId);
  await mkdir(runDir, { recursive: true });
  const now = new Date().toISOString();
  const inventory = urls.map((item) => ({ ...item, firstDiscoveredAt: now, lastSeenAt: now, status: 'discovered' }));
  await writeFile(resolve(runDir, 'inventory.json'), JSON.stringify(inventory, null, 2));
  await writeFile(resolve(runDir, 'manifest.json'), JSON.stringify({ runId, siteId: site.site.id, status: 'complete', startedAt: now, completedAt: new Date().toISOString(), steps: [{ name: 'discover', status: 'complete', itemCount: inventory.length }] }, null, 2));
  console.log(`Discovered ${inventory.length} URLs. Run: ${runId}`);
});
cli.parseAsync().catch((error: unknown) => { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1; });
