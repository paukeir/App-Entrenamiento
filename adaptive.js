import {balancedStrengthPlan,strengthDays} from './muscle-balance.js';
import {initialPlyo} from './exercise-catalog.js';
import {adjustPlyometricPlan,plyoHistory} from './plyometrics.js';
import {returnWeek} from './plan-updates.js';
import {progressExercise} from './progression.js';
import {competitionPlan} from './competition-calendar.js';
import { availabilityFor, fitsAvailability, addDays, planFor, reportFor, validateData, weekDates } from './model.js';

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

const gymBlocks={
 upper:[
  ['Jalón al pecho','total',10,12],
  ['Press vertical convergente','total',10,12],
  ['Remo en máquina','total',10,12],
  ['Press de hombros en máquina','por lado',10,12],
 ],
 lower:[
  ['Press de piernas','total',10,12],
  ['Peso muerto rumano','por lado',10,12],
  ['Elevaciones de pelvis','peso corporal',12,15],
  ['Elevaciones de sóleo sentado','total',12,15],
 ],
};

function adaptiveSession(data,date,recent,recoveryNeeded,previous,preferredType,completedPlans,asOf){
 const day=new Date(date+'T12:00Z').getUTCDay();
 const slot=availabilityFor(data,date);
 if(date>='2027-01-04')return seasonSession(data,date,recent,recoveryNeeded,previous,preferredType,day,slot,completedPlans,asOf);
 const defaults={0:'run',1:'rest',2:'gym',3:'rest',4:'run',5:'swim',6:'gym'};
 const type=preferredType||(day===5&&slot?.pool===false?'bike':defaults[day]);
 if(type==='rest'||slot?.minutes===0)return recovery;
 if(type==='gym'){
  const lastGym=recent.find(report=>report.type==='gym'&&report.status==='completed');
  const lastLower=lastGym?.exercises?.some(item=>item.lowerBody||gymBlocks.lower.some(([name])=>name===item.name));
  const recentLower=recent.some(report=>report.type==='gym'&&report.date>=addDays(date,-3)&&report.exercises?.some(item=>item.lowerBody||gymBlocks.lower.some(([name])=>name===item.name)));
  const alternative=day===6||!lastLower;
  const nextDay=planFor(data,addDays(date,1));
  const lower=alternative&&day!==6&&!recentLower&&!recoveryNeeded&&!demandingLegs(previous)&&nextDay.type!=='run';

  const exercises=gymBlocks[lower?'lower':'upper'].map(([name,unit,reps,maxReps])=>progressExercise({
   name,unit,reps,maxReps,sets:2,weight:null,warmup:'',note:'Mantén al menos tres repeticiones en reserva.',lowerBody:lower,
  },data.reports,date,{deload:recoveryNeeded,references:data.profile?.references2027?.strength}));
  return {type:'gym',sport:'strength',title:lower?'Fuerza · tren inferior':'Fuerza · tren superior',durationMinutes:Math.min(slot?.minutes??35,35),details:'Trabajo moderado. Usa las últimas cargas registradas y conserva margen.',exercises};
 }
 if(type==='swim')return {type:'swim',title:'Natación suave · técnica',intensity:'suave',durationMinutes:Math.min(slot?.minutes??25,25),details:'Crol cómodo, con pausas según respiración y técnica.'};
 if(type==='bike')return {type:'bike',title:'Bicicleta suave',intensity:'suave',durationMinutes:Math.min(slot?.minutes??30,30),details:'Pedaleo cómodo con el material disponible.'};
 const easyRuns=recent.filter(r=>r.type==='run'&&r.status==='completed'&&!r.isRace&&(r.rpe==null||r.rpe<7)&&r.distance>0);
 const lastDistance=day===0?Math.max(0,...easyRuns.map(r=>r.distance)):easyRuns[0]?.distance;
 const durationMinutes=Math.min(slot?.minutes??(day===0?40:30),day===0?40:30);
 const distanceKm=lastDistance>0&&slot?.minutes==null?Math.max(.5,Math.round(lastDistance*(recoveryNeeded ? 0.65 : day===0 ? 1 : 0.8)*10)/10):null;
 return {type:'run',title:recoveryNeeded?'Rodaje suave · recuperación':day===0?'Rodaje de resistencia suave':'Rodaje suave',intensity:'suave',durationMinutes,distanceKm,details:'Ritmo conversacional. Acorta la sesión si aparecen molestias o no has recuperado.'};
}


