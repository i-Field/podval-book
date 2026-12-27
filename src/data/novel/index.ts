import type { BookPart, Chapter } from './types';
import { PART_ONE_CHAPTERS } from './part1';
import { PART_TWO_CHAPTERS } from './part2';
import { PART_THREE_CHAPTERS } from './part3';
import { PART_FOUR_CHAPTERS } from './part4';
import { PART_FIVE_CHAPTERS } from './part5';
import coverImage from '../../assets/images/cover_bunker_monitors_1798363922648.jpg';
import platePartOne from '../../assets/images/plate_part_one_concrete_1798363922254.jpg';
import platePartTwo from '../../assets/images/plate_part_two_city_rain_1798363923376.jpg';
import platePartThree from '../../assets/images/plate_part_three_legend_1798363924402.jpg';
import platePartFive from '../../assets/images/plate_part_five_exit_1798363924720.jpg';

export const BOOK_META = {
  title: 'Подвал',
  fullTitle: 'Подвал, или Как управлять городом, не выходя из бункера',
  subtitle: 'или Как управлять городом, не выходя из бункера',
  genre: 'Киберпанк-триллер · Антиутопия · Чёрная комедия',
  edition: 'Полное цифровое издание',
  year: '2026',
  epigraph:
    '«Я не выходил из подвала. Я выходил из себя. А потом понял, что это одно и то же».',
  logline:
    'Человек, который десять лет не выходит из подвала, решает управлять городом через сеть, биткоины и нанятых людей. Но чем больше он платит, собирает компромат и строит легенды, тем быстрее реальность перестаёт отличаться от его фантазий.',
  coverImage
};

export const BOOK_PARTS: BookPart[] = [
  {
    id: 'part-1',
    roman: 'Часть I',
    title: 'Подвал',
    subtitle: 'Как он туда попал. Что взял с собой. Как настроил сеть.',
    plateImage: platePartOne,
    plateCaption: 'Илл. 1 — Бетонный цоколь и герметичная дверь. Овражная, 14.'
  },
  {
    id: 'part-2',
    roman: 'Часть II',
    title: 'Аванс',
    subtitle: 'Первые нанятые. Первые доступы. Первые иллюзии.',
    plateImage: platePartTwo,
    plateCaption: 'Илл. 2 — Вечерний двор через решётку вентиляционной отдушины.'
  },
  {
    id: 'part-3',
    roman: 'Часть III',
    title: 'Сосед',
    subtitle: 'Легенда, которая начинает жить своей жизнью.',
    plateImage: platePartThree,
    plateCaption: 'Илл. 3 — Сейф, карта города и следы, оставленные по средам.'
  },
  {
    id: 'part-4',
    roman: 'Часть IV',
    title: 'Компромат',
    subtitle: 'Всё про всех. Город в хаосе.',
    plateImage: '',
    plateCaption: ''
  },
  {
    id: 'part-5',
    roman: 'Часть V',
    title: 'Выход',
    subtitle: 'Он выходит. И понимает, что реальность сложнее монитора.',
    plateImage: platePartFive,
    plateCaption: 'Илл. 4 — Порог после десяти лет тишины.'
  }
];

export const ALL_CHAPTERS: Chapter[] = [
  ...PART_ONE_CHAPTERS,
  ...PART_TWO_CHAPTERS,
  ...PART_THREE_CHAPTERS,
  ...PART_FOUR_CHAPTERS,
  ...PART_FIVE_CHAPTERS
];

export const TOTAL_READ_MINUTES = ALL_CHAPTERS.reduce(
  (sum, ch) => sum + ch.readMinutes,
  0
);

export function getPartById(partId: string): BookPart | undefined {
  return BOOK_PARTS.find((p) => p.id === partId);
}

export function getChapterById(chapterId: string): Chapter | undefined {
  return ALL_CHAPTERS.find((c) => c.id === chapterId);
}

export function getChaptersByPart(partId: string): Chapter[] {
  return ALL_CHAPTERS.filter((c) => c.partId === partId);
}

export function buildManuscriptMarkdown(): string {
  const lines: string[] = [
    `# ${BOOK_META.fullTitle}`,
    '',
    `> ${BOOK_META.epigraph}`,
    '',
    `${BOOK_META.genre}`,
    '',
    '---',
    ''
  ];

  for (const part of BOOK_PARTS) {
    lines.push(`## ${part.roman}. ${part.title}`);
    lines.push(`_${part.subtitle}_`);
    lines.push('');

    const chapters = getChaptersByPart(part.id);
    for (const ch of chapters) {
      lines.push(`### ${ch.numberLabel}. ${ch.title}`);
      lines.push(`_${ch.subtitle}_`);
      lines.push('');

      for (const block of ch.blocks) {
        if (block.type === 'paragraph') {
          lines.push(block.text);
          lines.push('');
        } else if (block.type === 'dialogue') {
          for (const d of block.lines) {
            lines.push(d);
          }
          lines.push('');
        } else if (block.type === 'sceneBreak') {
          lines.push('* * *');
          lines.push('');
        } else if (block.type === 'pullQuote') {
          lines.push(`> ${block.text}`);
          lines.push('');
        } else if (block.type === 'document') {
          lines.push(`**[${block.title} · ${block.timestamp}]**`);
          for (const line of block.lines) {
            const prefix = line.sender ? `**${line.sender}:** ` : '';
            lines.push(`> ${prefix}${line.text}`);
          }
          lines.push('');
        }
      }
      lines.push('---');
      lines.push('');
    }
  }

  lines.push('Конец.');
  return lines.join('\n');
}
