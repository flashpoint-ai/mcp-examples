#!/usr/bin/env python3
"""Copy docs/tagline.md into every README and the MCP guide.

Edit docs/tagline.md, then run this with the folder that holds your app clones:
  python3 scripts/sync-tagline.py "../../Example Repos"
It only edits files. Review, commit and push each repo yourself.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BLOCK = re.compile(r"(<!-- tagline:start[^\n]*-->\n).*?(<!-- tagline:end -->)", re.S)

if len(sys.argv) != 2 or not Path(sys.argv[1]).is_dir():
    sys.exit(__doc__)

text = (ROOT / "docs/tagline.md").read_text().strip() + "\n"
apps = sorted(p for p in Path(sys.argv[1]).glob("*/README.md") if (p.parent / ".git").exists())
missing = False
for path in [ROOT / "README.md", ROOT / "docs/MCP.md", *apps]:
    old = path.read_text()
    new, n = BLOCK.subn(lambda m: m[1] + text + m[2], old)
    if n != 1:
        print(f"NO SINGLE TAGLINE BLOCK  {path}")
        missing = True
    elif new != old:
        path.write_text(new)
        print(f"updated    {path}")
    else:
        print(f"unchanged  {path}")
sys.exit(missing)