function seasonSession(data,date,recent,recoveryNeeded,previous,preferredType,day,slot,completedPlans,asOf){
 const cycling=Boolean(data.profile?.bikeAvailableFrom&&date>=data.profile.bikeAvailableFrom);
 const roles={0:'run',1:'run',2:'gym',3:'run',4:'gym',5:'swim',6:'rest'};
 const gymDays=strengthDays(data,date);
 let type=preferredType||(gymDays.includes(date)?'gym':roles[day]==='gym'?'rest':roles[day]);
 if(type==='bike'&&!cycling)type=day===6?'rest':roles[day];
 const recentBreak=Array.from({length:5},(_,i)=>reportFor(data,addDays(date,-i-1))).some(report=>report?.status==='skipped');
 const optionalSwim=day===6&&!recoveryNeeded&&(recentBreak||previous?.type==='rest');
 if(optionalSwim&&type!=='gym')type='swim';
 if(!preferredType&&type!=='gym'&&cycling&&date>='2027-02-01'&&day===3)type='bike';
 if(!preferredType&&type!=='gym'&&cycling&&date>='2027-05-04'&&day===0)type='bike';
 if(slot?.rest||slot?.minutes===0||type==='rest')return recovery;
 const cap=minutes=>Math.min(slot?.minutes??minutes,minutes);
 if(type==='gym'){
  const plan=balancedStrengthPlan(data,date,{minutes:cap(60),recoveryNeeded,previous,completedPlans,asOf});
  const toleratedRun=recent.some(r=>r.type==='run'&&r.status==='completed'&&r.date>=addDays(date,-7)&&r.rpe!=null&&r.rpe<7&&!['Cansado','Molestias'].includes(r.feeling));
  const recentPlyo=plyoHistory(recent).some(row=>!row.coordination&&row.date>=addDays(date,-6)&&row.date<date);
  const plannedPlyo=Object.entries(completedPlans||{}).some(([day,p])=>day<date&&day>=addDays(date,-6)&&p.plyometricBlock?.length);
  const upcomingRace=data.profile.events.some(event=>event.confirmed&&event.date>=date&&event.date<=addDays(date,7));
  if(plan.strengthFocus!=='upper'&&toleratedRun&&!recoveryNeeded&&!recentPlyo&&!plannedPlyo&&!upcomingRace&&plan.durationMinutes>=45){
   return adjustPlyometricPlan({...plan,plyometricBlock:initialPlyo,details:plan.details+' Realiza la pliometría después de calentar y antes de las cargas.'},data.reports,date,
    {hold:recent.some(r=>r.date>=addDays(date,-3)&&(r.rpe>=8||['Cansado','Molestias'].includes(r.feeling)))});
  }
  return plan;
 }
 if(type==='swim')return swimSession(recent,date,optionalSwim,cap(35),recoveryNeeded);
 if(type==='bike'){
  const recentBike=recent.find(r=>r.type==='bike'&&r.status==='completed'&&!r.isCommute&&r.rpe!=null&&r.rpe<=6);
  const triathlon=data.profile?.events.find(event=>event.sport==='triathlon'&&event.confirmed&&event.date>=date);
  const transition=day===0&&date>='2027-05-04'&&slot?.double&&!recoveryNeeded&&recentBike&&triathlon?.modality;
  const minutes=cap(transition?(triathlon.modality==='olympic'?55:40):40);
  if(transition&&minutes>=35)return {type:'brick',title:'Transición bicicleta → carrera',intensity:'suave',durationMinutes:minutes,details:'Bicicleta aeróbica '+(minutes-10)+' min y 10 min de carrera conversacional. Ensaya una transición tranquila.'};
  return {type,title:'Bicicleta aeróbica',intensity:'suave',durationMinutes:minutes,details:'Empieza suave. Pedalea a esfuerzo conversacional y mantén una cadencia cómoda. Termina con 5 min fáciles.'};
 }
 const easyRuns=recent.filter(r=>r.type==='run'&&r.status==='completed'&&!r.isRace&&r.distance>0&&(r.rpe==null||r.rpe<7)&&r.feeling!=='Molestias');
 const recentRuns=easyRuns.filter(r=>r.date>=addDays(date,-14));
 const distanceReference=Math.max(0,...recentRuns.map(r=>r.distance));
 if(day===3&&recentRuns.length>=2&&!recoveryNeeded&&!demandingLegs(previous)&&cap(35)>=35){
  const currentPhase=date>='2027-03-01'&&date<'2027-06-01';
  const recentQuality=recent.filter(r=>r.type==='run'&&r.status==='completed'&&r.rpe>=6&&r.rpe<=7&&!r.isRace);
  if(currentPhase&&recentQuality.length>=2){
   const alternate=Math.floor(Date.parse(date)/(7*86400000))%2===0;
   return alternate
    ?{type:'run',title:'Tempo · 2 × 8 min',intensity:'tempo',durationMinutes:cap(40),details:'Calienta 10 min. Haz 2 × 8 min a esfuerzo sostenido y controlado, con 3 min suaves. Referencia 5:20–5:35/km si se ajusta al esfuerzo. Termina con 8–10 min fáciles.'}
    :{type:'run',title:'Calidad · 3 × 1.000 m',intensity:'series',distanceKm:6,durationMinutes:cap(40),details:'Calienta 2 km. Haz 3 × 1.000 m a esfuerzo controlado, con 2 min de trote. Usa 5:00–5:15/km solo si puedes sostenerlo sin forzar. Termina con 1 km suave.'};
  }
  return {...returnWeek['2026-12-30'],details:returnWeek['2026-12-30'].details+' Usa el extremo cómodo del rango si estás retomando la continuidad.'};
 }
 const long=day===0&&!recoveryNeeded;
 const minutes=cap(long?55:30);
 const distanceKm=slot?.minutes==null&&distanceReference>0?Math.round(distanceReference*(long?1:recoveryNeeded ? 0.55 : 0.72)*10)/10:null;
 return {type:'run',title:long?'Tirada suave de resistencia':recoveryNeeded?'Rodaje de recuperación':'Rodaje aeróbico y técnica',
  intensity:'suave',durationMinutes:minutes,distanceKm,
  details:long?'Empieza con 10 min suaves. Mantén un ritmo conversacional, aprox. 6:10–6:45/km si encaja con tu esfuerzo. Termina fácil.':
   recoveryNeeded?'Empieza y termina suave. Corre solo si estás recuperado, a esfuerzo conversacional, aprox. 6:30–7:00/km.':
   'Calienta 8–10 min. Corre a esfuerzo conversacional, aprox. 6:10–6:40/km. Si vas cómodo, haz 3 progresivos de 15 s, acelerando de forma gradual y sin esprintar, con 45 s suaves. Termina con 5 min fáciles.'};
}

