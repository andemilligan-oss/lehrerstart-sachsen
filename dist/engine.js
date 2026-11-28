const ASOF='2026-11-28';
const unknown='Diese Frage lässt sich mit den für diese Anwendung zugelassenen Quellen nicht eindeutig beantworten.';
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/pruef/g,'pruf').replace(/funf|fuenf/g,'5').replace(/sechs/g,'6').replace(/\s+/g,' ').trim();
const groups=[
 ['exam',/nachteil|\bnta\b|zeitverlanger|zeitzuschlag/],
 ['lrs',/\blrs\b|legasthen|lese.?rechtschreib/],
 ['conference',/notenkonfer|zeugniskonfer|versetzungskonfer|zensurenkonfer/],
 ['repeat',/wiederhol|sitzen.?bleib|ehrenrunde/],
 ['promotion',/versetz|notenausgleich|ausgleich.{0,15}5|5.{0,16}zeugnis|5er/],
 ['conduct',/benehmen|betragen|verhalten|stort|storung|disziplin|strafnote/],
 ['work',/klas+en.?arbei|klas+en.?abei|schulaufgabe/],
 ['competence',/kompetenztest/],['homework',/hausaufgab/],['skip',/uberspring/],
 ['cheat',/tausch|spick|abschreib/],['certificate',/ersatzschul.*(zeugnis|prufung)|(zeugnis|prufung).*ersatzschul/],
 ['quiz',/kurzkontroll/],['miss',/leistungsverweiger|nicht erbracht|nachschreib|nachhol/]
];
function resolve(question,date=ASOF,topic){
 const q=normalize(question);
 const result={notes:[],proof:[],open:'',ask:'',choices:[],date};
 const issue=(msg)=>{result.open=msg;return result};
 const law=(id,day)=>versions.find(v=>v.id===id&&v.start<=day&&v.end>=day);
 function proof(key,sub='',excerpt='',id=12053){
  const now=law(id,ASOF),v=law(id,date),base=now?.blocks[key],body=v?.blocks[key];
  if(!base||!body||body!==base||excerpt&&!body.includes(excerpt))throw new Error('version');
  const [anchor,n]=key.split('.');
  const label=anchor.startsWith('p')?'§ '+anchor.slice(1)+(n?' Abs. '+n:''):anchor==='romI'?'Ziff. I':anchor==='vwv1'?'Ziff. 1':'Teil C Ziff. XII Nr. 1';
  const ref={label:v.name+' '+label+' '+sub,url:v.url+'#'+anchor,quote:excerpt||body,date:v.start,id};
  if(!result.proof.some(p=>p.label===ref.label&&p.quote===ref.quote))result.proof.push(ref);
 }
 function note(msg,...args){proof(...args);result.notes.push(msg)}
 function ask(msg,...options){result.ask=msg;result.choices=options}
 if(date>ASOF||!date)return issue('Für diesen Stichtag ist keine geprüfte Fassung hinterlegt.');
 if(/schulgesetz|schulg\b/.test(q))return issue('Das Sächsische Schulgesetz gehört nicht zum zugelassenen Quellenbestand.');
 if(/gymnas|grundschul|berufsschul|abendoberschul|andere bundesland/.test(q))return issue('Der Fall liegt außerhalb des hier geprüften Schulprofils.');
 if(/miete|pizza|gehalt|schulgeld|vergutung|parkplatz|gebuhr|bezahlen|bezahlt|kosten|aufbewahrungsfrist.{0,20}personal/.test(q))return issue(unknown);
 if(/(wie viel|welche|wie hoch|exakt|genau).{0,32}(geld|minuten|prozent|gebuhr)|darf.{0,24}(film|aufnehm|veroffent)|aufbewahr.{0,40}(digital|cloud)/.test(q))return issue(unknown);
 if(!topic&&/spick|tausch|abschreib/.test(q))topic='cheat';
 if(!topic&&/nachschreib|nachhol|verpasst|versaumt/.test(q)&&/arbeit|leistung/.test(q))topic='miss';
 if(!topic&&/grundlage|recht|ausstell|erteil/.test(q)&&/ersatzschule/.test(q)&&/zeugnis|prufung/.test(q))topic='certificate';
 if(!topic)topic=groups.find(([,pattern])=>pattern.test(q))?.[0];
 result.topic=topic;
 try{
 if(/vwv/.test(q)&&/klassenarbeit|lrs|lese.rechtschreib/.test(q)){
 const lrs=/lrs|lese.rechtschreib/.test(q);
 note('Der ausdrücklich genannte Geltungsbereich umfasst öffentliche Schulen. Daraus lässt sich für eure Ersatzschule keine Pflicht ableiten.',lrs?'vwv1.':'romI.','',lrs?'Die Verwaltungsvorschrift gilt für alle öffentlichen allgemein bildenden und Berufsbildenden Schulen im Freistaat Sachsen.':'Die Verwaltungsvorschrift gilt für alle Oberschulen in öffentlicher Trägerschaft im Freistaat Sachsen.',lrs?5441:16935);
 return result;
 }
 switch(topic){
 case 'conference':
 note('Für die Fachnote werden schriftliche, mündliche und praktische Leistungen zusammengeführt. Klassenarbeiten haben insgesamt in der Regel höheres Gewicht. Komplexe Leistungen können wie Klassenarbeiten gewichtet werden.','p27.2');
 if(/versetzung|jahresende|jahreszeugnis/.test(q))note('Bei der Versetzung entscheidet die Klassenkonferenz unter Vorsitz der Schulleitung. Die Entscheidung gehört ins Jahreszeugnis.','p28.6');
 else if(!/halbjahr/.test(q))ask('Geht es um die Noten zum Halbjahr oder um eine Versetzungsentscheidung?', 'Halbjahr','Versetzungsentscheidung');
 result.open='Eine schulinterne Tagesordnung, Einreichungsfrist oder Protokollvorlage ist damit nicht belegt.';break;
 case 'promotion':{
 note('Zwei Fünfen schließen eine Versetzung nicht automatisch aus. Entscheidend sind die betroffenen Fächer und die möglichen Ausgleichsnoten.','p28.1');
 note('In Deutsch, Mathematik, Englisch, Physik, Chemie und WTH/Soziales ist nur eine Fünf ausgleichbar, mit mindestens einer Drei in einem anderen Fach dieser Gruppe. In den übrigen Fächern kann eine Fünf durch eine Drei oder besser in einem anderen Fach ausgeglichen werden. Eine Sechs ist nicht ausgleichbar.','p28.2');
 note('Der reguläre Ausgleich ist in höchstens drei Fächern zulässig.','p28.3');
 const core=[/deutsch/,/mathe/,/englisch/,/physik/,/chemie/,/wth|wirtschaft.technik/];
 const parseSubjects=t=>t.split(/,| und |;/).map(s=>s.trim()).filter(Boolean);
 const inputs=q.match(/5er-facher\s*:\s*([^|]+)\|\s*ausgleichsfacher\s*:\s*(.*)$/);
 let evaluated=false;
 if(inputs){
 const weak=parseSubjects(inputs[1]),good=parseSubjects(inputs[2]).filter(t=>!['keine','keins'].includes(t));
 const isCore=t=>core.some(re=>re.test(t));
 const known=t=>isCore(t)||/^(biologie|bio|geschichte|geo(grafie|graphie)?|kunst|musik|sport|ethik|religion|informatik|franzosisch|spanisch|gemeinschaftskunde)$/.test(t);
 if(weak.length===2&&weak.concat(good).every(known)&&new Set(weak.concat(good)).size===weak.length+good.length){
 const coreCount=weak.filter(isCore).length;
 const ok=coreCount<=1&&good.length>=2&&(!coreCount||good.some(isCore));
 result.notes.unshift(ok?'Für die beiden angegebenen Fünfen ist nach der allgemeinen Ausgleichsregel ein Ausgleich möglich, wenn dies die einzigen nicht ausreichenden Leistungen sind.':'Die beiden angegebenen Fünfen lassen sich mit den genannten Ausgleichsfächern nach der allgemeinen Regel nicht beide ausgleichen.');
 result.proof.unshift({...result.proof[1]});evaluated=true;
 }
 }
 note('Bei wichtigem Grund und positiver Prognose soll die Konferenz auch ohne regulären Ausgleich versetzen.','p28.4');
 note('Für inklusiv unterrichtete Schüler mit Förderschwerpunkt Lernen oder geistige Entwicklung gelten eigene Regeln.','p28.5');
 note('Die Klassenkonferenz entscheidet unter Vorsitz der Schulleitung.','p28.6');
 if(!evaluated)ask('In welchen beiden Fächern stehen die Fünfen? Welche anderen Fächer sind mit Drei oder besser bewertet?');
 break}
 case 'repeat':
 if(/freiwillig|antrag der eltern/.test(q)){note('Eine freiwillige Wiederholung erfordert einen Antrag der Eltern oder des volljährigen Schülers und die Zustimmung der Klassenkonferenz unter Vorsitz der Schulleitung. Sie ist in der Regel nur zum Schuljahresbeginn möglich. Für Abschlussklassen gilt die genannte Ausnahme bei längerem Unterrichtsversäumnis.','p31.1');note('Die freiwillige Wiederholung zählt als Wiederholung wegen Nichtversetzung.','p31.3')}
 else if(/nichtversetz|nicht versetzt/.test(q)){
 note('Für Klasse 7 und 8 im Realschulbildungsgang kommt bei erneuter Nichtversetzung aus derselben oder der direkt folgenden Klasse ein Wechsel in die nächsthöhere Hauptschulklasse in Betracht. Voraussetzung sind die Anhörung der Eltern und der Beschluss der Klassenkonferenz.','p29.1');
 note('Im Hauptschulbildungsgang regelt Absatz 2 den Übergang in die nächsthöhere Klasse und eine mögliche Ausnahme auf Antrag.','p29.2');
 }else ask('Geht es um einen freiwilligen Antrag oder eine erneute Nichtversetzung? Welche Klasse wurde bereits wiederholt und welcher Bildungsgang wird besucht?', 'Freiwillige Wiederholung','Erneute Nichtversetzung');
 note('Zusätzlich ist die bisherige Schulzeit zu prüfen. § 30 regelt das Überschreiten der regulären Schulzeit und nennt Ausnahmen.','p30.');
 result.open='Eine frühere Wiederholung allein entscheidet den Einzelfall nicht.';break;
 case 'exam':case 'lrs':
 if(/prufung|abschluss|realabschluss/.test(q)){
 note('Für die in § 22 Abs. 5 genannten Schüler legt der Prüfungsausschuss Hilfsmittel und Nachteilsausgleich für jedes Prüfungsfach fest. Die fachlichen Anforderungen bleiben gleich.','p35.5');
 note('Das gilt über die Verweisung in § 49 auch für die Hauptschulabschlussprüfung.','p49.');
 note('Zu den erfassten Fällen gehört eine festgestellte Teilleistungsschwäche.','p22.5','Nr. 3','die eine festgestellte Teilleistungsschwäche aufweisen,');
 result.open='Wer einen förmlichen Antrag einreichen muss, welches Formular oder welche Nachweise einzureichen sind und welche Frist gilt, ist mit diesen Bestimmungen nicht belegt.';
 }else{
 note('Bei festgestellter Teilleistungsschwäche legt die Fachlehrkraft Maßnahmen zur Leistungsermittlung im Einvernehmen mit der Schulleitung fest. Die Maßnahmen richten sich nach der Beeinträchtigung. Die fachlichen Anforderungen bleiben gleich.','p22.5');
 if(topic==='lrs')note('Die VwV LRS-Förderung nennt öffentliche Schulen als Geltungsbereich. Ihre Maßnahmen lassen sich allein daraus nicht als Pflicht für eure Schule übernehmen.','vwv1.','','Die Verwaltungsvorschrift gilt für alle öffentlichen allgemein bildenden und Berufsbildenden Schulen im Freistaat Sachsen.',5441);
 if(!/unterricht|bewertung|leistungsermittlung/.test(q))ask('Geht es um Unterricht, Leistungsbewertung oder die Abschlussprüfung?', 'Unterricht','Leistungsbewertung','Abschlussprüfung');
 result.open='Eine bestimmte Fördermethode, feste Zusatzzeit oder automatische Befreiung von der Benotung ist hierdurch nicht belegt.';
 }break;
 case 'conduct':
 note('Als Fachnote ist eine Sechs allein für schlechtes Benehmen nicht begründet. Die Fachnote bewertet die im Unterricht erbrachten Leistungen.','p22.4','Satz 1','Grundlage der Leistungsbewertung in einem Unterrichtsfach sind alle vom Schüler im Zusammenhang mit dem Unterricht erbrachten schriftlichen, mündlichen und praktischen Leistungen.');
 note('Für Betragen gilt eine eigene Skala von Eins bis Fünf. Eine Sechs ist dort nicht vorgesehen.','p23.8');
 if(/verweiger|nicht erbracht/.test(q))note('Bei zu vertretender Nichterbringung einer Leistung muss die Lehrkraft die Gründe, das Alter und den Entwicklungsstand berücksichtigen.','p23.4');break;
 case 'work':
 if(/anzahl|wie viele|wieviel|pro (tag|woche)/.test(q)||!/ankund|zuruck|ruckgabe|korrig|vorher/.test(q))note('Planung: Die Fachkonferenzen legen die Anzahl zu Schuljahresbeginn auf Grundlage der Lehrpläne fest.','p24a.1');
 note('Termin: In der Regel höchstens eine Klassenarbeit am Tag und drei in der Woche. In der Regel mindestens eine Woche vorher ankündigen.','p24a.3');
 if(!/ankund|vorher|wie fruh/.test(q)){
 note('Durchführung: Die Arbeit kann in der Regel erst nach Abschluss der Unterrichtseinheit angesetzt werden. Früheres Grundlagenwissen kann einbezogen werden.','p24.2');
 note('Korrektur: Möglichst bald zurückgeben und besprechen. Die Rückgabe soll innerhalb von 14 Tagen erfolgen. Schwere Sprach- und Ausdrucksmängel sind zu vermerken.','p24a.4');
 note('Bewertung: Für die Fachnote haben Klassenarbeiten insgesamt in der Regel höheres Gewicht als die übrigen Leistungen insgesamt.','p27.2');
 note('Rücklauf: Die Arbeit wird zur Kenntnisnahme mitgegeben. Absatz 5 regelt Rückgabe, Aufbewahrung und mögliche frühere Aushändigung.','p24a.5');
 }break;
 case 'quiz':note('Die Anzahl der Kurzkontrollen bestimmt die Fachlehrkraft.','p24a.2');break;
 case 'skip':note('In Klasse 5 bis 8 können die Eltern das Überspringen beantragen. Die Klassenkonferenz entscheidet unter Vorsitz der Schulleitung anhand der Leistungen und Befähigung.','p32.');break;
 case 'homework':note('Hausaufgaben müssen ohne außerschulische Hilfe zu bewältigen sein. Umfang und Schwierigkeit müssen passen. Die tägliche Gesamtbelastung ist zu berücksichtigen.','p25.1');note('Die Ferien sollen in der Regel frei von Hausaufgaben bleiben.','p25.3');break;
 case 'cheat':note('Bei Täuschung soll die Fachlehrkraft die Wiederholung anordnen, die Bewertung herabsetzen oder im schweren Fall eine Sechs geben. Bei einem Versuch kann sie entsprechend verfahren.','p26.');break;
 case 'miss':note('Bei zu vertretender Nichterbringung entscheidet die Lehrkraft unter Berücksichtigung von Gründen, Alter und Entwicklungsstand über eine Sechs oder das Auslassen der Bewertung.','p23.4');note('Bleibt ein fehlender schriftlicher Leistungsnachweis ohne Bewertung, kann Gelegenheit zum Nachholen gegeben werden.','p23.5');break;
 case 'certificate':note('Mit der Anerkennung darf eine Ersatzschule nach den Vorschriften für öffentliche Schulen Prüfungen abhalten und Zeugnisse erteilen.','p8.2','','',16220);break;
 case 'competence':if(date<'2026-08-01'||date>'2027-07-31')return issue('Die geprüfte Regel betrifft das Schuljahr 2026/27.');note('Für Schulen in freier Trägerschaft ist die Teilnahme an den Kompetenztests freiwillig.','gbstCromXII.','','Schulen in freier Trägerschaft können freiwillig an den Kompetenztests teilnehmen.',21547);break;
 default:{
 // Für weitere Fragen können Lehrkräfte jede erfasste anwendbare Norm direkt abfragen.
 const reference=q.match(/§\s*(\d+)([a-z]?)\s*(?:abs(?:atz)?\.?\s*(\d+[a-z]?))?/);
 if(!reference||!/wortlaut|was (steht|regelt|sagt)|lautet|zeige|zitiere/.test(q))return issue(unknown);
 const [,number,letter,para]=reference;
 const id=/frtrschulg|freien tragerschaft|freier tragerschaft/.test(q)?16220:12053;
 const allowed=id===16220||((+number>=22&&+number<=30||+number>=34&&+number<=52||+number===32)&&!(+number===27&&['3','12'].includes(para))&&!(+number===28&&+para>6))||(+number===31&&['1','3'].includes(para));
 if(!allowed)return issue('Für diese Bestimmung ist die Anwendbarkeit hier nicht bestätigt.');
 if(!para&&law(id,date)?.blocks['p'+number+letter+'.1'])return issue('Bitte geben Sie auch den Absatz an, den Sie nachlesen möchten.');
 note('Der folgende Wortlaut beantwortet die Frage nach dem Inhalt der angegebenen Vorschrift. Eine Entscheidung über einen Einzelfall ist damit nicht verbunden.','p'+number+letter+'.'+(para||''),'','',id);break;
 }
 }
 if(result.proof.some(p=>p.id===12053)){
 const scope=law(12053,ASOF).blocks['p1.2'].split('Für als Ersatzschulen')[0].trim();
 proof('p1.2','Satz 1',scope);
 }
 return result;
 }catch{return {...result,notes:[],proof:[],ask:'',choices:[],open:'Für den gewählten Stichtag konnte die vollständige Belegkette nicht bestätigt werden.'}}
}
