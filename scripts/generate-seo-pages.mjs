import fs from "node:fs/promises";
import path from "node:path";

const SITE = "https://www.copnicassembly.org";
const OUT = path.resolve("dist");
const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

const slugify = (value = "") => String(value).normalize("NFKD")
  .replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70) || "content";

const dateLabel = (value) => {
  if (!value) return "";
  const date = new Date(value.length === 10 ? value + "T12:00:00" : value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-GH", {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC"
  });
};

const layout = ({ title, description, canonical, body, jsonLd = null }) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title><meta name="description" content="${escapeHtml(description)}">
<meta name="robots" content="index,follow"><link rel="canonical" href="${escapeHtml(canonical)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="The Church of Pentecost — NIC Assembly">
<meta property="og:title" content="${escapeHtml(title)}"><meta property="og:description" content="${escapeHtml(description)}"><meta property="og:url" content="${escapeHtml(canonical)}">
<meta name="twitter:card" content="summary"><meta name="twitter:title" content="${escapeHtml(title)}"><meta name="twitter:description" content="${escapeHtml(description)}">
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>` : ""}
<style>
:root{color-scheme:light;--blue:#11267e;--gold:#ffc60b;--ink:#101a45;--muted:#626b8c}
*{box-sizing:border-box}body{margin:0;background:#f5f7ff;color:var(--ink);font:16px/1.7 system-ui,-apple-system,Segoe UI,sans-serif}
header{background:linear-gradient(135deg,#0c1f6b,#1d3fc4);color:white;padding:26px max(22px,calc((100% - 900px)/2))}
header a{color:white;text-decoration:none;font-weight:700}main{max-width:900px;margin:38px auto;padding:0 22px}
h1{font-size:clamp(2rem,5vw,3rem);line-height:1.12;margin:10px 0 18px}h2{line-height:1.25}
.kicker{color:#9a7600;font-weight:800;text-transform:uppercase;letter-spacing:.12em;font-size:.78rem}
.meta{color:var(--muted);font-size:.95rem}.content{background:white;border:1px solid #e4e8f6;border-radius:20px;padding:clamp(22px,5vw,40px);box-shadow:0 12px 35px #11267e12}
a{color:var(--blue)}.back{display:inline-block;margin:24px 0;font-weight:700;text-decoration:none}
.item{display:block;background:white;border:1px solid #e4e8f6;border-radius:14px;padding:18px 20px;margin:12px 0;text-decoration:none;color:var(--ink)}
.item:hover{border-color:#9aa9ec}.item h2{margin:0 0 5px;color:var(--blue);font-size:1.15rem}
footer{text-align:center;color:var(--muted);padding:30px 20px;font-size:.9rem}
</style></head><body><header><a href="/">THE CHURCH OF PENTECOST · NIC ASSEMBLY</a></header>
<main><div class="content">${body}</div><a class="back" href="/">← Visit the NIC Assembly website</a></main>
<footer>NIC Assembly · The Church of Pentecost · Anyaa Ablekuma Area, Ghana</footer></body></html>`;

async function fetchPublished(table, select, order) {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    console.warn("SEO page generation skipped: VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY is missing.");
    return [];
  }
  const url = new URL(`/rest/v1/${table}`, SUPABASE_URL);
  url.searchParams.set("select", select);
  url.searchParams.set("published", "eq.true");
  if (order) url.searchParams.set("order", order);
  const response = await fetch(url, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } });
  if (!response.ok) throw new Error(`Could not load published ${table} for SEO pages (HTTP ${response.status}).`);
  return response.json();
}

async function fetchMinistryGallery() {
  if (!SUPABASE_URL || !SUPABASE_KEY) return [];
  const url = new URL("/rest/v1/gallery", SUPABASE_URL);
  url.searchParams.set("select", "title,image_url,created_at");
  url.searchParams.set("order", "created_at.desc");
  const response = await fetch(url, { headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY } });
  if (!response.ok) {
    console.warn("Ministry gallery photos could not be loaded for SEO pages (HTTP " + response.status + ").");
    return [];
  }
  return response.json();
}

await fs.mkdir(OUT, { recursive: true });
const [events, sermons] = await Promise.all([
  fetchPublished("events", "id,title,event_date,event_time,location,category,description,starts_at,ends_at,image_url", "starts_at.asc"),
  fetchPublished("sermons", "id,title,speaker,scripture,sermon_date,category,duration_minutes,summary,notes,audio_url", "sermon_date.desc")
]);
const ministryGallery = await fetchMinistryGallery();