function swimSession(recent,date,endurance,minutes,recoveryNeeded){
 const references=recent.filter(r=>r.type==='swim'&&r.status==='completed'&&r.date<date&&r.distance>0);
 const last=references[0];
 const sustained=references.filter(r=>r.continuousMeters>0&&r.rpe!=null&&r.rpe<=6&&!['Cansado','Molestias'].includes(r.feeling));
 const previousContinuous=Math.min(...sustained.slice(0,2).map(r=>r.continuousMeters));
 const nextBlock=endurance&&!recoveryNeeded&&sustained.length>=2
  ?[50,100,200,400,750,1500].find(size=>size>previousContinuous&&size<=previousContinuous+100)||Math.min(1500,Math.floor(previousContinuous/50)*50)
  :endurance?100:50;
 if(minutes<35)return {type:'swim',title:'Natación técnica por tiempo',intensity:'suave',durationMinutes:minutes,details:'Empieza suave. Alterna bloques de 50 m de técnica con 20 s de pausa. Reserva los últimos minutos para nadar suave.'};
 const total=Math.max(300,Math.min(endurance?1200:1000,Math.floor((last?.distance||0.8)*1000/50)*50));
 const warmup=total>=600?200:100;
 const cooldown=100;
 const main=total-warmup-cooldown;
 const block=Math.min(nextBlock,main);
 const repeats=Math.floor(main/block), remainder=main%block;
 return {type:'swim',title:endurance?'Natación de resistencia · opcional':'Natación técnica',intensity:'suave',distanceKm:total/1000,durationMinutes:minutes,
  details:warmup+' m suaves. '+repeats+' × '+block+' m de crol cómodo con 25 s de pausa. '+(remainder?remainder+' m de crol suave. ':'')+
   (endurance?'Mantén respiración controlada. ':'Alterna exhalación bajo el agua y deslizamiento técnico. ')+cooldown+' m de vuelta a la calma.'};
}

