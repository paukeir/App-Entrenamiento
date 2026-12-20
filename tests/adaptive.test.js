import {reviewRemainingWeek as reviewRemainingWeekForTest} from '../adaptive.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {initialData} from '../model.js';
import {acceptAdjustment, proposeAdjustment} from '../adaptive.js';
import {previewTrainingImport} from '../training-import.js';
import {progressExercise} from '../progression.js';

const quality={type:'run',title:'Series',details:'Trabajo de calidad',intensity:'series',distanceKm:6};
const rest={type:'rest',title:'Descanso',details:''};
const complete=(date,extra={})=>({id:date,date,type:'run',title:'Actividad registrada',status:'completed',...extra});

test('El 9/12 no se recuperan las series y se protege la descarga para Sevilla',()=>{
 const data=initialData();
 data.plans['2026-12-09']=quality;
 const result=proposeAdjustment(data,'2026-12-09','missed',30,'2026-12-10');
 assert.equal(result.skip,'2026-12-09');
 assert.equal(result.changes['2026-12-10'].intensity,'suave');
 assert.equal(result.changes['2026-12-11'].type,'rest');
 assert.equal(result.changes['2026-12-12'].title,'Trote opcional');
 assert.equal(result.changes['2026-12-13'].intensity,'carrera');
 const next=acceptAdjustment(data,result,'test');
 assert.equal(next.planArchive.test['2026-12-09'].title,'Series');
 assert.equal(next.reports.at(-1).status,'skipped');
 assert.equal(data.reports.length+1,next.reports.length);
});

test('Semana normal: se traslada solo si hay hueco y separación de otras cargas altas',()=>{
 const data=initialData();
 data.plans={'2026-11-24':quality,'2026-11-26':rest,'2026-11-25':rest,'2026-11-27':rest};
 const result=proposeAdjustment(data,'2026-11-24','missed');
 assert.equal(result.changes['2026-11-26'].rescheduledFrom,'2026-11-24');
 data.plans['2026-11-27']=quality;
 assert.deepEqual(proposeAdjustment(data,'2026-11-24','missed').changes,{});
});

test('Fatiga antes de tirada y escalada antes de tren superior reducen la carga',()=>{
 const data=initialData();
 data.plans={'2026-11-29':{...quality,intensity:'tirada larga'},'2026-12-01':{type:'gym',title:'Tren superior',details:''}};
 assert.equal(proposeAdjustment(data,'2026-11-29','legs').changes['2026-11-29'].type,'rest');
 assert.equal(proposeAdjustment(data,'2026-12-01','climbing').changes['2026-12-01'].type,'rest');
});

test('Solo las competiciones confirmadas cambian la propuesta y se conserva la fecha',()=>{
 const data=initialData();
 const event={date:'2026-11-29',confirmed:false,name:'Nueva carrera',distanceKm:10};
 data.profile.events.push(event);
 assert.deepEqual(proposeAdjustment(data,'2026-11-26','review').changes,{});
 event.confirmed=true;
 assert.equal(proposeAdjustment(data,'2026-11-26','review').changes[event.date].title,event.name);
});

test('Recuperación tras media maratón registrada',()=>{
 const data=initialData();
 data.reports.push(complete('2026-12-13',{isRace:true}));
 data.plans['2026-12-15']=quality;
 assert.equal(proposeAdjustment(data,'2026-12-14','review').changes['2026-12-15'].type,'rest');
});

test('La importación repetida no duplica ni modifica registros de esa fecha',()=>{
 const data=initialData();
 const fresh=complete('2026-12-06');
 const bundle={format:'ritmo-training-1',reports:[complete('2026-10-29'),fresh]};
 const first=previewTrainingImport(data,bundle);
 assert.equal(first.added.length,1);
 assert.deepEqual(first.data.reports[0],data.reports[0]);
 assert.equal(previewTrainingImport(first.data,bundle).added.length,0);
});

test('Doble progresión: solo sube al alcanzar el rango alto en todas las series de una sesión completa',()=>{
 const exercise={name:'Remo',unit:'total',sets:3,reps:10,maxReps:12,incrementKg:2.5};
 const last=complete('2026-11-25',{type:'gym',rpe:6,feeling:'Bien',exercises:[
   {...exercise,actualRir:3,actualSets:[12,12,12].map(reps=>({weight:40,reps}))}
 ]});
 const weight=()=>progressExercise(exercise,[last],'2026-11-26').weight;
 assert.equal(weight(),42.5);
 last.exercises[0].actualSets[2].reps=10;
 assert.equal(weight(),40);
 last.exercises[0].actualSets[2].reps=12;
 last.status='partial';
 assert.equal(weight(),40);
});

test('Una sesión parcial conserva el reporte al ajustar días anteriores a la competición',()=>{
 const data=initialData();
 data.plans['2026-12-10']=quality;
 data.reports.push(complete('2026-12-10',{status:'partial',distance:2}));
 const result=proposeAdjustment(data,'2026-12-10','review');
 assert.equal(result.changes['2026-12-10'],undefined);
 assert.deepEqual(acceptAdjustment(data,result,'test').reports,data.reports);
});

test('Respeta los días de descanso y accesos configurados al buscar un traslado',()=>{
 const data=initialData();
 data.plans={'2026-11-24':quality,'2026-11-26':rest,'2026-11-27':rest};
 data.profile.availability={4:{outside:false},5:{rest:true}};
 const result=proposeAdjustment(data,'2026-11-24','missed');
 assert.equal(result.skip,'2026-11-24');
 assert.deepEqual(result.changes,{});
});

