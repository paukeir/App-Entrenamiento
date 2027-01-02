import {balancedStrengthPlan,strengthDays} from './muscle-balance.js';
import {competitionPlan,phaseFor} from './competition-calendar.js';
import {adjustPlyometricPlan} from './plyometrics.js';
import {progressExercise,refreshFutureLoads} from './progression.js';
import {revisedWeek} from './plan-updates.js';
import { availabilityFor, addDays, monday, weekDates, planFor, reportFor, validateData, firstWeek, fitsAvailability } from './model.js';

const pending = plan => /por definir|pendiente de plan/i.test(plan.title);
export function planningReadiness(data, sourceDate) {
  const dates = weekDates(sourceDate);
  const plans = dates.map(date => planFor(data, date));
  if (!data.profile?.automaticPlanning) return { ready: false, reason: 'La continuidad automática está desactivada.' };
  if (plans.some(p => p.source === 'draft')) return { ready: false, reason: 'Revisa y aprueba la primera semana antes de usarla como base automática.' };
  if (plans.some((p, i) => p.type !== 'rest' && (!data.plans[dates[i]] || pending(p)))) return { ready: false, reason: 'Falta el plan completo de esta semana. Completa los días pendientes para tener una base real.' };
  if (plans.some((p, i) => p.type !== 'rest' && !reportFor(data, dates[i]))) return { ready: false, reason: 'Registra cada sesión prevista como completada, parcial o no realizada. Después se preparará la siguiente semana.' };
  const reports = data.reports.filter(r => dates.includes(r.date));
  if (reports.some(r => r.feeling === 'Molestias') || dates.some(date=>data.checkIns?.[date]?.pain)) return { ready: false, reason: 'Has registrado molestias. Revisa la recuperación y ajusta el plan antes de continuar automáticamente.' };
  if (plans.some(p => p.type === 'run' && !(p.distanceKm > 0) && !(p.durationMinutes > 0))) return { ready: false, reason: 'Faltan distancias o duraciones previstas de running para usar como referencia.' };
  if (plans.some(p => p.type === 'gym' && !p.exercises?.length)) return { ready: false, reason: 'Faltan los ejercicios previstos de una sesión de gimnasio.' };
  return { ready: true, reason: 'Base completa. Se puede preparar la siguiente semana.' };
}

function goodWeek(data, start) {
  const dates = weekDates(start);
  const sessions = dates.filter(d => planFor(data, d).type !== 'rest');
  return sessions.length >= 5 && sessions.every(date => {
    const r = reportFor(data, date);
    return data.plans[date] && r?.type === planFor(data,date).type && (r.type !== 'run' || r.distance >= planFor(data,date).distanceKm * 0.95) && r?.status === 'completed' && ['Bien', 'Muy bien', 'Normal'].includes(r.feeling) && r.rpe != null && r.rpe <= 6;
  });
}