const urls = [`${SITE}/`];
const eventCards = [];
for (const event of events) {
  const slug = `${slugify(event.title)}-${event.id}`;
  const route = `/events/${slug}/`;
  const canonical = SITE + route;
  const date = dateLabel(event.event_date || event.starts_at);
  const description = event.description || [event.category, date, event.location].filter(Boolean).join(" · ") || `Details for ${event.title} at NIC Assembly.`;
  const body = `<div class="kicker">NIC Assembly · Church event</div><h1>${escapeHtml(event.title)}</h1><p class="meta">${escapeHtml([date, event.event_time, event.location].filter(Boolean).join(" · "))}</p><p>${escapeHtml(event.description || "Visit the NIC Assembly website for assembly updates and event information.")}</p>`;
  const jsonLd = { "@context":"https://schema.org", "@type":"Event", name:event.title, description, url:canonical, eventStatus:"https://schema.org/EventScheduled", organizer:{ "@type":"Organization", name:"The Church of Pentecost — NIC Assembly", url:SITE }, ...(date ? { startDate:event.starts_at || event.event_date } : {}), ...(event.location ? { location:{ "@type":"Place", name:event.location } } : {}), ...(event.image_url ? { image:[event.image_url] } : {}) };
  const dir = path.join(OUT, "events", slug);
  await fs.mkdir(dir, { recursive:true });
  await fs.writeFile(path.join(dir,"index.html"), layout({title:`${event.title} | NIC Assembly`,description,canonical,body,jsonLd}));
  eventCards.push(`<a class="item" href="${route}"><h2>${escapeHtml(event.title)}</h2><div class="meta">${escapeHtml([date,event.event_time,event.location].filter(Boolean).join(" · "))}</div><p>${escapeHtml(event.description || "")}</p></a>`);
  urls.push(canonical);
}

const sermonCards = [];
for (const sermon of sermons) {
  const slug = `${slugify(sermon.title)}-${slugify(sermon.id)}`;
  const route = `/sermons/${slug}/`;
  const canonical = SITE + route;
  const date = dateLabel(sermon.sermon_date);
  const description = sermon.summary || [sermon.scripture, sermon.speaker, date].filter(Boolean).join(" · ") || `Sermon from NIC Assembly: ${sermon.title}.`;
  const notes = Array.isArray(sermon.notes) ? sermon.notes : [];
  const body = `<div class="kicker">NIC Assembly · Sermon</div><h1>${escapeHtml(sermon.title)}</h1><p class="meta">${escapeHtml([sermon.speaker,sermon.scripture,date].filter(Boolean).join(" · "))}</p><p>${escapeHtml(sermon.summary || "")}</p>${notes.length ? `<h2>Sermon notes</h2><ul>${notes.map(note=>`<li>${escapeHtml(note)}</li>`).join("")}</ul>` : ""}${sermon.audio_url ? `<p><a href="${escapeHtml(sermon.audio_url)}">Listen to the sermon</a></p>` : ""}`;
  const jsonLd = { "@context":"https://schema.org", "@type":"Article", headline:sermon.title, description, datePublished:sermon.sermon_date || undefined, author:sermon.speaker ? { "@type":"Person", name:sermon.speaker } : { "@type":"Organization", name:"The Church of Pentecost — NIC Assembly" }, publisher:{ "@type":"Organization", name:"The Church of Pentecost — NIC Assembly" }, mainEntityOfPage:canonical };
  const dir = path.join(OUT, "sermons", slug);
  await fs.mkdir(dir, { recursive:true });
  await fs.writeFile(path.join(dir,"index.html"), layout({title:`${sermon.title} | NIC Assembly Sermon`,description,canonical,body,jsonLd}));
  sermonCards.push(`<a class="item" href="${route}"><h2>${escapeHtml(sermon.title)}</h2><div class="meta">${escapeHtml([sermon.speaker,sermon.scripture,date].filter(Boolean).join(" · "))}</div><p>${escapeHtml(sermon.summary || "")}</p></a>`);
  urls.push(canonical);
}

