import fs from "node:fs";
const list = JSON.parse(fs.readFileSync(new URL("./probe.json", import.meta.url)));
const H = [{ "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36" }, { "User-Agent": "Mozilla/5.0 (compatible; ClearfeedReader/1.0)" }];
for (const u of list) {
  let out = "";
  for (const h of H) {
    try { const c = new AbortController(); setTimeout(() => c.abort(), 12000);
      const r = await fetch(u, { headers: h, signal: c.signal }); const t = await r.text();
      const n = (t.match(/<item[\s>]/g) || t.match(/<entry[\s>]/g) || []).length;
      const tt = (t.match(/<item[\s\S]*?<title>(?:<!\[CDATA\[)?([^<\]]{0,70})/) || [])[1] || "";
      out = `${r.status} items=${n} ${tt.trim()}`; if (r.ok && n) break;
    } catch (e) { out = "ERR " + e.message; }
  }
  console.log("PROBE", u, "=>", out);
}
