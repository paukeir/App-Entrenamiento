import test from 'node:test';
import {initialData,upgradeData,validateData,availabilityFor} from '../model.js';
import {returnWeek} from '../plan-updates.js';
import {reviewRemainingWeek} from '../adaptive.js';
import {progressExercise} from '../progression.js';

test('La vuelta a la carga conserva registros y ajusta la disponibilidad y la progresión',()=>{

const assert=(value,message)=>{if(!value)throw Error(message);};
const original=initialData();
let data=validateData(upgradeData(original));
const run=data.reports.find(r=>r.date==='2026-12-27');
assert(run.distance===7.01&&run.heartRate===157&&run.rpe==null&&run.cadence==null,'confirmed metrics');
assert(upgradeData(data).reports.filter(r=>r.date==='2026-12-27').length===1,'idempotence');
const existing=initialData();
existing.reports.push({...run,id:'existing',rpe:4,notes:'Conservar'});
const migrated=validateData(upgradeData(existing));
assert(migrated.reports.filter(r=>r.date==='2026-12-27').length===1&&migrated.reports.find(r=>r.id==='existing').notes==='Conservar','preserve existing');
assert(returnWeek['2026-12-28'].distanceKm===4&&returnWeek['2027-01-03'].maxDistanceKm===10,'immediate schedule');
data.profile.availability={1:{rest:true}};
assert(availabilityFor(data,'2027-01-04').rest===false&&availabilityFor(data,'2027-02-01').rest===true,'temporary availability');
data.profile.temporaryAvailability.days[1]={rest:false,start:'17:00',end:'17:20'};
assert(availabilityFor(data,'2027-01-04').minutes===20,'time window');
const today='2027-01-04';
const proposal=reviewRemainingWeek(data,today,today,{includeNext:true});
assert(proposal.changes['2027-01-04'].durationMinutes===20,'adaptive available duration');
assert(Object.values(proposal.changes).every(p=>p.type!=='bike'),'wait for bike');
data.profile.bikeAvailableFrom='2027-02-01';
data.reports.push({...run,id:'feb',date:'2027-01-31'});
const feb=reviewRemainingWeek(data,'2027-02-01','2027-02-01',{includeNext:true});
assert(feb.changes['2027-02-03'].type==='bike','bike after confirmation');
const testExercise={name:'Test',unit:'total',sets:2,reps:10,maxReps:12,weight:40,incrementKg:2.5};
const saved={date:'2027-01-01',type:'gym',status:'completed',feeling:'Bien',rpe:6,exercises:[{...testExercise,actualSets:[{weight:20,reps:12,kind:'warmup'},{weight:40,reps:12,rir:2},{weight:40,reps:12,rir:2}]}]};
assert(progressExercise(testExercise,[saved],'2027-01-02').weight===42.5,'progression at two RIR');
saved.exercises[0].actualSets[2].pain='Sí';
assert(progressExercise(testExercise,[saved],'2027-01-02').weight===40,'pain blocks progression');

});
