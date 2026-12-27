import {
  BOOK_META,
  BOOK_PARTS,
  getChaptersByPart
} from '../data/novel';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Экспорт всей книги в валидный FictionBook 2.0 (.fb2)
 */
export function buildFb2Xml(): string {
  const parts: string[] = [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<FictionBook xmlns="http://www.gribuser.ru/xml/fictionbook/2.0" xmlns:l="http://www.w3.org/1999/xlink">',
    '  <description>',
    '    <title-info>',
    '      <genre>sf_cyberpunk</genre>',
    '      <genre>sf_social</genre>',
    '      <author>',
    '        <nickname>Автор романа «Подвал»</nickname>',
    '      </author>',
    `      <book-title>${escapeXml(BOOK_META.fullTitle)}</book-title>`,
    `      <annotation><p>${escapeXml(BOOK_META.logline)}</p></annotation>`,
    `      <date value="${BOOK_META.year}">${BOOK_META.year}</date>`,
    '      <lang>ru</lang>',
    '    </title-info>',
    '    <document-info>',
    '      <program-used>Podval Digital Edition</program-used>',
    `      <date value="${BOOK_META.year}">${BOOK_META.year}</date>`,
    '      <id>podval-book-ru-2026</id>',
    '      <version>1.0</version>',
    '    </document-info>',
    '  </description>',
    '  <body>',
    '    <title>',
    `      <p>${escapeXml(BOOK_META.title)}</p>`,
    `      <p>${escapeXml(BOOK_META.subtitle)}</p>`,
    '    </title>',
    '    <epigraph>',
    `      <p>${escapeXml(BOOK_META.epigraph)}</p>`,
    '    </epigraph>'
  ];

  for (const part of BOOK_PARTS) {
    parts.push('    <section>');
    parts.push(`      <title><p>${escapeXml(part.roman)}. ${escapeXml(part.title)}</p></title>`);
    parts.push(`      <subtitle>${escapeXml(part.subtitle)}</subtitle>`);

    const chapters = getChaptersByPart(part.id);
    for (const ch of chapters) {
      parts.push('      <section>');
      parts.push(`        <title><p>${escapeXml(ch.numberLabel)}. ${escapeXml(ch.title)}</p></title>`);
      parts.push(`        <subtitle>${escapeXml(ch.subtitle)}</subtitle>`);

      for (const block of ch.blocks) {
        if (block.type === 'paragraph') {
          parts.push(`        <p>${escapeXml(block.text)}</p>`);
        } else if (block.type === 'dialogue') {
          for (const line of block.lines) {
            parts.push(`        <p>${escapeXml(line)}</p>`);
          }
        } else if (block.type === 'sceneBreak') {
          parts.push('        <empty-line/>');
          parts.push('        <subtitle>* * *</subtitle>');
          parts.push('        <empty-line/>');
        } else if (block.type === 'pullQuote') {
          parts.push('        <cite>');
          parts.push(`          <p><emphasis>${escapeXml(block.text)}</emphasis></p>`);
          parts.push('        </cite>');
        } else if (block.type === 'document') {
          parts.push('        <cite>');
          parts.push(
            `          <subtitle>${escapeXml(block.title)} · ${escapeXml(block.timestamp)}</subtitle>`
          );
          for (const line of block.lines) {
            const prefix = line.sender ? `<strong>${escapeXml(line.sender)}:</strong> ` : '';
            parts.push(`          <p>${prefix}${escapeXml(line.text)}</p>`);
          }
          parts.push('        </cite>');
        }
      }

      parts.push('      </section>');
    }
    parts.push('    </section>');
  }

  parts.push('  </body>');
  parts.push('</FictionBook>');
  return parts.join('\n');
}

export function downloadFb2(): void {
  const xml = buildFb2Xml();
  const blob = new Blob([xml], { type: 'application/x-fictionbook+xml;charset=utf-8' });
  triggerDownload(blob, 'podval-roman.fb2');
}

// ---------- Минимальный сборщик валидного EPUB 3 (ZIP STORE без сторонних библиотек) ----------

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  name: string;
  content: Uint8Array;
}

function createZip(entries: ZipEntry[]): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = entry.content;
    const crc = crc32(data);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8
    lv.setUint16(8, 0, true); // STORE (uncompressed)
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  let centralSize = 0;
  for (const part of centralParts) {
    centralSize += part.length;
  }

  const endRecord = new Uint8Array(22);
  const ev = new DataView(endRecord.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const blobParts: BlobPart[] = [
    ...localParts,
    ...centralParts,
    endRecord
  ].map((chunk) => new Uint8Array(chunk));

  return new Blob(blobParts, { type: 'application/epub+zip' });
}

function wrapXhtml(title: string, bodyHtml: string): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="ru" lang="ru">
<head>
  <meta charset="utf-8" />
  <title>${escapeXml(title)}</title>
  <link rel="stylesheet" type="text/css" href="style.css" />
</head>
<body>
${bodyHtml}
</body>
</html>`;
}

export function downloadEpub(): void {
  const encoder = new TextEncoder();
  const entries: ZipEntry[] = [];

  // Обязательно первый файл без сжатия по стандарту EPUB
  entries.push({
    name: 'mimetype',
    content: encoder.encode('application/epub+zip')
  });

  entries.push({
    name: 'META-INF/container.xml',
    content: encoder.encode(`<?xml version="1.0" encoding="utf-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml" />
  </rootfiles>
