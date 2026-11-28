const coreSubjects=['Deutsch','Mathematik','Englisch','Physik','Chemie','WTH/Soziales'];
const otherSubjects=['Biologie','Geographie','Geschichte','Gemeinschaftskunde/Rechtserziehung','Kunst','Musik','Sport','Ethik','Religion','Informatik','Französisch','Spanisch','Russisch','Sorbisch','Technik/Computer','Weiteres Fach A','Weiteres Fach B','Weiteres Fach C'];
const core=s=>coreSubjects.includes(s);
const fits=(weak,strong)=>weak!==strong&&(!core(weak)||core(strong));
function checkGrades(grades,chosen){
 const weak=[...grades.keys()].filter(s=>grades.get(s)>=5).sort((a,b)=>Number(core(b))-Number(core(a)));
 const strong=[...grades.keys()].filter(s=>grades.get(s)<=3);
 const limits=[];
 if(weak.length>3)limits.push('Mehr als drei Fächer benötigen einen Ausgleich. Die reguläre Grenze liegt bei drei.');
 if(weak.filter(core).length>1)limits.push('In der besonderen Fächergruppe kann höchstens eine Fünf ausgeglichen werden.');
 const used=new Set(),proposal=new Map(),messages=[];
 for(const s of weak){
  if(grades.get(s)===6){limits.push(s+' hat eine Sechs. Diese Note ist regulär nicht ausgleichbar.');continue}
  const options=strong.filter(t=>fits(s,t)&&!used.has(t));
  const best=options[0];if(best){used.add(best);proposal.set(s,best)}
  const t=chosen.get(s);
  if(!t||!strong.includes(t))messages.push(s+': Wählen Sie ein anderes Fach mit einer Eins, Zwei oder Drei.'+(core(s)?' Geeignet sind '+coreSubjects.filter(x=>x!==s).join(', ')+'.':''));
  else if(!fits(s,t))messages.push(s+' 5 lässt sich mit '+t+' '+grades.get(t)+' nicht ausgleichen. Benötigt wird mindestens eine Drei in '+coreSubjects.filter(x=>x!==s).join(', ')+'.');
  else if([...chosen.values()].filter(x=>x===t).length>1)messages.push(t+' wurde mehrfach zugeordnet. Versuchen Sie eine Zuordnung mit verschiedenen Ausgleichsfächern.');
  else messages.push(s+' 5 passt zu '+t+' '+grades.get(t)+'.');
 }
 const possible=!limits.length&&proposal.size===weak.length;
 const paired=possible&&weak.every(s=>strong.includes(chosen.get(s))&&fits(s,chosen.get(s)))&&new Set(weak.map(s=>chosen.get(s))).size===weak.length;
 return {weak,strong,limits,proposal,messages,possible,paired};
}
function setupCalculator(){
 const grades=new Map(),chosen=new Map();
 const source=versions.find(v=>v.id===12053&&v.start==='2026-08-01');
 const rules=el('rules');
 add(rules,'p','Bei einem wichtigen Grund und positiver Prognose kommt eine Versetzung nach Absatz 4 in Betracht. Für inklusiv unterrichtete Schüler mit Förderschwerpunkt Lernen oder geistige Entwicklung gelten die besonderen Regeln in Absatz 5. Die Klassenkonferenz entscheidet unter Vorsitz der Schulleitung. Abschlussentscheidungen und besondere Bildungswege sind separat zu prüfen.');
 add(rules,'p','Für seine Vorschläge ordnet der Rechner jeder Fünf ein eigenes Ausgleichsfach zu. Wenn allein die Mehrfachverwendung einer Note den Unterschied macht, zeigt er den Fall als offen an.');
 for(const n of [1,2,3,4,5,6])evidence(rules,{label:'SOOSA § 28 Abs. '+n,date:source.start,quote:source.blocks['p28.'+n],url:source.url+'#p28'});
 evidence(rules,{label:'Geltung für anerkannte Ersatzschulen · SOOSA § 1 Abs. 2 Satz 1',date:source.start,quote:source.blocks['p1.2'].split('Für als Ersatzschulen')[0].trim(),url:source.url+'#p1'});
 const subject=el('subject'),grade=el('grade');
 for(const s of [...coreSubjects,...otherSubjects].sort((a,b)=>a.localeCompare(b,'de')))subject.add(new Option(s,s));
 function draw(){
  const state=checkGrades(grades,chosen);
  const list=el('grades'),pairs=el('pairs'),out=el('assessment');
  [list,pairs,out,el('trial')].forEach(n=>n.replaceChildren());
  for(const [s,g] of grades){const p=add(list,'p',s+' · Note '+g);button(p,'Entfernen',()=>{grades.delete(s);clean();draw()}).setAttribute('aria-label',s+' entfernen')}
  el('pairbox').hidden=!state.weak.some(s=>grades.get(s)===5);
  el('suggest').hidden=!state.proposal.size;
  for(const s of state.weak.filter(s=>grades.get(s)===5)){
   const l=add(pairs,'label',s+' · 5 ausgleichen mit');const select=add(l,'select','');
   select.add(new Option('Fach wählen',''));for(const t of state.strong)select.add(new Option(t+' · '+grades.get(t),t));
   select.value=chosen.get(s)||'';select.onchange=()=>{chosen.set(s,select.value);draw()};
  }
  const hint='Wählen Sie oben unter „Noten eingeben“ das Fach und die Note aus. Klicken Sie dann auf „Note übernehmen“. Wiederholen Sie das für jede weitere Note.';
  if(!grades.size){add(out,'h2','Vorschlag für den Notenausgleich');add(out,'p',hint);return}
  if(!state.weak.length){add(out,'h2','Kein Ausgleich erforderlich');add(out,'p','Unter den eingegebenen Noten ist keine Fünf oder Sechs.');add(out,'p',hint);return}
  const sharedOnly=!state.limits.length&&!state.possible&&state.weak.every(s=>state.strong.some(t=>fits(s,t)));
  add(out,'h2',state.possible?'Vorschlag für den Notenausgleich':sharedOnly?'Mehrfachverwendung gesondert prüfen':'Mit diesen Noten regulär nicht ausgleichbar');
  if(sharedOnly)add(out,'p','Es fehlen verschiedene Ausgleichsfächer. § 28 Abs. 2 benennt die Mehrfachverwendung derselben guten Note nicht ausdrücklich. Der Rechner trifft hierzu keine Entscheidung.');
  for(const line of state.limits)add(out,'p',line);
  for(const [s,t] of state.proposal)add(out,'p',s+' 5 ausgleichen mit '+t+' '+grades.get(t)+'.');
  for(const s of state.weak.filter(s=>grades.get(s)===5&&!state.proposal.has(s))){
   add(out,'p',s+' 5: Es fehlt ein verfügbares Ausgleichsfach mit einer Drei oder besser.'+(core(s)?' Infrage kommen '+coreSubjects.filter(t=>t!==s).join(', ')+'.':''));
  }
  if([...chosen.values()].some(Boolean)){
   const trial=el('trial');
   add(trial,'h3',state.paired?'Diese Zuordnung passt':'Prüfung Ihrer Zuordnung');
   for(const line of [...state.limits,...state.messages])add(trial,'p',line);
  }
  if(state.limits.length)add(out,'p','Einzelne passende Paare ändern das Gesamtergebnis nicht.');
  add(out,'p',hint);
  link(out,'SOOSA § 28 Abs. 1–6 · Fassung seit 01.08.2026',source.url+'#p28');
 }
 function clean(){for(const [s,t] of chosen)if(!(grades.get(s)>=5&&grades.get(t)<=3))chosen.delete(s)}
 el('enter').onclick=()=>{grades.set(subject.value,Number(grade.value));clean();draw()};
 el('suggest').onclick=()=>{const {proposal}=checkGrades(grades,chosen);chosen.clear();for(const pair of proposal)chosen.set(...pair);draw()};
 el('next').onclick=()=>{grades.clear();chosen.clear();subject.value='Mathematik';grade.value='5';rules.open=false;draw();subject.focus()};
 function navigate(){
  const pages=['start','fragen','notenausgleich'];
  const target=location.hash.slice(1);
  const page=pages.includes(target)?target:'start';
  for(const id of pages)el(id).hidden=id!==page;
  for(const a of document.querySelectorAll('nav a')){
   if(a.hash==='#'+page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  }
 }
 subject.value='Mathematik';draw();navigate();window.addEventListener('hashchange',navigate);
}
if(typeof document!=='undefined')setupCalculator();
