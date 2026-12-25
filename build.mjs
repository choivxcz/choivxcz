/**
 * Draws every image in assets/ and writes README.md, using the portfolio's own data.
 * Run from this folder after the portfolio changes:
 *   node build.mjs ../GithubProfile_Web
 */
import { createRequire } from 'node:module';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const site = resolve(process.argv[2] ?? join(here, '../GithubProfile_Web'));
const require = createRequire(join(site, 'package.json'));
const sharp = require('sharp');
const { createServer } = await import(pathToFileURL(join(site, 'node_modules/vite/dist/node/index.js')).href);

const vite = await createServer({
  root: site,
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  resolve: { alias: { '@': join(site, 'src') } },
});
const load = (name) => vite.ssrLoadModule(`/src/data/${name}.ts`);
const { profile } = await load('profile');
const { featuredProjects } = await load('projects');
const { record, recordHighlight } = await load('record');
const { skillTiers } = await load('skills');
const { toolIcons } = await load('tool-icons');
await vite.close();

const HOME = 'https://choivxcz.github.io/';
const PORTFOLIO = `${HOME}portfolio/`;
const GAME = `${HOME}Portfolio-Web-Game/`;
const visible = record.filter((entry) => entry.visible);
const certificates = visible.flatMap((entry) => entry.badges ?? []);
const honor = visible.find((entry) => /champion/i.test(entry.title));

const themes = {
  light: { bg: '#ffffff', alt: '#f5f5f7', text: '#1d1d1f', sub: '#6e6e73', line: 'rgb(29 29 31 / .14)', strong: 'rgb(29 29 31 / .32)', accent: '#0071e3', dot: '#1d1d1f', dotOpacity: 0.3 },
  dark: { bg: '#1d1d1f', alt: '#1d1d1f', text: '#f5f5f7', sub: '#a1a1a6', line: 'rgb(245 245 247 / .18)', strong: 'rgb(245 245 247 / .36)', accent: '#2997ff', dot: '#f5f5f7', dotOpacity: 0.28 },
};

const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jpeg = async (file, width, height) =>
  `data:image/jpeg;base64,${(await sharp(join(site, file)).resize(width, height, { fit: 'cover', position: 'top' }).jpeg({ quality: 82, mozjpeg: true }).toBuffer()).toString('base64')}`;
