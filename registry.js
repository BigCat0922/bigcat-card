// The site publishes this JSON alongside its rendered award pages.
const AWARD_FEED = "https://musehealthyhome.com/records/design-awards.v1.json";
function validateAwards(data) {
  const string = x => typeof x === "string" && x.trim() && x.length <= 180;
  const link = x => typeof x === "string" && /^https:\/\/musehealthyhome\.com\/articles\/[a-z0-9-]+$/.test(x);
  const valid = ok => { if (!ok) throw Error("無法核對獲獎資料"); };
  valid(data?.schema === 1 && /^[a-f0-9]{16}$/.test(data.revision));
  valid(Array.isArray(data.company) && data.company.length && Array.isArray(data.pastWorks));
  const ids = new Set();
  for (const h of data.company) {
    valid([h.id,h.year,h.name,h.competition,h.number].every(string) && link(h.link) && !ids.has(h.id));
    ids.add(h.id);
  }
  const f = data.featuredWork;
  valid(f?.id === "liquor" && string(f.summary) && string(f.linkLabel) && f.linkLabel.length <= 20);
  valid(Array.isArray(f.sources) && f.sources.every(s => string(s.label) && link(s.link)));
  for (const w of [f, ...data.pastWorks]) {
    valid(string(w.title) && link(w.link) && Array.isArray(w.awards) && w.awards.length);
    for (const a of w.awards) {
      valid(string(a.id) && string(a.text) && string(a.medal) && link(a.link) && !ids.has(a.id));
      ids.add(a.id);
    }
  }
  valid(Array.isArray(data.recognitions || []));
  for (const r of data.recognitions || []) {
    valid(["team","individual","finalist"].includes(r.kind));
    valid([r.id,r.year,r.subject,r.name,r.detail].every(string) && !ids.has(r.id));
    ids.add(r.id);
  }
  return data;
}
function recognitionGroups(data) {
  return [["team","設計團隊表揚"],["individual","設計師個人表揚"],["finalist","作品入圍"]]
    .map(([kind,title]) => ({ kind, title, rows: (data.recognitions || []).filter(r => r.kind === kind) }))
    .filter(g => g.rows.length);
}
async function readAwards() {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 4200);
  try {
    const res = await fetch(AWARD_FEED, {credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer",signal:abort.signal});
    if (!res.ok) throw Error("獲獎資料暫時無法取得");
    const data = validateAwards(await res.json());
    document.documentElement.dataset.awardsRevision = data.revision;
    return data;
  } finally { clearTimeout(timer); }
}
