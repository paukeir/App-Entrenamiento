import {triathlonDistances,seasonEvents} from './season.js';

export function updateCompetitionCalendar(data){
 const revision='competition-calendar-2027-r2';
 if(!data.profile||data.planUpdates?.[revision])return;
 data.planUpdates??={};
 const events=data.profile.events;
 const nantes=events.find(event=>event.id==='nantes-2027');
 if(nantes?.date==='2027-04-25'){
  data.profile.undatedEvents??=[];
  if(!data.profile.undatedEvents.some(event=>event.id===nantes.id))data.profile.undatedEvents.push({
   ...nantes,date:null,endDate:null,competitionDay:null,previousDate:nantes.date,status:'postponed',confirmed:false,
  });
  data.profile.events=events.filter(event=>event!==nantes);
 }
 const valencia=events.find(event=>event.id==='mtri-valencia-2027');
 if(valencia?.date==='2027-06-12'&&(!valencia.status||valencia.status==='provisional'))Object.assign(valencia,{confirmed:true,status:'confirmed'});
 for(const [date,plan] of Object.entries(data.plans)){
  if(date<'2027-02-01'||date>'2027-05-04'||!['rules','adaptive'].includes(plan.source)||data.reports.some(report=>report.date===date))continue;
  if(plan.eventId!=='nantes-2027'&&!/Nantes/i.test([plan.title,plan.details,plan.phase,plan.rationale].join(' ')))continue;
  data.planArchive??={};
  (data.planArchive[revision]??={})[date]=structuredClone(plan);
  if(plan.eventId==='nantes-2027'||/Nantes/i.test(plan.title))delete data.plans[date];
  else{
   delete plan.phase;
   if(/Nantes/i.test(plan.rationale||''))delete plan.rationale;
   if(/Nantes/i.test(plan.details||''))plan.details='Sesión general. Ajusta la carga a tu recuperación y disponibilidad.';
  }
 }
 data.planUpdates[revision]=true;
}

export function calendarEvents(profile){
 return [...(profile.events||[]),...(profile.undatedEvents||[])];
}
export const hasConfirmedDate=event=>Boolean(event?.date&&event.confirmed&&(!event.status||event.status==='confirmed'));

export function phaseFor(date,events=seasonEvents){
 if(date<'2026-12-14'||date>'2027-06-13')return null;
 if(date<='2026-12-20')return 'Recuperación tras Sevilla';
 if(date<='2027-01-13')return 'Adaptación y evaluación del triatlón';
 if(date<'2027-02-01')return 'Base aeróbica multidisciplinar';
 const delta=target=>(Date.parse(target)-Date.parse(date))/86400000;
 const targets=events.filter(event=>hasConfirmedDate(event)&&event.priority==='A'&&!(event.id==='nantes-2027'&&event.date==='2027-04-25'&&events===seasonEvents)).sort((a,b)=>a.date.localeCompare(b.date));
 const underway=targets.find(event=>event.date<=date&&(event.endDate||event.date)>=date);
 if(underway)return underway.name;
 const upcoming=targets.find(event=>delta(event.competitionDay||event.date)>0&&delta(event.competitionDay||event.date)<=6);
 if(upcoming)return 'Puesta a punto · '+upcoming.name;
 const recent=targets.find(event=>event.sport==='run'&&event.distanceKm>=20&&delta(event.date)<0&&delta(event.date)>=-7);
 if(recent)return 'Recuperación tras '+recent.name;
 const run=targets.find(event=>event.sport==='run'&&event.distanceKm>=20&&delta(event.date)>6&&delta(event.date)<=28);
 if(run)return 'Preparación específica · '+run.name;
 const triathlon=targets.find(event=>event.sport==='triathlon'&&(event.endDate||event.date)>=date);
 if(triathlon&&delta(triathlon.date)<0)return triathlon.name;
 if(triathlon&&delta(triathlon.date)<=42)return 'Preparación específica de triatlón';
 if(date<='2027-02-28')return 'Desarrollo aeróbico · running, natación, ciclismo y fuerza';
 return 'Desarrollo multidisciplinar · resistencia, velocidad y fuerza';
}

export function competitionPlan(date,plan,events){
 const active=events.filter(e=>hasConfirmedDate(e)&&e.priority).map(e=>({...e,date:e.competitionDay||e.date}));
 const exact=active.find(e=>e.date===date&&(!e.endDate||e.competitionDay));
 if(plan?.eventId&&!exact)return {type:'rest',title:'Día por revisar',details:'La competición de este día ya no está confirmada. Revisa qué actividad encaja con tu recuperación.'};
 if(exact){
  const key=exact.modality;
  const segments=triathlonDistances[key];
  return {type:exact.sport==='triathlon'?'brick':'run',sport:exact.sport||'run',title:exact.name,
   distanceKm:exact.distanceKm??null,intensity:exact.priority==='C'?'controlada':'carrera',
   eventId:exact.id||exact.date+'-'+exact.name,eventPriority:exact.priority,
   details:segments?`${segments.swim} m natación · ${segments.bike} km bicicleta · ${segments.run} km carrera.`:
    exact.priority==='C'?'Carrera como entrenamiento controlado. Ajusta el esfuerzo a la recuperación.':'Competición confirmada. Sustituye el trabajo de calidad más cercano.'};
 }
 const previousCompetition=plan?.relatedEventId;
 const original=plan?.beforeCompetition;
 if(original)plan=original;
 if(!plan||plan.type==='rest'||plan.eventId)return original||null;
 const intense=['series','tempo','umbral','tirada larga','intenso','carrera'].includes(plan.intensity);
 const legs=plan.type==='plyo'||plan.type==='gym'&&(!plan.exercises?.length||plan.exercises.some(e=>e.lowerBody));
 const race=active.find(e=>{
  const delta=(Date.parse(e.date)-Date.parse(date))/86400000;
  return (e.priority==='A'&&delta>=-3&&delta<=6)||(e.priority==='B'&&delta>=-1&&delta<=3)||(e.priority==='C'&&delta===1&&legs);
 });
 if(!race||(!intense&&!legs))return original||null;
 if(original&&previousCompetition===race.id)return null;
 return {type:'rest',relatedEventId:race.id,beforeCompetition:structuredClone(plan),title:'Recuperación · '+race.name,details:'Se retira el trabajo exigente de piernas o de resistencia en este día para proteger la competición y su recuperación.'};
}

export function reconcileCompetitionPlans(data,previousEvents,today){
 const relevant=event=>[event.id,event.name,event.date,event.endDate,event.competitionDay,event.status,event.confirmed,event.priority,event.modality,event.distanceKm];
 if(JSON.stringify(previousEvents.map(relevant).sort())===JSON.stringify(data.profile.events.map(relevant).sort()))return;
 const revision='competition-edit-'+crypto.randomUUID();
 const events=data.profile.events;
 const dates=new Set([...Object.keys(data.plans),...events.filter(hasConfirmedDate).filter(event=>!event.endDate||event.competitionDay).map(event=>event.competitionDay||event.date)]);
 for(const date of dates){
  if(date<today||data.reports.some(report=>report.date===date))continue;
  const previous=data.plans[date];
  if(previous?.source==='manual'||previous?.source==='agreed')continue;
  const next=competitionPlan(date,previous,events);
  if(!next)continue;
  if(previous&&JSON.stringify(next)===JSON.stringify(previous))continue;
  if(previous){
   data.planArchive??={};
   (data.planArchive[revision]??={})[date]=structuredClone(previous);
  }
  data.plans[date]={...next,source:'adaptive',revision,rationale:'Actualizado tras el cambio del calendario de competiciones.'};
 }
}
