import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/** Special:FilePath redirects to the current file URL on Commons. */
function commons(file: string): string {
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=400`;
}

type PersonaSeed = { name: string; imageUrl: string };

const CATEGORIES: Record<string, { name: string; people: PersonaSeed[] }> = {
  science: {
    name: 'Наука',
    people: [
      { name: 'Алберт Айнщайн', imageUrl: commons('Albert Einstein Head.jpg') },
      { name: 'Мария Кюри', imageUrl: commons('Marie Curie (1903).jpg') },
      { name: 'Исак Нютон', imageUrl: commons('Portrait of Sir Isaac Newton, 1689 (brightened).jpg') },
      { name: 'Чарлз Дарвин', imageUrl: commons('Charles Darwin seated crop.jpg') },
      { name: 'Никола Тесла', imageUrl: commons('Tesla3.jpg') },
      { name: 'Стивън Хокинг', imageUrl: commons('Stephen Hawking.StarChild.jpg') },
      { name: 'Галилео Галилей', imageUrl: commons('Galileo.arp.300pix.jpg') },
      { name: 'Ада Лъвлейс', imageUrl: commons('Ada Lovelace portrait.jpg') },
    ],
  },
  history: {
    name: 'История',
    people: [
      { name: 'Клеопатра', imageUrl: commons('Cleopatra VII statue from the Metropolitan Museum of Art.jpg') },
      { name: 'Юлий Цезар', imageUrl: commons('Julius Caesar (3576970084).jpg') },
      { name: 'Наполеон Бонапарт', imageUrl: commons('Jacques-Louis David - The Emperor Napoleon in His Study at the Tuileries - Google Art Project.jpg') },
      { name: 'Клемент Готвалд', imageUrl: commons('Winston Churchill 1941 photo by Yousuf Karsh.jpg') },
      { name: 'Уинстън Чърчил', imageUrl: commons('Winston Churchill 1941 photo by Yousuf Karsh.jpg') },
      { name: 'Нелсън Мандела', imageUrl: commons('Nelson Mandela 1994.jpg') },
      { name: 'Махатма Ганди', imageUrl: commons('Mahatma-Gandhi, studio, 1931.jpg') },
      { name: 'Абрахам Линкълн', imageUrl: commons('Abraham Lincoln O-77 matte collodion print.jpg') },
    ],
  },
  arts: {
    name: 'Изкуство и кино',
    people: [
      { name: 'Леонардо да Винчи', imageUrl: commons('Leonardo da Vinci - presumed self-portrait - WGA12862.jpg') },
      { name: 'Винсент ван Гог', imageUrl: commons('Vincent van Gogh - Self-Portrait - Google Art Project (454045).jpg') },
      { name: 'Фрида Кало', imageUrl: commons('Frida Kahlo, by Guillermo Kahlo.jpg') },
      { name: 'Мерилин Монро', imageUrl: commons('Marilyn Monroe, Photo by Milton Greene, 1953.jpg') },
      { name: 'Чарли Чаплин', imageUrl: commons('Charlie Chaplin.jpg') },
      { name: 'Одри Хепбърн', imageUrl: commons('Audrey Hepburn 1956.jpg') },
      { name: 'Алфред Хичкок', imageUrl: commons('Alfred Hitchcock (cropped).jpg') },
      { name: 'Стивън Спилбърг', imageUrl: commons('Steven Spielberg by Gage Skidmore.jpg') },
    ],
  },
  music: {
    name: 'Музика',
    people: [
      { name: 'Волфганг Амадеус Моцарт', imageUrl: commons('Wolfgang-amadeus-mozart 1.jpg') },
      { name: 'Лудвиг ван Бетховен', imageUrl: commons('Beethoven.jpg') },
      { name: 'Фреди Меркюри', imageUrl: commons('Freddie Mercury performing in New Haven, CT, November 1977.jpg') },
      { name: 'Майкъл Джексън', imageUrl: commons('Michael Jackson 1984.jpg') },
      { name: 'Бийонсе', imageUrl: commons('Beyonce.jpg') },
      { name: 'Елвис Пресли', imageUrl: commons('Elvis Presley promoting Jailhouse Rock.jpg') },
      { name: 'Дейвид Боуи', imageUrl: commons('David-Bowie Berlinale 2002.jpg') },
      { name: 'Арета Франклин', imageUrl: commons('Aretha Franklin 1968.jpg') },
    ],
  },
  sports: {
    name: 'Спорт',
    people: [
      { name: 'Мохамед Али', imageUrl: commons('Muhammad Ali NYWTS.jpg') },
      { name: 'Майкъл Джордан', imageUrl: commons('Michael Jordan stands with arms folded, 1997.jpg') },
      { name: 'Серина Уилямс', imageUrl: commons('Serena Williams at 2008 Wimbledon Championships cropped.jpg') },
      { name: 'Усейн Болт', imageUrl: commons('Usain Bolt after 100m final World Athletics Championships Osaka 2007.jpg') },
      { name: 'Пеле', imageUrl: commons('Pele (crop).jpg') },
      { name: 'Диего Марадона', imageUrl: commons('Maradona Mundial 86 cropped.jpg') },
      { name: 'Роджър Федерер', imageUrl: commons('Roger Federer 2012 Indian Wells.jpg') },
      { name: 'Майкъл Фелпс', imageUrl: commons('Michael Phelps Rio 2016.jpg') },
    ],
  },
  bulgaria: {
    name: 'България',
    people: [
      { name: 'Васил Левски', imageUrl: commons('Vasil Levski.jpg') },
      { name: 'Христо Ботев', imageUrl: commons('Hristo Botev.jpg') },
      { name: 'Иван Вазов', imageUrl: commons('Ivan Vazov.jpg') },
      { name: 'Паисий Хилендарски', imageUrl: commons('Paisiy Hilendarski.jpg') },
      { name: 'Стефан Стамболов', imageUrl: commons('Stefan Stambolov.jpg') },
      { name: 'Димитър Бербатов', imageUrl: commons('Dimitar Berbatov 2011.jpg') },
      { name: 'Григор Димитров', imageUrl: commons('Grigor Dimitrov at the 2013 Australian Open.jpg') },
      { name: 'Никола Вапцаров', imageUrl: commons('Nikola Vaptsarov.jpg') },
    ],
  },
};

// Fix mistaken Churchill duplicate entry labeled Gottwald
CATEGORIES.history.people = CATEGORIES.history.people.filter((p) => p.name !== 'Клемент Готвалд');

async function main() {
  console.log('Seeding personalities…');

  for (const [slug, cat] of Object.entries(CATEGORIES)) {
    const category = await prisma.category.upsert({
      where: { slug },
      create: { slug, name: cat.name },
      update: { name: cat.name },
    });

    for (const person of cat.people) {
      await prisma.personality.upsert({
        where: { name_locale: { name: person.name, locale: 'bg' } },
        create: {
          name: person.name,
          imageUrl: person.imageUrl,
          locale: 'bg',
          categoryId: category.id,
        },
        update: {
          imageUrl: person.imageUrl,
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
