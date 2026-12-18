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

cp node_modules/@azure/msal-browser/lib/msal-browser.min.js gj-msal.js
python3 - <<'PY'
import os, json, re
from pathlib import Path
cid = os.getenv('GRIZZLY_ONEDRIVE_CLIENT_ID','421c258b-1e14-44fd-8ea8-7a1e3e7526fe').strip()
if cid and not re.fullmatch(r'[a-fA-F0-9]{8}(?:-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12}',cid):
    raise ValueError('Expected a public Microsoft application ID')
Path('gj-client.js').write_text('window.GJ_CLIENT='+json.dumps(cid)+';')
PY
