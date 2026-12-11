"""Builds the sub pages from _src/pages/<name>.html into <name>/index.html. Their nav and footer come from the
home page (index.html), with paths one folder up, so a change there reaches every page. A page may hold
<!--CLOSE-->...<!--/CLOSE--> to replace the footer's call (<!--CTA-->...<!--/CTA--> on the home page). _src/pages/404.html builds to 404.html
with root paths. Run: python tools/build_pages.py"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
home = (ROOT / "index.html").read_text(encoding="utf-8")


def cut(text, a, b):
    i = text.index(a)
    return text[i:text.index(b, i) + len(b)]


def up(x):
    x = re.sub(r'(src|href)="assets/', r'\1="../assets/', x)
    x = re.sub(r', assets/', ', ../assets/', x)
    for h in ("games", "schools", "studio", "faq"):
        x = x.replace(f'href="#{h}"', f'href="/#{h}"')
    return x


nav, foot = up(cut(home, '<header class="nav">', '</header>')), up(cut(home, '<footer', '</footer>'))
for src in sorted((ROOT / "_src" / "pages").glob("*.html")):
    page = src.read_text(encoding="utf-8")
    f = foot
    if "<!--CLOSE-->" in page:
        close = cut(page, "<!--CLOSE-->", "<!--/CLOSE-->")
        page = page.replace(close, "")
        old = cut(f, "<!--CTA-->", "<!--/CTA-->")
        f = f.replace(old, close[len("<!--CLOSE-->"):-len("<!--/CLOSE-->")].strip())
    page = page.replace("<!--NAV-->", nav).replace("<!--FOOT-->", f)
    assert "<!--NAV-->" not in page and "<!--FOOT-->" not in page
    # 404.html is served at any depth, so its paths start at the site root
    if src.stem == "404":
        page = page.replace('="../', '="/').replace(', ../', ', /')
    out = ROOT / "404.html" if src.stem == "404" else ROOT / src.stem / "index.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(page, encoding="utf-8")
    print("built", out.relative_to(ROOT))
