"""Static/regression checks for the audit; no network or database writes."""
import json
from pathlib import Path
import re
import sys
import tempfile
import unittest
from xml.etree import ElementTree

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from tools.seo_build import ROOT, normalize_origin, property_ids, sitemap_urls, write_sitemap
from tools.prepare_release import build


class AuditSEOTests(unittest.TestCase):
    def test_invalid_origins_are_rejected(self):
        for origin in ['http://qa.afrasafar.test', 'https://example.com',
                       'https://qa.afrasafar.test/path', 'https://u:p@qa.afrasafar.test',
                       'https://qa.afrasafar.test/?code=private', 'https://localhost',
                       'https://qa.afrasafar.test/#fragment']:
            with self.subTest(origin=origin), self.assertRaises(ValueError):
                normalize_origin(origin)

    def test_origin_is_normalized(self):
        self.assertEqual(normalize_origin('https://QA.AfraSafar.test/'), 'https://qa.afrasafar.test')

    def test_sitemap_omits_private_and_diagnostic_pages(self):
        urls = sitemap_urls('https://qa.afrasafar.test')
        self.assertEqual(len(urls), 17)
        self.assertEqual(len(urls), len(set(urls)))
        self.assertIn('https://qa.afrasafar.test/', urls)
        for name in ['admin.html', 'admin-v2/index.html', 'supabase-status.html',
                     'property-settings.html', 'search.html', 'messages.html',
                     'AfraSafar_All_Pages_Links.html', 'property.html']:
            self.assertNotIn('https://qa.afrasafar.test/' + name, urls)

    def test_only_active_properties_can_be_added(self):
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / 'properties.json'
            id = '00000000-0000-4000-8000-000000000001'
            source.write_text(json.dumps([{'id': id, 'is_active': True},
                                          {'id': id, 'is_active': True},
                                          {'id': 'not-active', 'is_active': False}]))
            self.assertEqual(property_ids(source), [id])

    def test_sitemap_is_valid_xml(self):
        with tempfile.TemporaryDirectory() as folder:
            output = Path(folder) / 'sitemap.xml'
            self.assertEqual(write_sitemap(output, 'https://qa.afrasafar.test'), 17)
            self.assertEqual(len(ElementTree.parse(output).getroot()), 17)

    def test_clean_release_has_canonicals_and_no_source_artifacts(self):
        with tempfile.TemporaryDirectory() as folder:
            output = Path(folder) / 'release'
            build('https://qa.afrasafar.test', output)
            self.assertIn('https://qa.afrasafar.test/sitemap.xml', (output / 'robots.txt').read_text())
            index = (output / 'index.html').read_text()
            self.assertEqual(index.count('rel="canonical"'), 1)
            self.assertIn('href="https://qa.afrasafar.test/"', index)
            self.assertIn('application/ld+json', index)
            self.assertNotRegex((output / 'property.html').read_text(), r'<link\b[^>]*rel="canonical"')
            for name in ['database', 'tools', 'qa', '.vscode', 'seo-pages.json', 'supabase-status.sql']:
                self.assertFalse((output / name).exists())
            for name in ['admin-v2/index.html', 'owner-reservations.html', 'messages.html']:
                self.assertIn('noindex', (output / name).read_text())
            self.assertTrue((output / 'supabase.js').exists())
            self.assertTrue((output / 'admin-v2/assets/css/vazirmatn.css').exists())
            self.assertTrue((output / 'public/manus-routes.json').exists())

    def test_existing_output_is_not_overwritten(self):
        with tempfile.TemporaryDirectory() as folder:
            output = Path(folder) / 'release'
            output.mkdir()
            (output / 'keep.txt').write_text('preserve')
            with self.assertRaises(ValueError):
                build('https://qa.afrasafar.test', output)
            self.assertEqual((output / 'keep.txt').read_text(), 'preserve')

    def test_release_cannot_replace_source(self):
        with self.assertRaises(ValueError):
            build('https://qa.afrasafar.test', ROOT)

    def test_public_content_is_prerendered(self):
        for name in ['about.html', 'contact.html', 'faq.html', 'rules.html', 'privacy.html',
                     'cities.html', 'regions.html', 'categories.html', 'become-host.html',
                     'magazine.html', 'journal-villa.html', 'discounts.html', 'referrals.html']:
            with self.subTest(page=name):
                text = (ROOT / name).read_text()
                self.assertRegex(text, r'<main id="ap-root"[^>]*>[\s\S]*<h1>[^<]+</h1>')
                self.assertNotIn('fonts.googleapis.com', text)


if __name__ == '__main__':
    unittest.main(verbosity=2)
