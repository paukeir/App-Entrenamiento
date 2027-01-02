import {exerciseKey} from './exercise-catalog.js';
export function sameExercise(a,b){return (a.exerciseId&&b.exerciseId?a.exerciseId===b.exerciseId:exerciseKey(a.name)===exerciseKey(b.name))&&a.unit===b.unit&&(a.machineId??null)===(b.machineId??null);}
export function progressExercise(exercise,reports,date,{deload=false,nearRace=false,references=[]}={}){
 const result=structuredClone(exercise);
 if(result.unit==='segundos'||result.distanceMeters!=null)return result;
 const report=[...reports].filter(r=>r.type==='gym'&&r.sport!=='hybrid'&&r.status!=='skipped'&&r.date<date&&r.exercises?.some(e=>sameExercise(e,result)&&e.actualSets?.some(s=>s.kind!=='warmup'&&(!s.weightUnit||s.weightUnit===result.unit)&&s.weight!=null&&s.reps>0))).sort((a,b)=>b.date.localeCompare(a.date))[0];
 const performed=report?.exercises.find(e=>sameExercise(e,result)&&e.actualSets?.some(s=>s.kind!=='warmup'&&(!s.weightUnit||s.weightUnit===result.unit)&&s.weight!=null&&s.reps>0));
 const sets=performed?.actualSets.filter(s=>s.kind!=='warmup'&&(!s.weightUnit||s.weightUnit===result.unit)&&s.weight!=null&&s.reps>0)||[];
 const reference=references.find(ref=>sameExercise(ref,result));
 if(reference&&date>='2026-12-14'&&(!report||report.date<'2026-12-14')&&reference.weight!=null){
  result.weight=reference.weight;
  result.maxWeight=null;
  result.progressionReason='Carga de referencia comunicada el 14/12/2026. La fecha real de la sesión no está disponible.';
  return result;
 }
 if(!sets.length)return result;
 const baseline=Math.min(...sets.map(s=>s.weight));
 result.weight=baseline;result.maxWeight=null;
 result.progressionReason='Referencia actualizada con la carga real de la sesión del '+report.date+'.';
 if(result.incrementKg===undefined&&performed?.incrementKg>0)result.incrementKg=performed.incrementKg;
 const target=result.maxReps??result.reps;
 const margin=sets.length&&sets.every(set=>(set.rir??performed.actualRir??-1)>=2);
 const soundTechnique=!performed?.techniqueIssue&&!performed?.pain&&sets.every(set=>set.technique!=='irregular'&&!set.pain);
 const canIncrease=!deload&&!nearRace&&report.status==='completed'&&['Bien','Muy bien','Normal'].includes(report.feeling)&&report.rpe!=null&&report.rpe<=7&&margin&&target>0&&sets.length>=result.sets&&soundTechnique&&sets.every(s=>s.weight===baseline&&s.reps>=target)&&result.incrementKg>0&&result.incrementKg<=baseline*0.1;
 if(canIncrease){result.weight=Math.round((baseline+result.incrementKg)*100)/100;result.progressionReason+=' Todas las series alcanzaron el objetivo, con al menos 2 repeticiones en reserva: subida de '+result.incrementKg+' kg según el incremento configurado.';}
 else if(!deload&&!nearRace&&report.status==='completed'&&soundTechnique&&margin&&sets.length>=result.sets&&target>0&&sets.every(set=>set.weight===baseline)){
  const least=Math.min(...sets.map(set=>set.reps));
  if(least<target){
   result.reps=Math.min(target,Math.max(result.reps||1,least+1));
   result.progressionReason+=' Se mantiene la carga. Siguiente objetivo: '+result.reps+' repeticiones por serie dentro del rango.';
  }else result.progressionReason+=' Se mantiene la carga hasta configurar un incremento disponible.';
 }else result.progressionReason+=' Se mantiene la carga por recuperación o porque faltan series, margen o técnica suficiente.';
 return result;
}
export function refreshFutureLoads(data,today){
 const next=structuredClone(data);
 for(const [date,p] of Object.entries(next.plans)){
  if(date<today||p.source!=='rules'||p.type!=='gym'||p.sport==='hybrid'||!p.exercises||next.reports.some(r=>r.date===date))continue;
  const nearRace=next.profile?.events.some(e=>e.confirmed&&e.date>=date&&e.date<=new Date(new Date(date+'T12:00:00Z').getTime()+7*86400000).toISOString().slice(0,10));
  const fatigue=Object.entries(next.checkIns||{}).some(([day,entry])=>{
    const distance=(Date.parse(date)-Date.parse(day))/86400000;
    return distance>=0&&distance<=3&&(entry.pain||entry.muscleFatigue>=4||entry.fatigue>=4||entry.sleep<=2);
  });
  p.exercises=p.exercises.map(e=>progressExercise(e,next.reports,date,{nearRace,deload:fatigue,references:next.profile?.references2027?.strength}));
 }
 return next;
}

export function latestStrengthReferences(references,reports){
 return references.map(reference=>{
  const matching=reports.filter(r=>r.type==='gym'&&r.status!=='skipped'&&r.date>='2026-12-14'&&r.exercises?.some(e=>sameExercise(e,reference)&&e.actualSets.some(s=>s.reps!=null||s.seconds!=null))).sort((a,b)=>b.date.localeCompare(a.date))[0];
  const exercise=matching?.exercises.find(e=>sameExercise(e,reference));
  if(!exercise)return reference;
  const sets=exercise.actualSets.filter(s=>s.reps!=null||s.seconds!=null);
  return {...reference,weight:sets.at(-1)?.weight,sets:sets.map(s=>s.reps??s.seconds),warmup:exercise.actualWarmup,origin:matching.date+' · Registro de RITMO'};
 });
}
