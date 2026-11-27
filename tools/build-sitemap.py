#!/usr/bin/env python3
"""Build canonical URLs and a sitemap for a deployed Afra Safar domain."""
import argparse
import base64
from html import escape
import json
from pathlib import Path
import re
import tempfile
from urllib.error import HTTPError
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen
from uuid import UUID
import xml.etree.ElementTree as ET

SITE = Path(__file__).resolve().parents[1] / "afra-safar"
PUBLIC_PAGES = (
    "index.html", "about.html", "become-host.html", "categories.html",
    "cities.html", "contact.html", "faq.html", "privacy.html",
    "regions.html", "rules.html",
)
NS = "http://www.sitemaps.org/schemas/sitemap/0.9"
PAGE_SIZE = 500
MAX_SITEMAP_URLS = 50_000


def uuid_argument(value):
    try:
        return str(UUID(value))
    except ValueError as error:
        raise argparse.ArgumentTypeError("Use the UUID of an active listing.") from error


def public_api_config(site):
    """Read the existing browser configuration without executing JavaScript."""
    config = (site / "supabase.js").read_text(encoding="utf-8")

    def literal(name):
        match = re.search(rf"""\b{re.escape(name)}\s*=\s*(["'])([^"'\r\n]+)\1""", config)
        if not match:
            raise ValueError(f"{name} is missing from afra-safar/supabase.js.")
        return match[2]

    address = urlsplit(literal("PROJECT_URL"))
    if (address.scheme != "https" or not address.hostname or address.username
            or address.password or address.path not in ("", "/")
            or address.query or address.fragment):
        raise ValueError("Use the project's HTTPS origin in afra-safar/supabase.js.")

    key = literal("PUBLISHABLE_KEY")
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_publishable_"):
        # Older packages use an anon JWT, which the REST API accepts as a bearer.
        try:
            _, payload, _ = key.split(".")
            claims = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))
            anonymous = isinstance(claims, dict) and claims.get("role") == "anon"
        except (ValueError, UnicodeError):
            anonymous = False
        if not anonymous:
            raise ValueError("The sitemap requires a publishable or legacy anon key.")
        headers["Authorization"] = f"Bearer {key}"
    return f"{address.scheme}://{address.netloc}/rest/v1/properties", headers


def active_property_ids(site):
    endpoint, headers = public_api_config(site)
    identifiers = []
    params = {"select": "id", "is_active": "eq.true", "order": "id.asc", "limit": PAGE_SIZE}
    while True:
        if identifiers:
            params["id"] = f"gt.{identifiers[-1]}"
        request = Request(f"{endpoint}?{urlencode(params)}", headers=headers)
        try:
            with urlopen(request, timeout=20) as response:
                rows = json.load(response)
        except HTTPError as error:
            raise ValueError(f"Supabase returned HTTP {error.code} for active listings.") from None
        if not isinstance(rows, list):
            raise ValueError("Supabase did not return a list of active listings.")
        if not rows:
            return identifiers
        for row in rows:
            try:
                identifier = str(UUID(row["id"]))
            except (KeyError, TypeError, ValueError, AttributeError):
                raise ValueError("Supabase returned an invalid listing ID.") from None
            if identifiers and identifier <= identifiers[-1]:
                raise ValueError("Supabase returned listing IDs out of order.")
            identifiers.append(identifier)
        if len(identifiers) + len(PUBLIC_PAGES) > MAX_SITEMAP_URLS:
            raise ValueError("There are too many URLs for a single sitemap.")


def write_sitemap(site, sitemap):
    ET.indent(sitemap)
    destination = site / "sitemap.xml"
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(dir=site, prefix=".sitemap-", delete=False) as file:
            temporary = Path(file.name)
            ET.ElementTree(sitemap).write(file, encoding="utf-8", xml_declaration=True)
        temporary.chmod(0o644)
        temporary.replace(destination)
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("origin", help="Public HTTPS origin, e.g. https://example.com")
    parser.add_argument("--property-id", action="append", type=uuid_argument,
                        help="Manually select a listing instead of reading active listings from Supabase.")
    parser.add_argument("--site-dir", type=Path, default=SITE,
                        help="Folder containing the published site's supabase.js, e.g. public_html.")
    parser.add_argument("--sitemap-only", action="store_true",
                        help="Refresh just sitemap.xml, as needed for scheduled jobs.")
    args = parser.parse_args()
    site = args.site_dir.resolve()
    address = urlsplit(args.origin)
    if (address.scheme != "https" or not address.hostname or address.username
            or address.password or address.path not in ("", "/")
            or address.query or address.fragment):
        parser.error("Use the HTTPS origin without a path, credentials, query or fragment.")
    origin = f"{address.scheme}://{address.netloc}"
    domain = escape(origin, quote=True)
    try:
        property_ids = sorted(set(args.property_id)) if args.property_id else active_property_ids(site)
    except (OSError, ValueError) as error:
        parser.exit(1, f"Could not read active listings. Existing sitemap files unchanged. {error}\n")
    if len(property_ids) + len(PUBLIC_PAGES) > MAX_SITEMAP_URLS:
        parser.error("There are too many URLs for a single sitemap.")

    ET.register_namespace("", NS)
    sitemap = ET.Element(f"{{{NS}}}urlset")

    def add(url):
        ET.SubElement(ET.SubElement(sitemap, f"{{{NS}}}url"), f"{{{NS}}}loc").text = url

    def write_head(file, pattern, tag):
        page = site / file
        source = page.read_text(encoding="utf-8")
        if re.search(pattern, source, re.I):
            updated = re.sub(pattern, lambda _: tag, source, count=1, flags=re.I)
        else:
            updated = source.replace("</head>", f"  {tag}\n</head>", 1)
        page.write_text(updated, encoding="utf-8")

    for file in PUBLIC_PAGES:
        public_url = f"{origin}/" if file == "index.html" else f"{origin}/{file}"
        add(public_url)
        if not args.sitemap_only:
            write_head(file, r'<link\b[^>]*rel="canonical"[^>]*>',
                       f'<link rel="canonical" href="{escape(public_url, quote=True)}">')
    for identifier in property_ids:
        add(f"{origin}/property.html?{urlencode({'id': identifier})}")
    write_sitemap(site, sitemap)
    if not args.sitemap_only:
        write_head("property.html", r'<meta\b[^>]*name="afra:site-origin"[^>]*>',
                   f'<meta name="afra:site-origin" content="{domain}">')
        robots = site / "robots.txt"
        lines = [line for line in robots.read_text(encoding="utf-8").splitlines()
                 if not line.lower().startswith("sitemap:")]
        robots.write_text("\n".join(lines).rstrip() + f"\n\nSitemap: {origin}/sitemap.xml\n", encoding="utf-8")
    print(f"sitemap.xml updated with {len(property_ids)} listing page(s).")


if __name__ == "__main__":
    main()
