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

await fs.mkdir(OUT, { recursive: true });
const [events, sermons] = await Promise.all([
  fetchPublished("events", "id,title,event_date,event_time,location,category,description,starts_at,ends_at,image_url", "starts_at.asc"),
  fetchPublished("sermons", "id,title,speaker,scripture,sermon_date,category,duration_minutes,summary,notes,audio_url", "sermon_date.desc")
]);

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
  ["🧒","Children's Ministry"],
  ["🔥","Youth Ministry"],
  ["📣","Evangelism Ministry"],
  ["🌸","Women's Ministry"],
  ["🛡️","PEMEM"],
  ["🏙️","HUM"],
  ["👑","Chieftaincy Ministry"],
  ["⛓️","Prisons Ministry"],
  ["💼","Pent Guilds"],
  ["🎓","SOM"],
  ["✝️","Chaplaincy Ministry"]
];
const ministryCards = [];
const ministryUrls = [];
for (const [icon, name] of ministries) {
  const slug = slugify(name);
  const route = `/ministries/${slug}/`;
  const canonical = SITE + route;
  const description = `${name} at The Church of Pentecost, NIC Assembly, Ghana. Explore this ministry and find out how to connect with the assembly.`;
  const body = `<div class="kicker">NIC Assembly · Ministry</div><h1>${escapeHtml(icon)} ${escapeHtml(name)}</h1><p>${escapeHtml(description)}</p><p>For current activities, participation and ministry enquiries, please contact The Church of Pentecost, NIC Assembly.</p><p><a href="/ministries/">Explore all NIC Assembly ministries</a></p>`;
  const jsonLd = { "@context":"https://schema.org", "@type":"WebPage", name:`${name} | NIC Assembly`, description, url:canonical, isPartOf:{ "@type":"WebSite", name:"The Church of Pentecost — NIC Assembly", url:SITE } };
  const dir = path.join(OUT, "ministries", slug);
  await fs.mkdir(dir, { recursive:true });
  await fs.writeFile(path.join(dir,"index.html"), layout({title:`${name} | The Church of Pentecost — NIC Assembly`,description,canonical,body,jsonLd}));
  ministryCards.push(`<a class="item" href="${route}"><h2>${escapeHtml(icon)} ${escapeHtml(name)}</h2><p>Learn more about this ministry at NIC Assembly.</p></a>`);
  ministryUrls.push(canonical);
}
const ministryIndex = layout({
  title:"Ministries | The Church of Pentecost — NIC Assembly",
  description:"Explore the ministries of The Church of Pentecost, NIC Assembly, Ghana. There is a place for everyone to grow, connect and serve.",
  canonical:`${SITE}/ministries/`,
  body:`<div class="kicker">Grow · Connect · Serve</div><h1>Our Ministries</h1><p>There's a place for everyone to grow, connect and serve.</p><p>Explore the ministries of The Church of Pentecost, NIC Assembly.</p>${ministryCards}`
});
await fs.mkdir(path.join(OUT,"ministries"),{recursive:true});
await fs.writeFile(path.join(OUT,"ministries","index.html"),ministryIndex);

const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...urls, ...ministryUrls].map(url=>`  <url><loc>${escapeHtml(url)}</loc></url>`).join("\n")}\n  <url><loc>${SITE}/events/</loc></url>\n  <url><loc>${SITE}/sermons/</loc></url>\n  <url><loc>${SITE}/ministries/</loc></url>\n</urlset>\n`;
await fs.writeFile(path.join(OUT,"sitemap.xml"),xml);
console.log(`Generated SEO pages: ${events.length} events, ${sermons.length} sermons, ${ministryUrls.length} ministries; sitemap URLs: ${urls.length+ministryUrls.length+3}.`);
