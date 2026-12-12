import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { dirname, join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SNAP_PATH = join(ROOT, 'packages/database/prisma/catalog-snapshot.json');
const OUT_DIR = join(ROOT, 'apps/web/public/portraits');

const CYR = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'h',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sht',
  ъ: 'a',
  ь: '',
  ю: 'yu',
  я: 'ya',
  А: 'a',
  Б: 'b',
  В: 'v',
  Г: 'g',
  Д: 'd',
  Е: 'e',
  Ж: 'zh',
  З: 'z',
  И: 'i',
  Й: 'y',
  К: 'k',
  Л: 'l',
  М: 'm',
  Н: 'n',
  О: 'o',
  П: 'p',
  Р: 'r',
  С: 's',
  Т: 't',
  У: 'u',
  Ф: 'f',
  Х: 'h',
  Ц: 'ts',
  Ч: 'ch',
  Ш: 'sh',
  Щ: 'sht',
  Ъ: 'a',
  Ь: '',
  Ю: 'yu',
  Я: 'ya',
};

function slugify(name) {
  return name
    .split('')
    .map((c) => CYR[c] ?? c)
    .join('')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

function extFromContentType(ct, url) {
  const t = (ct ?? '').split(';')[0].trim().toLowerCase();
  if (t === 'image/jpeg' || t === 'image/jpg') return '.jpg';
  if (t === 'image/png') return '.png';
  if (t === 'image/webp') return '.webp';
  if (t === 'image/gif') return '.gif';
  const path = url.split('?')[0];
  const e = extname(path).toLowerCase();
  if (['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(e)) return e === '.jpeg' ? '.jpg' : e;
  return '.jpg';
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Prefer direct upload.wikimedia.org over Special:FilePath (less flaky). */
function normalizeUrl(url) {
  const m = url.match(
    /^https?:\/\/commons\.wikimedia\.org\/wiki\/Special:FilePath\/([^?]+)(?:\?.*)?$/i,
  );
  if (!m) return url;
  const file = decodeURIComponent(m[1]);
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=640`;
}

async function downloadOnce(url, destBase) {
  const res = await fetch(url, {
    redirect: 'follow',
    headers: {
      'User-Agent':
        'PersonalitiesSeedBot/1.0 (educational game seed mirror; local offline portraits)',
      Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });
  if (!res.ok) {
    const err = new Error(`HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const ext = extFromContentType(res.headers.get('content-type'), url);
  const dest = destBase + ext;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 500) throw new Error(`too small (${buf.length}b)`);
  const head = buf.subarray(0, 200).toString('utf8').toLowerCase();
  if (head.includes('<!doctype html') || head.includes('<html')) {
    throw new Error('got HTML instead of image');
  }
  await writeFile(dest, buf);
  return dest;
}

async function download(url, destBase) {
  const target = normalizeUrl(url);
  let last;
  for (let attempt = 1; attempt <= 6; attempt++) {
    try {
      return await downloadOnce(target, destBase);
    } catch (e) {
      last = e;
      const status = e?.status;
      if (status === 429 || status === 503 || status === 502) {
        const wait = 2500 * attempt;
        console.log(`retry ${attempt}/6 in ${wait}ms…`);
        await sleep(wait);
        continue;
      }
      throw e;
    }
  }
  throw last;
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const catalog = JSON.parse(await readFile(SNAP_PATH, 'utf8'));
  const used = new Set();
  const failures = [];
  let ok = 0;

  for (const cat of Object.values(catalog)) {
    for (const person of cat.people) {
      if (person.imageUrl.startsWith('/portraits/')) {
        console.log(`skip ${person.name} (already local)`);
        ok++;
        continue;
      }

      let base = slugify(person.name) || 'person';
      let unique = base;
      let n = 2;
      while (used.has(unique)) unique = `${base}-${n++}`;
      used.add(unique);

      const destBase = join(OUT_DIR, unique);
      process.stdout.write(`↓ ${person.name} … `);
      try {
        await sleep(800);
        const dest = await download(person.imageUrl, destBase);
        const file = dest.split(/[/\\]/).pop();
        person.imageUrl = `/portraits/${file}`;
        console.log(`OK ${file}`);
        ok++;
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        console.log(`FAIL ${msg}`);
        failures.push(`${person.name}: ${msg}`);
      }
    }
  }

  await writeFile(SNAP_PATH, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  console.log(`\nDone: ${ok} ok, ${failures.length} failed`);
  if (failures.length) {
    console.log(failures.join('\n'));
    process.exitCode = 1;
  }
}

main();
