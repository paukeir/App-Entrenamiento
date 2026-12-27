import test from 'node:test';
import assert from 'node:assert/strict';
import {initialData,upgradeData,validateData} from '../model.js';
import {estimateTriathlon,triathlonAssessment} from '../season.js';
import {competitionPlan} from '../competition-calendar.js';
import {reviewRemainingWeek} from '../adaptive.js';
import {progressExercise} from '../progression.js';

test('La migración del calendario conserva los registros y no vuelve a confirmar objetivos editados',()=>{
 const original=initialData();
 const migrated=validateData(upgradeData(original));
 assert.deepEqual(migrated.reports.filter(r=>r.date!=='2026-12-15'),original.reports);
 const nantes=migrated.profile.events.find(e=>e.id==='nantes-2027');
 const tri=migrated.profile.events.find(e=>e.id==='mtri-valencia-2027');
 assert.equal(nantes.confirmed,false);
 assert.equal(nantes.date,null);
 assert.equal(nantes.status,'postponed');
 assert.equal(tri.confirmed,true);
 assert.equal(migrated.profile.events.filter(e=>e.id?.startsWith('circuit-')).length,8);
 tri.modality='sprint';
 assert.equal(upgradeData(migrated).profile.events.find(e=>e.id===tri.id).modality,'sprint');
});

test('Una carrera B entre semana permite retirar calidad y respeta los registros',()=>{
 const data=upgradeData(initialData());
 const race={id:'race-test',name:'5K de prueba',date:'2027-01-21',sport:'run',distanceKm:5,confirmed:true,priority:'B'};
 data.profile.events.push(race);
 data.plans['2027-01-20']={type:'bike',title:'Intervalos',details:'',intensity:'series'};
 const result=reviewRemainingWeek(data,'2027-01-18');
 assert.equal(result.changes['2027-01-20'].type,'rest');
 assert.equal(result.changes['2027-01-21'].distanceKm,5);
 assert.equal(competitionPlan('2027-01-21',null,[{...race,confirmed:false}]),null);
});

test('La calculadora usa las distancias de Valencia y admite transiciones de cero',()=>{
 const inputs={swimPace:120,bikeSpeed:30,runPace:300,t1:0,t2:60};
 const olympic=estimateTriathlon('olympic',inputs),sprint=estimateTriathlon('sprint',inputs);
 assert.deepEqual(olympic.segments,[1800,0,4320,60,2910]);
 assert.equal(sprint.total,4920);
 assert.equal(estimateTriathlon('olympic',{...inputs,bikeSpeed:0}),null);
});

test('La evaluación no deduce distancia continua de la distancia total',()=>{
 const result=triathlonAssessment([{date:'2027-01-10',type:'swim',status:'completed',distance:1.2}]);
 assert.deepEqual(result.measures,[0,1200,0,0]);
 assert.match(result.recommendation,/sprint/);
});

test('Una carga real posterior prevalece sobre la referencia comunicada',()=>{
 const exercise={name:'Jalón al pecho',unit:'total',sets:3,reps:10};
 const references=upgradeData(initialData()).profile.references2027.strength;
 assert.equal(progressExercise(exercise,[],'2027-01-18',{references}).weight,45);
 const report={date:'2027-01-16',type:'gym',status:'completed',exercises:[{...exercise,actualSets:[{weight:47.5,reps:10}]}]};
 assert.equal(progressExercise(exercise,[report],'2027-01-18',{references}).weight,47.5);
});
