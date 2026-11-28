"""Erstellt den lokalen Textbestand aus den amtlichen REVOSax-Fassungen."""
from pathlib import Path
from lxml import html
import json,re,subprocess,concurrent.futures
from datetime import datetime
sources={12053:"SOOSA",16220:"SächsFrTrSchulG",16935:"VwV Klassenarbeiten Oberschulen",21547:"VwV Bedarf und Schuljahresablauf 2026/2027",5441:"VwV LRS-Förderung",19743:"VwV Zeugnismuster"}
def clean(t):return ' '.join(t.split())
def parse(path):return html.parse(str(path),html.HTMLParser(encoding='utf-8'))
def load(url):
 path=Path('/tmp/sr'+url.split('/')[-1])
 if not path.exists():subprocess.run(['curl','-fsSL','--retry','2','--max-time','35','https://www.revosax.sachsen.de'+url,'-o',str(path)],check=True)
 return parse(path)
def iso(s):return datetime.strptime(s,'%d.%m.%Y').date().isoformat()
def version(job):
 i,url,dates=job;r=load(url);blocks={};pdf=r.xpath('//a[contains(@href,"vorschrift_gesamt") and contains(@href,".html")]/@href')[0]
 for sec in r.xpath('//section[@id][@title]'):
  key=sec.get('id');n='';lines=[]
  def save():
   if lines:blocks[key+'.'+n]=clean(' '.join(lines))
  for e in sec.xpath('./p|./dl'):
   for s in e.xpath('.//sup'):s.drop_tree()
   t=clean(e.text_content())
   m=re.match(r'^\((\d+[a-z]?)\)\s*',t)
   if m:save();n=m[1];lines=[];t=t[m.end():]
   if e.tag=='dl':t=' '.join(clean(x.text_content()) for x in e if isinstance(x.tag,str))
   lines.append(t)
  save()
 return dict(id=i,name=sources[i],url='https://www.revosax.sachsen.de'+pdf,start=iso(dates[0]),end=iso(dates[-1]) if len(dates)>1 else '9999-12-31',blocks=blocks)
jobs=[]
for i in sources:
 r=load('/vorschrift/'+str(i))
 for a in r.xpath('//a[@class="law_version_link"]'):
  ds=re.findall(r'\d\d\.\d\d\.\d{4}',a.text_content())
  if ds:jobs.append((i,a.get('href'),ds))
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool: versions=list(pool.map(version,jobs))
Path('dist/data.js').write_text('const versions='+json.dumps(versions,ensure_ascii=False)+';')