const eventIndex = layout({title:"NIC Assembly Events | The Church of Pentecost",description:"Browse published church events, services and programmes from The Church of Pentecost, NIC Assembly, Ghana.",canonical:`${SITE}/events/`,body:`<div class="kicker">What's happening</div><h1>NIC Assembly Events</h1><p>Published events and programmes from The Church of Pentecost, NIC Assembly.</p>${eventCards.join("") || "<p>There are no published events at the moment. Please check back for updates.</p>"}`});
const sermonIndex = layout({title:"NIC Assembly Sermons | The Church of Pentecost",description:"Read published sermons and teaching resources from The Church of Pentecost, NIC Assembly, Ghana.",canonical:`${SITE}/sermons/`,body:`<div class="kicker">Grow in faith</div><h1>NIC Assembly Sermons</h1><p>Published sermons and teaching resources from The Church of Pentecost, NIC Assembly.</p>${sermonCards.join("") || "<p>No sermons have been published yet. New sermons will appear here when the assembly publishes them.</p>"}`});
await fs.mkdir(path.join(OUT,"events"),{recursive:true});
await fs.mkdir(path.join(OUT,"sermons"),{recursive:true});
await fs.writeFile(path.join(OUT,"events","index.html"),eventIndex);
await fs.writeFile(path.join(OUT,"sermons","index.html"),sermonIndex);


