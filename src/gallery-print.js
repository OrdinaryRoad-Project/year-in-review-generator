function galleryPrintText(zh, en, tw, ja, ko) {
  return globalThis.YRLocale?.t?.(zh, en, tw, ja, ko) ?? (globalThis.YRLocale?.en ? en : zh);
}
// Make a separate illustration, never a screenshot of the private cabinet.
// Only a complete, visible MBTI type may reach the card. No reasons or activity counts.
async function makeGalleryPrint(profile, year) {
  const { code, inferred, work, workLabels, custom } = profile;
  const label = window.YRSiteLanguage?.exampleLabel ?? ((s) => s);
  const title = custom ? profile.title : label(profile.title);
  const role = label(profile.role);
  const roleName = label(profile.roleName);
  const relics = profile.relics.map((item) => ({ ...item, title: label(item.title) }));
  const labels = (code ? mbtiLabels(code) : workLabels || []).map((pair) => pair.map(label));
  const station = galleryPrintText('海边电台', 'Coastal Radio', '海邊電台', '海辺のラジオ', '바닷가 라디오');
  const ticketName = galleryPrintText('年度纪念票', 'Souvenir ticket', '年度紀念票', '記念切符', '기념 승차권');
  const collection = galleryPrintText('年度收藏柜', 'Collection', '年度收藏櫃', '今年のコレクション', '올해의 진열장');
  const caption =
    [
      role ? (custom ? roleName + ' ' + role : role) : '',
      code
        ? (custom ? code : 'MBTI') +
          (inferred
            ? galleryPrintText(' 推测', ' inferred', ' 推測', ' 推定', ' 추정')
            : galleryPrintText(' 自选', ' chosen', ' 自選', ' 自分で選択', ' 직접 선택'))
        : '',
      work ? galleryPrintText('协作 ', 'Style ', '協作 ', 'スタイル ', '협업 ') + work : '',
    ]
      .filter(Boolean)
      .join('  ·  ') || station;
  const face = 'Rewind, "PingFang SC", "Microsoft YaHei", sans-serif';
  const glyphs = [
    year,
    collection, station, ticketName,
    title,
    code,
    caption,
    ...labels.flat(),
    ...relics.map((item) => item.title),
    window.posterImprint.credit,
  ].join('');
  const icons = await Promise.all(
    relics.map(async ({ kind }) => {
      // Give SVG images ample intrinsic resolution, including on 300 × 150 default canvases.
      const svg = relicArt(kind).replace('<svg ', '<svg width="800" height="720" ');
      const icon = new Image();
      icon.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      await icon.decode();
      return icon;
    }),
  );
  await Promise.all(
    [700, 900].map((weight) => document.fonts.load(weight + ' 48px ' + face, glyphs)),
  );
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 1800;
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingQuality = 'high';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const cream = '#fff3d2',
    brass = '#efc37e',
    ink = '#112743',
    mint = '#8ee4d4',
    orange = '#ff704b';
  const tau = Math.PI * 2;
  const fade = (y, h, colors) => {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
    return g;
  };
  function draw(shape, fill, stroke, width = 2) {
    const path = typeof shape === 'string' ? new Path2D(shape) : shape;
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke(path);
    }
  }
  function dot(x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function star(x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(r / 10, r / 10);
    draw('M0 -13 Q1 -1 10 0 Q1 1 0 13 Q-1 1 -10 0 Q-1 -1 0 -13Z', color);
    ctx.restore();
  }
  function text(s, x, y, size, fill, limit, weight = 700, spacing = 0) {
    ctx.font = weight + ' ' + size + 'px ' + face;
    if ('letterSpacing' in ctx) ctx.letterSpacing = spacing + 'px';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = fill;
    const m = ctx.measureText(s);
    ctx.fillText(
      s,
      x + spacing / 2,
      y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
      limit,
    );
  }
  // A fixed star chart keeps prints reproducible and independent of personal data.
  function night() {
    draw('M0 0H1200V1800H0Z', '#08192f');
    draw('M0 0H1200V682H0Z', fade(0, 682, ['#0e2546', '#233d6a', '#288982']));
    for (const r of [326, 364, 501, 517, 642]) {
      const arc = new Path2D();
      arc.arc(600, 594, r, Math.PI, tau);
      draw(arc, null, '#a4edeb37');
    }
    for (let i = 0; i <= 90; i++) {
      const a = ((tau / 2) * i) / 90;
      const tick = i % 5 === 0 ? 15 : 5;
      const x = Math.cos(a),
        y = Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(600 + 517 * x, 594 - 517 * y);
      ctx.lineTo(600 + (517 + tick) * x, 594 - (517 + tick) * y);
      ctx.strokeStyle = '#ffe2a25c';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    for (let i = 0; i < 103; i++) {
      const x = 72 + ((i * 317) % 1056),
        y = 143 + ((i * i * 71) % 425);
      if (y > 255 && y < 495 && x > 240 && x < 960) continue;
      dot(x, y, 1 + (i % 3), '#fff5d19c');
    }
    draw(
      'M106 352L132 244L206 219L251 261L306 190 M894 194L994 258L1048 241L1091 348',
      null,
      '#ffdc9b69',
    );
    for (const [x, y, r] of [
      [106, 352, 6],
      [132, 244, 15],
      [206, 219, 5],
      [251, 261, 7],
      [306, 190, 11],
      [894, 194, 8],
      [994, 258, 12],
      [1048, 241, 5],
      [1091, 348, 9],
      [600, 214, 22],
    ])
      star(x, y, r, brass);
    draw('M35 145H1165 M99 116H311 M889 116H1101', null, brass);
    star(100, 116, 10, brass);
    star(1100, 116, 10, brass);
    text(
      year + '   /   ' + collection,
      600,
      111,
      42,
      cream,
      502,
      800,
      4,
    );
    text(title, 600, 363, 119, '#071a36', 837, 900, 6);
    text(title, 600, 356, 119, cream, 837, 900, 6);
    const margin = caption.length > 20 ? 165 : caption.length > 12 ? 230 : 295;
    draw('M' + margin + ' 486h60 M' + (1200 - margin) + ' 486h-60', null, brass, 3);
    star(margin, 486, 8, brass);
    star(1200 - margin, 486, 8, brass);
    text(caption, 600, 484, 42, brass, 1040 - margin * 2, 800, 2);
  }
  function coastline() {
    // Low sun, distant headlands and a sweep of light below the title.
    dot(600, 618, 68, '#ffc57832');
    dot(600, 618, 55, '#ffbc6f');
    draw(
      'M0 511L121 547L225 525L298 566L382 578L447 606H740L865 564L944 574L1120 503L1200 511V665H0Z',
      '#265371',
    );
    draw('M0 605H1200V762H0Z', fade(605, 157, ['#248d93', '#113a59', '#08192f']));
    draw('M0 607H1200', null, '#96ece6', 3);
    for (let i = 0; i < 44; i++) {
      const x = 40 + ((i * 217) % 1091),
        y = 613 + ((i * i * 7) % 103);
      draw('M' + x + ' ' + y + 'h' + (12 + (i % 4) * 21), null, '#9dfada44', 2);
    }
    for (let i = 0; i < 8; i++) {
      const half = 66 - i * 7;
      draw(
        'M' + (600 - half + 13 * Math.sin(i)) + ' ' + (607 + i * 10) + 'h' + 2 * half,
        null,
        '#ffcf81',
        4,
      );
    }
    draw('M0 552L146 580L210 567L288 610L364 627L0 649Z', ink);
    draw('M197 462L493 540L493 564L197 471Z', '#ffeab045');
    draw('M146 579L159 479H196L208 579Z', cream, ink, 5);
    draw('M152 539L201 513L197 489L156 514Z M147 575L206 549L203 527L150 551Z', orange);
    draw('M147 478H207 M177 450V423', null, ink, 8);
    draw('M158 474V453H196V474Z', brass, ink, 4);
    draw('M146 453L177 432L208 453Z', orange, ink, 4);
    draw('M883 629H1040L1017 649H906Z M967 621V483 Q949 567 895 621Z', cream, ink, 5);
    draw('M978 621V528L1030 621Z M968 483V461L1013 472Z', orange, ink, 4);
    draw('M845 655Q912 641 961 653T1087 651', null, mint, 4);
  }

  function displayRow(y, first, count) {
    const pitch = Math.min(1040 / count, 398);
    const width = Math.min(pitch - 18, 340);
    const imageWidth = Math.min(width - 14, 252);
    for (let i = 0; i < count; i++) {
      ctx.save();
      ctx.translate(600 + (i - (count - 1) / 2) * pitch, y);
      const left = -width / 2;
      const frame = new Path2D();
      frame.moveTo(left, 282);
      frame.lineTo(left, width / 2);
      frame.arc(0, width / 2, width / 2, Math.PI, tau);
      frame.lineTo(-left, 282);
      frame.closePath();
      draw(frame, fade(0, 282, ['#244764', '#142e49', '#245163']), '#d0b079', 2);
      draw('M-6 14L0 9L6 14L0 19Z', brass);
      ctx.drawImage(
        icons[first + i],
        -imageWidth / 2,
        155 - imageWidth * 0.45,
        imageWidth,
        imageWidth * 0.9,
      );
      ctx.translate(0, 274);
      const plaque = new Path2D();
      plaque.roundRect(left - 2, 0, width + 4, 62, 8);
      draw(plaque, fade(0, 62, ['#ffe1a0', '#e4ae67']), ink, 3);
      text(relics[first + i].title, 0, 31, 33, ink, width - 34, 900, 1);
      ctx.restore();
    }
  }
  function stub() {
    const ticket = new Path2D();
    ticket.roundRect(79, 1475, 1042, 187, 17);
    draw(ticket, cream);
    for (const x of [79, 1121]) dot(x, 1568, 17, '#08192f');
    const entries = labels.length ? labels : [[station, ticketName]];
    const pitch = 1040 / entries.length;
    entries.forEach(([label, value], i) => {
      const x = 80 + (i + 0.5) * pitch;
      if (i) {
        ctx.setLineDash([4, 10]);
        draw('M' + (x - pitch / 2) + ' 1499v138', null, '#c3a677', 3);
        ctx.setLineDash([]);
      }
      text(label, x, 1528, 28, '#386272', 205, 700, 2);
      text(value, x, 1601, 52, ink, pitch - 48, 900, 1);
    });
    if (entries.length === 1) {
      star(222, 1568, 26, orange);
      star(978, 1568, 26, orange);
      draw('M265 1568H354 M846 1568H935', null, '#bb8059', 3);
    }
    window.posterImprint.draw(ctx, {
      y: 1713,
      family: face,
      color: cream,
      dark: true,
      maxWidth: 920,
    });
    star(86, 1714, 10, brass);
    star(1114, 1714, 10, brass);
  }
  night();
  coastline();
  if (relics.length < 3) {
    const zoom = relics.length === 1 ? 1.74 : 1.29;
    ctx.save();
    ctx.translate(600, 1073);
    ctx.scale(zoom, zoom);
    ctx.translate(-600, -168);
    displayRow(0, 0, relics.length);
    ctx.restore();
  } else {
    const first = Math.ceil(relics.length / 2);
    displayRow(721, 0, first);
    displayRow(1094, first, relics.length - first);
  }
  stub();
  for (const inset of [33, 46]) {
    const line = new Path2D();
    line.roundRect(inset, inset, 1200 - 2 * inset, 1800 - 2 * inset, 31);
    draw(line, null, brass, inset === 33 ? 4 : 1);
  }
  return canvas.toDataURL('image/png');
}