function sameSession(current,candidate){
 if(!current)return false;
 const relevant=plan=>[plan.type,plan.title,plan.details,plan.intensity,plan.distanceKm??null,plan.durationMinutes??null,
  plan.exercises?.map(e=>[e.name,e.weight,e.unit,e.sets,e.reps,e.maxReps])??null,plan.plyometricBlock?.map(e=>[e.name,e.sets,e.reps])??null];
 return JSON.stringify(relevant(current))===JSON.stringify(relevant(candidate));
}

export function reviewRemainingWeek(data,today,changedDate=today,{includeNext=false}={}){
 const changes={};
 const weekStart=weekDates(changedDate>today?changedDate:today)[0];
 const start=weekStart>today?weekStart:today;
 const evidence=[];
 let pendingDays=0;
 let undefinedDays=0;
 const recent=data.reports.filter(r=>r.date<=today&&r.date>=addDays(today,-21)&&r.status!=='skipped').sort((a,b)=>b.date.localeCompare(a.date));
 const hardWeek=recent.filter(r=>r.date>=addDays(today,-7)&&(r.rpe>=7||r.isRace)).length>=3;
 const completedDistance=from=>recent.filter(r=>r.type==='run'&&r.status==='completed'&&!r.isRace&&r.date>=from&&r.date<addDays(from,7)).reduce((sum,r)=>sum+(r.distance||0),0);
 const lastWeek=completedDistance(addDays(today,-7));
 const priorWeek=completedDistance(addDays(today,-14));
 const weeklyCeiling=Math.max(lastWeek,priorWeek)*(hardWeek?0.8:1.08);
 const strenuous=recent.some(r=>r.date>=addDays(today,-2)&&(r.rpe>=8||r.feeling==='Cansado'||r.feeling==='Molestias'||r.isRace));
 const days=weekDates(start);
 const nextStart=addDays(days[0],7);
 if(includeNext)days.push(...weekDates(nextStart));
 for(const date of days){
  if(date<start||reportFor(data,date))continue;
  pendingDays++;
  const current=data.plans[date];
  let plan=current;
  const prior=addDays(date,-1);
  const previous=reportFor(data,prior)||changes[prior]||data.plans[prior];
  const check=data.checkIns?.[date]||data.checkIns?.[prior]||((date<=addDays(today,2))?data.checkIns?.[today]:null);
  const recoveryNeeded=Boolean(hardWeek||strenuous||check?.pain||check?.fatigue>=4||check?.muscleFatigue>=4);
  const undefinedPlan=!current||/por definir|pendiente de plan/i.test(current.title);
  const generated=current?.source!=='manual'&&(current?.adaptiveSchedule||(date>=nextStart||date>='2027-01-04')&&current?.source==='rules');
  const raceDay=current?.intensity==='carrera'||current?.eventId||data.profile?.events.some(e=>e.confirmed&&(e.competitionDay||e.date)===date);
  if(undefinedPlan&&!raceDay)undefinedDays++;
  const supported=['run','swim','bike','gym','brick'].includes(current?.type);
  if(includeNext&&recent.length&&!raceDay&&(undefinedPlan||generated&&(supported||current.type==='rest'))){
   let candidate={...adaptiveSession(data,date,recent,recoveryNeeded,previous,supported&&generated&&date<'2027-01-04'?current.type:undefined,changes,today),adaptiveSchedule:true};
   if(date>='2027-01-04'&&weeklyCeiling>0&&candidate.type==='run'){
    const daysInWeek=weekDates(date);
    const reserved=daysInWeek.reduce((sum,day)=>{
     if(day===date)return sum;
     const report=reportFor(data,day);
     if(report)return sum+(report.type==='run'&&report.status!=='skipped'?report.distance||0:0);
     const planned=changes[day]||data.plans[day];
     if(planned?.type!=='run')return sum;
     if(day>date&&planned.adaptiveSchedule)return sum;
     return sum+(planned.distanceKm||0);
    },0);
    const remaining=Math.floor((weeklyCeiling-reserved)*10)/10;
    if(remaining<1)candidate={...recovery,adaptiveSchedule:true,details:'Recuperación. El kilometraje previsto ya alcanza la referencia reciente.'};
    else if(candidate.distanceKm>remaining)candidate={...candidate,title:'Rodaje suave · carga contenida',intensity:'suave',distanceKm:remaining,maxDistanceKm:null,
     details:'Calienta suave. Completa '+remaining+' km a esfuerzo conversacional y termina fácil. Se limita la distancia según el volumen reciente.'};
   }
   plan=candidate;
   if(!sameSession(current,candidate))changes[date]=candidate;
  }
  const competition=competitionPlan(date,plan,data.profile?.events||[]);
  if(competition&&(!competition.eventId||plan?.eventId!==competition.eventId||plan.distanceKm!==competition.distanceKm||plan.title!==competition.title)){
   changes[date]=competition;
   evidence.push(competition.title);
   continue;
  }
  if(!plan||plan.type==='rest'||plan.intensity==='carrera'||data.profile?.events.some(e=>e.confirmed&&e.date===date))continue;
  const legFatigue=Boolean(check?.pain||check?.muscleFatigue>=4);
  const plyoUnready=plan.type==='plyo'&&(!check||check.muscleFatigue==null||check.energy==null||check.energy<3||check.pain);
  if(includeNext&&plan.type==='run'&&recoveryNeeded&&date<=addDays(today,2)&&!changes[date]&&(plan.distanceKm>4||plan.intensity!=='suave')){
   changes[date]={...easy,details:'Se reduce el rodaje tras el esfuerzo o la fatiga reciente. Mantén un ritmo conversacional.'};
   evidence.push(...recent.slice(0,2).map(r=>r.title));
  }else if(!fitsAvailability(data,date,plan)){
   changes[date]={...recovery,adaptiveSchedule:plan.adaptiveSchedule,details:'La sesión prevista supera la disponibilidad o requiere un recurso al que no tienes acceso.'};
  }else if(demandingLegs(plan)&&(demandingLegs(previous)||legFatigue||plyoUnready)){
   if(previous?.title)evidence.push(previous.title);
   changes[date]=plan.type==='run'&&!legFatigue?{...easy,details:'Hasta 20 minutos suaves si te recuperas bien. Se retira el trabajo intenso.'}:
     {...recovery,details:plyoUnready?'Completa el registro de recuperación antes de empezar con los saltos.':'Prioriza la recuperación antes de añadir otro estímulo exigente de piernas.'};
  }
 }
 return {
  date:start,through:days.at(-1),recentCount:recent.length,pendingDays,undefinedDays,includeNext,issue:'weekReview',today,changes,skip:null,confidence:evidence.length?'Media':'Baja',
  reason:includeNext?'Propuesta para los días pendientes y la semana siguiente según tus sesiones, recuperación y disponibilidad. Selecciona los cambios que quieras aplicar.':'Prioridad de la semana: recuperar entre cargas de piernas y respetar la disponibilidad y el calendario de competiciones. Revisa las reducciones propuestas antes de aplicarlas.',
  evidence:[...new Set(evidence)],
 };
}