</container>`)
  });

  const bookCss = `body { font-family: Georgia, serif; line-height: 1.65; margin: 5% 6%; color: #1a1816; }
h1 { font-size: 1.8em; font-weight: 500; margin: 0 0 0.3em; }
h2 { font-size: 1.35em; font-weight: 500; margin: 1.2em 0 0.3em; }
.subtitle { font-style: italic; color: #5c5851; margin-bottom: 1.4em; }
.epigraph { font-style: italic; margin: 2em 0; text-align: right; color: #3c3832; }
.part-label { font-family: monospace; font-size: 0.8em; color: #5c5851; margin-bottom: 0.4em; }
p { margin: 0.65em 0; text-indent: 1.2em; }
p.noindent { text-indent: 0; }
.break { text-align: center; letter-spacing: 0.4em; margin: 1.5em 0; color: #78736a; text-indent: 0; }
blockquote { margin: 1.4em 0; padding: 0.9em 0; border-top: 1px solid #d6d0c4; border-bottom: 1px solid #d6d0c4; font-style: italic; }
.doc { margin: 1.4em 0; padding: 0.9em 1.1em; border: 1px solid #d6d0c4; background: #f5f2ec; }
.doc-title { font-family: monospace; font-size: 0.82em; margin: 0 0 0.6em; text-indent: 0; }
.doc p { font-size: 0.92em; text-indent: 0; margin: 0.35em 0; }`;

  entries.push({
    name: 'OEBPS/style.css',
    content: encoder.encode(bookCss)
  });

  const manifestItems: string[] = [
    '<item id="style" href="style.css" media-type="text/css" />',
    '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav" />',
    '<item id="titlepage" href="title.xhtml" media-type="application/xhtml+xml" />'
  ];
  const spineItems: string[] = ['<itemref idref="titlepage" />'];
  const navLinks: string[] = [];

  // Титульная страница
  const titleBody = `<h1>${escapeXml(BOOK_META.title)}</h1>
<p class="subtitle noindent">${escapeXml(BOOK_META.subtitle)}</p>
<p class="epigraph noindent">${escapeXml(BOOK_META.epigraph)}</p>
<p class="noindent">${escapeXml(BOOK_META.logline)}</p>`;
  entries.push({
    name: 'OEBPS/title.xhtml',
    content: encoder.encode(wrapXhtml(BOOK_META.fullTitle, titleBody))
  });

  for (const part of BOOK_PARTS) {
    const chapters = getChaptersByPart(part.id);
    for (let ci = 0; ci < chapters.length; ci++) {
      const ch = chapters[ci];
      const file = `${ch.id}.xhtml`;
      const htmlLines: string[] = [];

      if (ci === 0) {
        htmlLines.push(`<p class="part-label noindent">${escapeXml(part.roman)} · ${escapeXml(part.title)}</p>`);
      }
      htmlLines.push(`<h1>${escapeXml(ch.numberLabel)}. ${escapeXml(ch.title)}</h1>`);
      htmlLines.push(`<p class="subtitle noindent">${escapeXml(ch.subtitle)}</p>`);

      for (const block of ch.blocks) {
        if (block.type === 'paragraph') {
          htmlLines.push(`<p>${escapeXml(block.text)}</p>`);
        } else if (block.type === 'dialogue') {
          for (const line of block.lines) {
            htmlLines.push(`<p class="noindent">${escapeXml(line)}</p>`);
          }
        } else if (block.type === 'sceneBreak') {
          htmlLines.push('<p class="break">* * *</p>');
        } else if (block.type === 'pullQuote') {
          htmlLines.push(`<blockquote><p class="noindent">${escapeXml(block.text)}</p></blockquote>`);
        } else if (block.type === 'document') {
          htmlLines.push('<div class="doc">');
          htmlLines.push(
            `<p class="doc-title">${escapeXml(block.title)} · ${escapeXml(block.timestamp)}</p>`
          );
          for (const line of block.lines) {
            const sender = line.sender ? `<strong>${escapeXml(line.sender)}:</strong> ` : '';
            htmlLines.push(`<p>${sender}${escapeXml(line.text)}</p>`);
          }
          htmlLines.push('</div>');
        }
      }

      entries.push({
        name: `OEBPS/${file}`,
        content: encoder.encode(wrapXhtml(`${ch.numberLabel}. ${ch.title}`, htmlLines.join('\n')))
      });

      manifestItems.push(`<item id="${ch.id}" href="${file}" media-type="application/xhtml+xml" />`);
      spineItems.push(`<itemref idref="${ch.id}" />`);
      navLinks.push(`<li><a href="${file}">${escapeXml(ch.numberLabel)}. ${escapeXml(ch.title)}</a></li>`);
    }
  }

  const navBody = `<h1>Оглавление</h1>
<nav epub:type="toc" xmlns:epub="http://www.idpf.org/2007/ops">
  <ol>
    ${navLinks.join('\n    ')}
  </ol>
</nav>`;
  entries.push({
    name: 'OEBPS/nav.xhtml',
    content: encoder.encode(wrapXhtml('Оглавление', navBody))
  });

  const opf = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="bookid">urn:uuid:podval-book-ru-2026</dc:identifier>
    <dc:title>${escapeXml(BOOK_META.fullTitle)}</dc:title>
    <dc:language>ru</dc:language>
    <dc:creator>Автор романа «Подвал»</dc:creator>
    <dc:description>${escapeXml(BOOK_META.logline)}</dc:description>
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</meta>
  </metadata>
  <manifest>
    ${manifestItems.join('\n    ')}
  </manifest>
  <spine>
    ${spineItems.join('\n    ')}
  </spine>
</package>`;

  entries.push({
    name: 'OEBPS/content.opf',
    content: encoder.encode(opf)
  });

  const zipBlob = createZip(entries);
  triggerDownload(zipBlob, 'podval-roman.epub');
}
