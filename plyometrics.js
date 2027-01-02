import {addDays} from './model.js';
import {initialPlyo,exerciseKey,catalogExercise,plyoCatalog,landingContacts} from './exercise-catalog.js';

export const plyometricExercises=initialPlyo;

export function plyoHistory(reports){
 return reports.filter(r=>['completed','partial'].includes(r.status)).flatMap(report=>
  [...(report.type==='plyo'?report.exercises||[]:[]),...(report.plyometricBlock||[])].flatMap(exercise=>{
   const info={...catalogExercise(exercise.name,plyoCatalog),...exercise};
   const sets=(exercise.actualSets||[]).filter(s=>s.reps>0||s.seconds>0||s.contacts>0);
   if(!sets.length)return [];
   const coordination=info.category==='coordination';
   const contacts=coordination?0:sets.reduce((sum,s)=>sum+(landingContacts(info,s)||0),0);
   return [{date:report.date,exercise:info,sets,contacts,coordination,status:report.status,rpe:info.effort??report.rpe}];
  })).sort((a,b)=>b.date.localeCompare(a.date));
}

const tolerates=row=>row.status==='completed'&&row.rpe!=null&&row.rpe<=6&&row.exercise.technique==='buena'&&
 row.exercise.landing==='estable'&&row.exercise.painDuring==='no'&&row.exercise.painNextDay==='no';

export function plyometricProgression(report){
 const contacts=plyoHistory([report]).reduce((sum,row)=>sum+row.contacts,0);
 return contacts?contacts+' contactos registrados. La progresión requiere buena técnica, aterrizajes estables y recuperación documentada.':'Registra las series realizadas para tener una referencia de carga.';
}

export function adjustPlyometricPlan(plan,reports,before,{hold=false}={}){
 const rows=plyoHistory(reports).filter(row=>!row.coordination&&row.date<before&&row.date>=addDays(before,-28));
 const recentDates=[...new Set(rows.map(row=>row.date))].slice(0,2);
 const previous=rows.filter(row=>recentDates.includes(row.date));
 const original=plan.plyometricBlock||plan.exercises||initialPlyo;
 const baseline=original.map(exercise=>{
  const last=rows.find(row=>exerciseKey(row.exercise.name)===exerciseKey(exercise.name));
  if(!last||!tolerates(last))return exercise;
  const reps=Math.min(...last.sets.map(set=>set.reps||0));
  return reps>=exercise.reps&&reps<=exercise.reps+3?{...exercise,reps}:exercise;
 });
 const ready=!hold&&recentDates.length===2&&previous.every(tolerates);
 let changed=false;
 const adjusted=baseline.map((exercise,i)=>{
  const comparable=previous.filter(row=>exerciseKey(row.exercise.name)===exerciseKey(exercise.name));
  if(!ready||changed||comparable.length!==2||exercise.reps>=original[i].reps+3||
   !comparable.every(row=>row.sets.length>=exercise.sets&&row.sets.every(set=>set.reps>=exercise.reps)))return exercise;
  changed=true;
  return {...exercise,reps:exercise.reps+1,progressionReason:'Dos sesiones con técnica estable y sin molestias. Añade una repetición por serie.'};
 });
 const explanation=changed?'Dos exposiciones bien toleradas. Se aumenta una repetición por serie en un solo ejercicio.':
  hold?'Se mantiene la dosis por carga reciente, fatiga o proximidad a una competición.':'Se mantiene la dosis hasta confirmar técnica, aterrizaje estable y recuperación.';
 return {...plan,[plan.type==='gym'?'plyometricBlock':'exercises']:adjusted,plyometricReason:explanation,
  details:[plan.details,explanation].filter(Boolean).join(' ')};
}
