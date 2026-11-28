#!/bin/sh
set -eu

python3 - <<'PY'
from pathlib import Path
import re

path = Path('index.html')
text = path.read_text(encoding='utf-8')
text = re.sub(r'\s*<script src="dbt-button-fix\.js(?:\?v=[^"]*)?"></script>\s*', '\n', text)
# Legacy recovery override intentionally no longer injected.
path.write_text(text, encoding='utf-8')
PY
