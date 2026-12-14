import {competitionPlan} from './season.js';
import { fitsAvailability, addDays, planFor, reportFor, validateData, weekDates } from './model.js';

const easy = {type:'run', intensity:'suave', durationMinutes:20, title:'Activación suave', details:'Hasta 20 minutos a ritmo conversacional, incluida la vuelta a la calma. Si tienes molestias o las piernas pesadas, descansa.'};
const recovery = {type:'rest', title:'Descanso', details:'Prioriza sueño y recuperación. Movilidad suave si te resulta cómoda.'};
const legLoad = p => p?.type === 'run' || p?.type === 'gym' && (!p.exercises?.length || p.exercises.some(e=>e.lowerBody));
const hard = p => p?.type==='gym' || p?.type==='run' && !['suave','técnica'].includes(p.intensity);
export const constraints = {
  missed:'No pude entrenar',
  time:'Tengo poco tiempo',
  legs:'Tengo las piernas cargadas',
  sleep:'He dormido mal',
  climbing:'He hecho escalada intensa',
  access:'No tengo acceso al lugar de entrenamiento',
  pain:'Tengo molestias',
  review:'Revisar competición y recuperación',
};

export function proposeAdjustment(data,date,issue,minutes=30,today=date){
  const plan=planFor(data,date);
  const recent=data.reports.filter(r=>r.date>=addDays(date,-3)&&r.date<=date&&r.status!=='skipped');
  const reports=recent.map(r=>r.title);
  const checkIn=data.checkIns?.[date];
  const checkInContext=[
    checkIn?.sleep!=null?'Sueño '+checkIn.sleep+'/5':null,
    checkIn?.energy!=null?'Energía '+checkIn.energy+'/5':null,
    checkIn?.fatigue!=null?'Fatiga '+checkIn.fatigue+'/5':null,
    checkIn?.muscleFatigue!=null?'Fatiga muscular '+checkIn.muscleFatigue+'/5':null,
    checkIn?.pain?'Molestia registrada':null,
  ].filter(Boolean);
  if(issue==='review'&&checkIn?.pain)issue='pain';
  else if(issue==='review'&&checkIn?.muscleFatigue>=4)issue='legs';
  else if(issue==='review'&&(checkIn?.sleep<=2||checkIn?.energy<=2||checkIn?.fatigue>=4))issue='sleep';
  const events=(data.profile?.events||[]).filter(e=>e.confirmed&&e.sport!=='triathlon');
  const race=events.filter(e=>e.date>=date&&e.date<=addDays(date,4)).sort((a,b)=>a.date.localeCompare(b.date))[0];
  const pastRace=events.find(event=>{
    const report=reportFor(data,event.date);
    const raceRecorded=report?.isRace||report?.planned?.intensity==='carrera'||data.plans[event.date]?.intensity==='carrera';
    return event.distanceKm>=20&&event.date<date&&event.date>=addDays(date,-6)&&report?.status==='completed'&&raceRecorded;
  });
  const onRace=d=>events.some(e=>e.date===d)||data.plans[d]?.intensity==='carrera';
  const changes={};
  const fixed=d=>Boolean(reportFor(data,d)&&reportFor(data,d).status!=='skipped');
  const set=(d,p)=>{
    if(d>=today&&!fixed(d)&&!onRace(d))changes[d]=fitsAvailability(data,d,p)?p:recovery;
  };
  let skip=null;
  let reason='No hay cambios que aplicar a la sesión.';
  let confidence='Baja';
  const evidence=[plan.title,...checkInContext,...reports];
  const canAdjust=!fixed(date)&&!onRace(date);
  const fatigue=checkIn?.fatigue>=4||checkIn?.muscleFatigue>=4||checkIn?.sleep<=2||checkIn?.energy<=2||checkIn?.pain||recent.some(r=>['Cansado','Molestias'].includes(r.feeling)||r.rpe>=8||r.status==='partial');
  if (issue==='missed'&&canAdjust&&date<=today&&plan.type!=='rest'&&!reportFor(data,date)) skip=date;
  if ((issue==='pain'||checkIn?.pain)&&canAdjust&&!skip){
    set(date,recovery);
    reason='Si la molestia afecta al movimiento, detén la sesión. Si el dolor es significativo, persiste o empeora, solicita valoración profesional.';
  } else if (pastRace){
    evidence.push(pastRace.name);
    for(let d=date;d<=addDays(pastRace.date,6);d=addDays(d,1)){
      if(d<addDays(pastRace.date,3)||hard(planFor(data,d)))set(d,recovery);
    }
    reason='La media maratón se registró como completada. Deja los dos primeros días para recuperar y retira la intensidad durante la primera semana.';
    confidence='Alta';
  } else if (race&&(issue==='review'||skip||reportFor(data,date)?.status==='skipped')){
    evidence.push(race.name);
    const start=skip||reportFor(data,date)?.status==='skipped'?addDays(date,1):date;
    for(let d=start;d<race.date;d=addDays(d,1)){
      const until=Math.round((Date.parse(race.date)-Date.parse(d))/86400000);
      set(d,until===2?recovery:until===1?{...easy,title:'Trote opcional',durationMinutes:15,details:'Hasta 15 minutos muy suaves si te encuentras bien. Si prefieres descansar, deja el día libre.'}:easy);
    }
    if(race.date>=today&&!fixed(race.date)&&data.plans[race.date]?.intensity!=='carrera')changes[race.date]={
      type:'run',title:race.name,intensity:'carrera',sport:race.sport||'run',distanceKm:race.distanceKm||null,
      details:'Competición confirmada. Mantén el esfuerzo acorde a la preparación y las sensaciones.',
    };
    reason=skip||reportFor(data,date)?.status==='skipped'
      ?'He eliminado la sesión de calidad que no pudiste realizar. A estas alturas, recuperarla podría generar más fatiga que beneficio. Mantengo la activación y priorizo que llegues descansado a la competición.'
      :'Se reduce la carga anterior a la competición y se conserva la fecha confirmada.';
    confidence='Alta';
  } else if(skip){
    const candidate=weekDates(date).find(d=>d>date&&d>=today&&!reportFor(data,d)&&!onRace(d)&&fitsAvailability(data,d,plan,{preferRest:true})&&planFor(data,d).type==='rest'&&
      (!hard(plan)||[addDays(d,-1),addDays(d,1)].every(other=>other===date||!hard(reportFor(data,other)?.planned||planFor(data,other)))));
    if(candidate&&!fatigue){
      set(candidate,{...plan, rescheduledFrom:date});
      reason='Hay un día libre esta semana con margen de recuperación. Se propone trasladar solo esta sesión.';
    }else reason='Se registra la sesión como omitida. No hay un hueco adecuado esta semana o la carga reciente aconseja mantener el descanso.';
    confidence=recent.length?'Media':'Baja';
  } else if(canAdjust && plan.type!=='rest'){
    if((issue==='legs'&&legLoad(plan))||issue==='sleep'||(issue==='climbing'&&plan.type==='gym')){
      set(date,recovery);
      reason=issue==='climbing'?'Tras la escalada intensa, se retira la fuerza para dar tiempo a recuperar espalda, brazos y antebrazos.':'La recuperación indicada aconseja retirar la carga prevista para hoy.';
      confidence='Media';
    }else if(issue==='time'&&Number.isInteger(minutes)&&minutes>0&&minutes<=120&&(!plan.durationMinutes||minutes<plan.durationMinutes)){
      set(date,plan.type==='run'?{...easy,durationMinutes:Math.min(minutes,race?20:minutes),title:'Rodaje breve',details:'Corre a ritmo conversacional dentro del tiempo disponible, incluyendo el calentamiento y la vuelta a la calma.'}:recovery);
      reason='El tiempo disponible requiere ajustar la sesión. Se reserva margen para calentar y terminar con calma.';
      confidence='Media';
    }else if(issue==='access'){
      set(date,recovery);
      reason='Sin acceso al lugar de entrenamiento, se propone descanso con movilidad opcional.';
    }
  }
  return {date,issue,minutes,today,changes,skip,reason,confidence,evidence};
}

