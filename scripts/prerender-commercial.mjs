import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { homeIntro, trialCopy } from '../src/content/commercial-copy.mjs';
import { getPublicMetadata, SITE_NAME, SOCIAL_IMAGE } from '../src/seo/routes.mjs';
import { articlePath, getArticle } from '../src/content/articles/index.mjs';
import { commercialGuides } from '../src/content/articles/graph.mjs';
import { clubMapUrl, clubPages, clubPath } from '../src/content/club-pages.mjs';
import { clubContacts, clubServiceLinks, eligibleClubs, services, whatsappUrl } from '../src/sections/clubs/whatsapp-routing.ts';
import { commercialSchema } from '../src/seo/commercial-schema.ts';

const link = (href, text) => h('a', { href }, text);
const section = (title, description, ...children) => h('section', null, h('h2', null, title),
  description && h('p', null, description), ...children);
const intro = (title, description, ...children) => h('main', null, h('h1', null, title),
  description && h('p', null, description), ...children);
const join = (...values) => values.filter(Boolean).join(' ');
const membership = (label = 'Tanya Membership ke Klub') => link('/clubs?service=membership#club-inquiry', label);
const trainer = (label = 'Tanya Personal Training') => link('/clubs?service=personalTraining#club-inquiry', label);
const pilates = () => link('/clubs?service=pilates#club-inquiry', 'Tanya Reformer Pilates');
const timetable = () => link('/timetable', 'Lihat Jadwal Kelas');

function locationLinks(service) {
  const eligible = service && new Set(eligibleClubs(service).map(contact => contact.key));
  return section('Lokasi klub RED FITNESS', null, h('ul', null, clubPages
    .filter(club => !eligible || eligible.has(club.contactKey))
    .map(club => h('li', { key: club.id }, link(clubPath(club) + (service ? `?service=${service}#club-inquiry` : ''), club.name)))));
}

function clubDirectory() {
  return section('Alamat Klub', null, clubPages.map(club => h('article', { key: club.id },
    h('h3', null, link(clubPath(club), club.name)),
    h('p', null, club.address),
    link(clubMapUrl(club), `Cari alamat ${club.name} di Google Maps`))));
}

function clubContent(club) {
  const contact = clubContacts.find(item => item.key === club.contactKey);
  const inquiry = (contact?.services ?? []).flatMap(service => {
    const url = whatsappUrl(contact, service);
    return url ? [h('li', { key: service }, link(url, `Tanya ${services[service]} via WhatsApp`))] : [];
  });
  const serviceLinks = clubServiceLinks(club.contactKey);
  return intro(club.name, club.city,
    h('img', { src: club.image_url, alt: club.name, width: 640 }),
    section('Alamat dan petunjuk arah', club.address, link(clubMapUrl(club), 'Buka Google Maps')),
    section('Tanya layanan klub', null, h('ul', null, inquiry)),
    serviceLinks.length > 0 && section('Informasi layanan', null, h('ul', null,
      serviceLinks.map(({ href, label }) => h('li', { key: href }, link(href, label))))),
    link('/clubs', 'Lihat semua klub'));
}

