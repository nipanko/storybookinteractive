"""SEO / AEO audit of the built site, no network. Run from the website folder: python tools/seo_audit.py
Prints one line per finding; exits 1 if any FAIL."""
import json, re, sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://www.storybookinteractive.com"
PAGES = {"/": "index.html", "/elementz/": "elementz/index.html", "/storypalace/": "storypalace/index.html",
         "/privacy/": "privacy/index.html", "/terms/": "terms/index.html", "/404.html": "404.html"}
fails, warns = [], []
F = lambda p, m: fails.append(f"FAIL {p}: {m}")
W = lambda p, m: warns.append(f"WARN {p}: {m}")


class Page(HTMLParser):
    def __init__(self):
        super().__init__(); self.meta, self.links, self.heads, self.imgs, self.anchors, self.ids = {}, {}, [], [], [], set()
        self.title = ""; self._t = False; self._h = None; self._ld = False; self.ld = []; self.text = []; self._skip = 0; self.lang = None

    def handle_starttag(self, tag, a):
        a = dict(a)
        if "id" in a: self.ids.add(a["id"])
        if tag == "html": self.lang = a.get("lang")
        if tag == "title" and not self._skip: self._t = True
        if tag == "meta": self.meta[a.get("name") or a.get("property") or ""] = a.get("content", "")
        if tag == "link" and a.get("rel"): self.links.setdefault(a["rel"], []).append(a.get("href"))
        if re.fullmatch(r"h[1-6]", tag): self._h = [int(tag[1]), ""]
        if tag == "img": self.imgs.append(a)
        if tag == "a" and a.get("href"): self.anchors.append(a["href"])
        if tag == "script" and a.get("type") == "application/ld+json": self._ld = True; self.ld.append("")
        if tag in ("script", "style", "svg"): self._skip += 1

    def handle_endtag(self, tag):
        if tag == "title": self._t = False
        if self._h and re.fullmatch(r"h[1-6]", tag): self.heads.append((self._h[0], " ".join(self._h[1].split()))); self._h = None
        if tag == "script": self._ld = False
        if tag in ("script", "style", "svg"): self._skip -= 1

    def handle_data(self, d):
        if self._t: self.title += d
        if self._h: self._h[1] += d
        if self._ld: self.ld[-1] += d
        if not self._skip: self.text.append(d)


def walk(o):
    if isinstance(o, dict):
        yield o
        for v in o.values(): yield from walk(v)
    elif isinstance(o, list):
        for v in o: yield from walk(v)


parsed = {}
for url, f in PAGES.items():
    p = Page(); p.feed((ROOT / f).read_text(encoding="utf-8")); parsed[url] = p
    t, d = p.title.strip(), p.meta.get("description", "")
    if not 30 <= len(t) <= 62: W(url, f"title is {len(t)} chars: {t!r}")
    if not 110 <= len(d) <= 160: W(url, f"description is {len(d)} chars")
    if p.lang != "en-IN" and p.lang != "en": W(url, f"lang={p.lang}")
    h1 = [h for h in p.heads if h[0] == 1]
    if len(h1) != 1: F(url, f"{len(h1)} h1")
    last = 0
    for lvl, txt in p.heads:
        if lvl > last + 1: F(url, f"heading jumps h{last}->h{lvl}: {txt[:40]!r}")
        last = lvl
    canon = (p.links.get("canonical") or [None])[0]
    if url != "/404.html":
        if canon != SITE + url: F(url, f"canonical {canon}")
        for k in ("og:title", "og:description", "og:image", "og:url", "twitter:card"):
            if not p.meta.get(k): F(url, f"missing {k}")
        if p.meta.get("og:url") and p.meta["og:url"] != SITE + url: F(url, f"og:url {p.meta['og:url']}")
        if "max-image-preview" not in p.meta.get("robots", ""): W(url, "no robots max-image-preview:large")
    elif "noindex" not in p.meta.get("robots", ""): F(url, "404 is not noindex")
    for i in p.imgs:
        if "alt" not in i: F(url, f"img without alt: {i.get('src')}")
    for href in p.anchors:
        if href.startswith("/") and not href.startswith("//"):
            path, _, frag = href.partition("#"); path = path.split("?")[0] or url
            target = PAGES.get(path) or (path.lstrip("/") if (ROOT / path.lstrip("/")).is_file() else None)
            if not target: F(url, f"link to missing page {href}")
            elif frag and path in parsed and frag not in parsed[path].ids: pass  # checked after all pages parse
    # structured data
    types, faq_ok = set(), True
    for raw in p.ld:
        try: data = json.loads(raw)
        except Exception as e: F(url, f"JSON-LD does not parse: {e}"); continue
        for node in walk(data):
            t_ = node.get("@type")
            for tt in (t_ if isinstance(t_, list) else [t_]):
                if tt: types.add(tt)
            if t_ == "FAQPage":
                visible = " ".join(" ".join(p.text).split())
                for q in node.get("mainEntity", []):
                    qn = " ".join(q.get("name", "").split())
                    if qn not in visible: F(url, f"FAQ question not visible on page: {qn[:50]!r}")
    print(f"{url:15} title {len(t):3}  desc {len(d):3}  JSON-LD: {', '.join(sorted(types)) or '-'}")

for url, p in parsed.items():
    for href in p.anchors:
        if href.startswith("/") and "#" in href:
            path, frag = href.split("#", 1); path = path.split("?")[0] or url
            if path in parsed and frag and frag not in parsed[path].ids: F(url, f"anchor missing: {href}")

sm = (ROOT / "sitemap.xml").read_text(encoding="utf-8")
locs = re.findall(r"<loc>([^<]+)</loc>", sm)
for url in PAGES:
    if url != "/404.html" and SITE + url not in locs: F("sitemap", f"missing {url}")
for l in locs:
    if l.replace(SITE, "") not in PAGES: F("sitemap", f"lists unknown {l}")
rb = (ROOT / "robots.txt").read_text(encoding="utf-8")
if f"Sitemap: {SITE}/sitemap.xml" not in rb: F("robots.txt", "no sitemap line")
if re.search(r"(?m)^Disallow: /\s*$", rb): F("robots.txt", "blocks the whole site")
for f in ("llms.txt", "share.jpg", "favicon.ico"):
    if not (ROOT / f).exists(): W("files", f"missing {f}")

print("\n".join(fails + warns) or "no findings")
sys.exit(1 if fails else 0)
