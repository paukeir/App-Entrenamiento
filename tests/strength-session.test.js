import test from 'node:test';
import assert from 'node:assert/strict';
import {initialData} from '../model.js';
import {balancedStrengthPlan,muscleCoverage} from '../muscle-balance.js';
import {catalogExercise,initialPlyo,landingContacts,plyoCatalog} from '../exercise-catalog.js';
import {adjustPlyometricPlan,plyoHistory} from '../plyometrics.js';

const performed = (name,actualSets) => ({...catalogExercise(name),actualSets,actualWarmup:''});

test('Desequilibrio real de fuerza prioriza piernas y separa series directas de secundarias',()=>{
 const data=initialData();
 data.plans={};
 data.profile.availability={};
 data.profile.events=[];
 data.reports=[
  {date:'2027-01-05',type:'gym',status:'partial',exercises:[
   performed('Press vertical convergente',[{reps:12,weight:40},{reps:15,kind:'warmup'}]),
   performed('Press de piernas',[{weight:40}]),
  ]},
  {date:'2027-01-07',type:'gym',status:'skipped',exercises:[]},
  {date:'2027-01-12',type:'gym',status:'completed',exercises:[performed('Jalón al pecho',[{reps:12,weight:45}])]},
  {date:'2027-01-17',type:'run',status:'completed',distance:10},
 ];
 const map=muscleCoverage(data.reports,'2027-01-18');
 assert.equal(map.Pecho.direct,1);
 assert.equal(map.Tríceps.direct,0);
 assert.equal(map.Tríceps.indirect,1);
 assert.equal(map.Cuádriceps.last,null);
 const plan=balancedStrengthPlan(data,'2027-01-19');
 assert.equal(plan.strengthFocus,'lower');
 assert.ok(plan.exercises.some(e=>e.core));
 data.profile.availability={4:{strength:false}};
 for(const minutes of [30,45,60]){
  const full=balancedStrengthPlan(data,'2027-01-19',{minutes});
  assert.equal(full.strengthFocus,'full');
  assert.equal(full.durationMinutes,minutes);
  assert.ok(full.exercises.some(e=>e.name==='Press de piernas'));
  assert.ok(full.exercises.some(e=>e.core));
 }
 assert.equal(balancedStrengthPlan(data,'2027-01-19',{previous:{type:'run',rpe:8}}).strengthFocus,'upper');
});

test('Pliometría distingue aterrizajes, coordinación y corrección manual',()=>{
 assert.equal(landingContacts(initialPlyo[0],{reps:10}),10);
 assert.equal(landingContacts(catalogExercise('Pogo jumps unipodales',plyoCatalog),{reps:7}),14);
 assert.equal(landingContacts(catalogExercise('Drop jumps',plyoCatalog),{reps:4}),8);
 assert.equal(landingContacts(initialPlyo[0],{reps:10,contacts:6}),6);
 const drill=catalogExercise('Skipping alto',plyoCatalog);
 const report={date:'2027-01-10',type:'gym',status:'completed',plyometricBlock:[{...drill,actualSets:[{seconds:20}]}]};
 assert.equal(plyoHistory([report])[0].contacts,0);
});

test('Progresión de pliometría cambia solo una variable tras dos registros bien tolerados',()=>{
 const session=date=>({date,type:'gym',status:'completed',rpe:5,plyometricBlock:initialPlyo.map(exercise=>({
  ...exercise,actualSets:[{reps:exercise.reps},{reps:exercise.reps}],technique:'buena',landing:'estable',painDuring:'no',painNextDay:'no',
 }))});
 const reports=[session('2027-01-08'),session('2027-01-15')];
 const plan={type:'gym',plyometricBlock:initialPlyo};
 assert.deepEqual(adjustPlyometricPlan(plan,reports,'2027-01-22').plyometricBlock.map(e=>e.reps),[11,5,8]);
 reports[0].plyometricBlock[0].painNextDay='sí';
 assert.deepEqual(adjustPlyometricPlan(plan,reports,'2027-01-22').plyometricBlock.map(e=>e.reps),[10,5,8]);
});

test('Las gráficas no mezclan las unidades de las series de un ejercicio',async()=>{
 const {strengthSeries}=await import('../evolution.js');
 const reports=[{date:'2027-01-19',type:'gym',status:'completed',exercises:[
  performed('Jalón al pecho',[{reps:12,weight:45},{reps:12,weight:20,weightUnit:'por lado'},{reps:20,weight:15,kind:'warmup'}]),
 ]}];
 const stats=strengthSeries({reports});
 assert.equal(stats.find(row=>row.unit==='total').points[0].volume,540);
 assert.equal(stats.find(row=>row.unit==='por lado').points[0].volume,240);
});

test('Un día de fuerza perdido cambia el estímulo de la única sesión restante',()=>{
 const data=initialData();
 data.plans={};
 data.profile.availability={};
 data.profile.events=[];
 data.reports=[{date:'2027-01-19',type:'gym',status:'skipped',exercises:[]}];
 assert.equal(balancedStrengthPlan(data,'2027-01-21',{minutes:30}).strengthFocus,'full');
 const plan=balancedStrengthPlan(data,'2027-01-21',{minutes:30,previous:{type:'bike',rpe:8}});
 assert.equal(plan.strengthFocus,'upper');
 assert.equal(plan.exercises.some(e=>e.lowerBody),false);
});
