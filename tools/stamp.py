#!/usr/bin/env python3
"""Fingerprint the site's scripts and stylesheets so browsers never mix old and new files.

GitHub Pages lets browsers keep files for 10 minutes or more. After an update, a browser could
load the new page with the old js/app.js. This tool adds ?v=<first 10 hex digits of the file's
SHA-256> to every <script src> and <link href> that points at js/ or vendor/ in the HTML pages.
When a file changes, its link changes, so the browser has to fetch the new copy.

  python3 tools/stamp.py           rewrite the links (run after editing any script or stylesheet)
  python3 tools/stamp.py --check   exit 1 if any link is missing or out of date (run by tools/validate.py)
"""
import hashlib, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP = {'node_modules', '.git', 'test-results', 'playwright-report'}


def html_pages():
    """Every .html file in the site (the globe, the methods page and the generated reading pages)."""
    found = []
    for d, dirs, files in os.walk(ROOT):
        dirs[:] = sorted(x for x in dirs if x not in SKIP)
        found += [os.path.relpath(os.path.join(d, f), ROOT) for f in files if f.endswith('.html')]
    return sorted(found)
REF = re.compile(r'''((?:src|href)=")((?:js|vendor|css)/[\w./-]+\.(?:js|css))(?:\?v=[0-9a-f]*)?(")''')


def digest(path):
    return hashlib.sha256(open(os.path.join(ROOT, path), 'rb').read()).hexdigest()[:10]


def stamped(text):
    return REF.sub(lambda m: f'{m.group(1)}{m.group(2)}?v={digest(m.group(2))}{m.group(3)}', text)


def main(check):
    stale = []
    for page in html_pages():
        p = os.path.join(ROOT, page)
        text = open(p, encoding='utf-8').read()
        new = stamped(text)
        if new != text:
            stale.append(page)
            if not check:
                open(p, 'w', encoding='utf-8').write(new)
    if check and stale:
        print('script or stylesheet links are not fingerprinted with the current files in: ' + ', '.join(stale) +
              '. Run: python3 tools/stamp.py')
        return 1
    if not check:
        print('updated: ' + (', '.join(stale) or 'nothing'))
    return 0


if __name__ == '__main__':
    sys.exit(main('--check' in sys.argv[1:]))
