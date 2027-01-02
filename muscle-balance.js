import {addDays, availabilityFor, planFor, reportFor, weekDates} from './model.js';
import {catalogExercise,strengthCatalog} from './exercise-catalog.js';
import {progressExercise} from './progression.js';

export const muscleNames=[...new Set(strengthCatalog.flatMap(exercise=>exercise.primary))];
const lowerGroups=['Cuádriceps','Isquiotibiales','Glúteos','Abductores','Aductores','Flexores de cadera','Gemelos','Sóleo','Estabilidad pélvica'];
const upperGroups=['Pecho','Espalda','Hombro anterior','Hombro lateral','Hombro posterior','Bíceps','Tríceps'];
const coreGroups=['Abdominales','Oblicuos','Musculatura lumbar','Core profundo','Estabilidad pélvica'];
const targets=new Map([...lowerGroups.map(group=>[group,group==='Cuádriceps'||group==='Isquiotibiales'?2:3]),...upperGroups.map(group=>[group,2]),...coreGroups.map(group=>[group,3])]);
const actualSet=set=>set.kind!=='warmup'&&(set.reps>0||set.seconds>0||set.distanceMeters>0);
export const groupsOf=(exercise,catalog)=>exercise.primary?{primary:exercise.primary,secondary:exercise.secondary||[]}:catalogExercise(exercise.name,catalog)||{primary:[],secondary:[]};

export function muscleCoverage(reports,today,period=14,catalog){
 const map=Object.fromEntries(muscleNames.map(name=>[name,{name,last:null,direct:0,indirect:0,days:new Set(),frequencies:{7:new Set(),14:new Set(),28:new Set()},history:[],load:{}}]));
 const cutoff=addDays(today,1-period);
 let evidence=0;
 for(const report of reports){
  if(report.type!=='gym'||!['completed','partial'].includes(report.status)||!report.date||report.date>today)continue;
  for(const exercise of report.exercises||[]){
   const sets=(exercise.actualSets||[]).filter(actualSet);
   const groups=groupsOf(exercise,catalog);
   if(!sets.length||!groups.primary.length)continue;
   evidence++;
   for(const name of groups.primary){
    const row=map[name];
    if(!row)continue;
    if(!row.last||row.last<report.date)row.last=report.date;
    for(const interval of [7,14,28])if(report.date>=addDays(today,1-interval))row.frequencies[interval].add(report.date);
    if(report.date<cutoff)continue;
    row.direct+=sets.length;
    row.days.add(report.date);
    for(const set of sets){
     if(set.weight==null||!(set.reps>0))continue;
     const unit=set.weightUnit||exercise.unit||'total';
     row.load[unit]=(row.load[unit]||0)+set.weight*set.reps;
    }
    row.history.push({date:report.date,name:exercise.name,sets:sets.length});
   }
   if(report.date>=cutoff)for(const name of groups.secondary)if(map[name])map[name].indirect+=sets.length;
  }
 }
 for(const row of Object.values(map)){
  row.elapsed=row.last?Math.round((Date.parse(today)-Date.parse(row.last))/86400000):null;
  row.frequency=row.days.size;
  row.frequencies=Object.fromEntries(Object.entries(row.frequencies).map(([interval,days])=>[interval,days.size]));
  row.history.sort((a,b)=>b.date.localeCompare(a.date));
  const enough=row.direct>=Math.max(1,Math.ceil((targets.get(row.name)||2)*period/14));
  row.coverage=!evidence?'unknown':row.elapsed!=null&&row.elapsed>=14||row.elapsed==null&&evidence>=8?'overdue':
   enough?'covered':row.direct?'pending':'priority';
 }
 return map;
}

export function strengthDays(data,date){
 return weekDates(date).filter(day=>{
  const slot=availabilityFor(data,day);
  if(slot?.rest||slot?.gym===false||(slot?.minutes!=null&&slot.minutes<18))return false;
  const planned=data.plans[day];
  if(planned?.source==='manual'||planned?.source==='agreed')return planned.type==='gym';
  const weekday=new Date(day+'T12:00Z').getUTCDay();
  return slot?.strength===false?false:slot?.strength===true||[2,4].includes(weekday);
 });
}
const priorities=(coverage,groups)=>groups.reduce((total,group)=>{
 const row=coverage[group];
 if(!row)return total;
 return total+(row.elapsed==null?14:Math.min(row.elapsed,28))/(1+row.direct);
},0)/groups.length;
const upperNames=['Press vertical convergente','Jalón al pecho','Remo en máquina','Elevaciones laterales','Tríceps en polea','Bíceps en polea','Pájaros con mancuernas'];
const lowerNames=['Press de piernas','Peso muerto rumano','Step-up runner con elevación de rodilla','Elevaciones de sóleo sentado','Abducción de cadera en máquina','Elevaciones de gemelos de pie','Flexión de cadera con kettlebell en el pie','Presión de aductores con pelota'];
const coreNames=['Dead bug','Plancha lateral','Crunch abdominal','Press Pallof','Bird dog','Plancha frontal','Extensión lumbar controlada'];
const hardLegs=session=>session&&session.status!=='skipped'&&(session.rpe>=7&&['run','gym','bike','brick'].includes(session.type)||session.type==='run'&&['series','tempo','umbral','tirada larga','carrera'].includes(session.intensity));