export function commercialPages(get) {
  const member = get('membership', 'hero');
  const steps = get('membership', 'what');
  const access = get('membership', 'vision');
  const crossSell = get('membership', 'team');
  const pt = get('contact', 'hero');
  const assessment = get('contact', 'comparation');
  const faq = get('contact', 'form');
  const clubs = get('clubs', 'hero');
  const classes = get('classes', 'hero');
  const signature = get('classes', 'signature');
  const schedule = get('classes', 'time');
  const reformer = get('pilates-performer', 'hero');
  const pilatesBenefits = get('pilates-performer', 'benefits');
  const sessions = get('pilates-performer', 'programs');
  const seitai = get('red-seitai', 'hero');
  const about = get('red-seitai', 'about');
  const session = get('red-seitai', 'treatments');

  const highlights = get('highlights', 'hero');
  const highlightsList = get('highlights', 'list');
  const career = get('career', 'hero');
  const culture = get('career', 'culture');

  return new Map([
    ['/', intro(homeIntro.title, homeIntro.description,
      link('/membership', 'Lihat Membership'), ' ', link('/clubs', 'Cari Klub'),
      section('Pilihan latihan di RED FITNESS', null,
        h('ul', null, ...[['/personal-training', 'Personal Training'], ['/classes', 'Kelas Grup'],
          ['/pilates-performer', 'Pilates Performer'], ['/red-seitai', 'RED Seitai']].map(([url, label]) => h('li', null, link(url, label))))),
      section(trialCopy.title, trialCopy.intro), locationLinks(),
      h('nav', { 'aria-label': 'Jelajahi RED FITNESS' }, h('ul', null,
        h('li', null, link('/articles', 'Panduan Latihan')),
        h('li', null, link('/highlight', 'Kegiatan')),
        h('li', null, link('/career', 'Karier')))))],
    ['/membership', intro(join(member.title_line1, member.title_line2, member.title_line3), member.description,
      membership(member.button),
      section(join(steps.steps_title, steps.steps_title_highlight), null,
        h('ol', null, ...[1, 2, 3].map(n => h('li', null, steps[`step${n}_desc`])))),
      section(join(access.title, access.title_highlight), access.description, timetable()),
      section(join(crossSell.goals_title, crossSell.goals_title_highlight), crossSell.goals_description,
        link('/personal-training', crossSell.goals_button)), locationLinks('membership'))],
    ['/personal-training', intro(join(pt.title, pt.title_highlight), pt.description, trainer(pt.button),
      section(join(assessment.process_title, assessment.process_title_highlight), assessment.process_description,
        h('ol', null, ...[1, 2, 3].map(n => h('li', null, assessment[`step${n}_desc`])))),
      section(join(faq.faq_title, faq.faq_title_highlight), null,
        h('dl', null, ...[1, 2, 3].flatMap(n => [h('dt', null, faq[`faq${n}_q`]), h('dd', null, faq[`faq${n}_a`])]))), locationLinks('personalTraining'))],
    ['/clubs', intro(join(clubs.title, clubs.title_highlight), clubs.description, membership(), ' ', trainer(), clubDirectory())],
    ['/classes', intro(join(classes.title, classes.title_highlight), classes.description,
      section(join(signature.title, signature.title_highlight), signature.description),
      section(join(schedule.schedule_title, schedule.schedule_title_highlight), schedule.schedule_description, timetable()))],
    ['/timetable', intro('Jadwal Kelas RED FITNESS', 'Pilih klub dan hari untuk melihat kelas yang dijadwalkan.',
      link('/classes', 'Kenali Kelas Grup'), ' ', link('/clubs', 'Lihat Lokasi Klub'))],
    ['/pilates-performer', intro(join(reformer.title, reformer.title_highlight), reformer.description,
      section(join(pilatesBenefits.title, pilatesBenefits.title_highlight), pilatesBenefits.description),
      section(join(sessions.title, sessions.title_highlight), sessions.subtitle, pilates()), locationLinks('pilates'))],
    ['/red-seitai', intro(join(seitai.title, seitai.title_highlight), seitai.description,
      section(join(about.title, about.title_highlight), about.paragraph1),
      section(join(session.title, session.title_highlight), session.description,
        h('p', null, 'Informasi ketersediaan dan pemesanan RED Seitai belum tersedia di direktori klub.'),
        link('/clubs', 'Lihat Direktori Klub')))],
    ['/highlight', intro(join(highlights.title, highlights.title_highlight), highlights.description,
      section(join(highlightsList.title, highlightsList.title_highlight), null,
        h('ul', null, ...[1, 2, 3].map(n => h('li', null, highlightsList[`item${n}_title`])))))],
    ['/career', intro(career.title, career.description,
      section(join(culture.success_title_l1, culture.success_title_l2), culture.success_description))],
    ...clubPages.map(club => [clubPath(club), clubContent(club)]),
  ]);
}

export function renderCommercialHtml(shell, path, content) {
  const metadata = getPublicMetadata(path);
  const root = '<div id="root"></div>';
  const headPattern = /<title>[^<]*<\/title>\s*<meta[^>]+name="description"[^>]*>/;
  if (!metadata || !shell.includes(root) || !headPattern.test(shell)) {
    throw new Error(`Cannot prerender commercial route ${path}`);
  }
  const { title, description, canonical, language, club } = metadata;
  const image = club?.image_url ?? SOCIAL_IMAGE;
  const named = (name, value) => h('meta', { name, content: value, 'data-rh': 'true' });
  const og = (property, value) => h('meta', { property: `og:${property}`, content: value, 'data-rh': 'true' });
  const head = renderToStaticMarkup(h('head', null, h('title', null, title),
    named('description', description), h('link', { rel: 'canonical', href: canonical, 'data-rh': 'true' }),
    og('type', 'website'), og('site_name', SITE_NAME), og('title', title), og('description', description),
    og('url', canonical), og('image', image),
    !club && og('image:type', 'image/png'), !club && og('image:width', '512'), !club && og('image:height', '512'),
    og('image:alt', club?.name ?? 'RED FITNESS logo'),
    named('twitter:card', club ? 'summary_large_image' : 'summary'), named('twitter:title', title), named('twitter:description', description),
    named('twitter:image', image), named('twitter:image:alt', club?.name ?? 'RED FITNESS logo')))
    .replace(/^<head>|<\/head>$/g, '');
  const schemaData = commercialSchema(metadata);
  const schema = schemaData ? `<script type="application/ld+json" data-rh="true">${JSON.stringify(schemaData).replace(/</g, '\\u003c')}</script>` : '';
  const guide = getArticle(commercialGuides[path]);
  const fallback = h('div', { className: 'commercial-static' }, content,
    guide && h('p', null, link(articlePath(guide), guide.title)));
  const fallbackStyle = `<style>
    html{background:#080808}
    .commercial-static{box-sizing:border-box;max-width:68rem;margin:auto;padding:clamp(3rem,8vw,7rem) 1.5rem 3rem;color:#fff;font:1rem/1.6 Poppins,system-ui,sans-serif}
    .commercial-static h1{max-width:18ch;margin:0 0 1rem;font-size:clamp(2.25rem,6vw,4.5rem);line-height:1.08}
    .commercial-static p{max-width:65ch}
    .commercial-static img{display:block;max-width:100%;height:auto}
    .commercial-static section{margin-top:2rem}
    .commercial-static a{color:#ff9497;text-underline-offset:.2em}
  </style>`;
  return shell.replace('<html lang="en">', `<html lang="${language}">`)
    .replace(headPattern, () => fallbackStyle + head + schema)
    .replace(root, () => `<div id="root">${renderToStaticMarkup(fallback)}</div>`)
    .replace('<noscript>You need to enable JavaScript to run this app.</noscript>', '');
}