const ministries = [
  {
    "icon": "🧒",
    "name": "Children's Ministry",
    "summary": "The children's wing of The Church of Pentecost, helping children know Jesus Christ, understand Scripture and grow in Christian faith and character.",
    "purpose": "To lead children to accept Jesus as Saviour and nurture them through age-appropriate biblical teaching, prayer, worship and Christian example.",
    "focus": [
      "Sunday school and Bible teaching on salvation, worship and obedience",
      "Bible quizzes, memory verses and Scripture activities",
      "Vacation Bible School, children's camps and conventions",
      "Children's choir, drama and gifts-based activities",
      "Outreach to children in schools, orphanages and communities"
    ],
    "audience": "Children, supported by parents, guardians, teachers and ministry workers.",
    "scripture": "Proverbs 22:6; Mark 10:14",
    "source": "https://www.thecopglobal.org/ministries/children"
  },
  {
    "icon": "🔥",
    "name": "Youth Ministry",
    "summary": "The Youth Ministry mobilises and equips young people to live for Christ everywhere, becoming spiritually grounded and responsible Christians who influence the Church, schools, workplaces and society.",
    "purpose": "To disciple young people, strengthen their relationship with Christ, develop their gifts and leadership abilities, and mobilise them for evangelism and service.",
    "focus": [
      "Bible study, prayer, worship and intentional discipleship",
      "Personal evangelism, crusades and community outreach",
      "Leadership development, mentorship and Christian character formation",
      "Academic, professional and skills development",
      "Youth conventions, camps, conferences and fellowship",
      "PENSA — Pentecost Students and Associates — fellowships in second-cycle and tertiary institutions"
    ],
    "audience": "Young people in the Church, including students and young adults; PENSA serves students and associates in educational institutions.",
    "scripture": "1 Timothy 4:12; Ecclesiastes 12:1",
    "source": "https://www.thecopglobal.org/ministries/youth"
  },
  {
    "icon": "📣",
    "name": "Evangelism Ministry",
    "summary": "The evangelistic arm of The Church of Pentecost, mobilising members to proclaim the Gospel, win souls, nurture new converts and participate in making disciples.",
    "purpose": "To reach people with the message of Jesus Christ and support their growth into committed disciples who participate in the life and mission of the Church.",
    "focus": [
      "Personal and house-to-house evangelism",
      "Gospel rallies, crusades, conventions and Gospel services",
      "Street, marketplace, workplace and community outreach",
      "Evangelism in schools, hospitals, prisons and specialised settings",
      "Follow-up, counselling and discipleship for new converts",
      "Training members to share their faith and support church planting"
    ],
    "audience": "The whole Church is called to participate; the ministry coordinates and equips members for organised outreach.",
    "scripture": "Matthew 28:19–20; Mark 16:15; Acts 1:8",
    "source": "https://thecophq.org/evangelism-ministry/"
  },
  {
    "icon": "🌸",
    "name": "Women's Ministry",
    "summary": "The Pentecost Women's Ministry equips and empowers women and young ladies to grow in Christ, strengthen their families and influence the Church and society through godly character, service and evangelism.",
    "purpose": "To nurture the spiritual, emotional, social and practical well-being of women and prepare them to fulfil their God-given calling as agents of transformation.",
    "focus": [
      "Prayer, Bible study, fellowship and spiritual development",
      "Marriage and family-life enrichment, parenting and child welfare",
      "Leadership development and mentoring for women and young ladies",
      "Vocational, entrepreneurial and skills-development initiatives",
      "Support and care for widows, single mothers and vulnerable women",
      "Evangelism, community service and outreach"
    ],
    "audience": "Women and young ladies across different stages and circumstances of life.",
    "scripture": "Proverbs 31:10–31; Titus 2:3–5",
    "source": "https://www.thecopglobal.org/ministries/women"
  },
  {
    "icon": "🛡️",
    "name": "PEMEM",
    "fullName": "Pentecost Men's Ministry (PEMEM)",
    "summary": "PEMEM develops men who are committed to Christ, strong in Christian character and equipped to make a positive difference in their homes, the Church and the wider community.",
    "purpose": "To reach men for Christ and nurture the total Christian man through spiritual, family, ministry, professional and educational development.",
    "focus": [
      "Spiritual growth, prayer, Bible study and discipleship",
      "Responsible fatherhood, marriage enrichment and family leadership",
      "Evangelism, mentoring and service in the local church",
      "Integrity, excellence and Christ-like conduct in business and professional life",
      "Education, personal development and leadership training",
      "Seminars, workshops, lectures, fellowship and community initiatives"
    ],
    "audience": "Men of the Church, with opportunities for mentorship and engagement with younger men.",
    "scripture": "Joshua 24:15; 1 Corinthians 16:13–14",
    "source": "https://www.thecophq.org/pemem/"
  },
  {
    "icon": "🏙️",
    "name": "HUM",
    "fullName": "Home and Urban Missions (HUM)",
    "summary": "HUM reaches people and communities often overlooked or marginalised, including migrants, unreached people groups and vulnerable urban communities. It combines intentional evangelism with sustained discipleship and practical care.",
    "purpose": "To take the Gospel to unreached and underserved people, build meaningful relationships, nurture new believers and support indigenous Christian communities.",
    "focus": [
      "Outreach to migrants, expatriates and culturally diverse communities",
      "Evangelism among people living in slums and underserved urban areas",
      "Engagement with street-connected children, homeless people and vulnerable groups",
      "Mission to unreached and unengaged people groups",
      "Life-on-life discipleship and follow-up of new believers",
      "Church planting and practical support that promotes dignity and reintegration"
    ],
    "audience": "Migrants, unreached communities, the urban poor and people facing social exclusion or barriers to the Gospel.",
    "scripture": "Luke 4:18–19; Luke 19:10",
    "source": "https://cophum.org/about/"
  },
  {
    "icon": "👑",
    "name": "Chieftaincy Ministry",
    "summary": "The Chieftaincy Ministry engages chiefs, queens, royals and traditional institutions with the Gospel, encouraging leaders to exercise their influence with integrity, wisdom, justice and Kingdom values.",
    "purpose": "To build relationships with the chieftaincy institution, provide spiritual support to traditional leaders and promote community transformation through Christ-centred leadership.",
    "focus": [
      "Evangelism and discipleship among chiefs, queens and royals",
      "Pastoral and chaplaincy support for traditional leaders",
      "Fellowship, dialogue and relationship-building with traditional institutions",
      "Encouraging integrity, justice, peace and responsible leadership",
      "Promoting values that strengthen families and communities",
      "Collaboration with chaplaincy and other relevant ministries"
    ],
    "audience": "Traditional rulers, queen mothers, royals, palace communities and people connected to traditional institutions.",
    "scripture": "Proverbs 29:2; Micah 6:8",
    "source": "https://thecophq.org/kasoa-area-inaugurates-chieftaincy-ministry%EF%BF%BC/"
  },
  {
    "icon": "⛓️",
    "name": "Prisons Ministry",
    "summary": "The Prisons Ministry carries the hope of the Gospel into prisons and correctional facilities. It ministers to inmates and prison officers, demonstrates Christ's compassion and supports rehabilitation, reformation and reintegration.",
    "purpose": "To share salvation and restoration with people in correctional facilities while responding appropriately to their spiritual, emotional and practical needs.",
    "focus": [
      "Church services, prayer, Bible study and evangelistic outreaches in prisons",
      "Pastoral care, counselling and spiritual encouragement for inmates",
      "Practical support such as essential supplies and welfare assistance",
      "Rehabilitation, reformation and life-skills initiatives",
      "Support for former inmates and reintegration into families and communities",
      "Partnership with prison authorities and relevant stakeholders"
    ],
    "audience": "Inmates, former inmates, prison officers and families affected by incarceration.",
    "scripture": "Matthew 25:36; Hebrews 13:3; Luke 4:18",
    "source": "https://thecophq.org/agona-swedru-area-inaugurates-ministry-to-prison-associates/"
  },
  {
    "icon": "💼",
    "name": "Pent Guilds",
    "fullName": "Pentecost Workers' Guilds (PEWG)",
    "summary": "The Pentecost Workers' Guilds bring together Christian professionals, skilled workers, entrepreneurs and other workers to honour Christ in their vocations and use their skills to serve the Church and society.",
    "purpose": "To equip and mobilise workers to demonstrate Christian character in the workplace, grow professionally, mentor others and make the workplace a field for witness and service.",
    "focus": [
      "Professional and vocational fellowship across fields of work",
      "Mentorship, leadership development and career growth",
      "Seminars, workshops, conferences and skills-development programmes",
      "Ethical conduct, excellence and Christian influence in the workplace",
      "Business and professional networking that encourages responsible growth",
      "Community outreach, social interventions and workplace evangelism"
    ],
    "audience": "Professionals, entrepreneurs, artisans, skilled workers and other employed or self-employed members.",
    "scripture": "Colossians 3:23–24; Matthew 5:16",
    "source": "https://thecophq.org/pewg/"
  },
  {
    "icon": "🎓",
    "name": "SOM",
    "fullName": "Schools Outreach Ministry (SOM)",
    "summary": "SOM takes the Gospel and Christian values into educational institutions, with particular attention to reaching pupils and students and helping them grow spiritually, morally and academically.",
    "purpose": "To ensure learners hear and understand the Gospel, develop a consistent devotional life, and are equipped with sound moral values and responsible leadership qualities.",
    "focus": [
      "School visits, evangelistic outreaches and age-appropriate Gospel resources",
      "Bible clubs, discipleship groups and devotional support",
      "Leadership, character and moral-value development",
      "Mentorship and encouragement for academic excellence",
      "Partnership with school authorities, teachers and education stakeholders",
      "Student support initiatives, including educational and wellbeing activities"
    ],
    "audience": "Pupils and students in basic, secondary and other educational institutions, together with teachers and school communities.",
    "scripture": "Daniel 1:8; 1 Timothy 4:12",
    "source": "https://thecophq.org/schools-outreach-ministry-organises-2-day-seminar-for-area-coordinators/"
  },
  {
    "icon": "✝️",
    "name": "Chaplaincy Ministry",
    "summary": "The Chaplaincy Ministry extends the pastoral presence of The Church of Pentecost beyond the church auditorium into institutions and workplaces. Chaplains offer spiritual guidance, prayer and pastoral support while promoting Kingdom values.",
    "purpose": "To bring the Gospel and Kingdom values to people and institutions, encouraging godly principles in personal conduct, leadership and decision-making.",
    "focus": [
      "Pastoral care and spiritual support in hospitals and healthcare settings",
      "Chaplaincy in prisons, schools and educational institutions",
      "Support for the military, police and other security and emergency services",
      "Workplace and marketplace chaplaincy, including professional environments",
      "Engagement with chieftaincy and traditional institutions",
      "Training and deployment of clergy and lay chaplains under Church guidelines"
    ],
    "audience": "Patients, families, healthcare workers, students, public servants, security personnel, workers and institutional leaders.",
    "scripture": "Matthew 5:13–16; Colossians 3:17",
    "source": "https://thecophq.org/chaplaincy-ministry/"
  }
];
const ministryCards = [];
const ministryUrls = [];
for (const ministry of ministries) {
  const icon = ministry.icon, name = ministry.name;
  const slug = slugify(name);
  const route = '/ministries/' + slug + '/';
  const canonical = SITE + route;
  const titleName = ministry.fullName || name;
  const description = ministry.summary;
  const galleryTitleBySlug = {
    "children-s-ministry": "CHILDREN MINISTRY WEEK",
    "youth-ministry": "Youth Ministry",
    "pemem": "PEMEM WEEK"
  };
  const galleryTitle = galleryTitleBySlug[slug];
  const ministryPhotos = galleryTitle
    ? ministryGallery.filter(photo => String(photo.title || "").trim().toLowerCase() === galleryTitle.toLowerCase() && photo.image_url).slice(0, 8)
    : [];
  const photoSection = ministryPhotos.length
    ? '<h2>Ministry photos</h2><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:18px 0 26px">' + ministryPhotos.map(photo => '<a href="' + escapeHtml(photo.image_url) + '" target="_blank" rel="noopener noreferrer" style="display:block"><img src="' + escapeHtml(photo.image_url) + '" alt="' + escapeHtml(titleName) + ' at NIC Assembly" loading="lazy" style="width:100%;height:170px;object-fit:cover;border-radius:12px;border:1px solid #e4e8f6"></a>').join('') + '</div>'
    : '';
  const list = (heading, items) => '<h2>' + heading + '</h2><ul>' + items.map(item => '<li>' + escapeHtml(item) + '</li>').join('') + '</ul>';
  const body = '<div class="kicker">NIC Assembly · Ministry</div><h1>' + escapeHtml(icon) + ' ' + escapeHtml(titleName) + '</h1>' + photoSection + '<p>' + escapeHtml(ministry.summary) + '</p><h2>Purpose and mission</h2><p>' + escapeHtml(ministry.purpose) + '</p>' + list('Areas of focus', ministry.focus) + '<h2>Who the ministry serves</h2><p>' + escapeHtml(ministry.audience) + '</p><h2>Biblical foundation</h2><p>' + escapeHtml(ministry.scripture) + '</p><p>These descriptions are based on the ministry mandates and published information of The Church of Pentecost. Local activities and arrangements at NIC Assembly may vary.</p>' + (ministry.source ? '<p class="meta">Official Church of Pentecost resource: <a href="' + escapeHtml(ministry.source) + '" target="_blank" rel="noopener noreferrer">Read more</a></p>' : '') + '<p><a href="/ministries/">Explore all NIC Assembly ministries</a></p>';
  const jsonLd = { '@context':'https://schema.org', '@type':'WebPage', name:titleName + ' | NIC Assembly', description, url:canonical, isPartOf:{ '@type':'WebSite', name:'The Church of Pentecost — NIC Assembly', url:SITE } };
  const dir = path.join(OUT, 'ministries', slug);
  await fs.mkdir(dir, { recursive:true });
  await fs.writeFile(path.join(dir, 'index.html'), layout({title:titleName + ' | The Church of Pentecost — NIC Assembly',description,canonical,body,jsonLd}));
  ministryCards.push('<a class="item" href="' + route + '"><h2>' + escapeHtml(icon) + ' ' + escapeHtml(titleName) + '</h2><p>' + escapeHtml(ministry.summary) + '</p></a>');
  ministryUrls.push(canonical);
}
const ministryIndex = layout({ title:'Ministries | The Church of Pentecost — NIC Assembly', description:'Explore the ministries of The Church of Pentecost, NIC Assembly, Ghana. There is a place for everyone to grow, connect and serve.', canonical:SITE + '/ministries/', body:'<div class="kicker">Grow · Connect · Serve</div><h1>Our Ministries</h1><p>There\'s a place for everyone to grow, connect and serve.</p><p>Explore the ministries of The Church of Pentecost, NIC Assembly.</p>' + ministryCards.join('') });
await fs.mkdir(path.join(OUT, 'ministries'), { recursive:true });
await fs.writeFile(path.join(OUT, 'ministries', 'index.html'), ministryIndex);
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...urls, ...ministryUrls].map(url=>`  <url><loc>${escapeHtml(url)}</loc></url>`).join("\n")}\n  <url><loc>${SITE}/events/</loc></url>\n  <url><loc>${SITE}/sermons/</loc></url>\n  <url><loc>${SITE}/ministries/</loc></url>\n</urlset>\n`;
await fs.writeFile(path.join(OUT,"sitemap.xml"),xml);
console.log(`Generated SEO pages: ${events.length} events, ${sermons.length} sermons, ${ministryUrls.length} ministries; sitemap URLs: ${urls.length+ministryUrls.length+3}.`);
