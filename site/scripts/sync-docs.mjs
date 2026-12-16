// Original Markdown remains the single source of truth for detailed commands.
import { readFile, readdir, mkdir, writeFile, rm } from 'node:fs/promises';
const from = new URL('../../docs/', import.meta.url);
const to = new URL('../src/content/docs/reference/manuals/', import.meta.url);
await rm(to, { recursive: true, force: true });
await mkdir(to, { recursive: true });
for (const name of (await readdir(from)).filter(x => x.endsWith('.md')).sort()) {
  const raw = await readFile(new URL(name, from), 'utf8');
  const heading = raw.match(/^# (.+)\r?\n/);
  const title = heading?.[1] ?? name;
  const body = heading ? raw.slice(heading[0].length) : raw;
  await writeFile(new URL(name, to), `---\ntitle: ${JSON.stringify(title)}\n---\n${body}`);
}
