import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import lockfile from 'proper-lockfile';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'dist');
const files = [
  'index.html',
  'ultima_history.html',
  'home-base.css',
  'UltimaPortal_Main.css',
  'ultima_history.css',
  'era-selector.css',
  'images',
  'middle',
  'end',
  'time-of-legends',
  'staticwebapp.config.json',
  'zone-viewer/index.html',
  'zone-viewer/app.js',
  'zone-viewer/style.css',
  'zone-viewer/datasets.json',
  'zone-viewer/data',
];

function findDivRange(content, className) {
  const opening = [...content.matchAll(/<div\b[^>]*>/gi)].find((tag) => {
    const classes = tag[0].match(/\bclass=["']([^"']*)["']/i)?.[1].split(/\s+/) ?? [];
    return classes.includes(className);
  });
  if (!opening) return null;

  const divTags = /<\/?div\b[^>]*>/gi;
  divTags.lastIndex = opening.index;
  let depth = 0;
  for (const tag of content.matchAll(divTags)) {
    depth += tag[0].startsWith('</') ? -1 : 1;
    if (depth === 0) return { start: opening.index, end: tag.index + tag[0].length };
  }
  return null;
}

function removeDivsByClass(content, className) {
  while (true) {
    const range = findDivRange(content, className);
    if (!range) return content;
    content = content.slice(0, range.start) + content.slice(range.end);
  }
}

function socialScreenshot(image, alt) {
  return `<div class="timeline-slot"><img class="social-screenshot" src="images/${image}" alt="${alt}" /></div>`;
}

function followBadge(profile, username) {
  return `<a class="follow-badge" href="${profile}" target="_blank" rel="noopener noreferrer" aria-label="Follow @${username}"><img src="images/x.svg" alt="" width="18" height="18" /><span>Follow @${username}</span></a>`;
}

function socialPanelHeader(title, profile, username) {
  return `<div class="header social-panel-header"><span>${title}</span>${followBadge(profile, username)}</div>`;
}

