import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

type PersonaSeed = {
  name: string;
  imageUrl: string;
  imageFocusX: number;
  imageFocusY: number;
  imageZoom: number;
};

type Catalog = Record<string, { name: string; people: PersonaSeed[] }>;

/** Preferred install order (slug). Missing slugs append alphabetically. */
const CATEGORY_ORDER = ['science', 'history', 'arts', 'music', 'sports', 'bulgaria'] as const;

function loadCatalog(): Catalog {
  const here = dirname(fileURLToPath(import.meta.url));
  const raw = readFileSync(join(here, 'catalog-snapshot.json'), 'utf8');
  return JSON.parse(raw) as Catalog;
}

async function main() {
  const catalog = loadCatalog();
  console.log('Seeding personalities from catalog-snapshot.json…');

  // Clear old catalog so renamed people / images / focus replace cleanly
  await prisma.personality.deleteMany({});
  await prisma.category.deleteMany({});

  const slugs = [
    ...CATEGORY_ORDER.filter((s) => s in catalog),
    ...Object.keys(catalog)
      .filter((s) => !(CATEGORY_ORDER as readonly string[]).includes(s))
      .sort(),
  ];

  for (const slug of slugs) {
    const cat = catalog[slug];
    const category = await prisma.category.create({
      data: { slug, name: cat.name },
    });

    for (const person of cat.people) {
      await prisma.personality.create({
        data: {
          name: person.name,
          imageUrl: person.imageUrl,
          imageFocusX: person.imageFocusX ?? 50,
          imageFocusY: person.imageFocusY ?? 18,
          imageZoom: person.imageZoom ?? 1,
          locale: 'bg',
          categoryId: category.id,
        },
      });
    }
    console.log(`  ${cat.name}: ${cat.people.length}`);
  }

  const total = await prisma.personality.count();
  console.log(`Done. ${total} personalities.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
