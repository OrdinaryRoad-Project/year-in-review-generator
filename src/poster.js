function posterText(zh, en, tw, ja, ko) {
  return globalThis.YRLocale?.t?.(zh, en, tw, ja, ko) ?? (globalThis.YRLocale?.en ? en : zh);
}
// A print has its own coordinates and an explicit list of shareable fields.
// Neither the screen's transform nor the private contents of the report are rasterized.
(function (global) {
  'use strict';

  // The hourly scene swaps the train for an SVG after this script runs.
  // Keep the original artwork, also used by the illustration picker.
  const pictures = (global.posterArt = {
    desk: document.querySelector('.details .edge img'),
    train: document.querySelector('.dusk .edge img')?.cloneNode(),
    rider: document.querySelector('.cover .edge img'),
    night: document.querySelector('.night .edge img'),
  });
  const credit = 'ORDINARYROAD.FUN  ·  ' + posterText(
    '仅供非商用分享',
    'Noncommercial sharing only',
    '僅供非商用分享',
    '非商用の共有に限ります',
    '비상업적 공유만 가능',
  );
  // Site gamepad, in its native 64 × 48 coordinates. Keep the print fully offline.
  const gamepad = new Path2D(
    'M19 6h26c7 0 11.7 4.9 13.3 12.4l3.3 15.8c1.9 9.3-8.4 14.2-14.1 7.5L40.6 34H23.4l-6.9 7.7C10.8 48.4.5 43.5 2.4 34.2l3.3-15.8C7.3 10.9 12 6 19 6Z',
  );
  const faceplate = new Path2D('M19 10h26a10 10 0 1 1 0 20H19a10 10 0 1 1 0-20Z');
  const dpad = new Path2D('M13 20h12m-6-6v12');
  // The card and poster are both 1200 px wide. Centre the mark and the
  // fitted credit as one unit, leaving room for the card's two brass stars.
  global.posterImprint = {
    credit,
    draw(ctx, { y, family, color, dark, maxWidth }) {
      const mark = 54;
      const gap = 14;
      const x = (ctx.canvas.width + mark + gap) / 2;
      ctx.save();
      ctx.font = '700 32px ' + family;
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = color;
      const m = ctx.measureText(credit);
      const width = Math.min(maxWidth, m.width);
      ctx.fillText(credit, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, maxWidth);
      ctx.translate(x - width / 2 - gap - mark, y);
      ctx.scale(mark / 64, mark / 64);
      ctx.translate(0, -25);
      ctx.lineJoin = ctx.lineCap = 'round';
      ctx.fillStyle = '#ff6038';
      ctx.fill(gamepad);
      ctx.strokeStyle = dark ? '#fff8df' : '#102b47';
      ctx.lineWidth = 4;
      ctx.stroke(gamepad);
      ctx.fillStyle = '#fff8df';
      ctx.fill(faceplate);
      ctx.strokeStyle = '#102b47';
      ctx.lineWidth = 5.5;
      ctx.stroke(dpad);
      ctx.lineWidth = 2.6;
      for (const [cx, cy, fill] of [[40.5, 22.5, '#ffd351'], [49.5, 17.5, '#ff6038']]) {
        ctx.beginPath();
        ctx.arc(cx, cy, 4, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    },
  };
  const ink = '#102744',
    cream = '#fff3d7',
    blue = '#174ddb',
    red = '#ff5837',
    gold = '#ffd250';
  // stock, headline, fine print, highlight, ticket stock, ticket lettering
  const editions = {
    cream: [cream, blue, ink, gold, blue, cream],
    mint: ['#b8f0da', '#104098', '#0b3752', '#fff095', '#005965', '#efffdd'],
    sunset: ['#ffbb81', '#832437', '#51213a', '#ffea8a', '#902544', cream],
    midnight: ['#102951', '#ffe48a', '#fff7de', '#2368c7', '#ffda72', ink],
  };
  const tau = Math.PI * 2;

  function ownText(element) {
    return Array.from(element.childNodes)
      .filter((node) => node.nodeType === 3)
      .map((node) => node.nodeValue)
      .join('')
      .replace(/[\n\r\t ]+/g, ' ')
      .trim();
  }

  function image(src) {
    const img = new Image();
    img.src = src;
    return img.decode().then(() => img);
  }
  let paper;
  function texture(card) {
    if (!paper) {
      const source = /^url\(["']?(data:image\/[^"')]+)["']?\)$/.exec(
        getComputedStyle(card, '::after').backgroundImage,
      );
      if (source) {
        // WebKit can taint a print when a data: PNG is used directly as a
        // CanvasPattern. Decode once and repeat a same-document canvas instead.
        paper = image(source[1])
          .then((grain) => {
            const tile = card.ownerDocument.createElement('canvas');
            tile.width = grain.naturalWidth;
            tile.height = grain.naturalHeight;
            tile.getContext('2d').drawImage(grain, 0, 0);
            return tile;
          })
          .catch(() => null);
      }
    }
    return paper;
  }
  // Only artwork is shared across prints.
  const stickers = new Map();
  function sticker(kind) {
    if (!stickers.has(kind)) {
      const svg = relicArt(kind).replace('<svg ', '<svg width="400" height="360" ');
      stickers.set(kind, image('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)));
    }
    return stickers.get(kind);
  }

  // Keep PNG compression off the editor's input path.
  function encode(canvas) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) return reject(new Error(posterText('海报导出失败', 'Poster export failed', '海報匯出失敗', 'ポスターの保存に失敗しました', '포스터를 저장하지 못했습니다')));
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      }, 'image/png');
    });
  }

  // Both the print and the picker use the same focal points and coastline.
  const left = 66,
    top = 171,
    width = 1068,
    defaultBottom = 1040;
  function illustration(ctx) {
    ctx.imageSmoothingQuality = 'high';
    ctx.lineJoin = ctx.lineCap = 'round';
    function draw(d, fill, line, width = 3) {
      const path = typeof d === 'string' ? new Path2D(d) : d;
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(path);
      }
      if (line) {
        ctx.strokeStyle = line;
        ctx.lineWidth = width;
        ctx.stroke(path);
      }
    }
    function box(x, y, w, h, radius, fill, line, width) {
      const path = new Path2D();
      path.roundRect(x, y, w, h, radius);
      draw(path, fill, line, width);
      return path;
    }
    function dot(x, y, r, fill, line, width) {
      const path = new Path2D();
      path.arc(x, y, r, 0, tau);
      draw(path, fill, line, width);
    }
    function sparkle(x, y, r, c) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(r / 20, r / 20);
      draw('M0 -24Q3 -3 20 0Q3 3 0 24Q-3 3 -20 0Q-3 -3 0 -24Z', c);
      ctx.restore();
    }

    // The rider is a cutout. A small illustrated stretch of coast behind it
    // keeps its dark outline visible on every paper colour, including navy.
    function coast(theme) {
      const night = theme === 'midnight';
      const sky = ctx.createLinearGradient(0, 0, 0, 800);
      const [top, base] = night
        ? ['#194387', '#4888d5']
        : theme === 'sunset'
          ? ['#ff7650', '#ffe39a']
          : ['#4fa3f3', '#aaf2ee'];
      sky.addColorStop(0, top);
      sky.addColorStop(1, base);
      box(0, 0, 1056, 1056, 0, sky);
      dot(250, 241, 118, night ? '#fff3cb' : gold);
      draw(
        'M0 302H87C109 233 209 252 218 291Q283 260 319 327H0ZM1056 169H983C961 120 874 127 870 179Q807 153 778 194H1056Z',
        night ? '#bedaeb' : cream,
      );
      draw('M36 362H197 M871 221H1012', null, '#fff9de', 8);
      for (let i = 0; i < 7; i++)
        sparkle(67 + ((i * 317) % 942), 66 + ((i * 173) % 536), 9 + 6 * (i % 3), cream);
      draw(
        'M0 750L140 681L269 714L370 681L536 749L743 696L805 726L978 613L1056 649V816H0Z',
        '#3962ad',
      );
      draw('M0 761H1056V1056H0Z', night ? '#123879' : '#1b75cd');
      draw('M0 764H1056', null, '#acf3eb', 5);
      for (let i = 0; i < 50; i++) {
        const x = (377 * i) % 1056,
          y = 785 + ((i * 71) % 259);
        box(x, y, 18 + ((i * 29) % 83), 5, 3, i % 4 ? '#a4efe6' : '#ffe6ab');
      }
    }

    function paintArt(art, theme, frameH) {
      const scene = pictures[art];
      if (art === 'rider') {
        ctx.save();
        ctx.scale(width / 1056, frameH / 1056);
        coast(theme);
        ctx.restore();
        const size = Math.min(width, frameH * 1.04);
        ctx.drawImage(scene, (width - size) / 2, (frameH - size) / 2, size, size);
      } else {
        const scale = Math.max(width / scene.naturalWidth, frameH / scene.naturalHeight);
        const w = scene.naturalWidth * scale,
          h = scene.naturalHeight * scale;
        const focus = art === 'night' ? 0.04 : art === 'train' ? 0.73 : 0.48;
        const center = art === 'train' ? 0.8 : art === 'night' ? 0.23 : 0.5;
        ctx.drawImage(scene, (width - w) * center, (frameH - h) * focus, w, h);
      }
    }
    return { draw, box, dot, sparkle, paintArt };
  }

  // A single working sheet per card, in this tab only. Keep a clean copy of
  // the illustration so removing stickers doesn't require repainting it.
  const sheets = new WeakMap();
  function sheetFor(card) {
    if (!sheets.has(card)) {
      const canvas = card.ownerDocument.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 1800;
      const base = card.ownerDocument.createElement('canvas');
      base.width = canvas.width;
      sheets.set(card, { canvas, base, thumbnails: new Map() });
    }
    return sheets.get(card);
  }

  // Keep each small canvas independent of the full-size print. A theme or
  // aspect change repaints the previews, a text or sticker edit does not.
  global.posterThumbnail = function posterThumbnail(card, art, canvas) {
    const sheet = sheetFor(card);
    function render() {
      const { theme = 'cream', bottom = defaultBottom } = sheet.last || {};
      const frameH = bottom - top;
      canvas.width = 288;
      canvas.height = Math.round((canvas.width * frameH) / width);
      const ctx = canvas.getContext('2d', { alpha: false });
      ctx.fillStyle = cream;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(canvas.width / width, canvas.height / frameH);
      illustration(ctx).paintArt(art, theme, frameH);
    }
    sheet.thumbnails.set(art, render);
    render();
  };

  global.makePoster = async function makePoster(card, options = {}) {
    const doc = card.ownerDocument;
    const find = (selector) => card.querySelector(selector);
    const art = Object.hasOwn(pictures, options.art) ? options.art : 'desk';
    const scene = pictures[art];
    if (!scene) throw new Error(posterText('未找到海报插画', 'Poster artwork missing', '找不到海報插畫', 'イラストがありません', '포스터 삽화를 찾을 수 없습니다'));
    const theme = Object.hasOwn(editions, options.theme) ? options.theme : 'cream';
    const [stock, headline, type, accent, ticket, numbers] = editions[theme];
    const family = getComputedStyle(card).fontFamily;
    const year = find('.cardTop b').textContent;
    const preset = global.YRSiteLanguage?.exampleLabel ?? ((value) => value);
    const title = (options.title ?? preset(ownText(find('.cardWord')))).trim();
    const motto = (options.motto ?? preset(ownText(find('.cardline')))).trim();
    const signature = (options.signature || '').trim();
    const relics = (options.relics || []).slice(0, 3).map(({ kind, title }) => ({ kind, title }));
    const stats =
      options.stats === false
        ? []
        : Array.isArray(options.stats)
          ? options.stats.slice(0, 3)
          : Array.from(find('.cardStats').children)
              .slice(0, 3)
              .map((item) => [ownText(item), preset(item.querySelector('small').textContent)]);
    const heading = posterText('我的年度回放', 'My year in review', '我的年度回放', '私の一年', '한 해 돌아보기');
    const glyphs = [
      year,
      heading,
      title,
      motto,
      signature,
      credit,
      ...stats.flat(),
      ...relics.map((entry) => entry.title),
    ].join('');
    const [grain, icons] = await Promise.all([
      texture(card),
      Promise.all(relics.map(({ kind }) => sticker(kind))),
      scene.decode(),
      doc.fonts.load('900 144px ' + family, glyphs),
      doc.fonts.load('700 32px ' + family, glyphs),
    ]);

    const sheet = sheetFor(card);
    const { canvas, base } = sheet;
    const ctx = canvas.getContext('2d', { alpha: false });
    const { draw, box, dot, sparkle, paintArt } = illustration(ctx);

    // Fit on glyph bounds so very wide numbers do not displace their neighbours.
    function text(label, x, cy, size, weight, fill, maxWidth, align = 'center', tracking = 0) {
      if (!label) return;
      ctx.font = weight + ' ' + size + 'px ' + family;
      if ('letterSpacing' in ctx) ctx.letterSpacing = tracking + 'px';
      ctx.fillStyle = fill;
      ctx.textAlign = align;
      ctx.textBaseline = 'alphabetic';
      const width = Math.min(ctx.measureText(label).width, maxWidth);
      // The comma in a four-digit total should not lift its figures above
      // the adjacent numbers on the same ticket.
      const m = ctx.measureText(label.replace(/[,，、。]/g, '') || label);
      ctx.fillText(
        label,
        x + tracking / 2,
        cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
        maxWidth,
      );
      return width;
    }

    function masthead() {
      ctx.save();
      ctx.translate(122, 94);
      ctx.rotate(-0.11);
      ctx.scale(2.65, 2.65);
      box(-21, -15, 42, 30, 5, red, ink, 2.6);
      box(-16, -10, 32, 15, 3, cream, ink, 2.1);
      draw('M-9 -2H9', null, ink, 3);
      for (const x of [-8.5, 8.5]) dot(x, -2, 4, gold, ink, 2.4);
      draw('M-11 15L-8 10H8L11 15', null, ink, 2.3);
      ctx.restore();
      text(heading, 213, 93, 55, 900, type, 390, 'left', 4);
      for (let i = 0; i < 24; i++) {
        const x = 625 + 10 * i;
        const h = 5 + Math.sin((i / 23) * Math.PI) ** 2 * (12 + 21 * Math.cos(i * 1.4) ** 2);
        box(x, 94 - h, 5, h * 2, 3, i < 17 ? headline : red);
      }
      text(year, 1131, 91, 102, 900, headline, 246, 'right', -4);
    }

    // Let the picture take the space of anything left off the print.
    const bottom = defaultBottom + (stats.length ? 0 : 214) + (title ? 0 : 134) + (motto ? 0 : 77);
    const frameH = bottom - top;
    function picture() {
      box(left + 5, top + 9, width, frameH, 25, ink);
      const frame = box(left, top, width, frameH, 25, cream);
      ctx.save();
      ctx.clip(frame);
      ctx.translate(left, top);
      paintArt(art, theme, frameH);
      ctx.restore();
      draw(frame, null, ink, 8);
      box(left + 12, top + 12, width - 24, frameH - 24, 15, null, cream, 3);
    }

    // A die-cut rosette with a ribbon label, or a perforated postage stamp.
    function badge(i, x, y, angle, stamp) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((angle * Math.PI) / 180);
      const paper = [gold, '#96eedc', '#ff9471'][i];
      const shape = new Path2D();
      if (stamp) {
        shape.moveTo(-96, -106);
        for (let edge = 0; edge < 4; edge++) {
          const vertical = edge % 2 === 1,
            sign = edge >= 2 ? -1 : 1;
          for (let k = 0; k < 10; k++) {
            const t = ((k + 0.5) / 10) * 2 - 1;
            const u = vertical ? 96 : t * 96,
              v = vertical ? 106 * t : -106;
            shape.arc(
              u * sign,
              v * sign,
              6,
              (edge * Math.PI) / 2 - Math.PI,
              (edge * Math.PI) / 2,
              true,
            );
          }
        }
      } else {
        for (let k = 0; k < 240; k++) {
          const a = (tau * k) / 240;
          const r = 113 + 4 * Math.cos(a * 16);
          shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
      }
      shape.closePath();
      ctx.save();
      ctx.translate(4, 7);
      draw(shape, ink, ink, 5);
      ctx.restore();
      draw(shape, cream, ink, 4);
      if (stamp) box(-82, -92, 164, 184, 2, paper, ink);
      else dot(0, 0, 99, paper, ink, 4);
      sparkle(-64, -49, 10, cream);
      sparkle(65, 13, 12, cream);
      const size = stamp ? 161 : 182;
      ctx.drawImage(icons[i], -size / 2, -18 - size * 0.45, size, size * 0.9);
      const w = stamp ? 167 : 201;
      box(-w / 2, 46, w, stamp ? 48 : 52, stamp ? 2 : 12, ink);
      text(relics[i].title, 0, stamp ? 69 : 71, 33, 900, cream, w - 12);
      ctx.restore();
    }
    function arrange() {
      const leftSide = art === 'train' || art === 'rider';
      const n = icons.length;
      const corner = [
        [183, bottom - 82, -10],
        [1012, top + 89, 11],
        art === 'train' ? [180, top + 82, -8] : [1012, bottom - 81, 9],
      ];
      icons.forEach((_, i) => {
        if (options.layout === 'row')
          badge(i, 600 + (i - (n - 1) / 2) * 304, bottom - 73, 0, false);
        else if (options.layout === 'stamp')
          badge(i, leftSide ? 152 : 1048, (top + bottom) / 2 + (i - (n - 1) / 2) * 260, 0, true);
        else badge(i, ...corner[i], false);
      });
    }

    function lettering() {
      const cap = bottom + (stats.length ? 156 : 169);
      if (title) {
        const fontSize = Math.min(158, Math.max(116, 963 / Array.from(title).length));
        const w = text(title, 600, cap + 8, fontSize, 900, accent, 911, 'center', -4);
        text(title, 600, cap, fontSize, 900, headline, 911, 'center', -4);
        for (const side of [-1, 1]) {
          const x = 600 + side * (w / 2 + 61);
          sparkle(x, cap + side * 18, 36, red);
          sparkle(x - side * 17, cap - side * 37, 15, theme === 'midnight' ? gold : headline);
        }
      }
      if (motto) {
        const y = title ? cap + (stats.length ? 130 : 145) : bottom + 135;
        text(motto, 600, y, 50, 750, type, 1035, 'center', 1);
      }
    }

    function stub() {
      const y = 1392,
        h = 207;
      const shape = new Path2D();
      shape.roundRect(left, y, width, h, 23);
      for (const x of [left, left + width]) {
        shape.moveTo(x + 18, y + h / 2);
        shape.arc(x, y + h / 2, 18, 0, tau, true);
      }
      // Clip two semicircular notches out of the ticket.
      ctx.save();
      ctx.clip(new Path2D('M66 1392H1134V1599H66Z'));
      draw(shape, ticket);
      const pitch = width / stats.length;
      stats.forEach(([num, label], i) => {
        const x = left + pitch * (i + 0.5);
        if (i) {
          for (let j = 0; j < 13; j++) box(x - pitch / 2 - 2, y + 30 + 12 * j, 4, 6, 2, numbers);
        }
        text(num, x, 1464, 89, 900, numbers, pitch - 60, 'center', -2);
        text(label, x, 1553, 37, 720, numbers, pitch - 50, 'center', 3);
      });
      ctx.restore();
    }
    function sign() {
      const y = stats.length ? 1656 : 1645;
      const span = signature ? text(signature, 600, y, 46, 900, type, 647, 'center', 2) : 130;
      if (!signature) {
        sparkle(600, y, 23, red);
        for (const x of [555, 645]) sparkle(x, y, 11, headline);
      }
      for (const side of [-1, 1]) {
        const gap = span / 2 + 33;
        const x = 600 + side * gap;
        const line = 534 - gap;
        box(Math.min(x, x + side * line), y - 2, line, 4, 2, type);
        dot(x, y, 6, type);
      }
    }
    function imprint() {
      const dark = theme === 'midnight';
      global.posterImprint.draw(ctx, {
        y: 1741,
        family,
        color: dark ? type : headline,
        dark,
        maxWidth: width,
      });
    }
    // Boundaries fall in the blank gutters, including the overhang of the
    // stickers. Reapply the grain only where fresh ink or paper was laid.
    function band(y, end, paint) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, y, canvas.width, end - y);
      ctx.clip();
      ctx.fillStyle = stock;
      ctx.fillRect(0, y, canvas.width, end - y);
      paint();
      if (grain) {
        ctx.globalCompositeOperation = 'multiply';
        ctx.globalAlpha = 0.17;
        ctx.fillStyle = ctx.createPattern(grain, 'repeat');
        ctx.fillRect(0, y, canvas.width, end - y);
      }
      ctx.restore();
    }
    const previous = sheet.last || {};
    const next = {
      family,
      theme,
      bottom,
      year,
      art,
      title,
      motto,
      signature,
      badges: JSON.stringify([options.layout, relics]),
      stats: JSON.stringify(stats),
    };
    const paperChanged = previous.theme !== theme || previous.family !== family;
    const layoutChanged = paperChanged || previous.bottom !== bottom;
    const artChanged = layoutChanged || previous.art !== art || previous.year !== year;
    const wordsTop = bottom + 58;
    const wordsEnd = stats.length ? 1392 : 1606;
    if (artChanged || previous.badges !== next.badges) {
      band(0, wordsTop, () => {
        if (artChanged) {
          masthead();
          picture();
          base.height = wordsTop;
          base.getContext('2d', { alpha: false }).drawImage(canvas, 0, 0);
        } else ctx.drawImage(base, 0, 0);
        arrange();
      });
    }
    if (layoutChanged || previous.title !== title || previous.motto !== motto)
      band(wordsTop, wordsEnd, lettering);
    if (stats.length && (layoutChanged || previous.stats !== next.stats)) band(1392, 1606, stub);
    if (layoutChanged || previous.signature !== signature) band(1606, 1700, sign);
    if (paperChanged) band(1700, canvas.height, imprint);
    sheet.last = next;
    if (layoutChanged) sheet.thumbnails.forEach((render) => render());
    return encode(canvas);
  };
})(window);
