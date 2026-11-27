"""Prepare a clean upload folder after the real public domain has been confirmed.

Run from the project folder:
  python tools/prepare_release.py https://YOUR-DOMAIN --output ../afra-release
Optional --properties-json accepts public active property IDs exported as JSON.
This command does not deploy or change a database.
"""
import argparse
import html
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import shutil
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from tools.seo_build import ROOT, normalize_origin, policy, property_ids, write_sitemap


class PageMetadata(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_title = False
        self.title = ''
        self.description = ''
        self.noindex = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'title':
            self.in_title = True
        if tag == 'meta':
            if attrs.get('name') == 'description':
                self.description = attrs.get('content', '')
            if attrs.get('name') == 'robots':
                self.noindex = 'noindex' in attrs.get('content', '').lower()

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title += data


def build(origin, output, ids=()):
    origin = normalize_origin(origin)
    output = Path(output).resolve()
    if output == ROOT or ROOT in output.parents or output in ROOT.parents:
        raise ValueError('Choose an output folder separate from the source project.')
    if output.exists() and any(output.iterdir()):
        raise ValueError('Output must be empty; existing files will not be overwritten.')
    output.mkdir(parents=True, exist_ok=True)
    public = set(policy()['public_pages'])
    blocked_dirs = {'.vscode', '.git', 'qa', 'tools', 'database', '__pycache__'}
    extensions = {'.html', '.css', '.js', '.png', '.jpg', '.jpeg', '.webp', '.svg',
                  '.woff', '.woff2', '.ttf', '.otf', '.webmanifest', '.ico', '.avif'}
    copied = 0
    for source in sorted(ROOT.rglob('*')):
        if not source.is_file() or source.is_symlink():
            continue
        relative = source.relative_to(ROOT)
        if any(part in blocked_dirs for part in relative.parts[:-1]):
            continue
        runtime_json = source.suffix == '.json' and relative.parts[0] == 'public'
        license_or_robots = source.name in {'robots.txt', 'LICENSE-FONT-AWESOME.txt', 'RTL-LICENSE.md'}
        if source.suffix.lower() not in extensions and not license_or_robots and not runtime_json:
            continue
        target = output / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        if source.suffix.lower() == '.html':
            text = source.read_text(encoding='utf-8')
            metadata = PageMetadata()
            metadata.feed(text)
            page = relative.as_posix()
            extra = '<meta name="afra:site-origin" content="' + html.escape(origin, quote=True) + '">\n'
            if page in public:
                if metadata.noindex:
                    raise ValueError('Public sitemap page contains noindex: ' + page)
                url = origin + ('/' if page == 'index.html' else '/' + page)
                canonical = html.escape(url, quote=True)
                extra += '<link rel="canonical" href="' + canonical + '">\n'
                for name, value in [('og:title', metadata.title), ('og:description', metadata.description),
                                    ('og:url', url), ('og:type', 'website'), ('og:site_name', 'افرا سفر'),
                                    ('og:locale', 'fa_IR')]:
                    extra += '<meta property="' + name + '" content="' + html.escape(value, quote=True) + '">\n'
                if page == 'index.html':
                    schema = {'@context': 'https://schema.org', '@type': 'WebSite',
                              'name': 'افرا سفر', 'alternateName': 'افراسفر', 'url': url, 'inLanguage': 'fa-IR'}
                    extra += '<script type="application/ld+json">' + json.dumps(schema, ensure_ascii=False).replace('<', '\\u003c') + '</script>\n'
            text = text.replace('</head>', extra + '</head>', 1)
            target.write_text(text, encoding='utf-8')
        else:
            shutil.copy2(source, target)
        copied += 1
    total_urls = write_sitemap(output / 'sitemap.xml', origin, ids)
    robots = (output / 'robots.txt').read_text(encoding='utf-8')
    robots = re.sub(r'^Sitemap:.*\n?', '', robots, flags=re.MULTILINE)
    (output / 'robots.txt').write_text(robots.rstrip() + '\nSitemap: ' + origin + '/sitemap.xml\n', encoding='utf-8')
    return {'files': copied + 1, 'sitemap_urls': total_urls}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('origin')
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--properties-json')
    args = parser.parse_args()
    try:
        result = build(args.origin, args.output, property_ids(args.properties_json))
    except (ValueError, OSError, KeyError) as error:
        parser.error(str(error))
    print(json.dumps(result))


if __name__ == '__main__':
    main()
