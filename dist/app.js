const el=id=>document.getElementById(id);
const add=(parent,tag,value)=>{const n=document.createElement(tag);n.textContent=value;parent.append(n);return n};
function link(parent,label,url){const a=add(parent,'a',label);a.href=url;a.target='_blank';a.rel='noopener'}
function button(parent,text,fn){const b=add(parent,'button',text);b.type='button';b.onclick=fn;return b}
const localDate=d=>d.split('-').reverse().join('.');
let history=[],pending='',context='';
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(new Date());
el('date').value=today;
const examples=['Wie bereite ich eine Notenkonferenz vor?','Kann ein Schüler mit zwei Fünfen versetzt werden?','Darf ein Kind die 7. Klasse erneut wiederholen?','Wie beantrage ich NTA für die Abschlussprüfung?','Was gilt bei LRS?','Darf ich für schlechtes Benehmen eine 6 geben?','Was muss ich bei einer Klassenarbeit beachten?'];
examples.forEach(q=>button(el('examples'),q,()=>{reset();el('q').value=q;submit()}));
function reset(){pending='';context='';history=[];el('out').replaceChildren();el('q').value='';el('label').textContent='Ihre Frage';el('reset').hidden=true}
el('reset').onclick=reset;
function evidence(parent,p){const d=add(parent,'details','');add(d,'summary',p.label.trim());add(d,'blockquote',p.quote);link(d,'REVOSax · Fassung vom '+localDate(p.date),p.url)}
function submit(){
 const q=el('q').value.trim();if(!q)return;
 let date=el('date').value;
 const explicit=q.match(/\b(\d{1,2})\.(\d{1,2})\.((?:19|20)\d{2})\b/);
 if(explicit){date=explicit[3]+'-'+explicit[2].padStart(2,'0')+'-'+explicit[1].padStart(2,'0');el('date').value=date}
 else if(/\b(?:19|20)\d{2}\b|letztes jahr|damals|vorjahr|letztes schuljahr/i.test(q)&&!history.length){const a=add(el('out'),'article','');add(a,'p','Welcher Stichtag ist gemeint? Bitte oben das Datum auswählen und die Frage ohne Jahresangabe erneut stellen.');return}
 const full=pending?context+' '+q:q;
 const r=resolve(full,date,pending||undefined);
 if(!pending){el('out').replaceChildren();history=[]}
 history.push(q);context=full;
 const a=add(el('out'),'article','');add(a,'small','Ihre Frage · '+localDate(date));add(a,'h2',q);
 if(r.notes.length){
 add(a,'h3','Kurzantwort');add(a,'p',r.notes[0]);evidence(a,r.proof[0]);
 if(r.notes.length>1)add(a,'h3','Was bedeutet das für meinen Fall?');
 let idx=1;
 for(const n of r.notes.slice(1)){add(a,'p',n);if(n.startsWith('Sind dies'))continue;if(r.proof[idx])evidence(a,r.proof[idx++])}
 const scope=r.proof.find(p=>p.label.includes('§ 1 Abs. 2 Satz 1'));if(scope){add(a,'h3','Geltung für eure Ersatzschule');evidence(a,scope)}
 }
 if(r.open){add(a,'h3','Was bleibt offen?');add(a,'p',r.notes.length||r.open===unknown?r.open:unknown+' '+r.open)}
 if(r.ask){add(a,'h3','Rückfrage');add(a,'p',r.ask);if(r.topic==='promotion'){
 const fields=['Fächer mit Fünf','Andere Fächer mit Drei oder besser'].map(label=>{const l=add(a,'label',label+' ');const input=add(l,'input','');input.placeholder='Fächer durch Komma trennen';return input});
 button(a,'Notenausgleich prüfen',()=>{if(fields.some(f=>!f.value.trim())){fields.find(f=>!f.value.trim()).focus();return}pending=r.topic;context=full;el('q').value='5er-Fächer: '+fields[0].value+' | Ausgleichsfächer: '+fields[1].value;submit()});
 }r.choices.forEach(s=>button(a,s,()=>{pending=r.topic;context=full;el('q').value=s;submit()}))}
 if(!r.notes.length&&r.open===unknown)related(a,q,date);
 pending=r.ask?r.topic:'';el('label').textContent=pending?'Antwort auf die Rückfrage':'Ihre Frage';el('reset').hidden=false;el('q').value='';a.scrollIntoView({block:'start'});
}
function related(parent,q,date){
 const terms=normalize(q).match(/[a-z]{5,}/g)?.filter(t=>!['einem','einen','meine','einer','welche','welcher','schuler','durfen','konnen'].includes(t)).map(t=>t.slice(0,Math.max(5,t.length-2)))||[];
 const hits=[];
 for(const v of versions.filter(v=>v.start<=date&&date<=v.end&&[12053,16220].includes(v.id))){
 for(const [key,quote] of Object.entries(v.blocks)){
 const [anchor,n]=key.split('.');const para=Number(anchor.slice(1));
 if(v.id===12053&&(!(para>=22&&para<=32||para>=34&&para<=52)||para===27&&['3','12'].includes(n)||para===28&&+n>6||para===31&&n==='2'))continue;
 if(!quote||quote.length<30||!terms.length)continue;
 const score=terms.filter(t=>normalize(quote).includes(t)).length;if(score<Math.min(2,terms.length))continue;
 hits.push({score,quote,url:v.url+'#'+anchor,label:v.name+' § '+anchor.slice(1)+(n?' Abs. '+n:''),date:v.start});
 }}
 if(!hits.length)return;
 add(parent,'h3','Textstellen zum Nachlesen');add(parent,'p','Diese Absätze enthalten Begriffe aus Ihrer Frage. Ihre Bedeutung für den Einzelfall ist offen.');
 hits.sort((a,b)=>b.score-a.score).slice(0,3).forEach(h=>evidence(parent,h));
}
document.querySelector('form').onsubmit=e=>{e.preventDefault();submit()};
for(const v of versions.filter(v=>v.end==='9999-12-31')){const p=add(el('sources'),'p','');link(p,v.name,v.url);add(p,'small','Fassung seit '+localDate(v.start))}
