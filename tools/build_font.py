"""Rebuild the site's display font: a subset of jf open huninn 2.1 (SIL OFL 1.1), renamed "QuizMan Round".

"open huninn" and "huninn" are Reserved Font Names, so a subset must carry another name (the app does the same in
tools/brand/build_display_font.py). Run this after adding headings that use new characters; until then a missing
character simply shows in the system font.

  pip install fonttools brotli
  node build.mjs && python3 tools/build_font.py path/to/jf-openhuninn-2.1.ttf && node build.mjs

Source: https://github.com/justfont/open-huninn-font (font/jf-openhuninn-2.1.ttf)
"""
import pathlib
import re
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "public/assets/fonts/quizman-round.woff2"
FAMILY = "QuizMan Round"
BASE = "".join(map(chr, range(0x20, 0x7F))) + "，。、！？：；「」『』（）〈〉《》…・＋－×◯✕’“”"
# elements that style.css sets in the display face
TAGS = r"<(h1|h2|h3|dt|summary|thead|button|b|label)\b[^>]*>(.*?)</\1>"
CLASSED = r'class="(?:key|q-)[^"]*"[^>]*>(.*?)</(?:a|span|p|button)>'


def main(src: str) -> None:
    text = set(BASE)
    for page in (ROOT / "dist").rglob("*.html"):
        html = page.read_text("utf-8")
        found = [m[1] for m in re.findall(TAGS, html, re.S)] + re.findall(CLASSED, html, re.S)
        text.update(re.sub(r"<[^>]+>", "", " ".join(found)))
        text.update("".join(re.findall(r"<ol class=\"climb\">.*?</ol>", html, re.S)))
    for script in ("quiz.js", "redeem.js"):
        text.update((ROOT / "public/assets" / script).read_text("utf-8"))
    options = subset.Options()
    options.flavor = "woff2"
    options.name_IDs = ["*"]
    options.drop_tables += ["DSIG"]
    font = TTFont(src)
    s = subset.Subsetter(options)
    s.populate(text="".join(c for c in text if c.isprintable()))
    s.subset(font)
    for rec in font["name"].names:
        if rec.nameID in (1, 4, 16, 21):
            rec.string = FAMILY
        elif rec.nameID in (3, 6):
            rec.string = "QuizManRound-Regular"
    font.flavor = "woff2"
    font.save(OUT)
    print(f"{OUT.relative_to(ROOT)}: {len(text)} characters, {OUT.stat().st_size // 1024} KiB")


main(sys.argv[1])
