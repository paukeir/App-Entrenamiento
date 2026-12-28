import test from 'node:test';
import assert from 'node:assert/strict';
import {initialData,upgradeData,validateData,availabilityFor} from '../model.js';
import {reviewRemainingWeek,proposeAdjustment,acceptAdjustment} from '../adaptive.js';
import {previewTrainingImport} from '../training-import.js';
import {progressExercise} from '../progression.js';

const makeRun=(date,id)=>({id,date,type:'run',title:'Rodaje de prueba',status:'completed',distance:6,duration:'38:00',rpe:4});

test('El plan de vuelta convive con el aplazamiento de Nantes y conserva el historial',()=>{
 const original=initialData();
 const data=validateData(upgradeData(original));
 assert.deepEqual(data.reports.filter(report=>report.date!=='2026-12-15'),original.reports);
 assert.equal(data.plans['2026-12-28'].distanceKm,4);
 assert.equal(data.plans['2027-01-03'].maxDistanceKm,10);
 assert.equal(data.profile.events.find(event=>event.id==='nantes-2027').status,'postponed');
 assert.equal(data.profile.events.find(event=>event.id==='mtri-valencia-2027').confirmed,true);
 assert.deepEqual(upgradeData(data),data);
});

test('La disponibilidad temporal caduca y el ciclismo requiere confirmación',()=>{
 const data=upgradeData(initialData());
 data.profile.availability={1:{rest:true}};
 data.profile.temporaryAvailability.days[1]={rest:false,start:'17:00',end:'17:20'};
 data.reports.push(makeRun('2027-01-03','jan'));
 assert.equal(availabilityFor(data,'2027-01-04').minutes,20);
 assert.equal(availabilityFor(data,'2027-02-01').rest,true);
 assert.equal(reviewRemainingWeek(data,'2027-01-04','2027-01-04',{includeNext:true}).changes['2027-01-04'].durationMinutes,20);
 data.reports.push(makeRun('2027-01-31','feb'));
 assert.ok(!Object.values(reviewRemainingWeek(data,'2027-02-01','2027-02-01',{includeNext:true}).changes).some(plan=>plan.type==='bike'));
 data.profile.bikeAvailableFrom='2027-02-01';
 assert.equal(reviewRemainingWeek(data,'2027-02-01','2027-02-01',{includeNext:true}).changes['2027-02-03'].type,'bike');
});

test('La importación conserva valores guardados y completa métricas ausentes sin duplicar',()=>{
 const data=upgradeData(initialData());
 const report=makeRun('2027-01-03','fixture');
 data.reports.push({...report,notes:'Mantener esta nota'});
 const input={format:'ritmo-training-1',reports:[{...report,id:'imported',heartRate:154,calories:400}]};
 const result=previewTrainingImport(data,input).data;
 const matches=result.reports.filter(record=>record.date===report.date);
 assert.equal(matches.length,1);
 assert.equal(matches[0].notes,'Mantener esta nota');
 assert.equal(matches[0].heartRate,154);
 assert.equal(matches[0].cadence,undefined);
 assert.equal(previewTrainingImport(result,input).added.length,0);
});

test('La progresión ignora el calentamiento y usa el RIR de las series efectivas',()=>{
 const target={name:'Ejercicio',unit:'total',sets:2,reps:10,maxReps:12,weight:40,incrementKg:2.5};
 const sets=[{kind:'warmup',weight:20,reps:12},{weight:40,reps:12,rir:2},{weight:40,reps:12,rir:2}];
 const report={date:'2027-01-05',type:'gym',status:'completed',feeling:'Bien',rpe:6,exercises:[{...target,actualSets:sets}]};
 assert.equal(progressExercise(target,[report],'2027-01-06').weight,42.5);
 sets[2].pain='Molestia';
 assert.equal(progressExercise(target,[report],'2027-01-06').weight,40);
});

test('Una sesión omitida se registra y conserva el plan original',()=>{
 const data=upgradeData(initialData());
 const date='2026-12-30';
 const proposal=proposeAdjustment(data,date,'missed',30,date);
 const next=acceptAdjustment(data,proposal,'missed-test');
 assert.equal(next.reports.find(report=>report.date===date).status,'skipped');
 assert.match(next.planArchive['missed-test'][date].title,/500 m/);
 assert.equal(next.plans[date].title,data.plans[date].title);
});