test('Los valores del registro de recuperación reducen la sesión al revisar el plan',()=>{
 const data=initialData();
 data.plans['2026-11-29']=quality;
 data.checkIns={'2026-11-29':{muscleFatigue:5}};
 const result=proposeAdjustment(data,'2026-11-29','review');
 assert.equal(result.changes['2026-11-29'].type,'rest');
 assert.ok(result.evidence.includes('Fatiga muscular 5/5'));
});

test('Una sesión realizada exigente reduce el trabajo de piernas del día siguiente en una propuesta',async()=>{
 const {reviewRemainingWeek}=await import('../adaptive.js');
 const data=initialData();
 data.plans['2026-12-10']=quality;
 data.reports.push(complete('2026-12-09',{rpe:8}));
 const proposal=reviewRemainingWeek(data,'2026-12-09');
 assert.equal(proposal.changes['2026-12-10'].intensity,'suave');
 assert.equal(data.plans['2026-12-10'].intensity,'series');
 assert.equal(acceptAdjustment(data,proposal,'test').planArchive.test['2026-12-10'].intensity,'series');
});

test('La recuperación del 14 al 20 se incorpora una vez y conserva sesiones registradas y planes previos',async()=>{
 const {upgradeData,validateData}=await import('../model.js');
 const existing=initialData();
 existing.plans['2026-12-17']=quality;
 existing.reports.push(complete('2026-12-18',{title:'Piscina ya registrada',type:'swim'}));
 const data=validateData(upgradeData(existing));
 const days=Array.from({length:7},(_,i)=>'2026-12-'+(14+i));
 assert.deepEqual(days.map(day=>data.plans[day]?.type),['rest','gym','rest','run',undefined,'rest','run']);
 assert.equal(data.reports.find(r=>r.date==='2026-12-18').title,'Piscina ya registrada');
 assert.equal(data.planArchive['week-2026-12-14-r1']['2026-12-17'].intensity,'series');
 assert.equal(data.plans['2026-12-17'].distanceKm,4);
 assert.equal(data.plans['2026-12-17'].maxDistanceKm,5);
 assert.equal(data.plans['2026-12-20'].distanceKm,6);
 assert.equal(data.plans['2026-12-20'].maxDistanceKm,8);
 assert.match(upgradeData(initialData()).plans['2026-12-18'].title,/opcional/);
 data.plans['2026-12-17'].title='Ajuste posterior';
 assert.equal(upgradeData(data).plans['2026-12-17'].title,'Ajuste posterior');
});

test('Corrige únicamente el 15 de diciembre y conserva las ediciones posteriores',async()=>{
 const {upgradeData,validateData}=await import('../model.js');
 const original=initialData();
 original.reports.push({id:'mio',date:'2026-12-15',type:'gym',title:'Registro anterior',status:'partial',notes:'Nota personal'});
 original.planUpdates={'week-2026-12-14-r1':true};
 original.plans['2026-12-16']={type:'rest',title:'Descanso editado',details:''};
 const corrected=validateData(upgradeData(original));
 const report=corrected.reports.find(r=>r.id==='mio');
 assert.equal(report.status,'completed');
 assert.equal(report.notes,'Nota personal');
 assert.deepEqual(report.exercises.map(e=>[e.name,e.actualSets.length,e.weight,e.unit]),[
  ['Jalón al pecho',3,45,'total'],['Press vertical convergente',3,40,'total'],['Remo en máquina',3,40,'total'],
  ['Press de hombros en máquina',3,10,'por lado'],['Elevaciones laterales',2,5,'por lado'],['Tríceps en polea',2,25,'total'],
  ['Bíceps en polea',2,30,'total'],['Plancha',3,null,'segundos'],
 ]);
 assert.deepEqual(report.exercises.at(-1).actualSets.map(set=>set.seconds),[45,45,45]);
 assert.deepEqual(corrected.plans['2026-12-16'],original.plans['2026-12-16']);
 report.exercises[0].actualSets[0].reps=11;
 assert.equal(upgradeData(corrected).reports.find(r=>r.id==='mio').exercises[0].actualSets[0].reps,11);
 assert.equal(upgradeData(initialData()).reports.filter(r=>r.date==='2026-12-15').length,1);
});

test('Una semana parcial genera sesiones concretas y separa tren superior e inferior',()=>{
 const data=initialData();
 data.reports.push(complete('2026-12-16',{type:'run',distance:6,rpe:4}));
 data.plans['2026-12-17']={type:'run',title:'Running · por definir',details:''};
 data.plans['2026-12-18']={type:'swim',title:'Natación acordada',details:'',source:'agreed'};
 const result=reviewRemainingWeekForTest(data,'2026-12-16','2026-12-16',{includeNext:true});
 assert.equal(result.changes['2026-12-17'].distanceKm,4.8);
 assert.equal(result.changes['2026-12-18'],undefined);
 assert.equal(result.changes['2026-12-22'].title,'Fuerza · tren inferior');
 assert.equal(result.changes['2026-12-26'].title,'Fuerza · tren superior');
 assert.equal(result.changes['2026-12-16'],undefined);
 const accepted=acceptAdjustment(data,result,'test');
 assert.equal(Object.keys(reviewRemainingWeekForTest(accepted,'2026-12-16','2026-12-16',{includeNext:true}).changes).length,0);
});