const stroke = (d, size) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const STAR = 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z';
const RIGHT = 'M4 12h16M13 5l7 7-7 7';
const UP_RIGHT = 'M7 17L17 7M8 7h9v9';
const toolIcon = (name) =>
  toolIcons[name] ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="${toolIcons[name]}"/></svg>` : '';

const css = (t) => `
  * { box-sizing: border-box; margin: 0; }
  .root { color: ${t.text}; font: 400 15px/22px 'SF Pro Text', -apple-system, BlinkMacSystemFont, 'Segoe UI Variable Text', 'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif; letter-spacing: -.01em; }
  .mono { font-family: ui-monospace, 'SF Mono', SFMono-Regular, 'Cascadia Mono', 'Segoe UI Mono', Menlo, Consolas, monospace; font-size: 12px; line-height: 20px; color: ${t.sub}; letter-spacing: 0; }
  .caps { text-transform: uppercase; letter-spacing: .08em; }
  .sub { color: ${t.sub}; }
  .b { font-weight: 600; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .pill { display: inline-flex; align-items: center; gap: 8px; padding: 4px 12px; border: 1px solid ${t.line}; border-radius: 980px; background: ${t.bg}; font-size: 12px; line-height: 20px; white-space: nowrap; }
  .pill.strong { border-color: ${t.strong}; font-weight: 600; }
  .head { display: flex; justify-content: space-between; align-items: center; padding: 20px 0 16px; border-top: 1px solid ${t.line}; }
  svg { flex: none; }
  .pulse { animation: pulse 2.4s cubic-bezier(.4,0,.6,1) infinite; transform-box: fill-box; transform-origin: center; }
  @keyframes pulse { 0% { transform: scale(1); opacity: .6 } 70%, 100% { transform: scale(2.6); opacity: 0 } }
  @media (prefers-reduced-motion: reduce) { .pulse { animation: none; } }`;
const html = (x, y, w, h, body) =>
  `<foreignObject x="${x}" y="${y}" width="${w}" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml" class="root">${body}</div></foreignObject>`;
const svg = (t, w, h, label, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}"><style>${css(t)}</style>${body}</svg>\n`;
/** The portfolio's dot grid, fading out from (cx, cy). */
const dots = (t, w, h, cx, cy, r) => `
  <defs>
    <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="9" cy="9" r="1" fill="${t.dot}"/></pattern>
    <radialGradient id="fade" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <mask id="mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="url(#fade)"/></mask>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#dots)" mask="url(#mask)" opacity="${t.dotOpacity}"/>`;
const head = (n, title, link) =>
  `<div class="head"><span class="mono caps">0${n} · ${title}</span><span class="pill strong">${link} ${stroke(RIGHT, 11)}</span></div>`;

const portrait = await jpeg('src/assets/profile/karl-cuerdo.jpg', 440, 550);

function hero(t, phone) {
  const [w, h] = phone ? [390, 650] : [846, 372];
  const [pw, ph] = phone ? [168, 210] : [216, 270];
  const [px, py] = phone ? [8, 16] : [16, 28];
  const cx = px + pw / 2;
  const badge = py + ph - 14;
  const practiced = skillTiers.find((tier) => tier.id === 'practiced').items.slice(0, 10);
  const text = `
    <p class="mono caps">${esc(profile.study)}${phone ? '<br/>' : ' · '}${esc(profile.location)}</p>
    <p class="b" style="font-size:${phone ? 34 : 42}px;line-height:${phone ? 40 : 48}px;letter-spacing:-.03em;padding:6px 0 8px">${esc(profile.name)}</p>
    <p class="b" style="font-size:17px;line-height:23px">${esc(profile.hero.lead)}</p>
    <p class="sub" style="padding:8px 0 14px">${esc(profile.hero.intro)}</p>
    <div class="row" style="padding-bottom:14px"><span class="pill strong"><span style="color:${t.accent};display:inline-flex">${stroke(STAR, 12)}</span>${esc(honor.title)}</span></div>
    <div class="row">${practiced.map(({ name }) => `<span class="pill">${toolIcon(name)}${esc(name)}</span>`).join('')}</div>`;
  return svg(t, w, h, `${profile.name}. ${profile.hero.lead}`, `
    ${phone ? dots(t, w, h, 300, 110, 210) : dots(t, w, h, 846, 20, 250)}
    <defs>
      <radialGradient id="glow"><stop offset="0" stop-color="#2997ff" stop-opacity=".38"/><stop offset="1" stop-color="#2997ff" stop-opacity="0"/></radialGradient>
      <clipPath id="capsule"><rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="${pw / 2}"/></clipPath>
    </defs>
    <ellipse cx="${cx}" cy="${py + ph * 0.62}" rx="${pw * 0.64}" ry="${ph * 0.56}" fill="url(#glow)"/>
    <image href="${portrait}" x="${px}" y="${py}" width="${pw}" height="${ph}" preserveAspectRatio="xMidYMid slice" clip-path="url(#capsule)"/>
    <rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="${pw / 2}" fill="none" stroke="${t.line}"/>
    <rect x="${cx - 84}" y="${badge}" width="168" height="32" rx="16" fill="${t.bg}" stroke="${t.line}"/>
    <circle class="pulse" cx="${cx - 66}" cy="${badge + 16}" r="4" fill="#2997ff"/><circle cx="${cx - 66}" cy="${badge + 16}" r="4" fill="#2997ff"/>
    ${html(cx - 54, badge + 6, 132, 22, `<p class="b" style="font-size:12px;line-height:20px;white-space:nowrap">${esc(profile.availability)}</p>`)}
    ${phone ? html(8, 262, 374, h - 262, text) : html(272, 16, 566, h - 16, text)}`);
}

function button(t, label, icon, primary) {
  const w = label.length * 8 + (icon ? 62 : 44);
  return svg(t, w, 44, label, `
    <rect x="1" y="1" width="${w - 2}" height="42" rx="21" fill="${primary ? '#0071e3' : 'none'}" stroke="${primary ? '#0071e3' : t.accent}"/>
    ${html(0, 11, w, 24, `<p style="display:flex;justify-content:center;align-items:center;gap:8px;white-space:nowrap;color:${primary ? '#fff' : t.accent}">${label}${icon ? stroke(icon, 12) : ''}</p>`)}`);
}

function stats(t, phone) {
  const items = [
    [featuredProjects.length, 'Featured projects'],
    [certificates.length, 'Certifications'],
    [recordHighlight.value, 'Senior high GWA'],
    ['1st', 'Software Expo 2026'],
  ];
  const cols = phone ? 2 : 4;
  const [w, h] = phone ? [390, 178] : [846, 90];
  const cw = (w - 2) / cols;
  const cells = items.map(([value, label], i) => {
    const x = 1 + (i % cols) * cw;
    const y = 1 + Math.floor(i / cols) * 88;
    return `<rect x="${x}" y="${y}" width="${cw}" height="88" fill="${t.bg}" stroke="${t.line}"/>
      ${html(x + 18, y + 14, cw - 22, 66, `<p class="b" style="font-size:28px;line-height:34px">${value}</p><p class="mono caps" style="letter-spacing:.03em;white-space:nowrap">${label}</p>`)}`;
  });
  return svg(t, w, h, items.map(([value, label]) => `${label}: ${value}`).join(', '), cells.join(''));
}

const section = (n, title, link) => (t, phone) => svg(t, phone ? 390 : 846, 72, title, html(0, 0, phone ? 390 : 846, 72, head(n, title, link)));

const card = (project, i, poster) => (t) => svg(t, 410, 418, `${project.title}: ${project.kicker}`, `
  <rect x=".5" y=".5" width="409" height="413" fill="${t.bg}" stroke="${t.line}"/>
  <image href="${poster}" x="1" y="1" width="408" height="229.5" preserveAspectRatio="xMidYMid slice"/>
  ${html(21, 244, 368, 168, `
    <p class="mono">0${i + 1} · ${esc(project.kicker)}</p>
    <p class="b" style="font-size:19px;line-height:26px;padding:2px 0">${esc(project.title)}</p>
    <p class="sub" style="font-size:14px;line-height:20px;height:60px;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3">${esc(project.summary)}</p>
    <p class="row sub" style="font-size:12px;line-height:20px;gap:14px;padding-top:12px">${project.award ? `<span class="b" style="display:inline-flex;align-items:center;gap:6px;color:${t.accent}">${stroke(STAR, 12)}${esc(project.award.split(',')[0])}</span>` : ''}${project.stack.slice(0, 3).map((name) => `<span style="display:inline-flex;align-items:center;gap:6px">${toolIcon(name)}${esc(name)}</span>`).join('')}</p>`)}`);

const journeyRows = visible.slice(0, 6);
function journey(t, phone) {
  const rowH = phone ? 62 : 46;
  const w = phone ? 390 : 846;
  const h = 68 + journeyRows.length * rowH + 12;
  const rows = journeyRows.map((entry) => {
    const detail = esc((entry.badges?.[0].issuer ?? entry.detail ?? '').split(/, |\. /)[0].replace(/\.$/, ''));
    const line = `height:${rowH}px;border-top:1px solid ${t.line};white-space:nowrap;overflow:hidden;`;
    return phone
      ? `<div style="${line}padding:9px 8px"><p class="b">${esc(entry.title)}</p><p class="mono">${esc(entry.period)}</p></div>`
      : `<div style="${line}display:flex;align-items:center;padding:0 8px"><span class="mono" style="width:190px;flex:none">${esc(entry.period)}</span><span class="b" style="flex:1">${esc(entry.title)}</span><span class="sub" style="font-size:12px">${detail}</span></div>`;
  });
  return svg(t, w, h, `Journey: ${journeyRows.map((entry) => `${entry.title}, ${entry.period}`).join('; ')}`,
    html(0, 0, w, h, head(2, 'Journey', `Full history (${visible.length})`) + rows.join('')));
}

const allSkills = skillTiers.filter((tier) => tier.id !== 'learning').flatMap((tier) => tier.items);
const stackShown = allSkills.filter(({ name }) => toolIcons[name]).slice(0, 18);
function stack(t, phone) {
  const [w, h] = phone ? [390, 330] : [846, 186];
  return svg(t, w, h, `Stack: ${stackShown.map(({ name }) => name).join(', ')}`,
    html(0, 0, w, h, head(3, 'Stack', 'All skills') + `<div class="row">${stackShown.map(({ name }) => `<span class="pill">${toolIcon(name)}${esc(name)}</span>`).join('')}</div>`));
}

function contact(t, phone) {
  const [w, h] = phone ? [390, 232] : [846, 156];
  const copy = `<p class="b" style="font-size:${phone ? 24 : 28}px;line-height:34px;letter-spacing:-.02em">Let’s build something useful.</p>
    <p class="sub" style="padding-top:8px">${esc(profile.availability)}. Internships, freelance projects, or a question about my work: send a message.</p>`;
  const bx = phone ? 24 : w - 172;
  const by = phone ? 168 : 56;
  return svg(t, w, h, 'Let’s build something useful. Get in touch.', `
    <rect width="${w}" height="${h}" fill="${t.alt}"/>
    ${dots(t, w, h, w, h, w * 0.6)}
    ${phone ? html(24, 24, 342, 140, copy) : html(40, 36, 560, 110, copy)}
    <rect x="${bx}" y="${by}" width="132" height="44" rx="22" fill="#0071e3"/>
    ${html(bx, by + 11, 132, 24, '<p style="text-align:center;color:#fff">Get in touch</p>')}`);
}

const out = join(here, 'assets');
mkdirSync(out, { recursive: true });
readdirSync(out).filter((file) => file.endsWith('.svg')).forEach((file) => rmSync(join(out, file)));
const save = (name, draw, phones) => {
  for (const theme of ['light', 'dark']) {
    writeFileSync(join(out, `${name}-${theme}.svg`), draw(themes[theme], false));
    if (phones) writeFileSync(join(out, `${name}-phone-${theme}.svg`), draw(themes[theme], true));
  }
};
/** One linked image that follows GitHub's theme and, for full-width pieces, the screen size. */
const picture = (name, draw, { alt, href, phones = true, width = '100%' }) => {
  save(name, draw, phones);
  const source = (file, media) => `<source media="${media}" srcset="assets/${file}.svg">`;
  const sources = [
    phones && source(`${name}-phone-dark`, '(max-width: 600px) and (prefers-color-scheme: dark)'),
    phones && source(`${name}-phone-light`, '(max-width: 600px)'),
    source(`${name}-dark`, '(prefers-color-scheme: dark)'),
  ].filter(Boolean).join('');
  const image = `<picture>${sources}<img src="assets/${name}-light.svg" width="${width}" alt="${esc(alt)}"></picture>`;
  return href ? `<a href="${href}">${image}</a>` : image;
};
const buttonLink = (name, label, href, icon, primary) => {
  const width = label.length * 8 + (icon ? 62 : 44);
  return picture(name, (t) => button(t, label, icon, primary), { alt: label, href, phones: false, width });
};

const cards = await Promise.all(
  featuredProjects.slice(0, 6).map(async (project, i) =>
    picture(`project-${project.slug}`, card(project, i, await jpeg(join('public', project.promo.poster), 816, 459)), {
      alt: `${project.title}: ${project.kicker}`,
      href: `${HOME}work/${project.slug}/`,
      phones: false,
      width: 410,
    }),
  ),
);

writeFileSync(join(here, 'README.md'), `<!-- Generated by build.mjs from the portfolio's data. Edit that, not this file. -->

${picture('hero', hero, { alt: `${profile.name}. ${profile.study}, ${profile.location}. ${profile.hero.lead} ${profile.hero.intro}`, href: HOME })}

<p>
${buttonLink('button-work', 'See my work', `${PORTFOLIO}#work`, '', true)}
${buttonLink('button-contact', 'Get in touch', `${PORTFOLIO}#contact`, '', false)}
${buttonLink('button-game', 'Play my 3D portfolio', GAME, UP_RIGHT, false)}
</p>

${picture('stats', stats, { alt: `${featuredProjects.length} featured projects, ${certificates.length} certifications, senior high GWA of ${recordHighlight.value}, first place in the 2026 Software Exposition`, href: `${PORTFOLIO}#achievements` })}

${picture('projects', section(1, 'Projects', `All ${featuredProjects.length}`), { alt: `Projects: see all ${featuredProjects.length}`, href: `${PORTFOLIO}#work` })}

<p>
${cards.join('\n')}
</p>

${picture('journey', journey, { alt: `Journey. ${journeyRows.map((entry) => `${entry.period}: ${entry.title}`).join('. ')}`, href: `${PORTFOLIO}#achievements` })}

${picture('stack', stack, { alt: `Stack: ${stackShown.map(({ name }) => name).join(', ')}`, href: `${PORTFOLIO}#skills` })}

${picture('contact', contact, { alt: `Let’s build something useful. ${profile.availability}. Get in touch`, href: `${PORTFOLIO}#contact` })}
`);
console.log(`Wrote README.md and ${readdirSync(out).length} images.`);
