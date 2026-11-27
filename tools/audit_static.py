"""Static references and source syntax audit; Python standard library and Node.js."""
from collections import Counter
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
class Page(HTMLParser):
    def __init__(self):
        super().__init__(); self.references=[]; self.ids=[]; self.scripts=[]; self.current=None
    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs)
        if attrs.get('id'):self.ids.append(attrs['id'])
        for attr in ('src','href','poster'):
            if attrs.get(attr):self.references.append(attrs[attr])
        if tag=='script' and not attrs.get('src'):
            self.current={'type':attrs.get('type',''),'text':''}
    def handle_data(self,data):
        if self.current is not None:self.current['text']+=data
    def handle_endtag(self,tag):
        if tag=='script' and self.current is not None:
            self.scripts.append(self.current);self.current=None

def audit(root=ROOT):
    root=Path(root).resolve();missing=[];duplicates=[];syntax=[];html_count=0;css_count=0;inline=0;external=0
    def reference(file,value):
        u=urlsplit(value)
        if u.scheme or u.netloc or not u.path:return
        target=root/unquote(u.path.lstrip('/')) if value.startswith('/') else file.parent/unquote(u.path)
        if not target.exists():missing.append({'file':file.relative_to(root).as_posix(),'target':value})
    for file in sorted(root.rglob('*.html')):
        html_count+=1;page=Page();page.feed(file.read_text(encoding='utf-8'))
        duplicates.extend({'file':file.relative_to(root).as_posix(),'id':id} for id,n in Counter(page.ids).items() if n>1)
        for url in page.references:reference(file,url)
        for i,script in enumerate(page.scripts):
            if script['type'] not in ('','text/javascript','application/javascript','module') or not script['text'].strip():continue
            mode='module' if script['type']=='module' else 'commonjs'
            result=subprocess.run(['node','--check','--input-type='+mode],input=script['text'],capture_output=True,text=True)
            inline+=1
            if result.returncode:syntax.append({'file':file.relative_to(root).as_posix(),'inline':i,'message':result.stderr})
    for file in sorted(root.rglob('*.css')):
        css_count+=1
        for url in re.findall(r'url\(\s*["\x27]?([^"\x27\)]+)',file.read_text(encoding='utf-8')):reference(file,url.strip())
    for file in sorted(root.rglob('*.js')):
        if file.name in ('tailwindcss.js','maplibre-gl.js','rtl-text.js'):continue
        external+=1;result=subprocess.run(['node','--check',str(file)],capture_output=True,text=True)
        if result.returncode:syntax.append({'file':file.relative_to(root).as_posix(),'message':result.stderr})
    return {'html_pages':html_count,'css_files':css_count,'inline_js_checked':inline,'external_js_checked':external,
            'missing_references':missing,'duplicate_ids':duplicates,'syntax_errors':syntax}

if __name__=='__main__':
    result=audit(sys.argv[1] if len(sys.argv)>1 else ROOT)
    output=ROOT/'qa'/'audit-static.json';output.parent.mkdir(exist_ok=True);output.write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps(result,ensure_ascii=False,indent=2))
    sys.exit(bool(result['missing_references'] or result['duplicate_ids'] or result['syntax_errors']))