export function acceptAdjustment(data,proposal,revision){
  const next=structuredClone(data);
  const before={};
  for(const [date,plan] of Object.entries(proposal.changes)){
    before[date]=structuredClone(planFor(data,date));
    next.plans[date]={...plan,source:'adaptive',revision,rationale:proposal.reason};
  }
  if(proposal.skip){
    const date=proposal.skip,planned=structuredClone(planFor(data,date));
    before[date]=planned;
    next.reports.push({id:'skip-'+revision,date,type:planned.type,title:planned.title,status:'skipped',planned,reason:proposal.reason});
  }
  if(Object.keys(before).length) (next.planArchive??={})[revision]=before;
  return validateData(next);
}

export function interpretTrainingMessage(message,today){
  const words=message.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const minutes=Number(words.match(/\b(\d{1,3})\s*(?:minutos|min)\b/)?.[1]||30);
  const dated=words.includes('ayer')?addDays(today,-1):today;
  const choose=(issue,date=today)=>({issue,date,minutes:Math.min(120,Math.max(1,minutes))});
  if(/dolor|molesti[ae]s?/.test(words))return choose('pain');
  if(/no (pude|puedo) entrenar/.test(words))return choose('missed',dated);
  if(/piernas (cargadas|pesadas)|agujetas/.test(words))return choose('legs');
  if(/dormi mal|poco sueno/.test(words))return choose('sleep');
  if(/escalada|roco[dó]dromo|rocodromo/.test(words))return choose('climbing');
  if(/sin acceso|no puedo salir a correr|gimnasio cerrado/.test(words))return choose('access');
  if(/\b\d{1,3}\s*(minutos|min)\b/.test(words))return choose('time');
  if(/que (hago|entreno)|recuperacion/.test(words))return choose('review');
  return null;
}

