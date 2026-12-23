const LANGS = ["sv", "en"];
const LIMIT = 300;
const TTL = 30 * 86400000;
const running = new Map();

function json(data, status = 200) {
  return Response.json(data, {status, headers: {
    "Access-Control-Allow-Origin": "https://os-arkivet.web.app",
    "Cache-Control": "no-store"
  }});
}

async function wiki(host, params) {
  const url = "https://" + host + "/w/api.php?" +
    new URLSearchParams({...params, format:"json", formatversion:"2"});
  const r = await fetch(url, {headers: {
    "User-Agent": "OS-kollen/1.0 (https://os-arkivet.web.app)"
  }, redirect:"error", signal:AbortSignal.timeout(12000)});
  if (!r.ok) throw Error("Source unavailable");
  const data = await r.json();
  if (data.error) throw Error("Source error");
  return data;
}

async function load(db, qid) {
  const {results} = await db.prepare(
    "SELECT language,payload,fetched_at FROM biographies WHERE qid=?"
  ).bind(qid).all();
  const cached = new Map(results.map(r => [r.language,r]));
  const candidates = () => LANGS.map(l => cached.get(l))
    .filter(Boolean).map(r => JSON.parse(r.payload)).filter(Boolean);
  const missing = LANGS.filter(l => !cached.has(l) ||
    Date.now()-cached.get(l).fetched_at > TTL);
  if (!missing.length) return {qid,candidates:candidates(), complete:true};

  const day = new Date().toISOString().slice(0,10);
  const budget = await db.prepare(
    "INSERT INTO daily_usage(day,requests) VALUES(?,1) ON CONFLICT(day) DO UPDATE SET requests=requests+1 WHERE requests<? RETURNING requests"
  ).bind(day,LIMIT).first();
  if (!budget) return {qid,candidates:candidates(),complete:false};

  try {
    const data = await wiki("www.wikidata.org", {
      action:"wbgetentities", ids:qid, props:"claims|sitelinks",
      sitefilter:"svwiki|enwiki"
    });
    const e = data.entities?.[qid];
    if (!e?.claims?.P31?.some(c =>
      c.mainsnak?.datavalue?.value?.id === "Q5")) {
      return {qid,candidates:candidates(),complete:false};
    }
    let complete = true;
    for (const lang of missing) {
      try {
        const title = e.sitelinks?.[lang+"wiki"]?.title;
        let article = null;
        if (title) {
          const j = await wiki(lang+".wikipedia.org", {
            action:"query", titles:title, prop:"extracts|pageprops|info",
            inprop:"url", explaintext:"1", exsectionformat:"wiki",
            meta:"siteinfo", siprop:"rightsinfo"
          });
          const p = j.query?.pages?.[0], rights = j.query?.rightsinfo;
          if (p?.pageprops?.wikibase_item !== qid ||
              p.pageprops.disambiguation !== undefined ||
              !Number.isSafeInteger(p.lastrevid) || p.lastrevid < 1 ||
              !/^https?:\/\/creativecommons\.org\/licenses\/by-sa\//.test(rights?.url||"") ||
              typeof p.extract !== "string") throw Error("Unverified page");
          const text = p.extract.trim();
          if (text.length >= 120) {
            let excerpt = text.slice(0,60000);
            if (excerpt.length < text.length) {
              excerpt = excerpt.slice(0,excerpt.lastIndexOf("\n") > 0 ?
                excerpt.lastIndexOf("\n") : 0);
            }
            if (excerpt.length < 120) throw Error("Source too long");
            article = {lang,title:p.title,text:excerpt,revision:p.lastrevid,
              url:"https://"+lang+".wikipedia.org/wiki/"+encodeURIComponent(p.title.replace(/ /g,"_")),
              license:rights.text||"CC BY-SA",licenseUrl:rights.url};
          }
        }
        const payload = JSON.stringify(article), fetched_at = Date.now();
        await db.prepare(
          "INSERT INTO biographies(qid,language,payload,fetched_at) VALUES(?,?,?,?) ON CONFLICT(qid,language) DO UPDATE SET payload=excluded.payload,fetched_at=excluded.fetched_at"
        ).bind(qid,lang,payload,fetched_at).run();
        cached.set(lang,{payload,fetched_at});
      } catch {
        complete = false;
      }
    }
    return {qid,candidates:candidates(),complete};
  } catch {
    return {qid,candidates:candidates(),complete:false};
  }
}

export default {
  async fetch(request, env) {
    if (request.method !== "GET") return json({error:"GET only"},405);
    const path = new URL(request.url).pathname;
    try {
      if (path === "/" || path === "/health") {
        await env.DB.prepare("SELECT qid FROM biographies LIMIT 1").first();
        await env.DB.prepare("SELECT day FROM daily_usage LIMIT 1").first();
        return json({status:"ok",database:"connected"});
      }
      const match = path.match(/^\/api\/biographies\/(Q[1-9]\d{0,14})$/);
      if (!match) return json({error:"Not found"},404);
      const qid = match[1];
      if (!running.has(qid)) {
        const promise = load(env.DB,qid).finally(()=>running.delete(qid));
        running.set(qid,promise);
      }
      return json(await running.get(qid));
    } catch {
      return json({error:"Temporarily unavailable"},503);
    }
  }
};
