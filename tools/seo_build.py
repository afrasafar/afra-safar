"""SEO helpers: standard library only; no network or database writes."""
import json
from pathlib import Path
from urllib.parse import urlsplit, quote
from uuid import UUID
from xml.etree.ElementTree import Element, SubElement, ElementTree, indent

ROOT = Path(__file__).resolve().parent.parent


def normalize_origin(value):
    value = value.strip()
    url = urlsplit(value)
    if (url.scheme != 'https' or not url.hostname or url.username or url.password
            or url.path not in ('', '/') or url.query or url.fragment
            or any(c.isspace() for c in value)):
        raise ValueError('Use the confirmed HTTPS origin only, without a path, credentials or query.')
    hostname = url.hostname.lower()
    if hostname in ('localhost', 'example.com', 'example.org', 'example.net') or hostname.endswith('.invalid'):
        raise ValueError('A real site domain is required; placeholder origins are not allowed.')
    if url.port not in (None, 443):
        raise ValueError('The public site origin must use standard HTTPS.')
    return 'https://' + hostname.encode('idna').decode('ascii')


def policy():
    return json.loads((ROOT / 'seo-pages.json').read_text(encoding='utf-8'))


def property_ids(file=None):
    if not file:
        return []
    rows = json.loads(Path(file).read_text(encoding='utf-8'))
    if not isinstance(rows, list):
        raise ValueError('Property export must be an array of public property objects.')
    ids = set()
    for item in rows:
        if not isinstance(item, dict) or item.get('is_active') is not True:
            continue
        ids.add(str(UUID(str(item['id']))))
    return sorted(ids)


def sitemap_urls(origin, ids=()):
    origin = normalize_origin(origin)
    urls = [origin + ('/' if page == 'index.html' else '/' + page)
            for page in policy()['public_pages']]
    urls.extend(origin + '/property.html?id=' + quote(str(UUID(str(id)))) for id in ids)
    return list(dict.fromkeys(urls))


def write_sitemap(destination, origin, ids=()):
    urls = sitemap_urls(origin, ids)
    tree = Element('urlset', xmlns='http://www.sitemaps.org/schemas/sitemap/0.9')
    for url in urls:
        SubElement(SubElement(tree, 'url'), 'loc').text = url
    indent(tree)
    ElementTree(tree).write(destination, encoding='utf-8', xml_declaration=True)
    return len(urls)