function demandingLegs(session){
 if(!session||session.status==='skipped')return false;
 if(session.type==='plyo'||session.plyometricBlock?.some(e=>e.actualSets?.some(s=>s.contacts>0))||session.exercises?.some(e=>e.unit==='contactos'))return true;
 if(session.type==='gym')return session.exercises?.some(e=>e.lowerBody)??true;
 if(session.type==='run')return session.isRace||session.rpe>=7||['series','tempo','carrera','tirada larga'].includes(session.intensity??session.planned?.intensity)&&session.status==null;
 return ['bike','hike','other','brick'].includes(session.type)&&(session.rpe>=7||['series','tempo','umbral','tirada larga','intenso','carrera'].includes(session.intensity));
}

export function reviewRemainingWeek(data,today,changedDate=today){
 const changes={};
 const weekStart=weekDates(changedDate>today?changedDate:today)[0];
 const start=weekStart>today?weekStart:today;
 const evidence=[];
 for(const date of weekDates(start)){
  if(date<start||reportFor(data,date))continue;
  const plan=data.plans[date];
  const competition=competitionPlan(date,plan,data.profile?.events||[]);
  if(competition&&(!competition.eventId||plan?.eventId!==competition.eventId||plan.distanceKm!==competition.distanceKm||plan.title!==competition.title)){
   changes[date]=competition;
   evidence.push(competition.title);
   continue;
  }
  if(!plan||plan.type==='rest'||plan.intensity==='carrera'||data.profile?.events.some(e=>e.confirmed&&e.date===date))continue;
  const prior=addDays(date,-1);
  const previous=reportFor(data,prior)||changes[prior]||data.plans[prior];
  const check=data.checkIns?.[date]||data.checkIns?.[prior];
  const legFatigue=Boolean(check?.pain||check?.muscleFatigue>=4);
  const plyoUnready=plan.type==='plyo'&&(!check||check.muscleFatigue==null||check.energy==null||check.energy<3||check.pain);
  if(!fitsAvailability(data,date,plan)){
   changes[date]={...recovery,details:'La sesión prevista supera la disponibilidad o requiere un recurso al que no tienes acceso.'};
  }else if(demandingLegs(plan)&&(demandingLegs(previous)||legFatigue||plyoUnready)){
   if(previous?.title)evidence.push(previous.title);
   changes[date]=plan.type==='run'&&!legFatigue?{...easy,details:'Hasta 20 minutos suaves si te recuperas bien. Se retira el trabajo intenso.'}:
     {...recovery,details:plyoUnready?'Completa el registro de recuperación antes de empezar con los saltos.':'Prioriza la recuperación antes de añadir otro estímulo exigente de piernas.'};
  }
 }
 return {
  date:start,issue:'weekReview',today,changes,skip:null,confidence:evidence.length?'Media':'Baja',
  reason:'Prioridad de la semana: recuperar entre cargas de piernas y respetar la disponibilidad y el calendario de competiciones. Revisa las reducciones propuestas antes de aplicarlas.',
  evidence:[...new Set(evidence)],
 };
}
