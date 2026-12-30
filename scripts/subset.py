#!/usr/bin/env python3
"""Read UTF-8 report text from stdin and write a variable WOFF2 subset to stdout."""

import io
import sys
from pathlib import Path

FONT = Path(__file__).resolve().parents[1] / "assets" / "font.woff2"
PUNCTUATION = "　，。！？、；：‘’“”「」『』《》〈〉（）【】［］…—·～％＋－×÷￥"


def main():
    from fontTools import subset
    from fontTools.ttLib import TTFont

    text = sys.stdin.buffer.read().decode("utf-8-sig")
    codepoints = set(range(32, 127))
    codepoints.update(map(ord, PUNCTUATION))
    codepoints.update(map(ord, text))

    options = subset.Options()
    options.name_IDs += [13, 14]  # Retain the embedded license and its URL.
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=codepoints)
    output = io.BytesIO()
    with TTFont(FONT, recalcTimestamp=False) as font:
        subsetter.subset(font)
        font.flavor = "woff2"
        font.save(output)
    sys.stdout.buffer.write(output.getvalue())


if __name__ == "__main__":
    try:
        main()
    except ImportError:
        sys.exit("缺少字体处理依赖，请运行 python -m pip install fonttools brotli")
    except (OSError, UnicodeError) as error:
        sys.exit(f"字体子集生成失败，{error}")