export function prepareNextWeek(data, sourceDate) {
  const readiness = planningReadiness(data, sourceDate);
  if (!readiness.ready) return { data, ...readiness, generated: false };
  const source = weekDates(sourceDate), target = weekDates(addDays(source[0], 7));
  if (target.some(date => data.plans[date] || reportFor(data, date))) return { data, generated: false, reason: 'La siguiente semana ya tiene planes o reportes. Se conservan tus cambios.' };
  const reports = data.reports.filter(r => source.includes(r.date));
  const afterRace=source.some(date=>planFor(data,date).intensity==='carrera'&&reportFor(data,date)?.status==='completed');
  const fatigue = afterRace || source.some(date=>{
    const entry=data.checkIns?.[date];
    return entry?.fatigue>=4||entry?.muscleFatigue>=4||entry?.sleep<=2||entry?.energy<=2;
  }) || reports.some(r => r.feeling === 'Cansado' || r.rpe >= 8 || r.status !== 'completed');
  const events = (data.profile.events || []).filter(e => e.confirmed && !e.priority && e.date >= target[0] && e.date <= target[6]);
  if (events.length > 1 || events.some(e => e.date !== target[6])) return { data, generated: false, reason: 'La distribución de carreras requiere una revisión: el automatismo actual contempla una carrera en domingo.' };
  const nearbyRace = (data.profile.events || []).some(e => e.confirmed && e.date >= target[0] && e.date <= addDays(target[6], 7));
  const progress = !fatigue && !nearbyRace && source.filter(d => planFor(data, d).type === 'run').every(d => planFor(data, d).intensity === 'suave') && goodWeek(data, source[0]) && goodWeek(data, addDays(source[0], -7));
  const factor = events.length ? 0.65 : fatigue ? 0.8 : progress ? 1.05 : 1;
  const reason = events.length ? 'Semana de carrera: se reduce un 35% el volumen de los rodajes previos y se evita intensidad adicional.' : fatigue ? (afterRace?'Semana posterior a competición: volumen de running reducido un 20% y fuerza de recuperación.':'Fatiga, esfuerzo alto o sesión incompleta: volumen de running reducido un 20%.') : progress ? 'Dos semanas completas con sensaciones favorables y esfuerzo ≤6/10: aumento máximo del 5% en distancia, manteniendo el esfuerzo.' : 'Se mantiene la carga: todavía no hay dos semanas completas de datos favorables para subirla.';
  const next = structuredClone(data);
  const easyReference = source.map(date => planFor(data, date)).filter(p => p.type === 'run' && p.intensity !== 'carrera' && (p.distanceKm > 0||p.durationMinutes > 0));
  if (source.some(date => planFor(data, date).intensity === 'carrera') && !easyReference.length) return { data, generated: false, reason: 'Falta un rodaje de referencia para volver a entrenar después de la carrera.' };
  target.forEach((date, i) => {
    const previous = planFor(data, source[i]);
    let plan = { ...structuredClone(previous), source: 'rules', basedOnWeek: source[0], rationale: reason };
    if(previous.type==='gym'&&previous.sport==='hybrid'){
      const reference=Object.entries(data.plans).filter(([d,p])=>d<source[i]&&p.type==='gym'&&p.sport!=='hybrid'&&p.exercises?.length).sort(([a],[b])=>b.localeCompare(a))[0]?.[1];
      if(reference)plan={...structuredClone(reference),source:'rules',basedOnWeek:source[0],rationale:reason,sport:'strength',title:'Fuerza · recuperación',details:reference.sessionInstructions||reference.details};
    }
    delete plan.optionalRace;
    if (previous.sessionInstructions) plan.details = previous.sessionInstructions;
    if (previous.optionalRace || previous.intensity === 'carrera') {
      plan.title = 'Rodaje suave · recuperación'; plan.intensity = 'suave'; plan.sport='run';
      if (previous.intensity === 'carrera') {
        const distances=easyReference.filter(p=>p.distanceKm>0).map(p=>p.distanceKm);
        plan.distanceKm=distances.length?Math.min(...distances):null;
        plan.maxDistanceKm=null;
        plan.durationMinutes=plan.distanceKm?null:Math.min(...easyReference.map(p=>p.durationMinutes));
      }
      plan.details = 'Rodaje cómodo. Se usa una distancia de rodaje previa como referencia; la carrera anterior no se repite automáticamente.';
    }
    if (plan.type === 'run') {
      const completed=reports.find(r=>r.date===source[i]&&r.type==='run'&&r.status==='completed'&&!r.isRace);
      if(previous.intensity==='suave'&&completed?.distance>0&&completed.distance<plan.distanceKm){
        plan.distanceKm=completed.distance;plan.maxDistanceKm=null;
      }
      if(plan.durationMinutes>0&&(fatigue||events.length))plan.durationMinutes=Math.max(1,Math.floor(plan.durationMinutes*factor));
      if(plan.distanceKm>0)plan.distanceKm = (progress?Math.floor(plan.distanceKm * factor * 10 + 1e-8):Math.round(plan.distanceKm * factor * 10)) / 10;
      if (plan.maxDistanceKm) plan.maxDistanceKm = (progress?Math.floor(plan.maxDistanceKm * factor * 10 + 1e-8):Math.round(plan.maxDistanceKm * factor * 10)) / 10;
      if (factor !== 1 && plan.intensity === 'suave') plan.title = 'Rodaje suave';
      if (fatigue || events.length) { plan.intensity = 'suave'; plan.title = 'Rodaje suave · recuperación'; plan.details = 'Ritmo cómodo, sin series ni trabajo rápido. Acorta o detén la sesión si aparecen molestias.'; }
      // Distances, not stale interval instructions, define an increased session.
      if (progress) plan.details += '\nAjuste automático: conserva la estructura e intensidad anterior; no aumentes también el ritmo o las repeticiones de series.';
    }
    if(date>='2027-01-04'){
      const strengthDay=strengthDays(data,date).includes(date);
      if(strengthDay&&(plan.type==='gym'||availabilityFor(data,date)?.strength===true))plan={...balancedStrengthPlan(data,date,{minutes:Math.min(availabilityFor(data,date)?.minutes??55,60),recoveryNeeded:fatigue,previous:next.plans[addDays(date,-1)],completedPlans:next.plans,asOf:target[0]}),source:'rules',basedOnWeek:source[0],rationale:reason};
      else if(plan.type==='gym')plan={type:'rest',title:'Descanso',details:'Día fuera de la disponibilidad de fuerza.',source:'rules',basedOnWeek:source[0],rationale:reason};
    }
    if(plan.type==='gym'&&plan.exercises)plan.exercises=plan.exercises.map(e=>progressExercise(e,data.reports,date,{deload:fatigue,nearRace:nearbyRace,references:data.profile.references2027?.strength}));
    if (plan.type === 'gym' && (fatigue || events.length)) {
      plan.exercises = plan.exercises.map(e => ({ ...e, sets: e.lowerBody || fatigue ? Math.max(1, e.sets - 1) : e.sets, note: e.note + ' Esta semana no aumentes carga y conserva al menos 3 repeticiones en reserva.' }));
      plan.details += '\nSemana de descarga: menos series, sin llegar al fallo y sin estrenar cargas.';
    }
    if(plan.type==='plyo')plan=adjustPlyometricPlan(plan,data.reports,date,{hold:fatigue||nearbyRace});
    if(['swim','bike'].includes(plan.type)){
      const reference=reports.find(r=>r.date===source[i]&&r.type===plan.type);
      if(reference?.status==='completed'&&reference.distance>0){
        const scale=(fatigue||events.length)?0.8:1;
        plan.distanceKm=Math.max(.01,Math.floor(reference.distance*scale*100)/100);
        plan.intensity='suave';
        plan.details=plan.type==='swim'?'Técnica y resistencia aeróbica de crol. Haz pausas cómodas entre bloques.':'Base aeróbica en terreno cómodo. Mantén un pedaleo fluido.';
        plan.rationale=scale<1?'Se reduce la distancia registrada en la disciplina para facilitar la recuperación.':'Usa la última distancia completada en la disciplina. Conserva intensidad aeróbica y revisa cómo recuperas.';
      }
    }
    const bicyclePending=date>='2026-12-28'&&plan.type==='bike'&&(!data.profile.bikeAvailableFrom||date<data.profile.bikeAvailableFrom);
    if(bicyclePending||!fitsAvailability(data,date,plan))plan={
      type:'rest',title:'Descanso · disponibilidad',details:'La sesión de referencia no encaja en el tiempo o los recursos disponibles para este día.',
      source:'rules',basedOnWeek:source[0],rationale:reason,
    };
    if(plan.type==='rest'&&data.profile.bikeAvailableFrom&&date>=data.profile.bikeAvailableFrom&&i===5&&!fatigue&&!events.length&&!nearbyRace){
      const reference=data.reports.filter(r=>r.type==='bike'&&r.status==='completed'&&!r.isCommute&&r.date<date&&r.date>=addDays(date,-35)&&r.duration).sort((a,b)=>b.date.localeCompare(a.date))[0];
      if(reference){
        const minutes=reference.duration.split(':').reduce((sum,value)=>sum*60+Number(value),0)/60;
        const candidate={type:'bike',title:'Bicicleta aeróbica · adaptación',details:'Pedaleo suave con el material disponible. Limita la duración a la referencia reciente.',intensity:'suave',durationMinutes:Math.min(35,Math.floor(minutes)),source:'rules',basedOnWeek:source[0],rationale:'Se incorpora una salida suave con una referencia real reciente.'};
        if(candidate.durationMinutes>0&&fitsAvailability(data,date,candidate))plan=candidate;
      }
    }
    const adjustment=competitionPlan(date,plan,data.profile.events||[]);
    if(adjustment)plan={...adjustment,source:'rules',basedOnWeek:source[0],rationale:'Se integra la prioridad de las competiciones confirmadas.'};
    const phase=phaseFor(date,data.profile.events);
    if(phase)plan.phase=phase;
    next.plans[date] = plan;
  });
  if (events.length) {
    const race = events[0];
    next.plans[race.date] = { type: 'run', title: race.name, distanceKm: race.distanceKm||null, sport: race.sport||'run', intensity: 'carrera', details: 'Carrera confirmada en tu calendario. No se asigna un ritmo objetivo automático. Ajusta el esfuerzo a la recuperación y las sensaciones.', source: 'rules', basedOnWeek: source[0], rationale: reason };
  }
  next.planningLog = [...(next.planningLog || []), { week: target[0], basedOnWeek: source[0], reason }];
  return { data: validateData(next), generated: true, reason, week: target[0] };
}