function restoreArchivePage(content, file) {
  const suffix = file.match(/-(de|fr|jp|ko|ru)\.html$/)?.[1];
  const languageSuffix = suffix ? `-${suffix}` : '';
  const isFaq = file === 'faq.html';
  const isAbout = file.startsWith('about');
  const homePage = `index${languageSuffix}.html`;
  const aboutPage = `about${languageSuffix}.html`;

  content = content.replace(
    /<div class="navigation">[\s\S]*?<\/div>/i,
    `<div class="navigation"><ul><li${isAbout || isFaq ? '' : ' class="active"'}>${isAbout || isFaq ? `<a href="${homePage}">Home</a>` : 'Home'}</li><li${isAbout ? ' class="active"' : ''}>${isAbout ? 'About' : `<a href="${aboutPage}">About</a>`}</li><li class="forums-menu"><details><summary>Forums</summary><ul><li><a href="https://web.archive.org/web/20140209184020/http://forums.ultimaforever.com/" target="_blank" rel="noopener noreferrer">Archive</a></li><li><a href="https://discord.com/channels/179598067379470336/1559298782099800115" target="_blank" rel="noopener noreferrer">Discord</a></li></ul></details></li><li${isFaq ? ' class="active" aria-current="page"' : ''}>${isFaq ? 'FAQ' : '<a href="faq.html">FAQ</a>'}</li></ul></div>`,
  );
  if (isFaq) {
    content = content.replace(/<\/head>/i, '<link rel="stylesheet" href="../era-selector.css">\n</head>');
    content = content.replace(/<body\b[^>]*>/i, (bodyTag) => `${bodyTag}\n${eraNavigation()}`);
    return content;
  }

  content = content.replace(/<!--[\s\S]*?-->/g, '');
  content = content.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '');
  content = content.replace(/<link\b[^>]*href=["']css\/(?:rcarousel|jquery\.tweet|lightbox)\.css["'][^>]*\/?\s*>/gi, '');
  content = removeDivsByClass(content, 'fblike');
  content = removeDivsByClass(content, 'followus');
  content = content.replace(/<div\b[^>]*id=["']fb-root["'][^>]*>\s*<\/div>/gi, '');
  content = content.replace(
    /href="https:\/\/www\.facebook\.com\/UltimaForever(?:\?fref=ts)?"/gi,
    'href="https://www.facebook.com/search/top?q=UltimaForever"',
  );
  content = content.replace(
    /(<div class="social">[\s\S]*?<ul>[\s\S]*?)(<\/ul>)/i,
    '$1<li class="discord-link"><a href="https://discord.com/channels/179598067379470336/1559298782099800115" target="_blank" rel="noopener noreferrer" aria-label="Join Ultima Forever on Discord"><img src="images/discord.svg" alt="" width="55" height="55" /></a></li><li class="x-link"><a href="https://x.com/CearDragon" target="_blank" rel="noopener noreferrer" aria-label="Follow CearDragon on X"><img src="images/x.svg" alt="" width="55" height="55" /></a></li>$2',
  );
  const englishLanguageMenu = findDivRange(content, 'lang_menu');
  if (englishLanguageMenu) {
    const menuContent = content.slice(englishLanguageMenu.start, englishLanguageMenu.end)
      .replace(/href="index--524f344955\.html"/i, 'href="index.html"');
    content = content.slice(0, englishLanguageMenu.start) + menuContent + content.slice(englishLanguageMenu.end);
  }
  content = content.replace(/href="index--524f344955\.html"/g, `href="${homePage}"`);
  content = content.replace(
    /href="https?:\/\/web\.archive\.org\/web\/[^"']*\/http:\/\/www\.ultimaforever\.com\/download"/gi,
    'href="https://thezogcabal.com/ultimaforever/downloads/UltimaForever.7z"',
  );
  content = content.replace(
    /href="http:\/\/www\.youtube\.com\/user\/eamobilegames"/gi,
    'href="https://www.youtube.com/playlist?list=PLEhw1ePxp4uM"',
  );
  content = content
    .replace(/src="[^"]*header_logo-ru\.png"/gi, 'src="images/header_logo.png"')
    .replace(/src="[^"]*button_learnmore_ru\.png"/gi, 'src="images/button_learnmore.png"')
    .replace(/src="[^"]*app_ru\.png"/gi, 'src="images/appbadges/app_en.png"');
  content = content.replace(
    /<iframe\b(?=[^>]*src=["'][^"']*jMfBczn7pH8)[^>]*><\/iframe>/i,
    '<iframe class="trailer-video" src="https://www.youtube-nocookie.com/embed/jMfBczn7pH8?rel=0" title="Ultima Forever: Quest for the Avatar trailer" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>',
  );
  content = content.replace(/<div class="header">Twitter<\/div>/i, socialPanelHeader('Twitter', 'https://twitter.com/UltimaForever', 'UltimaForever'));
  content = content.replace(
    /<div class="tweet"><\/div>/i,
    socialScreenshot('ultima-forever-twitter.png', 'Screenshot of the Ultima Forever Twitter profile and posts'),
  );
  if (!isAbout) {
    content = content.replace(
      /(<div class="socialicons">[\s\S]*?)(<\/div>)/i,
      '$1<a class="discord-link" href="https://discord.com/channels/179598067379470336/1559298782099800115" target="_blank" rel="noopener noreferrer" aria-label="Join Ultima Forever on Discord"><img src="images/discord.svg" alt="" width="55" height="55" /></a><a class="x-link" href="https://x.com/CearDragon" target="_blank" rel="noopener noreferrer" aria-label="Follow CearDragon on X"><img src="images/x.svg" alt="" width="55" height="55" /></a>$2',
    );
    const facebookPanel = findDivRange(content, 'contentsocialend');
    if (facebookPanel) {
      content = content.slice(0, facebookPanel.start)
        + '<div class="contentsocialend">\n'
        + socialPanelHeader('X', 'https://x.com/CearDragon', 'CearDragon') + '\n'
        + socialScreenshot('ceardragon-x.png', 'Screenshot of CearDragon X posts') + '\n'
        + '</div>'
        + content.slice(facebookPanel.end);
    }
  }
  content = content
    .replace(
      /<div class="sliderprev">\s*<a href="#" id="ui-carousel-prev">\s*<img src="images\/slider-arrow-left\.png" alt=""\s+border="0"\s*\/><\/a>\s*<\/div>/i,
      '<button class="slider-control slider-control--previous" type="button" aria-label="Previous screenshots"><img src="images/slider-arrow-left.png" alt="" /></button>',
    )
    .replace(
      /<div class="slidernext">\s*<a href="#" id="ui-carousel-next">\s*<img src="images\/slider-arrow-right\.png" alt=""\s+border="0"\s*\/><\/a>\s*<\/div>/i,
      '<button class="slider-control slider-control--next" type="button" aria-label="Next screenshots"><img src="images/slider-arrow-right.png" alt="" /></button>',
    );
  if (!isAbout && languageSuffix) content = content.replace(/href="about\.html"/g, `href="${aboutPage}"`);
  const languageMenu = findDivRange(content, 'lang_menu');
  if (languageMenu) {
    const disclosure = content.slice(languageMenu.start, languageMenu.end)
      .replace('<div class="lang_menu">', '<details class="lang_menu">')
      .replace(/<a class="language">([^<]+)<\/a>/i, '<summary>$1</summary>')
      .replace(/<\/div>$/i, '</details>');
    content = content.slice(0, languageMenu.start) + disclosure + content.slice(languageMenu.end);
  }
  content = content.replace(/<html\b[^>]*>/i, `<html lang="${suffix === 'jp' ? 'ja' : suffix ?? 'en'}">`);
  if (!/name=["']viewport["']/i.test(content)) {
    content = content.replace(/<meta[^>]+charset[^>]*>/i, '$&\n<meta name="viewport" content="width=device-width, initial-scale=1">');
  }
  content = content.replace(/<\/head>/i, '<link rel="stylesheet" href="../era-selector.css">\n</head>');
  content = content.replace(/<body\b[^>]*>/i, (bodyTag) => `${bodyTag}\n${eraNavigation()}`);
  if (!isAbout) content = content.replace(/<\/body>/i, '<script type="module" src="gallery.js" defer></script>\n</body>');
  return content;
}

function eraNavigation() {
  return '<nav class="era-selector" aria-label="Choose a time period"><span class="era-selector__prompt">When are we?</span><ol><li><a href="../index.html">the beginning</a></li><li><span aria-current="page">the middle</span></li><li><a href="../end/index.html">the end</a></li><li><a href="../time-of-legends/index.html">The Time of Legends.</a></li></ol></nav>';
}

function prepareZoneViewer(content) {
  const brand = findDivRange(content, 'brand');
  if (!brand || !content.includes('<link rel="stylesheet" href="style.css">')) {
    throw new Error('Zone viewer masthead or stylesheet link is missing');
  }

  content = content.slice(0, brand.start)
    + '<a class="brand" href="../time-of-legends/index.html"><img class="brand-logo" src="../middle/images/header_logo.png" alt="Ultima Forever"></a>'
    + content.slice(brand.end);

  return content
    .replace(
      '<link rel="stylesheet" href="style.css">',
      '<link rel="stylesheet" href="../middle/css/stylesheet.css"><link rel="stylesheet" href="style.css">',
    )
    .replace(
      '<label class="version-picker"',
      '<a class="site-return" href="../time-of-legends/index.html">The Time of Legends</a><label class="version-picker"',
    )
    .replace(
      '</head>',
      '<style>body{background-image:url("../middle/images/content_bg.jpg")}header{background-image:url("../middle/images/header_bg.jpg");background-position:center top;background-repeat:repeat-x}</style></head>',
    );
}

const releaseBuildLock = await lockfile.lock(root, {
  lockfilePath: join(root, '.build.lock'),
  realpath: false,
  stale: 30_000,
  update: 10_000,
  retries: { retries: 120, minTimeout: 250, maxTimeout: 1000, factor: 1.2 },
});

try {
  await rm(output, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  await mkdir(output, { recursive: true });
  for (const file of files) {
    if (file === 'zone-viewer/index.html') continue;
    await cp(join(root, file), join(output, file), { recursive: true });
  }
  const viewerIndex = join(output, 'zone-viewer', 'index.html');
  await writeFile(viewerIndex, prepareZoneViewer(await readFile(join(root, 'zone-viewer', 'index.html'), 'utf8')));
  await cp(join(root, 'images', 'discord.svg'), join(output, 'middle', 'images', 'discord.svg'));
  await cp(join(root, 'images', 'x.svg'), join(output, 'middle', 'images', 'x.svg'));
  for (const file of await readdir(join(output, 'middle'))) {
    if (!file.endsWith('.html')) continue;
    const page = join(output, 'middle', file);
    await writeFile(page, restoreArchivePage(await readFile(page, 'utf8'), file));
  }
  console.log('Static site built in dist/');
} finally {
  await releaseBuildLock();
}