export function balancedStrengthPlan(data,date,{minutes=55,recoveryNeeded=false,previous,completedPlans={},asOf=date}={}){
 const before=addDays(date,-1), week=weekDates(date);
 const coverage=muscleCoverage(data.reports,before,14,[...strengthCatalog,...(data.profile?.customExercises||[])]);
 const upperPriority=priorities(coverage,upperGroups), lowerPriority=priorities(coverage,lowerGroups);
 const available=strengthDays(data,date).filter(day=>day>=asOf||['completed','partial'].includes(reportFor(data,day)?.status)&&reportFor(data,day).type==='gym'||!reportFor(data,day)&&Boolean(completedPlans[day]));
 const priorThisWeek=week.filter(day=>day<date).map(day=>reportFor(data,day)||completedPlans[day]||data.plans[day]).filter(p=>p?.type==='gym'&&p.status!=='skipped');
 const after=planFor(data,addDays(date,1));
 const race=(data.profile?.events||[]).some(event=>event.confirmed&&event.date>=date&&event.date<=addDays(date,3));
 const legsSafe=!recoveryNeeded&&!race&&!hardLegs(previous)&&!hardLegs(after);
 let focus='upper';
 if(legsSafe){
  if(available.length<=1||available.length===3&&priorThisWeek.length===2)focus='full';
  else if(priorThisWeek.length&&priorThisWeek.at(-1).strengthFocus!=='full'){
   const last=priorThisWeek.at(-1);
   const lower=last.strengthFocus==='lower'||last.exercises?.some(e=>(e.actualSets||[]).some(actualSet)&&groupsOf(e).primary.some(group=>lowerGroups.includes(group)&&group!=='Estabilidad pélvica'))||!last.status&&last.exercises?.some(e=>e.lowerBody);
   focus=lower?'upper':'lower';
  }else if(lowerPriority>=upperPriority+1)focus='lower';
 }
 const count=minutes<=30?5:minutes<=45?7:9;
 const rotate=names=>[...names.slice(0,2),...names.slice(2).sort((a,b)=>priorities(coverage,catalogExercise(b).primary)-priorities(coverage,catalogExercise(a).primary))];
 const main=focus==='full'?[...upperNames.slice(0,2),...lowerNames.slice(0,2),lowerNames[3],lowerNames[4],...upperNames.slice(2)]:
  focus==='lower'?rotate(lowerNames):rotate(upperNames);
 const core=[...coreNames].sort((a,b)=>priorities(coverage,catalogExercise(b).primary)-priorities(coverage,catalogExercise(a).primary)).slice(0,minutes>=55?3:2);
 const selected=[...new Set([...main.slice(0,count-core.length+(focus==='full'&&minutes<=30?2:0)),...core])];
 const routine=data.profile?.strengthRoutines?.[new Date(date+'T12:00Z').getUTCDay()];
 const base=Array.isArray(routine)&&routine.length&&(focus==='upper'||routine.some(e=>e.lowerBody||groupsOf(e).primary.some(group=>lowerGroups.includes(group)&&group!=='Estabilidad pélvica')))?routine.filter(exercise=>focus!=='upper'||!exercise.lowerBody&&!groupsOf(exercise).primary.some(group=>lowerGroups.includes(group)&&group!=='Estabilidad pélvica')):[];
 const targetsForSession=base.length?[...base,...selected.filter(name=>!base.some(e=>e.name===name)).map(name=>catalogExercise(name)).filter(e=>e.core)]:selected.map(name=>catalogExercise(name));
 const exercises=targetsForSession.slice(0,base.length?count:selected.length).map((exercise,index)=>{
  const latest=data.reports.filter(report=>report.type==='gym'&&report.status!=='skipped'&&report.date<date).sort((a,b)=>b.date.localeCompare(a.date)).flatMap(report=>report.exercises||[]).find(e=>e.name===exercise.name&&e.actualSets?.some(actualSet));
  const unit=['total','por lado','por mano'].includes(exercise.unit)&&latest?.unit?latest.unit:exercise.unit;
  return {...progressExercise({...exercise,unit,weight:unit===exercise.unit?exercise.weight:null,sets:base.length?exercise.sets:2},data.reports,date,{deload:recoveryNeeded,nearRace:race,references:data.profile?.references2027?.strength}),optional:index>=count,core:exercise.core||core.includes(exercise.name),restSeconds:exercise.core?30:75};
 });
 const title={upper:'Fuerza · tren superior y core',lower:'Fuerza · tren inferior, pelvis y core',full:'Fuerza · cuerpo completo y core'}[focus];
 const focusGroups=focus==='upper'?upperGroups:focus==='lower'?lowerGroups:[...upperGroups,...lowerGroups];
 const missing=focusGroups.filter(group=>!coverage[group]?.direct).slice(0,4);
 const reason=!legsSafe?'Se reduce la exigencia de piernas por recuperación o por la siguiente sesión.':
  focus==='full'?'El tiempo disponible para fuerza favorece cubrir empuje, tracción, piernas y estabilidad en la misma sesión.':
   missing.length?'Se priorizan grupos con poco estímulo directo reciente: '+missing.join(', ')+'.':'Se alterna el estímulo para mantener una cobertura equilibrada.';
 return {type:'gym',sport:'strength',strengthFocus:focus,title,durationMinutes:minutes,exercises,details:reason+' Calienta y conserva 2–3 RIR. Bloque de core de 5–12 min.'};
}
