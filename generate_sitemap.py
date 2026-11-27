"""Run with the confirmed domain: python generate_sitemap.py https://YOUR-DOMAIN
Use tools/prepare_release.py to also prepare canonical metadata and upload files.
"""
import argparse
from pathlib import Path
from tools.seo_build import ROOT, normalize_origin, property_ids, write_sitemap


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('origin')
    parser.add_argument('--properties-json')
    parser.add_argument('--output-dir', type=Path, default=ROOT)
    args = parser.parse_args()
    try:
        origin = normalize_origin(args.origin)
        ids = property_ids(args.properties_json)
        args.output_dir.mkdir(parents=True, exist_ok=True)
        count = write_sitemap(args.output_dir / 'sitemap.xml', origin, ids)
    except (ValueError, OSError, KeyError) as error:
        parser.error(str(error))
    print('Generated sitemap.xml with', count, 'public URLs.')


if __name__ == '__main__':
    main()
