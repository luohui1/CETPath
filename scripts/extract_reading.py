"""Extract natural paragraph boundaries and word coordinates for inline PDF translation."""
import json
import re
import sys
from pathlib import Path

import pymupdf


def paragraphs(page):
    blocks = {}
    for left, top, right, bottom, word, block, *_ in page.get_text("words"):
        blocks.setdefault(block, []).append([word, left, top, right, bottom])
    result = []
    for words in sorted(blocks.values(), key=lambda group: min(w[2] for w in group)):
        if not any(re.search("[A-Za-z]", w[0]) for w in words):
            continue
        top = min(w[2] for w in words)
        # Do not insert a translation between adjacent columns on the same line.
        if result and top < max(w[4] for w in result[-1]) + (5 if page.rect.width > 570 else -1):
            result[-1].extend(words)
        else:
            result.append(words)
    return [[[text, *(round(x, 2) for x in box)] for text, *box in group] for group in result]


if __name__ == "__main__":
    for name in sys.argv[1:]:
        pdf = Path(name)
        with pymupdf.open(pdf) as doc:
            pages = [paragraphs(page) for page in doc]
        pdf.with_suffix(".paragraphs.json").write_text(json.dumps(pages, ensure_ascii=False))
        print(pdf.stem, len(pages), max(map(len, pages)))