export function continuePlanning(data, today) {
  if(!data.profile?.automaticPlanning)return {data,generated:false};
  data=refreshFutureLoads(data,today);
  // Only the current or just-finished week can trigger a new week; no cascade.
  for (const source of [monday(today), addDays(monday(today), -7)]) {
    const result = prepareNextWeek(data, source);
    if (result.generated) return result;
  }
  return { data, generated: false };
}

// Compatibility with the proposal/approval UI already published in Pages.
// Unlike the earlier calendar-only generator, missing training data never
// produces arbitrary distances or a race pace without a validated baseline.
export function suggestWeek(data,iso){
 const dates=weekDates(iso),start=dates[0];
 if(start==='2026-11-02')return {week:start,plans:structuredClone(firstWeek),reason:'Primera semana acordada. La 5K es opcional; falta concretar los ejercicios del viernes.',context:data.profile?.objective||''};
 if(start==='2026-11-09')return {week:start,plans:structuredClone(revisedWeek),reason:'Semana actualizada: familiarización HYATLON, activación suave el jueves y competiciones sábado y domingo.',context:data.profile?.objective||''};
 const result=prepareNextWeek(data,addDays(start,-7));
 return {week:start,plans:result.generated?Object.fromEntries(dates.map(d=>[d,result.data.plans[d]])):Object.fromEntries(dates.filter(d=>data.plans[d]).map(d=>[d,data.plans[d]])),reason:result.reason,context:data.profile?.objective||''};
}
