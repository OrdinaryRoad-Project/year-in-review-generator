import { classifyWorkStyle } from './engine.mjs';
import { readFileSync } from 'node:fs';
const read = (path) => readFileSync(path, 'utf8').replace(/^\uFEFF/, '');
const uri = (mime, buf) => 'data:' + mime + ';base64,' + buf.toString('base64');
export function assets(font = readFileSync('assets/font.woff2')) {
  const bundle = [
    'src/locale.js',
    'node_modules/gsap/dist/gsap.min.js',
    'node_modules/gsap/dist/ScrollTrigger.min.js',
    'src/coast.js',
    'src/poster.js',
  ];
  const media = {
    FAVICON: uri('image/svg+xml', readFileSync('src/favicon.svg')),
    FONT: uri('font/woff2', font),
    GRAIN: uri('image/png', readFileSync('assets/grain.png')),
    MUSIC: uri('audio/mpeg', readFileSync('assets/replay.mp3')),
    LIBS: bundle
      .map(
        (file) => '<script>' + read(file).replace(/\/\/# sourceMappingURL=.*/g, '') + '\n</script>',
      )
      .join('\n'),
  };
  for (const art of ['rider', 'train', 'desk', 'night'])
    media[art.toUpperCase()] = uri('image/webp', readFileSync('assets/' + art + '.webp'));
  return media;
}
export function template() {
  return {
    html: read('src/template.html')
      .replace('@@PRESSROOM@@', () => read('src/components/pressroom.html'))
      .replace(
        '@@CREW@@',
        () => read('src/components/crew.html') + read('src/components/world.html'),
      )
      .replace('@@GALLERY@@', () => read('src/gallery.html'))
      .replace(
        '@@EXTRA@@',
        () =>
          read('src/channels.html') +
          read('src/calendar.html') +
          read('src/lengths.html') +
          read('src/tokens.html'),
      ),
    license: [
      'Original code and documentation only. Media and user content are excluded.',
      read('LICENSE'),
      '默认插画、纹理与配乐仅可随生成器和年报非商用使用、分享，不可单独分发。',
      'Animation runtime: GSAP and ScrollTrigger, https://gsap.com/community/standard-license/',
      'Poster and keepsake card: OrdinaryRoad.fun · https://ordinaryroad.fun/',
      'Embedded font: Noto Sans SC (SIL OFL 1.1)',
      read('assets/OFL.txt'),
    ].join('\n\n'),
    parts: {
      SCOPE: read('src/scope.html'),
      CSS: [
        'style',
        'insights',
        'calendar',
        'tokens',
        'letter',
        'insets',
        'components/highlights',
        'components/crew',
        'components/world',
        'layouts',
        'components/daypart',
        'months',
        'almanac',
        'finale',
        'components/pressroom',
        'relics',
        'gallery',
        'cabinet-swipe',
        'story-paths',
        'playlist-drag',
        'dial-turn',
        'report-locale',
        'keys',
      ]
        .map((name) => read('src/' + name + '.css'))
        .join('\n'),
      JS:
        classifyWorkStyle.toString() +
        '\n' +
        [
          'report-locale',
          'dialog-motion',
          'scope',
          'components/playlist',
          'components/daypart',
          'interactions',
          'insets',
          'components/select',
          'components/highlights',
          'insights',
          'components/crew-model',
          'components/crew-art',
          'components/ranking',
          'components/community',
          'components/crew',
          'components/world',
          'calendar',
          'tokens',
          'voyage',
          'airwaves',
          'keepsakes',
          'objects',
          'letter',
          'print-motion',
          'choreography',
          'travel-profile',
          'work-style',
          'dial-turn',
          'mbti',
          'relics',
          'astrolabe',
          'gallery-print',
          'cabinet-swipe',
          'gallery',
          'story-paths',
          'playlist-drag',
          'components/pressroom',
          'motion',
        ]
          .map((name) => read('src/' + name + '.js').replace(/^export function /gm, 'function '))
          .join('\n;\n'),
    },
  };
}
