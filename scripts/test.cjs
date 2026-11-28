const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const scope=vm.createContext({});
vm.runInContext(['data','engine'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n'),scope);
const cases=[
 ['conference','Vorbereitung Notenkonferenz?','Was brauche ich für die Zeugniskonferenz?'],
 ['promotion','Darf ein Schüler mit 2 5er im Zeignis versetzt werden?','Kann mein Kind mit zwei Fünfen versetzt werden?'],
 ['repeat','Darf ein Schüler die 7. Klasse wiederholen, wenn er bereits einmal wiederholt hat?','Nach einer Ehrenrunde noch einmal sitzenbleiben?'],
 ['exam','Wie stelle ich einen Antrag für einen NTA für die Abschlussprüfungen?','Wer entscheidet über Nachteilsausgleich bei der Prüfung?'],
 ['lrs','Was muss ich bei einem LRS Kind berücksichtigen?','Was gilt bei Lese-Rechtschreib-Schwäche?'],
 ['conduct','Darf ich eine 6 für schlechtes Benehmen geben?','Sechs als Strafnote für Verhalten?'],
 ['work','Was muss ich bei einer Klassenarbeit beachten?','Welche Regeln gelten für Klassenarbeiten?']
];
for(const [topic,...qs] of cases)for(const q of qs){const r=scope.resolve(q);assert.equal(r.topic,topic);assert.ok(r.notes.length);assert.ok(r.proof.length);if(['lrs','repeat','promotion','conference'].includes(topic))assert.ok(r.ask);if(topic==='exam')assert.match(r.open,/Frist/)}
for(const q of ['Wie hoch ist die Miete?','Welche Kosten entstehen für eine Klassenarbeit?'])assert.equal(scope.resolve(q).notes.length,0);
for(const q of ['Gilt die VwV Klassenarbeiten hier?','Was sagt die VwV LRS?'])assert.match(scope.resolve(q).notes[0],/öffentliche/);
assert.match(scope.resolve('LRS Abschlussprüfung','2026-11-28','lrs').notes[0],/Prüfungsausschuss/);
assert.match(scope.resolve('Notenkonferenz Versetzungsentscheidung','2026-11-28','conference').notes[1],/Klassenkonferenz/);
assert.ok(scope.resolve('Was steht in § 37 Abs. 2?').proof.length);
assert.equal(scope.resolve('Was steht in § 27 Abs. 12?').proof.length,0);
assert.equal(scope.resolve('Klassenarbeit','2031-11-28').proof.length,0);
assert.equal(scope.resolve('Klassenarbeit','2012-01-01').proof.length,0);
console.log('Fragepaare, Quellenbegrenzung, Teilantwort, Rückfragen, Stichtage und freie Normabfrage geprüft.');
