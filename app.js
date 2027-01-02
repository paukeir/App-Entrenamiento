import {catalogExercise,catalogFor,exerciseKey,landingContacts,normalizeExercise,plyoCatalog} from './exercise-catalog.js';
import {groupsOf,muscleCoverage} from './muscle-balance.js';
const exerciseMuscles={
 "Jalón al pecho": [
  "Espalda",
  "Bíceps"
 ],
 "Press vertical convergente": [
  "Pecho",
  "Tríceps y hombros"
 ],
 "Press de pecho convergente": [
  "Pecho",
  "Tríceps y hombros"
 ],
 "Remo en máquina": [
  "Espalda",
  "Bíceps y hombros"
 ],
 "Press de hombros en máquina": [
  "Hombros",
  "Tríceps"
 ],
 "Elevaciones laterales": [
  "Hombros",
  ""
 ],
 "Tríceps en polea": [
  "Tríceps",
  ""
 ],
 "Bíceps en polea": [
  "Bíceps",
  ""
 ],
 "Plancha": [
  "Core",
  "Estabilidad pélvica"
 ],
 "Dead bug": [
  "Core",
  "Estabilidad pélvica"
 ],
 "Press de piernas": [
  "Cuádriceps y glúteos",
  "Isquiotibiales"
 ],
 "Peso muerto rumano": [
  "Isquiotibiales y glúteos",
  "Core"
 ],
 "Elevaciones de pelvis": [
  "Glúteos",
  "Isquiotibiales"
 ],
 "Abducción de cadera en máquina": [
  "Abductores",
  "Estabilidad pélvica"
 ],
 "Step-ups": [
  "Cuádriceps y glúteos",
  "Estabilidad pélvica"
 ],
 "Elevaciones de sóleo sentado": [
  "Sóleo",
  "Gemelos"
 ],
 "Press inclinado convergente de placas": [
  "Pecho",
  "Tríceps y hombros"
 ],
 "Plancha lateral": [
  "Core y estabilidad pélvica",
  "Abductores"
 ]
};
import {progressExercise,latestStrengthReferences} from './progression.js';
import {triathlonDistances, estimateTriathlon, triathlonAssessment} from './season.js';
import {phaseFor, hasConfirmedDate, reconcileCompetitionPlans} from './competition-calendar.js';
import {plyometricExercises,plyometricProgression,plyoHistory} from './plyometrics.js';
import {previewTrainingImport} from './training-import.js';
import {acceptAdjustment,constraints,interpretTrainingMessage,proposeAdjustment,reviewRemainingWeek} from './adaptive.js';
import {evolutionHTML,formatTime,seconds} from './evolution.js';
import {exerciseMedia} from './exercise-media.js';
import {continuePlanning,planningReadiness,prepareNextWeek,suggestWeek} from './planner.js';
import {setupAccount} from './account.js';
import {KEY,gym,localDate,addDays,weekDates,initialData,planFor,reportFor,validateData,upgradeData,gymReference} from './model.js';
const $=s=>document.querySelector(s), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const checkInFields={sleep:'Calidad del sueño',energy:'Energía',fatigue:'Fatiga general',muscleFatigue:'Fatiga muscular',stress:'Estrés',motivation:'Motivación'};
const enduranceNumbers={
 swim:[['poolLength','Longitud de piscina (m)'],['laps','Largos'],['movingSeconds','Tiempo efectivo nadando (s)'],['continuousMeters','Distancia continua máxima (m)'],['strokeRate','Brazadas/min'],['swolf','SWOLF']],
 bike:[['averageSpeed','Velocidad media (km/h)'],['maxSpeed','Velocidad máxima (km/h)'],['maxHeartRate','FC máxima'],['ftp','FTP medido (W)']],
};
const enduranceText={
 swim:[['stroke','Estilo'],['blocks','Bloques, series y descansos'],['equipment','Material o dificultades técnicas']],
 bike:[['route','Recorrido, terreno y zonas de intensidad'],['fuel','Nutrición e hidratación']],
};

let calendarMode='week';
let musclePeriod=14,selectedMuscle='Abdominales';
let evolutionFilters={days:'all',exercise:''};
let today=localDate();let week=today,data,loadError='',editing=null;let account;
try{const raw=localStorage.getItem(KEY);const original=raw?validateData(JSON.parse(raw)):initialData();data=validateData(upgradeData(original));if(raw&&JSON.stringify(data)!==raw){try{localStorage.setItem(KEY,JSON.stringify(data));}catch{loadError='La corrección se muestra, pero no pudo guardarse en este navegador. Descarga una copia para conservarla.';}}}catch{data=initialData();loadError='No se han podido leer los datos guardados. No se sobrescribirán hasta que restaures una copia o confirmes guardar un cambio.';}
const labels={run:'Running',gym:'Gimnasio',rest:'Descanso',swim:'Natación',bike:'Ciclismo',climb:'Escalada',hike:'Senderismo',other:'Otra actividad',plyo:'Pliometría',brick:'Combinado'},icons={run:'↗',gym:'↔',rest:'☾',swim:'≈',bike:'↗',climb:'↑',hike:'↑',other:'●',plyo:'↑',brick:'⇄'},statuses={completed:'Completado',partial:'Parcial',skipped:'No realizado'};
const reportStatusLabel=report=>report.status==='skipped'&&report.disposition==='cancelled'?'Cancelado':statuses[report.status];
const fmt=(d,opts={day:'numeric',month:'long'})=>new Intl.DateTimeFormat('es-ES',opts).format(new Date(d+'T12:00:00Z'));
function toast(msg){$('#toast').textContent=msg;$('#toast').classList.add('visible');setTimeout(()=>$('#toast').classList.remove('visible'),4500);}
function save(next){next=continuePlanning(next,today).data;const payload=JSON.stringify(next);if(new Blob([payload]).size>4_800_000){toast('El historial supera el espacio de sincronización. Quita alguna foto del cambio y vuelve a guardar.');return false;}if(loadError&&!confirm('Los datos anteriores no se pudieron leer. ¿Guardar estos datos y sustituir la copia local?'))return false;try{localStorage.setItem(KEY,payload);data=next;loadError='';account?.changed();return true;}catch{toast('No se pudo guardar. Comprueba el espacio del navegador y descarga una copia.');return false;}}
function badge(type){return `<span class="badge ${type}">${icons[type]} ${labels[type]}</span>`;}
function sessionCard(date){
 const plan=planFor(data,date),report=reportFor(data,date);
 const actual=report&&report.status!=='skipped'?report:null;
 const type=actual?.type||plan.type;
 const current=date===today;
 const switched=actual&&(actual.type!==plan.type||actual.title!==plan.title);
 return `<article class="day-card ${type} ${current?'is-today':''}" ${current?'aria-current="date"':''}>
 <div class="day-heading"><span>${esc(fmt(date,{weekday:'short'}))}</span><strong>${esc(fmt(date,{day:'numeric'}))}</strong>${current?'<small>HOY</small>':''}</div>
 <div class="day-body">${badge(type)}<h3>${esc(actual?.title||plan.title)}</h3>
 ${actual?`<p>${[actual.distance!=null?actual.distance+' km':'',actual.duration,actual.feeling].filter(Boolean).map(esc).join(' · ')}</p>`:`<p>${plan.distanceKm?`<strong class="distance-target">${plan.distanceKm}${plan.maxDistanceKm?'–'+plan.maxDistanceKm:''} km · ${esc(plan.intensity||'por definir')}</strong>`:''}${esc(plan.details)}</p>`}
 ${switched?`<small class="muted">Previsto · ${esc(plan.title)}</small>`:''}
 ${current&&data.checkIns?.[today]?`<small>${esc(checkInSummary(data.checkIns[today]))}</small>`:''}
 ${plan.rescheduledFrom?`<small class="muted">Reprogramado desde ${esc(fmt(plan.rescheduledFrom))}</small>`:''}
 ${report?`<span class="status ${report.status}">${reportStatusLabel(report)}</span>`:''}</div>
 <div class="day-actions">
 <button class="primary register-training" data-action="report" data-date="${date}">${report?'Ver registro':'Registrar entrenamiento'}</button>
 <button class="text-btn" data-action="workout" data-date="${date}">${plan.type==='rest'?'Ver día':'Ver entrenamiento'}</button>
 ${date<=today&&(current||plan.type!=='rest')?`<button class="text-btn" data-action="adjust" data-date="${date}">Ajustar sesión</button>`:''}
 ${current?`<button class="text-btn" data-action="check-in">Sensaciones de hoy</button>`:''}
 </div></article>`;
}
function weekStats(dates){
 const reports=data.reports.filter(r=>dates.includes(r.date));
 const active=reports.filter(r=>r.status!=='skipped');
 const minutes=active.reduce((sum,r)=>sum+(seconds(r.duration)||0)/60,0);
 const estimated=active.filter(r=>r.rpe!=null&&seconds(r.duration)>0).reduce((sum,r)=>sum+seconds(r.duration)/60*r.rpe,0);
 const loadBySport={};
 for(const report of active){
  const duration=seconds(report.duration);
  if(duration>0&&report.rpe!=null)loadBySport[report.type]=(loadBySport[report.type]||0)+duration/60*report.rpe;
 }
 const contacts=active.flatMap(r=>[...(r.exercises||[]),...(r.plyometricBlock||[])]).flatMap(e=>e.actualSets||[]).reduce((sum,set)=>sum+(set.contacts||0),0);
 const rows=['run','swim','bike'].map(type=>{
  const distance=active.flatMap(r=>r.type==='brick'?[...(r.segments||[])]:[r,...(r.segments||[])]).filter(r=>r.type===type).reduce((sum,r)=>sum+(r.distance||0),0);
  return `<div><span>${labels[type].toUpperCase()}</span><strong>${distance.toLocaleString('es-ES',{maximumFractionDigits:2})}<small> km</small></strong></div>`;
 }).join('');
 const done=reports.filter(r=>r.status==='completed').length;
 const planned=dates.filter(d=>planFor(data,d).type!=='rest').length;
 return `<div class="stats"><div><span>SESIONES COMPLETADAS</span><strong>${done}<small> / ${planned} previstas</small></strong></div>${rows}</div>
 <p class="muted">${Math.round(minutes)} min registrados · ${contacts} contactos de pliometría${estimated?` · Carga estimada ${Math.round(estimated)} u. (min × RPE, solo sesiones con ambos datos)`:''}</p>${Object.keys(loadBySport).length?`<p class="muted">Carga por deporte · ${Object.entries(loadBySport).map(([type,load])=>esc(labels[type])+' '+Math.round(load)).join(' · ')}</p>`:''}${muscleSummary(active)}`;
}
function history(){const reports=[...data.reports].sort((a,b)=>(b.date||'').localeCompare(a.date||''));return `<section class="history-list">${reports.map(r=>`<article class="history-card"><div class="history-icon ${r.type}">${icons[r.type]}</div><div class="history-info"><span class="eyebrow">${r.date?esc(fmt(r.date,{day:'numeric',month:'long',year:'numeric'})):'FECHA PENDIENTE'}</span><h3>${esc(r.title)}</h3>${r.origin==='manual_brief_2026_12_10'?'<small>Origen · historial aportado</small>':''}<p>${r.type!=='gym'?`${r.distance??'—'} km · ${esc(r.duration||'—')} · ${esc(r.pace||'—')} ${r.type==='swim'?'/100 m':'/km'} · ${r.heartRate??'—'} ppm`:`${r.exercises?.length||0} ejercicios · pesos y series registrados`}</p><p>${r.officialSeconds!=null?`Tiempo oficial · ${formatTime(r.officialSeconds)} · `:''}${r.stravaSeconds!=null?`Mejor esfuerzo Strava · ${formatTime(r.stravaSeconds)} · `:''}${(r.segments||[]).map(s=>esc(labels[s.type])+(s.distance!=null?' · '+esc(s.distance)+' km':'')).join(' · ')}</p><p>${esc(r.feeling||'Sin sensaciones registradas')}${r.rpe!=null?` · Esfuerzo ${r.rpe}/10`:''}</p></div><div class="history-actions"><span class="status ${r.status}">${reportStatusLabel(r)}</span><button class="text-btn" data-action="report" data-id="${esc(r.id)}">Ver detalle ↗</button></div></article>`).join('')||'<p>Aún no hay entrenamientos registrados.</p>'}</section>`;}
function render(){
 if(location.hash==='#evolucion'){renderEvolution();return;}
 if(location.hash==='#perfil'){renderProfile();return;}
 const view=['semana','historial'].includes(location.hash.slice(1))?location.hash.slice(1):'hoy';
 document.querySelectorAll('[data-view]').forEach(a=>{
  const active=a.dataset.view===view;
  a.classList.toggle('active',active);
  if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 });
 $('#today-label').textContent=fmt(today,{day:'numeric',month:'short',year:'numeric'});
 const dates=weekDates(view==='hoy'?today:week);
 const month=view==='semana'&&calendarMode==='month';
 const visible=view==='hoy'?dates.filter(day=>day>=today):dates;
 $('#app').innerHTML=`${loadError?`<p class="notice">${esc(loadError)}</p>`:''}
 <div class="page-title"><div><h1>${view==='historial'?'Historial':'Mi semana'}</h1>
 ${view==='historial'?'':`<p>${month?esc(fmt(week,{month:'long',year:'numeric'})):esc(fmt(dates[0])+' — '+fmt(dates[6]))}</p>`}</div>
 <button class="secondary" data-action="new">＋ Añadir reporte</button></div>
 ${view==='historial'?history():`
 ${view==='semana'?`<div class="calendar-controls"><div class="week-nav"><button data-action="prev" aria-label="Periodo anterior">←</button><button data-action="current">${month?'Este mes':'Esta semana'}</button><button data-action="next" aria-label="Periodo siguiente">→</button></div>
 <div class="week-nav"><button data-action="calendar-week" aria-pressed="${!month}">Semana</button><button data-action="calendar-month" aria-pressed="${month}">Mes</button></div></div>`:''}
 ${month?monthCalendar(week)+seasonSummary(dates):`<div class="week-grid week-rows">${visible.map(sessionCard).join('')}</div>
 ${view==='hoy'?'<p><a class="text-btn" href="#semana">Ver la semana completa</a></p>':''}
 ${seasonSummary(dates)}${weekStats(dates)}${storedProposalPanel(dates[0])}
 <div class="calendar-controls">
 ${view==='semana'?`<button class="text-btn" data-action="review-week">Revisar carga de la semana</button><button class="text-btn" data-action="plan-archive">Versiones del plan</button><button class="text-btn" data-action="summary">Copiar resumen semanal</button>
 ${dates.some(d=>data.plans[d]?.source==='draft')?'<button class="secondary" data-action="approve-week">Aprobar esta semana</button>':''}
 ${planningReadiness(data,dates[0]).ready?'<button class="secondary" data-action="generate">Preparar siguiente semana</button>':''}`:''}</div>`}`}`;
}
const input=(name,label,value='',attrs='')=>`<label>${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
const area=(name,label,value='')=>`<label>${label}<textarea name="${name}" rows="3">${esc(value)}</textarea></label>`;
function openPlan(date){
 const p=structuredClone(planFor(data,date));editing={mode:'plan',date,plan:p};
 $('#form-content').innerHTML=`<div class="modal-head"><div><span class="eyebrow">${esc(fmt(date))}</span><h2>Editar el día</h2></div><button type="button" data-action="close" aria-label="Cerrar">×</button></div><label>Tipo de sesión<select name="type">${Object.entries(labels).map(([v,l])=>`<option value="${v}" ${v===p.type?'selected':''}>${l}</option>`).join('')}</select></label>${input('title','Nombre de la sesión',p.title,'required maxlength="120"')}${area('details','Objetivo e instrucciones',p.details)}<div class="form-grid">${input('durationMinutes','Duración prevista (min)',p.durationMinutes,'type="number" min="1" max="600"')}${input('priority','Prioridad (1 a 5)',p.priority,'type="number" min="1" max="5"')}</div><div id="plan-targets"></div><p class="muted">Se conservan los reportes guardados. Los ajustes de tu plan no cambian lo que ya hiciste.</p><div class="modal-footer"><button type="button" class="secondary" data-action="close">Cancelar</button><button class="primary">Guardar plan</button></div>`;
 const fields=()=>{
  const type=$('#session-form [name=type]').value;p.type=type;
  if(type==='gym'&&(!p.exercises||p.exercises.some(e=>e.unit==='contactos')))p.exercises=gymReference(data,date);
  if(type==='plyo'&&!p.exercises?.some(e=>e.unit==='contactos'))p.exercises=structuredClone(plyometricExercises);
  $('#plan-targets').innerHTML=type==='run'?`<div class="form-grid">${input('distanceKm','Distancia prevista mínima (km)',p.distanceKm,'type="number" min="0.1" step="0.1"')}${input('maxDistanceKm','Distancia prevista máxima (km; opcional)',p.maxDistanceKm,'type="number" min="0.1" step="0.1"')}<label>Tipo de carrera<select name="intensity">${['suave','tempo','series','técnica','tirada larga','carrera'].map(v=>`<option ${p.intensity===v?'selected':''}>${v}</option>`).join('')}</select></label></div>`:type==='gym'?p.exercises.map((e,i)=>`<fieldset class="exercise"><legend>${esc(e.name)}</legend><div class="form-grid">${input('plan-sets-'+i,'Series',e.sets,'type="number" min="1" max="100" step="1" required')}${e.unit==='segundos'?input('plan-seconds-'+i,'Duración mínima (s)',e.durationSeconds,'type="number" min="0" step="1"')+input('plan-maxseconds-'+i,'Duración máxima (s)',e.maxDurationSeconds,'type="number" min="0" step="1"'):input('plan-reps-'+i,'Repeticiones mínimas',e.reps,'type="number" min="0" step="1"')+input('plan-maxreps-'+i,'Repeticiones máximas',e.maxReps,'type="number" min="0" step="1"')+input('plan-weight-'+i,`Peso mínimo (kg ${esc(e.unit)})`,e.weight,'type="number" min="0" step="0.25"')+input('plan-maxweight-'+i,'Peso máximo (kg)',e.maxWeight,'type="number" min="0" step="0.25"')}</div>${input('plan-increment-'+i,'Incremento disponible para progresar (kg; opcional)',e.incrementKg,'type="number" min="0" step="0.25"')}${input('plan-warmup-'+i,'Calentamiento',e.warmup)}${area('plan-note-'+i,'Indicaciones',e.note)}</fieldset>`).join(''):'';
 };
 $('#session-form [name=type]').addEventListener('change',fields);fields();$('#editor').showModal();
}
function exerciseFields(exercises){return exercises.map((e,i)=>{
 if(e.unit==='contactos')return plyometricFields(e,i);const sets=e.actualSets||Array.from({length:e.sets},()=>({weight:null,reps:null,seconds:null}));return `<fieldset class="exercise"><legend><span>${String(i+1).padStart(2,'0')}</span> ${esc(e.name)}</legend>${exerciseActions(i,exercises.length,'strength',e.name)}<p>Referencia: ${e.sets} × ${e.distanceMeters!=null?`${e.distanceMeters} m`:e.unit==='segundos'?`${e.durationSeconds??'—'}${e.maxDurationSeconds?'–'+e.maxDurationSeconds:''} s`:`${e.reps??'—'}${e.maxReps?'–'+e.maxReps:''}`} ${e.weight!=null?`· ${e.weight}${e.maxWeight?'–'+e.maxWeight:''} kg ${esc(e.unit)}`:''}</p>${muscleDetails(e)}${mediaMarkup(e.name)}${e.warmup?`<p>Calentamiento previsto: ${esc(e.warmup)}</p>`:''}${e.note?`<p class="exercise-note">${esc(e.note)}</p>`:''}${e.lastPerformed?`<p class="muted">Última sesión · ${esc(e.lastPerformed)}</p>`:''}${e.progressionReason?`<p class="exercise-note">${esc(e.progressionReason)}</p>`:''}<details><summary>Calentamiento y sensaciones del ejercicio</summary>${input(`rir-${i}`,'Repeticiones en reserva al terminar (0–10; opcional)',e.actualRir,'type="number" min="0" max="10" step="1"')}<label class="check-label"><input name="techniqueIssue-${i}" type="checkbox" ${e.techniqueIssue?'checked':''}> Técnica irregular</label><label class="check-label"><input name="pain-${i}" type="checkbox" ${e.pain?'checked':''}> Molestias en este ejercicio</label>${input(`warmup-${i}`,'Calentamiento realizado',e.actualWarmup??'','placeholder="Ej.: 1×12 · 20 kg, o no realizado"')}</details><div class="set-header"><span>Serie</span><span>${e.unit==='segundos'?'Duración (s)':e.unit==='peso corporal'?'Peso corporal':weightSelector('exercise-unit-'+i,e.unit)}</span><span>${e.unit==='segundos'?'':e.distanceMeters!=null?'Distancia (m)':'Repeticiones'}</span></div>${sets.map((s,j)=>`<div class="set-row"><span>${j+1}</span>${e.unit==='segundos'?`<input aria-label="${esc(e.name)} serie ${j+1} segundos" name="seconds-${i}-${j}" type="number" min="0" step="1" value="${s.seconds??''}"><span></span>`:`${e.unit==='peso corporal'?'<span></span>':`<input aria-label="${esc(e.name)} serie ${j+1} peso" name="weight-${i}-${j}" inputmode="decimal" pattern="[0-9]+([.,][0-9]+)?" value="${esc(s.weight??'')}">`}${e.distanceMeters!=null?`<input aria-label="${esc(e.name)} serie ${j+1} distancia en metros" name="meters-${i}-${j}" type="number" min="0" step="1" value="${s.distanceMeters??''}">`:`<input aria-label="${esc(e.name)} serie ${j+1} repeticiones" name="reps-${i}-${j}" type="number" min="0" step="1" value="${s.reps??''}">`}`}</div>`).join('')}<button type="button" class="text-btn" data-action="add-set" data-index="${i}">＋ Añadir serie</button><button type="button" class="text-btn" data-action="remove-set" data-index="${i}" ${sets.length<2?'disabled':''}>Quitar última</button>${e.unit==='contactos'?'':perSetDetails(e,i)}</fieldset>`;}).join('');}
function openReport(date=today,id,forceNew=false){const existing=id?data.reports.find(r=>r.id===id):forceNew?null:reportFor(data,date),p=planFor(data,date);const r=existing?structuredClone(existing):{id:crypto.randomUUID(),date,type:p.type==='rest'?'run':p.type,title:p.type==='rest'?'Entrenamiento extra':p.title,status:'completed',sport:p.sport||(p.type==='gym'?'strength':'run'),isRace:p.intensity==='carrera'&&p.sport!=='hybrid',planned:structuredClone(p)};const key=reportDraftKey(r.date,existing?.id);
 const draft=restoreReportDraft(key,existing);
 editing={mode:'report',report:draft?.report||r,draftKey:key,customExercises:draft?.customExercises||[],saveRoutine:draft?.saveRoutine||false};
 renderReport();$('#editor').showModal();}
function renderReport(){const r=editing.report;if(r.plyometricBlock===undefined&&r.type==='gym'&&r.planned?.plyometricBlock)r.plyometricBlock=r.planned.plyometricBlock.map(freshExercise);if(['gym','plyo'].includes(r.type)&&!r.exercises)r.exercises=(r.type==='plyo'?(r.planned?.type==='plyo'&&r.planned.exercises?.length?r.planned.exercises:plyometricExercises):gymReference(data,r.date)).map(e=>({...e,actualWarmup:'',actualSets:Array.from({length:e.sets},()=>({weight:null,reps:null,seconds:null}))}));$('#form-content').innerHTML=`<div class="modal-head"><div><span class="eyebrow">TU CUADERNO</span><h2>Registrar entrenamiento</h2></div><button type="button" data-action="close" aria-label="Cerrar">×</button></div><div class="form-grid">${input('date','Fecha',r.date,'type="date" required')}<label>Disciplina<select name="type" id="report-type">${Object.keys(labels).filter(v=>v!=='rest').map(v=>`<option value="${v}" ${v===r.type?'selected':''}>${labels[v]}</option>`).join('')}</select></label></div>${input('title','Nombre',r.title,'required maxlength="120"')}<label>Resultado<select name="status">${Object.entries({...statuses,cancelled:'Cancelado'}).map(([v,l])=>`<option value="${v}" ${v===(r.disposition==='cancelled'?'cancelled':r.status)?'selected':''}>${l}</option>`).join('')}</select></label><div class="report-fields">${r.type==='run'?`<h3>Datos de la carrera</h3><p class="muted">Transcribe tu captura de Strava. Los campos son opcionales; todavía no hay lectura automática de imágenes.</p><div class="form-grid">${input('distance','Distancia (km)',r.distance,'type="number" min="0" step="0.01"')}${input('duration','Tiempo (mm:ss o hh:mm:ss)',r.duration,'placeholder="36:55" pattern="[0-9]+:[0-5][0-9](:[0-5][0-9])?"')}${input('pace','Ritmo medio (min/km)',r.pace,'placeholder="7:13" pattern="[0-9]+:[0-5][0-9]"')}${input('heartRate','FC media (ppm)',r.heartRate,'type="number" min="0" step="1"')}${input('cadence','Cadencia (pasos/min)',r.cadence,'type="number" min="0" step="1"')}${input('calories','Calorías (kcal)',r.calories,'type="number" min="0" step="1"')}${input('relativeEffort','Esfuerzo relativo de Strava',r.relativeEffort,'type="number" min="0" step="1"')}</div><label class="check-label"><input name="isRace" type="checkbox" ${r.isRace?'checked':''}> Carrera realizada (para estimaciones de marcas)</label><p class="muted">Solo running continuo: las pruebas híbridas como HYATLON no se usan para predecir marcas.</p><fieldset class="exercise"><legend>Tiempo en zonas del reloj · opcional</legend><p class="muted">Minutos medidos por Garmin u otro reloj, sin estimarlos desde la FC media. Si completas una zona, introduce las cinco (0 si corresponde).</p><div class="form-grid">${[0,1,2,3,4].map(i=>input('zone-'+i,'Zona '+(i+1)+' (min)',r.zoneMinutes?.[i],'type="number" min="0" step="any"')).join('')}</div></fieldset>${area('splits','Parciales por kilómetro',r.splits)}${photoFields(r)}${runningDetails(r)}${input('shoes','Zapatillas',r.shoes,'maxlength="100"')}`:(['gym','plyo'].includes(r.type))?`<h3>Series realizadas</h3><p class="muted">Las referencias corresponden al plan del día; si no lo hay, se usa tu último reporte anterior. Deja en blanco las series que no has hecho. Un 0 kg indica sin carga externa.</p><div class="rest-timer"><label>Descanso entre series (segundos)<input id="rest-seconds" type="number" min="5" max="600" value="60"></label><button type="button" class="secondary" data-action="rest-timer">Iniciar descanso</button> <output id="rest-countdown" aria-live="off"></output></div>${r.type==='gym'?embeddedPlyo(r):''}<div id="exercises">${exerciseFields(r.exercises)}</div>${r.type==='gym'?'<button type="button" class="secondary" data-action="catalog-add" data-group="strength">＋ Añadir ejercicio</button>':'<button type="button" class="secondary" data-action="catalog-add" data-group="standalone">＋ Añadir ejercicio de pliometría</button>'}${r.type==='plyo'?`<p id="plyo-summary" role="status">${esc(plyoSummary(r.exercises))}</p><p>${esc(plyometricProgression(r))}</p>`:''}`:`<div class="form-grid">${input('distance','Distancia (km)',r.distance,'type="number" min="0" step="any"')}${input('duration','Tiempo (mm:ss o hh:mm:ss)',r.duration)}${input('pace',r.type==='swim'?'Ritmo medio (min/100 m)':'Ritmo medio (min/km)',r.pace)}${input('heartRate','FC media (ppm)',r.heartRate,'type="number" min="0"')}${input('cadence','Cadencia',r.cadence,'type="number" min="0"')}${input('elevation','Desnivel (m)',r.elevation,'type="number" min="0"')}${input('power','Potencia (W)',r.power,'type="number" min="0"')}</div>${enduranceFields(r)}${r.type==='brick'?brickFields(r):''}`}</div>${r.type==='run'?embeddedPlyo(r):''}<div id="exercise-picker" hidden></div>
 ${r.type==='gym'?`<label class="check-label"><input name="saveRoutine" type="checkbox" ${editing.saveRoutine?'checked':''}> Actualizar también mi rutina habitual de este día</label><p class="muted">Guarda el orden y las referencias previstas. Se aplican las restricciones de recuperación.</p>${input('gym-duration','Tiempo total (mm:ss)',r.duration,'placeholder="45:00"')}`:''}
 <h3>Escucha al cuerpo</h3><p class="muted">Para ajustar las siguientes semanas, indica sensación general y esfuerzo. Los comentarios se conservan en tu historial, pero no se interpretan automáticamente.</p><div class="form-grid"><label>Sensación general<select name="feeling"><option value="">Sin indicar</option>${['Muy bien','Bien','Normal','Cansado','Molestias'].map(v=>`<option ${r.feeling===v?'selected':''}>${v}</option>`).join('')}</select></label>${input('rpe','Esfuerzo percibido (0–10)',r.rpe,'type="number" min="0" max="10" step="1"')}</div>${area('reason','Si cambió la sesión, ¿por qué?',r.reason)}${area('notes','Sensaciones, molestias y otros detalles',r.notes)}<div class="modal-footer">${data.reports.some(x=>x.id===r.id)?'<button type="button" class="danger text-btn" data-action="delete">Eliminar reporte</button>':''}<button type="button" class="secondary" data-action="close">Cancelar</button><button class="primary">Guardar reporte</button></div>`;$('#report-type').addEventListener('change',e=>{const type=e.target.value;readReport();
 const report=editing.report;
 if(report.title===report.planned?.title||report.title===labels[report.type])report.title=labels[type];
 if(type==='plyo'||report.type==='plyo')delete report.exercises;
 editing.report.type=type;editing.report.sport=type==='gym'?'strength':type;editing.report.isRace=false;renderReport();});}
function readReport(){const r=editing.report,f=new FormData($('#session-form'));for(const key of ['date','title','status','feeling','reason','notes'])r[key]=f.get(key)||'';
 if(r.status==='cancelled'){r.status='skipped';r.disposition='cancelled';}
 else delete r.disposition;const num=key=>decimalValue(f.get(key));r.rpe=num('rpe');
 if(['gym','run'].includes(r.type)&&r.plyometricBlock)r.plyometricBlock.forEach((exercise,i)=>readPlyometric(exercise,'p'+i,f));
 if(r.type==='gym'){editing.saveRoutine=f.has('saveRoutine');r.duration=f.get('gym-duration')||'';}
 if(r.type==='run'){r.isRace=f.has('isRace');const zones=[0,1,2,3,4].map(i=>num('zone-'+i));r.zoneMinutes=zones.every(n=>n==null)?null:zones;for(const k of ['distance','heartRate','cadence','calories','relativeEffort'])r[k]=num(k);for(const k of ['duration','pace','splits'])r[k]=f.get(k)||'';
 for(const key of ['maxCadence','strideLength','elevation','maxHeartRate'])r[key]=num(key);
 r.shoes=f.get('shoes')||'';
 r.officialSeconds=seconds(f.get('officialTime'));
 r.stravaSeconds=seconds(f.get('stravaTime'));
 const bikeDistance=num('bikeDistance'),bikeTime=f.get('bikeDuration');
 const segments=(r.segments||[]).filter(segment=>segment.type!=='bike');
 if(bikeDistance!=null||bikeTime)segments.push({...r.segments?.find(segment=>segment.type==='bike'),type:'bike',distance:bikeDistance,durationSeconds:seconds(bikeTime)});
 if(bikeDistance!=null||bikeTime)r.sport='brick';
 else if(r.sport==='brick')r.sport='run';
 r.segments=segments;}else if(['gym','plyo'].includes(r.type)){r.exercises.forEach((e,i)=>{
 if(r.type==='plyo'){readPlyometric(e,i,f);return;}
 e.actualWarmup=f.get(`warmup-${i}`)||'';
 e.actualRir=num(`rir-${i}`);
 e.techniqueIssue=f.has('techniqueIssue-'+i);
 e.pain=f.has('pain-'+i);
 const nextUnit=f.get('exercise-unit-'+i)||e.unit;
 const unitChanged=nextUnit!==e.unit;
 e.unit=nextUnit;
 if(f.has('bar-weight-'+i))e.barWeight=num('bar-weight-'+i);
 e.actualSets=e.actualSets.map((s,j)=>({weight:num(`weight-${i}-${j}`),reps:num(`reps-${i}-${j}`),seconds:num(`seconds-${i}-${j}`),distanceMeters:num(`meters-${i}-${j}`),contacts:num(`contacts-${i}-${j}`),...(r.type==='gym'?{
  kind:f.get(`set-kind-${i}-${j}`)||'effective',weightUnit:unitChanged?e.unit:f.get(`set-unit-${i}-${j}`)||s.weightUnit||e.unit||'',plannedWeight:num(`set-planned-weight-${i}-${j}`),plannedReps:num(`set-planned-reps-${i}-${j}`),rir:num(`set-rir-${i}-${j}`),restSeconds:num(`set-rest-${i}-${j}`),technique:f.get(`set-technique-${i}-${j}`)||'',pain:f.get(`set-pain-${i}-${j}`)||'',feeling:f.get(`set-feeling-${i}-${j}`)||'',
 }: {})}));});}else{for(const k of ['distance','heartRate','cadence','elevation','power'])r[k]=num(k);for(const k of ['duration','pace'])r[k]=f.get(k)||'';if(['swim','bike'].includes(r.type)){
 for(const [key] of enduranceNumbers[r.type])r[key]=num(key);
 for(const [key] of enduranceText[r.type])r[key]=f.get(key)||'';
 r.environment=f.get('environment')||'';
 if(r.type==='bike')r.isCommute=f.has('isCommute');
}
if(r.type==='brick'){
 r.segments=Array.from({length:3},(_,i)=>({type:f.get('segment-type-'+i),distance:num('segment-km-'+i),durationSeconds:num('segment-seconds-'+i),heartRate:num('segment-hr-'+i),transitionSeconds:num('transition-'+i)})).filter(s=>s.type);
 r.brickFeeling=f.get('brickFeeling')||'';
 r.fuel=f.get('fuel')||'';
}}return r;}
$('#session-form').addEventListener('submit',e=>{e.preventDefault();const next=structuredClone(data);if(editing.mode==='check-in'){saveCheckIn(e);return;}if(editing.mode==='adaptive'||editing.mode==='week-review'){adjustmentSubmit(e);return;}if(editing.mode==='training-import'){applyTrainingImport();return;}if(editing.mode==='paste-import'){try{previewImport(JSON.parse(new FormData(e.target).get('training-json')));}catch(error){toast(error.message);}return;}if(editing.photoBusy)return;if(editing.mode==='plan'){const f=new FormData(e.target);const p={...editing.plan,type:f.get('type'),title:f.get('title').trim(),details:f.get('details').trim(),source:'manual'};const n=key=>f.get(key)==null||f.get(key)===''?null:Number(f.get(key));if(!p.title)return;p.durationMinutes=n('durationMinutes');p.priority=n('priority');if(p.type==='run'){p.distanceKm=n('distanceKm');p.maxDistanceKm=n('maxDistanceKm');p.intensity=f.get('intensity');}if(p.type==='plyo')p.exercises=editing.plan.exercises;
 if(p.type==='gym')p.exercises=editing.plan.exercises.map((e,i)=>({...e,sets:n('plan-sets-'+i),reps:n('plan-reps-'+i),maxReps:n('plan-maxreps-'+i),weight:n('plan-weight-'+i),maxWeight:n('plan-maxweight-'+i),durationSeconds:n('plan-seconds-'+i),maxDurationSeconds:n('plan-maxseconds-'+i),incrementKg:n('plan-increment-'+i),warmup:f.get('plan-warmup-'+i),note:f.get('plan-note-'+i)}));next.plans[editing.date]=p;}else{const r=readReport();if(!r.title.trim()){toast('Escribe un nombre para la sesión.');return;}const conflict=next.reports.find(x=>x.date===r.date&&x.id!==r.id);if(conflict){toast('Ya hay un reporte para ese día. Edítalo o elige otra fecha.');return;}next.reports=next.reports.filter(x=>x.id!==r.id);next.reports.push(r);
 if(editing.customExercises?.length){
  next.profile.customExercises??=[];
  for(const item of editing.customExercises)if(!next.profile.customExercises.some(existing=>existing.category===item.category&&exerciseKey(existing.name)===exerciseKey(item.name)))next.profile.customExercises.push(item);
 }
 if(r.type==='gym'&&editing.saveRoutine){
  next.profile.strengthRoutines??={};
  const day=new Date(r.date+'T12:00Z').getUTCDay();
  next.profile.strengthRoutines[day]=r.exercises.map(routineExercise);
 }
}
 let automaticChanges=0;
 try{
  validateData(next);
  if(editing.mode==='report'&&next.profile?.automaticPlanning&&weekDates(today).includes(editing.report.date)&&editing.report.date<=today){
   const proposal=reviewRemainingWeek(next,today,today,{includeNext:true});
   const changes=Object.fromEntries(Object.entries(proposal.changes).filter(([date,plan])=>
    plan.adaptiveSchedule&&(!next.plans[date]||next.plans[date].source==='rules'||next.plans[date].source==='adaptive'&&next.plans[date].adaptiveSchedule)));
   automaticChanges=Object.keys(changes).length;
   if(automaticChanges)Object.assign(next,acceptAdjustment(next,{...proposal,changes},'Registro · '+crypto.randomUUID()));
  }
 }catch(err){toast(err.message);return;}if(save(next)){
 if(editing.mode==='report')clearReportDraft();
 const changed=editing.mode==='plan'?editing.date:editing.report.date;
 $('#editor').close();render();toast(automaticChanges?'Registro guardado. Plan actualizado en '+automaticChanges+' días.':'Guardado en este navegador.');
 const proposal=reviewRemainingWeek(data,today,changed);
 if(!automaticChanges&&Object.keys(proposal.changes).length)openWeekReview(proposal);
}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action;if(a==='muscle-select'){selectedMuscle=b.dataset.muscle;renderEvolution();document.getElementById('muscle-selection').focus();return;}if(a.startsWith('catalog-')||a.startsWith('exercise-')||a.startsWith('plyo-')){editSessionExercise(b);return;}if(a==='paste-import')openPasteImport();if(a==='remove-split-photo'){readReport();editing.report.splitPhotos.splice(Number(b.dataset.index),1);renderReport();}if(a==='rest-timer')startRestTimer(b);if(a==='review-week')openWeekReview(reviewRemainingWeek(data,today,week));if(a==='interpret-training')interpretMessage();if(a==='calendar-week'||a==='calendar-month'){calendarMode=a.slice(9);render();}if(a==='month-week'){week=b.dataset.date;calendarMode='week';render();}if(a==='check-in')openCheckIn();if(a==='adjust')openAdjustment(b.dataset.date);if(a==='plan-archive')showPlanArchive();if(a==='approve-stored-week'){const start=weekDates(week)[0],draft=data.drafts?.[start];if(draft){const next=structuredClone(data);for(const [date,p] of Object.entries(draft.plans))if(!next.plans[date]||next.plans[date].source==='draft')next.plans[date]={...(next.plans[date]?.type===p.type?next.plans[date]:{}),...p,source:'agreed'};delete next.drafts[start];try{validateData(next);if(save(upgradeData(next))){render();toast('Propuesta aprobada.');}}catch(e){toast(e.message);}}}if(a==='refresh-week'){const start=weekDates(week)[0],proposal=suggestWeek(data,start);if(Object.keys(proposal.plans).length===7){const next=structuredClone(data);next.drafts={...(next.drafts||{}),[start]:proposal};if(save(next))render();}else toast(proposal.reason);}if(a==='close'){saveReportDraft();$('#editor').close();}if(a==='approve-week'){const next=structuredClone(data);weekDates(week).forEach(d=>{if(next.plans[d]?.source==='draft')next.plans[d].source='agreed';});if(next.drafts)delete next.drafts[weekDates(week)[0]];if(save(next)){render();toast('Semana aprobada. Completa el detalle del viernes antes de automatizar la siguiente.');}}if(a==='workout')openWorkout(b.dataset.date);if(a==='generate'){const result=prepareNextWeek(data,week);if(result.generated&&save(result.data)){render();toast('La próxima semana está preparada para revisar.');}else toast(result.reason);}if(a==='plan')openPlan(b.dataset.date);if(a==='report')openReport(b.dataset.date||today,b.dataset.id);if(a==='new')openReport(today,undefined,true);if(['prev','next','current'].includes(a)){week=a==='current'?today:isMonthView()?shiftMonth(week,a==='prev'?-1:1):addDays(week,a==='prev'?-7:7);render();}if(a==='add-set'||a==='remove-set'){readReport();const ex=editing.report.exercises[Number(b.dataset.index)];if(a==='add-set')ex.actualSets.push({weight:null,reps:null,seconds:null});else if(ex.actualSets.length>1)ex.actualSets.pop();$('#exercises').innerHTML=exerciseFields(editing.report.exercises);}if(a==='delete'&&confirm('¿Eliminar este reporte? El plan se conservará.')){const next=structuredClone(data);next.reports=next.reports.filter(r=>r.id!==editing.report.id);if(save(next)){$('#editor').close();render();toast('Reporte eliminado.');const proposal=reviewRemainingWeek(data,today);if(Object.keys(proposal.changes).length)openWeekReview(proposal);}}if(a==='summary'){const dates=weekDates(week);const text=['Resumen semanal · '+dates[0]+' a '+dates[6],...dates.map(date=>{const p=planFor(data,date),r=reportFor(data,date);return `${date} · Plan: ${p.title} (${labels[p.type]}). ${r?`${reportStatusLabel(r)} · ${labels[r.type]} · ${r.title}. ${r.type!=='gym'?`${r.distance??'—'} km, ${r.duration||'—'}, ${r.pace||'—'}/km, FC ${r.heartRate??'—'}. `:(r.exercises||[]).map(e=>`${e.name}: ${e.actualSets.map(s=>e.unit==='segundos'?`${s.seconds??'—'} s`:`${s.weight??'—'} kg ${e.unit} × ${s.reps??'—'}`).join(' / ')}; calentamiento: ${e.actualWarmup||'sin registrar'}`).join('; ')+'. '}${r.feeling||'Sin sensaciones'}, esfuerzo ${r.rpe??'—'}/10. ${r.reason||''} ${r.notes||''}`:'Sin reporte.'}`;})].join('\n\n');try{await navigator.clipboard.writeText(text);toast('Resumen copiado. Ya puedes compartirlo para planificar.');}catch{download(text,'ritmo-resumen-'+dates[0]+'.txt','text/plain');}}});
function download(text,name,type){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('#export').onclick=()=>download(JSON.stringify(data,null,2),'ritmo-copia-'+today+'.json','application/json');
$('#import').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>5_000_000)throw Error('La copia supera el límite de 5 MB.');const next=validateData(upgradeData(validateData(JSON.parse(await file.text()))));if(confirm('Restaurar esta copia sustituirá todos los datos de este navegador. ¿Continuar?')&&save(next)){render();toast('Copia restaurada.');}}catch(err){toast('No se ha restaurado: '+err.message);}finally{e.target.value='';}};


account=setupAccount({
 getData:()=>data,
 applyData:next=>{next=continuePlanning(upgradeData(validateData(next)),today).data;localStorage.setItem(KEY,JSON.stringify(next));data=next;render();account?.changed();},
 canApply:()=>!$('#editor').open&&!$('#account-dialog').open&&!loadError,
 refreshPlan:({syncMessage})=>{
  const selectedWeek=location.hash==='#semana'&&calendarMode==='week'?week:today;
  openWeekReview(reviewRemainingWeek(data,today,selectedWeek,{includeNext:true}),syncMessage);
 },
 notify:toast,
});

function openWorkout(date){
 const p=planFor(data,date);editing={mode:'workout',date};
 const exercises=p.type==='gym'?gymReference(data,date):p.type==='plyo'?(p.exercises||plyometricExercises):[];
 $('#form-content').innerHTML=`<div class="modal-head"><div><span class="eyebrow">${esc(fmt(date,{weekday:'long',day:'numeric',month:'long'}))}</span><h2>${esc(p.title)}</h2></div><button type="button" data-action="close" aria-label="Cerrar">×</button></div>${p.durationMinutes?`<p>Duración prevista · ${p.durationMinutes} min</p>`:''}${p.distanceKm?`<h3>${p.distanceKm}${p.maxDistanceKm?'–'+p.maxDistanceKm:''} km · ${esc(p.intensity||'')}</h3>`:''}<p class="workout-details">${esc(p.details)}</p>${p.rationale?`<div class="notice">${esc(p.rationale)}</div>`:''}${p.plyometricBlock?.length?`<section class="notice"><h3>Pliometría · antes de la fuerza</h3>${p.plyometricBlock.map(e=>`<p><b>${esc(e.name)}</b> · ${e.sets} × ${e.reps} · ${e.restSeconds||45} s de descanso · ${e.sets*landingContacts(e,{reps:e.reps})} contactos. ${esc(e.note||'')}</p>`).join('')}</section>`:''}${exercises.map((e,i)=>`<section class="workout-exercise"><span class="eyebrow">EJERCICIO ${i+1}</span><h3>${esc(e.name)}</h3><strong>${e.sets} × ${e.distanceMeters!=null?`${e.distanceMeters} m`:e.unit==='segundos'?`${e.durationSeconds??'—'}${e.maxDurationSeconds?'–'+e.maxDurationSeconds:''} s`:`${e.reps??'—'}${e.maxReps?'–'+e.maxReps:''} rep.`}${e.weight!=null?` · ${e.weight}${e.maxWeight?'–'+e.maxWeight:''} kg ${esc(e.unit)}`:''}</strong>${muscleDetails(e)}${mediaMarkup(e.name)}${e.warmup?`<p>Calentamiento: ${esc(e.warmup)}</p>`:''}<p>${esc(e.note)}</p>${e.progressionReason?`<p class="notice">${esc(e.progressionReason)}</p>`:''}</section>`).join('')}<div class="modal-footer"><button type="button" class="secondary" data-action="plan" data-date="${date}">Editar plan</button><button type="button" class="primary" data-action="report" data-date="${date}">Registrar sesión</button></div>`;
 $('#editor').showModal();
}
function renderProfile(){
 document.querySelectorAll('[data-view]').forEach(a=>{a.classList.toggle('active',a.dataset.view==='perfil');if(a.dataset.view==='perfil')a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 const p=data.profile;$('#today-label').textContent=fmt(today);
 const upcoming=[],past=[];
 for(const event of p.events){
  const finished=(event.date&&(event.endDate||event.date)<today&&!['postponed','date_pending'].includes(event.status))||['completed','cancelled'].includes(event.status);
  (finished?past:upcoming).push(event);
 }
 const chronological=(a,b)=>(a.competitionDay||a.date||'9999-12-31').localeCompare(b.competitionDay||b.date||'9999-12-31');
 upcoming.sort(chronological);
 const primary=upcoming.filter(event=>event.priority==='A'&&hasConfirmedDate(event));
 $('#app').innerHTML=`<section class="primary-goals" aria-labelledby="primary-goals-title">
 <h1 id="primary-goals-title">${primary.length===1?'Objetivo principal':'Objetivos principales'}</h1>
 ${primary.length?primary.map(event=>`<article class="primary-goal">
 <h2>${esc(event.name)}</h2><p>${esc(competitionDateLabel(event))} · ${event.confirmed?'Confirmado':'Provisional'}${event.distanceKm!=null?' · '+esc(event.distanceKm.toLocaleString('es-ES'))+' km':''}</p>
 ${event.target?`<p>${esc(event.target)}</p>`:''}</article>`).join(''):'<p class="muted">Marca una competición con prioridad A para destacarla aquí.</p>'}
 </section>
 <form id="profile-form" class="profile-form"><h2>Próximas competiciones</h2>
 <div id="profile-events">${upcoming.map(eventFields).join('')}</div>
 <button type="button" class="secondary" id="add-event">＋ Añadir competición</button>
 ${past.length?`<details class="exercise"><summary>Competiciones pasadas y canceladas</summary><ul>${[...past].sort((a,b)=>chronological(b,a)).map(e=>`<li>${esc(competitionDateLabel(e))} · ${esc(e.name)}</li>`).join('')}</ul></details>`:''}
 <details class="exercise"><summary>Preferencias de planificación</summary>
 <label class="check-label"><input type="checkbox" name="automaticPlanning" ${p.automaticPlanning?'checked':''}> Preparar automáticamente la siguiente semana al completar los reportes</label>
 ${profileDetails(p)}${goalsFields(p.goals)}${availabilityFields(p.availability)}${temporaryFields(p)}</details>
 <div class="modal-footer"><button class="primary">Guardar objetivo y preferencias</button></div></form>`;
 $('#add-event').onclick=()=>{const i=$('#profile-events').children.length;$('#profile-events').insertAdjacentHTML('beforeend',eventFields({date:'',name:'',distanceKm:null,confirmed:false},i));};
 $('#profile-form').onsubmit=event=>{event.preventDefault();const f=new FormData(event.target),next=structuredClone(data);const events=[...past];for(let i=0;i<$('#profile-events').children.length;i++){if(f.has('remove-'+i))continue;events.push(readEvent(f,i,upcoming[i]));}next.profile={...next.profile,automaticPlanning:f.has('automaticPlanning'),availability:readAvailability(f),temporaryAvailability:readTemporary(f),bikeAvailableFrom:f.get('bike-available')||null,goals:readGoals(f),events};try{validateData(next);reconcileCompetitionPlans(next,p.events,today);validateData(next);if(save(next)){render();toast('Objetivo actualizado.');const proposal=reviewRemainingWeek(data,today);if(Object.keys(proposal.changes).length)openWeekReview(proposal);}}catch(e){toast(e.message);}};
}
function competitionDateLabel(event){
 if(!event.date||['postponed','date_pending'].includes(event.status))return 'Pendiente de nueva fecha';
 const options={day:'numeric',month:'long',year:'numeric'};
 if(event.competitionDay||!event.endDate)return fmt(event.competitionDay||event.date,options);
 return fmt(event.date,{day:'numeric',month:'long'})+' – '+fmt(event.endDate,options);
}
function selectField(name,label,options,selected){
 return `<label>${label}<select name="${name}">${Object.entries(options).map(([v,text])=>`<option value="${esc(v)}" ${selected===v?'selected':''}>${esc(text)}</option>`).join('')}</select></label>`;
}
function eventFields(e,i){
 return `<fieldset class="exercise${e.priority==='A'?' priority-event':''}"><legend>${esc(e.name||'Nueva competición')}</legend>${['postponed','date_pending'].includes(e.status)?'<p class="muted">Pendiente de nueva fecha</p>':''}<div class="form-grid">
 ${input('event-date-'+i,'Fecha',e.date,'type="date"')}
 ${input('event-name-'+i,'Nombre',e.name,'required')}
 ${input('event-distance-'+i,'Distancia conocida (km)',e.distanceKm,'type="number" min="0" step="any"')}
 ${selectField('event-sport-'+i,'Disciplina',{run:'Running',hybrid:'Híbrida',triathlon:'Triatlón'},e.sport||'run')}
 ${selectField('event-priority-'+i,'Prioridad',{'':'Pendiente',A:'A · Principal',B:'B · Secundaria',C:'C · Entrenamiento'},e.priority||'')}
 ${selectField('event-status-'+i,'Estado',{provisional:'Provisional',confirmed:'Confirmado',postponed:'Aplazado',date_pending:'Pendiente de fecha',completed:'Completado',cancelled:'Cancelado'},e.status||(e.confirmed?'confirmed':'provisional'))}
 ${selectField('event-modality-'+i,'Modalidad de triatlón',{'':'Sin indicar',supersprint:'Supersprint',sprint:'Sprint',olympic:'Olímpico'},e.modality||'')}
 ${input('event-target-'+i,'Objetivo de rendimiento',e.target,'maxlength="140"')}
 </div>
 ${e.endDate?`<p>Fin de semana · ${esc(fmt(e.date))} – ${esc(fmt(e.endDate))}</p>${input('event-day-'+i,'Día exacto de salida (si está confirmado)',e.competitionDay,'type="date" min="'+e.date+'" max="'+e.endDate+'"')}`:''}
 ${e.evaluationDate?`<p>Evaluación · ${esc(fmt(e.evaluationDate))}. Inscripciones · ${esc(fmt(e.registrationDate))}.</p>`:''}
 ${e.homologated?'<p>5 km homologados por la RFEA</p>':''}
 <label class="check-label"><input type="checkbox" name="remove-${i}"> Quitar del calendario</label></fieldset>`;
}
function readEvent(form,index,previous={}){
 const get=name=>form.get('event-'+name+'-'+index);
 const status=get('status'),sport=get('sport'),modality=sport==='triathlon'?get('modality'):'';
 const distances=triathlonDistances[modality];
 const distanceKm=distances?Math.round((distances.swim/1000+distances.bike+distances.run)*1000)/1000:(get('distance')===''?null:Number(get('distance')));
 const date=['postponed','date_pending'].includes(status)?null:get('date')||null;
 return {...previous,date,previousDate:date?previous.previousDate:previous.date||previous.previousDate,endDate:date?previous.endDate||null:null,name:get('name').trim(),sport,modality,status,distanceKm,priority:get('priority'),target:get('target').trim(),confirmed:status==='confirmed',competitionDay:date&&previous.endDate?get('day')||null:null};
}
function mediaMarkup(name){
 const media=exerciseMedia(name);if(!media)return '<p class="muted">Todavía no hay fotos para este ejercicio.</p>';
 return `<details class="exercise-media"><summary>Ver fotos del ejercicio</summary><div class="exercise-photos">${media.images.map((src,i)=>`<figure><img src="${src}" loading="lazy" width="400" height="400" alt="${esc(name)} · posición ${i+1}"><figcaption>Posición ${i+1}</figcaption></figure>`).join('')}</div><p>${esc(media.caption)}</p><small>Fotos: <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noopener noreferrer">free-exercise-db</a> · Unlicense</small></details>`;
}

function availabilityFields(availability){
 return `<details class="exercise"><summary>Disponibilidad semanal</summary>
 <p class="muted">Marca los días de descanso preferente y las restricciones que afectan al plan.</p>
 ${['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'].map((day,index)=>{
  const slot=availability?.[index]||{};
  return `<fieldset class="exercise"><legend>${day}</legend><div class="form-grid">
  ${input('work-'+index,'Horario laboral',slot.work,'maxlength="70" placeholder="8:00–15:00"')}
  ${input('duration-'+index,'Máximo de entrenamiento (min)',slot.minutes,'type="number" min="0" max="600" placeholder="Sin indicar"')}
  ${input('commitment-'+index,'Compromisos',slot.commitment,'maxlength="120"')}
  </div>${[['rest','Descanso preferente',slot.rest??[1,3].includes(index)],['gym','Sin acceso a gimnasio',slot.gym===false],['pool','Sin acceso a piscina',slot.pool===false],['outside','Sin acceso al aire libre',slot.outside===false],['double','Admite dos disciplinas',slot.double===true]].map(([key,title,checked])=>`<label class="check-label"><input type="checkbox" name="${key}-${index}" ${checked?'checked':''}> ${title}</label>`).join('')}${selectField('strength-'+index,'Planificar fuerza',{'':'Habitual',yes:'Sí',no:'No'},slot.strength==null?'':slot.strength?'yes':'no')}</fieldset>`;
 }).join('')}</details>`;
}
function temporaryFields(profile){
 const period=profile.temporaryAvailability||{};
 const days=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
 return `<details class="exercise"><summary>Disponibilidad temporal y bicicleta</summary><div class="form-grid">
 ${input("period-from","Desde",period.from,'type="date"')}
 ${input("period-through","Hasta, inclusive",period.through,'type="date"')}
 ${input("bike-available","Fecha confirmada de disponibilidad de bicicleta",profile.bikeAvailableFrom,'type="date"')}
 </div>${days.map((day,i)=>{
 const slot=period.days?.[i]||{};
 return `<fieldset class="exercise"><legend>${day}</legend><div class="form-grid">
 ${selectField("period-rest-"+i,"Disponibilidad",{"":"Habitual",available:"Disponible",rest:"Descanso"},slot.rest==null?"":slot.rest?"rest":"available")}
 ${input("period-start-"+i,"Desde las",slot.start,'type="time"')}${input("period-end-"+i,"Hasta las",slot.end,'type="time"')}
 </div></fieldset>`;
 }).join("")}</details>`;
}
function readTemporary(form){
 const from=form.get("period-from"),through=form.get("period-through");
 if(!from&&!through)return null;
 const days={};
 for(let i=0;i<7;i++){
  const status=form.get("period-rest-"+i),start=form.get("period-start-"+i),end=form.get("period-end-"+i);
  if(!status&&!start&&!end)continue;
  days[i]={...(status?{rest:status==="rest"}:{}),...(start?{start}:{}),...(end?{end}:{})};
 }
 return {from,through,days};
}
function readAvailability(form){
 return Object.fromEntries(Array.from({length:7},(_,i)=>[i,{
  work:form.get('work-'+i),commitment:form.get('commitment-'+i),
  minutes:form.get('duration-'+i)===''?null:Number(form.get('duration-'+i)),
  ...(form.get('strength-'+i)?{strength:form.get('strength-'+i)==='yes'}:{}),
  rest:form.has('rest-'+i),gym:!form.has('gym-'+i),pool:!form.has('pool-'+i),outside:!form.has('outside-'+i),double:form.has('double-'+i),
 }]));
}
let restTimer;
function startRestTimer(button){
 const duration=$('#rest-seconds');
 const output=$('#rest-countdown');
 if(!duration.checkValidity()||duration.value==='')return;
 clearInterval(restTimer);
 const deadline=Date.now()+Number(duration.value)*1000;
 const tick=()=>{
  const seconds=Math.max(0,Math.ceil((deadline-Date.now())/1000));
  output.textContent=seconds?formatTime(seconds):'Descanso terminado';
  if(!seconds||!output.isConnected){clearInterval(restTimer);button.textContent='Iniciar descanso';}
 };
 button.textContent='Reiniciar descanso';
 tick();
 restTimer=setInterval(tick,250);
}
function rollDate(){
 const next=localDate();if(next===today||$('#editor').open||$('#account-dialog').open)return;
 if(weekDates(week)[0]===weekDates(today)[0])week=next;
 today=next;render();
}
window.addEventListener('focus',rollDate);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')rollDate();});
setInterval(rollDate,60000);

function storedProposalPanel(start){
 const draft=data.drafts?.[start];if(!draft)return '';
 return `<section class="insight"><span class="eyebrow">PROPUESTA GUARDADA</span><h2>Revisa antes de aprobar</h2><p>${esc(draft.reason||'Propuesta de tu versión anterior de Ritmo.')}</p>${Object.entries(draft.plans||{}).map(([date,p])=>`<p><strong>${esc(date)} · ${esc(p.title)}</strong><br>${esc(p.details)}</p>`).join('')}<button class="primary" data-action="approve-stored-week">Aprobar propuesta guardada</button><button class="secondary" data-action="refresh-week">Regenerar propuesta</button></section>`;
}

function renderEvolution(){
 document.querySelectorAll('[data-view]').forEach(a=>{a.classList.toggle('active',a.dataset.view==='evolucion');if(a.dataset.view==='evolucion')a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 $('#today-label').textContent=fmt(today);$('#app').innerHTML=evolutionHTML(data,today,esc,evolutionFilters)+musclePanel()+plyoPanel()+seasonTools();
 $('#muscle-period').onchange=e=>{musclePeriod=Number(e.target.value);renderEvolution();$('#muscle-period').focus();};
 $('#tri-calculator').onsubmit=showTriEstimates;
 $('#evolution-range').onchange=e=>{evolutionFilters.days=e.target.value;renderEvolution();};
 if($('#evolution-exercise'))$('#evolution-exercise').onchange=e=>{evolutionFilters.exercise=e.target.value;renderEvolution();};
}
function showPlanArchive(){
 editing={mode:'archive'};const archive=data.planArchive||{};
 $('#form-content').innerHTML=`<div class="modal-head"><h2>Historial de actualizaciones</h2><button type="button" data-action="close" aria-label="Cerrar">×</button></div><p class="muted">Versiones anteriores de las sesiones ajustadas.</p>${Object.entries(archive).map(([revision,plans])=>`<section><h3>${esc(revision)}</h3>${Object.entries(plans).map(([date,p])=>`<div class="workout-exercise"><strong>${esc(date)} · ${esc(p.title||'Propuesta anterior')}</strong><p>${esc(p.details||p.reason||'')}</p></div>`).join('')||'<p>No había sesiones anteriores que sustituir.</p>'}</section>`).join('')}<button type="button" class="primary" data-action="close">Cerrar</button>`;$('#editor').showModal();
}

function openAdjustment(date){
 editing={mode:'adaptive',date,proposal:null};
 $('#form-content').innerHTML=`<div class="modal-head"><h2>Ajustar entrenamiento</h2><button type="button" data-action="close" aria-label="Cerrar">×</button></div>
 <details><summary>Cuéntame qué ha cambiado</summary>
 ${input('message','Mensaje al entrenador','','maxlength="240" placeholder="Ayer no pude entrenar"')}
 <button type="button" class="secondary" data-action="interpret-training">Interpretar mensaje</button>
 <p id="interpretation" aria-live="polite"></p></details>
 <label>Fecha<input type="date" name="date" required value="${esc(date)}" max="${today}"></label>
 <label>Qué ha cambiado<select name="issue">${Object.entries(constraints).map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</select></label>
 ${input('minutes','Minutos disponibles',30,'type="number" min="1" max="120" step="1"')}
 <div id="adjustment-preview" aria-live="polite"></div>
 <div class="modal-footer"><button type="button" class="secondary" data-action="close">Cerrar</button><button name="accept" class="primary" disabled>Aplicar propuesta</button></div>`;
 const form=$('#session-form');
 form.onchange=refreshAdjustment;
 refreshAdjustment();
 if(!$('#editor').open)$('#editor').showModal();
}
function refreshAdjustment(){
 if(editing?.mode!=='adaptive')return;
 const form=$('#session-form');
 const fields=new FormData(form);
 const preview=$('#adjustment-preview');
 const accept=form.elements.namedItem('accept');
 if(!form.checkValidity()){preview.replaceChildren();accept.disabled=true;return;}
 const proposal=proposeAdjustment(data,fields.get('date'),fields.get('issue'),Number(fields.get('minutes')),today);
 editing.proposal=proposal;
 preview.innerHTML=`<p>${esc(proposal.reason)}</p><p class="muted">Confianza ${esc(proposal.confidence.toLowerCase())} · ${esc(proposal.evidence.join(' · '))}</p>
 ${proposal.skip?`<p>${esc(fmt(proposal.skip))} · Registrar como omitido</p>`:''}
 ${Object.entries(proposal.changes).map(([date,p])=>`<p><strong>${esc(fmt(date))} · ${esc(p.title)}</strong><br>${esc(p.details)}</p>`).join('')}`;
 accept.disabled=!proposal.skip&&!Object.keys(proposal.changes).length;
}
function adjustmentSubmit(event){
 if(event.submitter?.name!=='accept')return;
 const proposal=editing.proposal;
 if(!proposal||(!proposal.skip&&!Object.keys(proposal.changes).length))return;
 if(editing.mode==='week-review'){
  const selection=new FormData(event.target);
  proposal.changes=Object.fromEntries(Object.entries(proposal.changes).filter(([date])=>selection.has('change-'+date)));
  if(!Object.keys(proposal.changes).length){$('#editor').close();return;}
 }
 try {
  const next=acceptAdjustment(data,proposal,new Date().toISOString()+' · '+crypto.randomUUID().slice(0,8));
  if(save(next)){$('#editor').close();render();toast('Plan actualizado.');}
 }catch(error){toast(error.message);}
}

function profileDetails(profile){
 const athlete=profile.athlete;
 const rows=[
  athlete?[athlete.name,athlete.birthDate,athlete.age&&!athlete.birthDate&&athlete.age+' años (referencia)',athlete.heightCm&&athlete.heightCm+' cm',athlete.referenceWeightKg&&'Peso de referencia '+athlete.referenceWeightKg+' kg, pendiente de actualizar',athlete.watch].filter(Boolean).join(' · '):'',
  ...(profile.equipment||[]).map(item=>item.name+(item.date?' · '+item.date:'')),
  ...(profile.benchmarks||[]).map(mark=>mark.label+' · '+mark.time),
 ].filter(Boolean);
 return rows.length?`<h2>Perfil deportivo</h2><ul>${rows.map(row=>`<li>${esc(row)}</li>`).join('')}</ul>`:'';
}

function previewImport(bundle){
  const result=previewTrainingImport(data,bundle);
  editing={mode:'training-import',bundle};
  $('#form-content').innerHTML=`<div class="modal-head"><h2>Incorporar historial</h2><button type="button" data-action="close" aria-label="Cerrar">×</button></div>
  <h3>Se añadirán ${result.added.length} entradas</h3><ul>${result.added.map(row=>`<li>${esc(row)}</li>`).join('')}</ul>
  ${result.profileAdded.length?'<p>Hay datos de perfil nuevos para incorporar.</p>':''}
  ${result.existing.length?`<h3>Fechas con registros guardados</h3><p>Revisa estas coincidencias en tu historial. Las sesiones ya guardadas tienen prioridad.</p><ul>${result.existing.map(row=>`<li>${esc(row)}</li>`).join('')}</ul>`:''}
  <div class="modal-footer"><button type="button" class="secondary" data-action="close">Cancelar</button><button class="primary" ${result.added.length||result.profileAdded.length?'':'disabled'}>Incorporar datos</button></div>`;
  if(!$('#editor').open)$('#editor').showModal();
}
$('#training-import').onchange=async event=>{
 const file=event.target.files[0];
 event.target.value='';
 if(!file)return;
 try {
  if(file.size>5_000_000)throw Error('El archivo supera el límite de 5 MB.');
  previewImport(JSON.parse(await file.text()));
 }catch(error){toast(error.message);}
};
function openPasteImport(){
 editing={mode:'paste-import'};
 $('#form-content').innerHTML=`<div class="modal-head"><h2>Pegar historial</h2><button type="button" data-action="close" aria-label="Cerrar">×</button></div>
 ${area('training-json','Datos de historial de RITMO')}
 <div class="modal-footer"><button type="button" class="secondary" data-action="close">Cancelar</button><button class="primary">Revisar datos</button></div>`;
 $('#editor').showModal();
}
function applyTrainingImport(){
 try {
  const result=previewTrainingImport(data,editing.bundle);
  if(save(result.data)){$('#editor').close();render();toast('Historial incorporado.');}
 }catch(error){toast(error.message);}
}


function checkInSummary(entry){
 return entry.pain?'Molestia registrada':Object.entries(checkInFields).filter(([key])=>entry[key]!=null).map(([key,label])=>label+' '+entry[key]+'/5').join(' · ')||'Sensaciones registradas';
}
function openCheckIn(){
 const date=today,entry=data.checkIns?.[date]||{};
 editing={mode:'check-in',date};
 $('#form-content').innerHTML=`<div class="modal-head"><h2>Sensaciones de hoy</h2><button type="button" data-action="close" aria-label="Cerrar">×</button></div>
 <p class="muted">Campos opcionales. Usa 1 para bajo y 5 para alto.</p>
 <div class="form-grid">${Object.entries(checkInFields).map(([key,label])=>input(key,label,entry[key],'type="number" min="1" max="5"')).join('')}${input('sleepHours','Horas de sueño',entry.sleepHours,'type="number" min="0" max="24" step="0.1"')}${input('restingHeartRate','Frecuencia en reposo',entry.restingHeartRate,'type="number" min="1"')}${input('hrv','HRV medida (ms)',entry.hrv,'type="number" step="any" min="1"')}</div>
 ${area('pain','Dolor o molestias',entry.pain)}
 <div class="modal-footer"><button type="button" class="secondary" data-action="close">Cancelar</button><button class="primary">Guardar sensaciones</button></div>`;
 $('#editor').showModal();
}
function saveCheckIn(event){
 const form=new FormData(event.target);
 const entry=Object.fromEntries([...Object.keys(checkInFields),'sleepHours','restingHeartRate','hrv'].filter(k=>form.get(k)!=='').map(k=>[k,Number(form.get(k))]));
 const pain=form.get('pain').trim();
 if(pain)entry.pain=pain;
 const next=structuredClone(data);
 next.checkIns??={};
 if(Object.keys(entry).length)next.checkIns[editing.date]=entry;
 else delete next.checkIns[editing.date];
 try {
  validateData(next);
  if(save(next)){$('#editor').close();render();toast('Sensaciones guardadas.');}
 }catch(error){toast(error.message);}
}

function isMonthView(){return location.hash==='#semana'&&calendarMode==='month';}
function shiftMonth(date,delta){
 const [year,month]=date.split('-').map(Number);
 return new Date(Date.UTC(year,month-1+delta,1)).toISOString().slice(0,10);
}
function monthCalendar(date){
 const first=shiftMonth(date,0),last=addDays(shiftMonth(date,1),-1);
 const firstMonday=weekDates(first)[0],lastSunday=weekDates(last)[6];
 const cells=[];
 for(let day=firstMonday;day<=lastSunday;day=addDays(day,1)){
  if(day<first||day>last){cells.push('<div></div>');continue;}
  const plan=planFor(data,day),report=reportFor(data,day);
  const event=data.profile?.events.find(event=>event.date===day&&!['cancelled','postponed','date_pending'].includes(event.status));
  cells.push(`<button class="month-day ${report?.type||plan.type}" data-action="month-week" data-date="${day}" ${day===today?'aria-current="date"':''}><strong>${Number(day.slice(-2))}</strong><span>${esc((report?.status!=='skipped'?report?.title:null)||event?.name||plan.title)}</span>${report?`<small>${reportStatusLabel(report)}</small>`:''}</button>`);
 }
 return `<div class="month-calendar">${['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'].map(day=>`<strong>${day}</strong>`).join('')}${cells.join('')}</div>`;
}

function interpretMessage(){
 const form=$('#session-form');
 const interpreted=interpretTrainingMessage(form.elements.message.value,today);
 const hint=$('#interpretation');
 if(!interpreted){hint.textContent='Elige la situación en el formulario. Si hay una nueva competición, regístrala primero en Mi objetivo.';return;}
 form.elements.date.value=interpreted.date;
 form.elements.issue.value=interpreted.issue;
 form.elements.minutes.value=interpreted.minutes;
 hint.textContent='Situación interpretada: '+constraints[interpreted.issue]+'. Puedes ajustar los campos antes de aplicar.';
 refreshAdjustment();
}

function runningDetails(report){
 const bike=report.segments?.find(segment=>segment.type==='bike');
 const numerical=[
  ['maxHeartRate','FC máxima (ppm)'],['maxCadence','Cadencia máxima (pasos/min)'],
  ['strideLength','Longitud de zancada (m)'],['elevation','Desnivel positivo (m)'],
 ];
 return `<details class="exercise"><summary>Métricas adicionales y entrenamiento combinado</summary><div class="form-grid">
 ${numerical.map(([key,label])=>input(key,label,report[key],'type="number" min="0" step="any"')).join('')}
 ${input('stravaTime','Mejor esfuerzo de media maratón · Strava',report.stravaSeconds?formatTime(report.stravaSeconds):'','placeholder="1:55:47" pattern="[0-9]+:[0-5][0-9](:[0-5][0-9])?"')}
 ${input('officialTime','Tiempo oficial de competición',report.officialSeconds?formatTime(report.officialSeconds):'','placeholder="1:59:18" pattern="[0-9]+:[0-5][0-9](:[0-5][0-9])?"')}
 ${input('bikeDistance','Tramo de ciclismo (km)',bike?.distance,'type="number" min="0" step="any"')}
 ${input('bikeDuration','Duración del tramo de ciclismo',bike?.durationSeconds?formatTime(bike.durationSeconds):'','placeholder="35:20" pattern="[0-9]+:[0-5][0-9](:[0-5][0-9])?"')}
 </div></details>`;
}

const themeControl=$('#theme');
const storedTheme=localStorage.getItem('ritmo.theme');
themeControl.value=['light','dark'].includes(storedTheme)?storedTheme:'system';
document.documentElement.dataset.theme=themeControl.value;
themeControl.onchange=()=>{
 document.documentElement.dataset.theme=themeControl.value;
 localStorage.setItem('ritmo.theme',themeControl.value);
};

function plyometricFields(exercise,index,group='standalone',length=editing.report.exercises?.length||1){
 const entry={...catalogExercise(exercise.name,plyoCatalog),...exercise};
 const key=group==='embedded'?'p'+index:index;
 const sets=exercise.actualSets||[];
 const field=(name,label,value)=>input('plyo-'+name+'-'+key,label,value,'inputmode="decimal"');
 const choice=(name,label,options)=>selectField(name+'-'+key,label,{'':'Sin indicar',...options},exercise[name]||'');
 return `<fieldset class="exercise"><legend>${index+1}. ${esc(exercise.name)}</legend>
 ${exerciseActions(index,length,group,exercise.name)}
 <p>${esc(entry.level||'Personalizado')} · ${entry.sets||sets.length} series ${entry.reps?'× '+entry.reps+(entry.perSide?' por pierna':''):entry.durationSeconds?'× '+entry.durationSeconds+' s':''} ${entry.restSeconds?'· '+entry.restSeconds+' s de descanso':''}</p>
 <details><summary>Objetivo y ejecución</summary><p>${esc(entry.objective||'')} ${esc(entry.note||'')}</p>${mediaMarkup(entry.name)}</details>
 ${entry.measureWeight?weightSelector('plyo-unit-'+key,exercise.weightUnit):''}
 ${sets.map((set,j)=>`<div class="plyo-set"><b>Serie ${j+1}</b><div class="form-grid">
 ${!entry.measureDuration||entry.category==='coordination'?field('reps-'+j,entry.perSide?'Repeticiones por pierna':'Repeticiones',set.reps):''}
 ${entry.measureDuration?field('seconds-'+j,'Duración (s)',set.seconds):''}
 ${entry.measureWeight?field('weight-'+j,'Peso',set.weight):''}
 ${entry.measureHeight?field('heightCm-'+j,'Altura (cm)',set.heightCm):''}
 ${entry.measureDistance?field('distanceCm-'+j,'Distancia de salto (cm)',set.distanceCm):''}
 </div><details><summary>Métricas de la serie</summary><div class="form-grid">
 ${entry.category!=='coordination'?field('contacts-'+j,'Corregir contactos',set.contactMode==='auto'?'':set.contacts):''}
 ${field('restSeconds-'+j,'Descanso (s)',set.restSeconds)}
 </div></details></div>`).join('')}
 <button type="button" class="text-btn" data-action="plyo-add-set" data-group="${group}" data-index="${index}">＋ Añadir serie</button>
 <button type="button" class="text-btn" data-action="plyo-remove-set" data-group="${group}" data-index="${index}" ${sets.length<2?'disabled':''}>Quitar última</button>
 <details><summary>Técnica, esfuerzo y sensaciones</summary><div class="form-grid">
 ${choice('technique',entry.category==='coordination'?'Coordinación':'Técnica',{buena:'Buena',irregular:'Irregular'})}
 ${entry.category!=='coordination'?choice('landing','Aterrizaje',{estable:'Estable',inestable:'Inestable'}):''}
 ${choice('painDuring','Molestia durante',{no:'No',sí:'Sí'})}
 ${choice('painNextDay','Molestia al día siguiente',{no:'No',sí:'Sí'})}
 ${field('difficulty','Dificultad (1–5)',exercise.difficulty)}
 ${field('effort','Esfuerzo (0–10)',exercise.effort)}
 </div>${area('plyo-feeling-'+key,'Sensaciones y observaciones',exercise.exerciseFeeling)}</details></fieldset>`;
}
function readPlyometric(exercise,key,form){
 const entry={...catalogExercise(exercise.name,plyoCatalog),...exercise};
 const number=(field,j)=>decimalValue(form.get('plyo-'+field+(j==null?'':'-'+j)+'-'+key));
 for(const field of ['technique','landing','painDuring','painNextDay'])exercise[field]=form.get(field+'-'+key)||'';
 exercise.exerciseFeeling=form.get('plyo-feeling-'+key)||'';
 exercise.difficulty=number('difficulty');
 exercise.effort=number('effort');
 exercise.weightUnit=form.get('plyo-unit-'+key)||exercise.weightUnit||'total';
 Object.assign(exercise,{category:entry.category||'plyo',perSide:!!entry.perSide,contactsPerRep:entry.contactsPerRep||1});
 exercise.actualSets=exercise.actualSets.map((set,j)=>{
  const next=Object.fromEntries(['reps','seconds','weight','heightCm','distanceCm','restSeconds'].map(field=>[field,number(field,j)]));
  const override=number('contacts',j);
  next.contacts=landingContacts(entry,{reps:next.reps,contacts:override});
  next.contactMode=override==null?'auto':'manual';
  if(entry.measureWeight)next.weightUnit=exercise.weightUnit;
  return next;
 });
}
function plyoSummary(exercises){
 const performed=exercises.map(e=>({exercise:e,sets:(e.actualSets||[]).filter(s=>s.reps>0||s.seconds>0||s.contacts>0)})).filter(e=>e.sets.length);
 const sets=performed.flatMap(e=>e.sets);
 const contacts=performed.filter(e=>e.exercise.category!=='coordination').flatMap(e=>e.sets).reduce((sum,s)=>sum+(s.contacts||0),0);
 const duration=sets.reduce((sum,s)=>sum+(s.seconds||0)+(s.restSeconds||0),0);
 return `${performed.length} ejercicios · ${sets.length} series · ${contacts} contactos${duration?' · '+duration+' s registrados':''}`+
  performed.map(({exercise:e})=>[e.difficulty!=null?'dificultad '+e.difficulty+'/5':'',e.exerciseFeeling].filter(Boolean).join(' · ')).filter(Boolean).map(value=>' · '+value).join('');
}
function refreshPlyoTotals(){
 const summary=$('#plyo-summary');
 if(!summary)return;
 const report=readReport();
 summary.textContent=plyoSummary(report.type==='plyo'?report.exercises:report.plyometricBlock||[]);
}
function photoFields(report){
 return `<fieldset class="exercise"><legend>Fotos de los parciales</legend>
 <label>Añadir imágenes<input id="split-photos" type="file" accept="image/*" multiple ${report.splitPhotos?.length>=3?'disabled':''}></label>
 <div class="split-photos">${(report.splitPhotos||[]).map((photo,i)=>`<figure><a href="${esc(photo)}" download="parciales-${i+1}.jpg"><img alt="Captura de parciales ${i+1}" src="${esc(photo)}"></a><button type="button" class="text-btn" data-action="remove-split-photo" data-index="${i}">Quitar foto ${i+1}</button></figure>`).join('')}</div>
 <p id="photo-status" role="status">Hasta tres imágenes por sesión. Las fotos se guardan con el reporte.</p></fieldset>`;
}
async function resizeSplitImage(file){
 const url=URL.createObjectURL(file);
 try {
  const img=new Image();
  img.src=url;
  await img.decode();
  const canvas=document.createElement('canvas'),context=canvas.getContext('2d');
  for(const size of [1600,1300,1000,800]){
   const scale=Math.min(1,size/Math.max(img.width,img.height));
   canvas.width=Math.max(1,Math.round(img.width*scale));
   canvas.height=Math.max(1,Math.round(img.height*scale));
   context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);
   context.drawImage(img,0,0,canvas.width,canvas.height);
   const photo=canvas.toDataURL('image/jpeg',.78);
   if(photo.length<=220_000)return photo;
  }
  throw Error('Esta foto es demasiado grande.');
 } finally {URL.revokeObjectURL(url);}
}
$('#session-form').addEventListener('change',async event=>{
 if(event.target.id!=='split-photos'||editing.photoBusy)return;
 const editor=editing,files=Array.from(event.target.files);
 const current=editor.report.splitPhotos||[];
 if(!files.length)return;
 if(files.length+current.length>3){$('#photo-status').textContent='Puedes guardar hasta tres imágenes por sesión.';event.target.value='';return;}
 editor.photoBusy=true;
 $('#photo-status').textContent='Preparando las fotos…';
 try{
  const images=await Promise.all(files.map(resizeSplitImage));
  if(editing!==editor||!$('#editor').open)return;
  readReport().splitPhotos=[...current,...images];
  renderReport();
 }catch{
  if(editing===editor&&$('#editor').open){$('#photo-status').textContent='No se pudo leer una imagen. Prueba una captura JPEG, PNG o WebP.';event.target.value='';}
 }finally{editor.photoBusy=false;}
});

function reviewResultMessage(proposal){
 if(!proposal.pendingDays)return 'Todas las fechas revisadas tienen un entrenamiento registrado.';
 if(proposal.includeNext&&!proposal.recentCount&&proposal.undefinedDays){
  return 'Hay días pendientes de plan. Para proponer nuevas sesiones, RITMO necesita al menos un entrenamiento realizado en los últimos 21 días.';
 }
 if(!proposal.includeNext&&proposal.undefinedDays)return 'La revisión de carga no propone ajustes. Pulsa Actualizar para revisar también los días pendientes de plan.';
 return 'La revisión conserva las sesiones previstas según los registros, la disponibilidad y el calendario que tiene disponibles.';
}

function openWeekReview(proposal,syncMessage=''){
 editing={mode:'week-review',proposal};
 const changes=Object.entries(proposal.changes);
 $('#form-content').innerHTML=`<div class="modal-head"><h2>Revisión de la carga semanal</h2><button type="button" data-action="close" aria-label="Cerrar">×</button></div>
 <p class="muted">${esc(fmt(proposal.date))} – ${esc(fmt(proposal.through))} · ${proposal.recentCount} ${proposal.recentCount===1?'entrenamiento reciente':'entrenamientos recientes'}</p>
 ${syncMessage?`<p class="notice">${esc(syncMessage)} La revisión usa los registros disponibles en este dispositivo.</p>`:''}
 <p>${esc(changes.length?proposal.reason:reviewResultMessage(proposal))}</p>
 ${proposal.evidence.length?`<p>Sesiones consideradas · ${esc(proposal.evidence.join(' · '))}</p>`:''}
 ${changes.map(([date,plan])=>`<label class="check-label"><input type="checkbox" name="change-${date}" checked>
 <span><strong>${esc(fmt(date))} · ${esc(plan.title)}</strong><br>Previsto · ${esc(planFor(data,date).title)}<br>${esc(plan.details)}</span></label>`).join('')}
 <div class="modal-footer"><button type="button" class="secondary" data-action="close">${changes.length?'Rechazar':'Cerrar'}</button>
 ${changes.length?'<button name="accept" class="primary">Aplicar selección</button>':''}</div>`;
 $('#editor').showModal();
}

function goalsFields(goals=[]){
 return `<details class="exercise"><summary>Objetivos deportivos</summary>
 <p class="muted">Un objetivo por línea. Escribe su estado seguido de una barra vertical.</p>
 ${area('goals','Confirmado, Potencial o Aspiración',goals.map(goal=>goal.status+' | '+goal.title).join('\n'))}</details>`;
}
function readGoals(form){
 return String(form.get('goals')||'').split('\n').map(line=>line.trim()).filter(Boolean).map(line=>{
  const [status,...parts]=line.split('|');
  return parts.length?{status:status.trim(),title:parts.join('|').trim()}:{status:'Potencial',title:line};
 });
}

function seasonSummary(dates){
 const profile=data.profile;
 const phase=phaseFor(dates.includes(today)?today:dates[0],profile.events);
 const events=(profile.events||[]).filter(event=>event.date>=dates[0]&&event.date<=dates[6]&&!['cancelled','postponed','date_pending'].includes(event.status));
 const next=(profile.events||[]).filter(event=>event.priority==='A'&&hasConfirmedDate(event)&&event.date>=today).sort((a,b)=>a.date.localeCompare(b.date))[0];
 if(!phase&&!events.length&&!next)return '';
 return `<section class="notice"><strong>${esc(phase||'Calendario deportivo')}</strong>
 ${next?`<p>Próximo objetivo · ${esc(next.name)} · ${Math.round((Date.parse(next.date)-Date.parse(today))/86400000)} días${next.confirmed?'':' · Provisional'}</p>`:''}
 ${events.map(e=>`<p>${esc(fmt(e.date))} · ${esc(e.name)}${e.priority?' · '+esc(e.priority):''} · ${e.confirmed?'Confirmado':e.status==='completed'?'Completado':'Provisional'}</p>`).join('')}</section>`;
}
function seasonTools(){
 const refs=data.profile.references2027;
 const end=today<'2027-01-13'?today:'2027-01-13';
 const assessment=triathlonAssessment(data.reports,end);
 const completed=data.reports.filter(r=>r.status==='completed'&&r.date).sort((a,b)=>b.date.localeCompare(a.date));
 const swim=completed.find(r=>r.type==='swim');
 const bike=completed.find(r=>r.type==='bike'&&!r.isCommute);
 const swimPace=swim?.pace||(swim?.distance>0&&swim.movingSeconds>0?formatTime(swim.movingSeconds/(swim.distance*10)):'');
 const bikeSpeed=bike?.averageSpeed||(bike?.distance>0&&seconds(bike.duration)>0?Math.round(bike.distance*360000/seconds(bike.duration))/100:null);
 const strengths=refs?.strength||[];
 const latest=latestStrengthReferences(strengths,data.reports);
 return `${refs?`<section class="evolution-card"><h2>Referencias de media maratón</h2>
 ${refs.running.map(r=>`<p>${esc(r.origin)} · ${esc(r.date)} · Oficial ${formatTime(r.officialSeconds)}${r.watchSeconds?' · Suunto '+formatTime(r.watchSeconds):''}${r.stravaSeconds?' · Esfuerzo Strava '+formatTime(r.stravaSeconds):''}</p>`).join('')}</section>`:''}
 <section class="evolution-card"><h2>Evaluación del triatlón · 13 de enero</h2>
 <p>${assessment.count} sesiones completadas en el periodo. ${esc(assessment.recommendation)}</p>
 <p>Natación continua ${assessment.measures[0]||'—'} m · Natación total ${assessment.measures[1]||'—'} m · Bicicleta cómoda ${assessment.measures[2]||'—'} km · Carrera cómoda ${assessment.measures[3]||'—'} km</p></section>
 <section class="evolution-card"><h2>Estimaciones de triatlón</h2><p class="muted">Escenarios matemáticos. Introduce ritmos sostenibles en conjunto y cuenta ambas transiciones.</p>
 ${swim||bike?`<p>Registros recientes · ${[swim?'Natación '+swim.date+(swimPace?' · '+swimPace+'/100 m':''):'',bike?'Bicicleta '+bike.date+(bikeSpeed?' · '+bikeSpeed+' km/h':''):''].filter(Boolean).map(esc).join(' · ')}</p>`:''}
 ${refs?`<p>Referencias históricas · Natación reciente 2:13/100 m, Castellón 3:08/100 m · Bicicleta en Castellón 27,13 km/h. Las condiciones pueden diferir.</p>`:''}
 <form id="tri-calculator"><div class="form-grid">
 ${input('swim','Natación (min:seg / 100 m)','','placeholder="2:20" required')}
 ${input('bike','Ciclismo (km/h)','','type="number" min="1" step="any" required')}
 ${input('run','Running (min:seg / km)','','placeholder="6:00" required')}
 ${input('t1','T1 (min:seg)','0:00','required')}${input('t2','T2 (min:seg)','0:00','required')}
 </div><div class="calendar-controls"><button class="primary" value="compare">Comparar modalidades</button><button class="secondary" value="save">Guardar escenario</button></div>
 ${input('scenario','Nombre del escenario','','maxlength="60" placeholder="Ej. Ritmo cómodo"')}</form><div id="tri-estimates" aria-live="polite"></div>
 ${savedScenarios()}</section>
 ${latest.length?`<section class="evolution-card"><h2>Referencias de fuerza</h2><div class="table-scroll"><table><thead><tr><th>Ejercicio</th><th>Carga y series registradas</th><th>Rango orientativo</th><th>Procedencia</th></tr></thead><tbody>
 ${latest.map(ref=>`<tr><td>${esc(ref.name)}</td><td>${esc(ref.weight!=null?ref.weight+' kg '+ref.unit:ref.unit==='peso corporal'||ref.unit==='segundos por lado'?'Peso corporal':'Carga sin indicar')} · ${esc(ref.sets.join(' / '))}${ref.warmup?' · Calentamiento '+esc(ref.warmup):''}</td><td>${ref.min}–${ref.max}</td><td>${esc(ref.origin)}</td></tr>`).join('')}</tbody></table></div></section>`:''}`;
}
function showTriEstimates(event){
 event.preventDefault();
 const form=new FormData(event.target);
 const parameters={swimPace:seconds(form.get('swim')),bikeSpeed:Number(form.get('bike')),runPace:seconds(form.get('run')),t1:seconds(form.get('t1'))??NaN,t2:seconds(form.get('t2'))??NaN};
 const results=Object.keys(triathlonDistances).map(key=>estimateTriathlon(key,parameters));
 if(results.some(result=>!result)){$('#tri-estimates').textContent='Escribe los tiempos como minutos:segundos y una velocidad mayor que cero.';return;}
 if(event.submitter?.value==='save'){
  const name=String(form.get('scenario')||'').trim();
  if(!name){$('#tri-estimates').textContent='Escribe un nombre para guardar el escenario.';return;}
  const next=structuredClone(data);
  const items=next.profile.triathlonScenarios??=[];
  if(items.length>=10)items.shift();
  items.push({name,date:today,parameters});
  if(save(next))renderEvolution();
  return;
 }
 const names=['Supersprint','Sprint','Olímpico'];
 $('#tri-estimates').innerHTML=`<div class="table-scroll"><table><thead><tr><th>Modalidad</th><th>Natación</th><th>T1</th><th>Bicicleta</th><th>T2</th><th>Carrera</th><th>Total</th></tr></thead>
 <tbody>${results.map((result,i)=>`<tr><th>${names[i]}</th>${result.segments.map((value,j)=>`<td>${value?formatTime(value):'0:00'} · ${Math.round(result.percent[j])}%</td>`).join('')}<td>${formatTime(result.total)}</td></tr>`).join('')}</tbody></table></div>
 <p>Diferencia olímpico frente a sprint · ${formatTime(results[2].total-results[1].total)}</p>`;
}

function enduranceFields(report){
 if(!enduranceNumbers[report.type])return '';
 const swim=report.type==='swim';
 return `<fieldset class="exercise"><legend>${swim?'Métricas de natación':'Métricas de ciclismo'}</legend>
 ${selectField('environment','Entorno',swim?{'':'Sin indicar',pool:'Piscina',open:'Aguas abiertas'}:{'':'Sin indicar',road:'Carretera',indoor:'Estática',trainer:'Rodillo',mtb:'MTB',urban:'Urbano'},report.environment||'')}
 ${swim?'<p class="muted">En aguas abiertas, entrena acompañado y revisa las condiciones antes de entrar.</p>':`<label class="check-label"><input name="isCommute" type="checkbox" ${report.isCommute?'checked':''}> Desplazamiento cotidiano</label>`}
 <div class="form-grid">${enduranceNumbers[report.type].map(([key,label])=>input(key,label,report[key],'type="number" step="any" min="0"')).join('')}</div>
 ${enduranceText[report.type].map(([key,label])=>area(key,label,report[key])).join('')}</fieldset>`;
}

function brickFields(report){
 return `<fieldset class="exercise"><legend>Tramos en orden</legend>
 ${Array.from({length:3},(_,i)=>{
 const stage=report.segments?.[i]||{};
 return `<fieldset class="exercise"><legend>Tramo ${i+1}</legend><div class="form-grid">
 ${selectField('segment-type-'+i,'Disciplina',{'':'Sin tramo',swim:'Natación',bike:'Bicicleta',run:'Running'},stage.type||'')}
 ${input('segment-km-'+i,'Distancia (km)',stage.distance,'type="number" step="any" min="0"')}
 ${input('segment-seconds-'+i,'Duración (s)',stage.durationSeconds,'type="number" min="0"')}
 ${input('segment-hr-'+i,'FC media',stage.heartRate,'type="number" min="0"')}
 ${input('transition-'+i,'Transición al siguiente tramo (s)',stage.transitionSeconds,'type="number" min="0"')}
 </div></fieldset>`;
 }).join('')}
 ${area('brickFeeling','Fatiga y sensaciones tras la transición',report.brickFeeling)}
 ${area('fuel','Nutrición e hidratación',report.fuel)}</fieldset>`;
}

function embeddedPlyo(report){
 const block=report.plyometricBlock||[];
 return `<section class="exercise plyo-block">${block.length?`<h3>Pliometría y coordinación</h3><p class="muted">Después de calentar y antes de las cargas de piernas. Un aterrizaje con ambos pies cuenta como un contacto. En ejercicios por pierna se suman ambos lados. En caídas reactivas cuentan los dos aterrizajes.</p>${block.map((exercise,i)=>plyometricFields(exercise,i,'embedded',block.length)).join('')}<p id="plyo-summary" role="status">${esc(plyoSummary(block))}</p>`:''}
 <button type="button" class="secondary" data-action="catalog-add" data-group="embedded">＋ Añadir pliometría o coordinación</button></section>`;
}

function savedScenarios(){
 const scenarios=data.profile.triathlonScenarios||[];
 if(!scenarios.length)return '';
 return `<h3>Escenarios guardados</h3><div class="table-scroll"><table><thead><tr><th>Escenario</th><th>Fecha</th><th>Sprint</th><th>Olímpico</th></tr></thead><tbody>
 ${scenarios.map(item=>`<tr><th>${esc(item.name)}</th><td>${esc(item.date)}</td><td>${formatTime(estimateTriathlon('sprint',item.parameters)?.total)}</td><td>${formatTime(estimateTriathlon('olympic',item.parameters)?.total)}</td></tr>`).join('')}</tbody></table></div>`;
}

function muscleDetails(exercise){
 const entry=groupsOf(exercise);
 const groups=entry.primary.length?[entry.primary.join(', '),entry.secondary.join(', ')]:exerciseMuscles[exercise.name];
 return groups?`<p class="muted">Principales · ${esc(groups[0])}${groups[1]?` · Secundarios · ${esc(groups[1])}`:""}</p>`:"";
}
function muscleSummary(reports){
 const totals={};
 for(const report of reports){
  for(const exercise of report.exercises||[]){
   const entry=groupsOf(exercise);
   const memberships=entry.primary.length?entry.primary:exerciseMuscles[exercise.name]?.[0].split(' y ')||[];
   const count=(exercise.actualSets||[]).filter(set=>set.kind!=='warmup'&&(set.reps>0||set.seconds>0)).length;
   if(count)for(const group of memberships)totals[group]=(totals[group]||0)+count;
  }
 }
 return Object.keys(totals).length?`<p class="muted">Series efectivas por grupo principal · ${Object.entries(totals).map(([group,count])=>esc(group)+" "+count).join(" · ")}</p>`:"";
}
function perSetDetails(exercise,index){
 return `<details><summary>RIR y notas por serie</summary>${exercise.barWeight!=null||/barra|rumano/i.test(exercise.name+' '+(exercise.equipment||''))?input('bar-weight-'+index,'Peso de barra (kg)',exercise.barWeight,'inputmode="decimal"'):''}${(exercise.actualSets||[]).map((set,i)=>`<fieldset><legend>Serie ${i+1}</legend><div class="form-grid">
 ${selectField(`set-kind-${index}-${i}`,"Tipo",{effective:"Efectiva",warmup:"Calentamiento"},set.kind||"effective")}
 ${['total','por lado'].includes(exercise.unit)?'':selectField(`set-unit-${index}-${i}`,'Tipo de peso',{'':'Como en el ejercicio',total:'Peso total','por lado':'Peso por lado',barra:'Peso de barra','peso corporal':'Peso corporal'},set.weightUnit||'')}
 ${input(`set-planned-weight-${index}-${i}`,'Peso previsto (kg)',set.plannedWeight??exercise.weight,'type="number" step="any" min="0"')}
 ${input(`set-planned-reps-${index}-${i}`,'Repeticiones previstas',set.plannedReps??exercise.reps,'type="number" min="0"')}
 ${input(`set-rir-${index}-${i}`,"RIR",set.rir,'type="number" min="0" max="10"')}
 ${input(`set-rest-${index}-${i}`,"Descanso (s)",set.restSeconds,'type="number" min="0" max="900"')}
 ${selectField(`set-technique-${index}-${i}`,"Técnica",{"":"Sin indicar",good:"Buena",irregular:"Irregular"},set.technique||"")}
 ${input(`set-pain-${index}-${i}`,"Molestias",set.pain,'maxlength="120"')}
 ${input(`set-feeling-${index}-${i}`,"Sensaciones",set.feeling,'maxlength="120"')}
 </div></fieldset>`).join("")}</details>`;
}

function decimalValue(value){
 const normalized=String(value??'').trim().replace(',','.');
 if(!normalized||!/^\d+(?:\.\d+)?$/.test(normalized))return null;
 const number=Number(normalized);
 return Number.isFinite(number)?number:null;
}
function weightSelector(name,unit){
 const options={total:'kg','por lado':'kg/lado'};
 if(unit==='por mano')options['por mano']='kg/mano';
 if(unit==='barra')options.barra='kg de barra';
 return selectField(name,'Unidad de peso',options,unit||'total');
}
function reportDraftKey(date,id){
 const owner=localStorage.getItem('ritmo.device-owner');
 return 'ritmo.workout-draft.'+(owner||'local')+'.'+(id?'edit.'+id:'new.'+date);
}
function restoreReportDraft(key,existing){
 try{
  const draft=JSON.parse(localStorage.getItem(key)||'null');
  if(!draft?.report||existing&&draft.report.id!==existing.id)return null;
  return draft;
 }catch{return null;}
}
function saveReportDraft(){
 if(editing?.mode!=='report'||!$('#editor').open||!editing.draftKey)return;
 try{
  const report=readReport();
  localStorage.setItem(editing.draftKey,JSON.stringify({report,customExercises:editing.customExercises,saveRoutine:editing.saveRoutine}));
 }catch{toast('El borrador no cabe en este navegador. Guarda el reporte para conservarlo.');}
}
function clearReportDraft(){
 if(editing?.draftKey)localStorage.removeItem(editing.draftKey);
}
let draftTimer;
$('#session-form').addEventListener('input',event=>{
 if(editing?.mode!=='report'||event.target.closest('#exercise-picker'))return;
 clearTimeout(draftTimer);
 draftTimer=setTimeout(saveReportDraft,250);
 if(event.target.name?.startsWith('plyo-'))refreshPlyoTotals();
});
$('#session-form').addEventListener('change',event=>{
 if(editing?.mode==='report'&&!event.target.closest('#exercise-picker')&&event.target.id!=='split-photos')saveReportDraft();
});
$('#editor').addEventListener('cancel',saveReportDraft);
window.addEventListener('pagehide',saveReportDraft);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveReportDraft();});

function exerciseActions(index,length,group,name=''){
 return `<div class="exercise-actions">
 <button type="button" class="text-btn" data-action="catalog-edit" data-group="${group}" data-index="${index}" aria-label="Editar ${esc(name||'ejercicio')}">✎</button>
 <button type="button" class="text-btn" data-action="exercise-up" data-group="${group}" data-index="${index}" aria-label="Subir ${esc(name||'ejercicio')}" ${index===0?'disabled':''}>↑</button>
 <button type="button" class="text-btn" data-action="exercise-down" data-group="${group}" data-index="${index}" aria-label="Bajar ${esc(name||'ejercicio')}" ${index===length-1?'disabled':''}>↓</button>
 </div>`;
}
function freshExercise(preset){
 return {...structuredClone(preset),actualWarmup:'',actualSets:Array.from({length:preset.sets||2},()=>({}))};
}
function routineExercise(exercise){
 const {actualSets,actualWarmup,actualRir,techniqueIssue,pain,exerciseFeeling,...target}=exercise;
 return target;
}
function reportExercises(group){
 const report=editing.report;
 return group==='embedded'?(report.plyometricBlock??=[]):(report.exercises??=[]);
}
function catalogOptions(group){
 const base=catalogFor(data,group==='strength'?'strength':'plyo');
 const current=editing.customExercises||[];
 const pending=current.filter(item=>item.category===(group==='strength'?'strength':'plyo'));
 const historical=group==='strength'?data.reports.flatMap(report=>(report.exercises||[]).filter(item=>item.unit!=='contactos')):[];
 const entries=new Map();
 for(const entry of [...base,...pending,...historical])if(!entries.has(exerciseKey(entry.name)))entries.set(exerciseKey(entry.name),entry);
 return [...entries.values()];
}
function historicalExercise(name,date){
 const reports=data.reports.filter(report=>report.date&&report.date<=date&&report.status!=='skipped').sort((a,b)=>b.date.localeCompare(a.date));
 for(const report of reports){
  const found=(report.exercises||[]).find(exercise=>exerciseKey(exercise.name)===exerciseKey(name)&&
   exercise.actualSets?.some(set=>set.kind!=='warmup'&&(set.reps>0||set.seconds>0||set.weight>0)));
  if(found)return {exercise:found,date:report.date};
 }
 return null;
}
function draftFromCatalog(entry,group){
 if(group!=='strength')return freshExercise(entry);
 const history=historicalExercise(entry.name,editing.report.date);
 let target={...routineExercise(entry),weight:null,sets:entry.sets||2,warmup:entry.warmup||'',note:entry.note||''};
 if(history){
  const performed=history.exercise;
  const sets=performed.actualSets.filter(set=>set.kind!=='warmup'&&(set.reps>0||set.seconds>0));
  target={...target,unit:performed.unit,sets:sets.length||target.sets,barWeight:performed.barWeight,incrementKg:performed.incrementKg??target.incrementKg};
  const comparableDate=addDays(history.date,1);
  target=progressExercise(target,[{date:history.date,type:'gym',status:'completed',exercises:[performed]}],comparableDate,{deload:true});
  if(sets.length){
   target.lastPerformed=`${history.date} · ${sets.map(s=>s.seconds!=null?`${s.seconds} s`:`${s.reps??'—'} rep.${s.weight!=null?' × '+s.weight+' '+(performed.unit==='por lado'?'kg/lado':'kg'):''}`).join(' / ')}`;
  }
 }
 return freshExercise(target);
}
function openExercisePicker(group,index=null){
 const panel=$('#exercise-picker');
 const original=index==null?null:reportExercises(group)[index];
 editing.picker={group,index,entries:catalogOptions(group)};
 panel.hidden=false;
 panel.innerHTML=`<fieldset class="exercise"><legend>${original?'Editar '+esc(original.name):'Añadir ejercicio'}</legend>
 ${input('catalog-search','Buscar por nombre o grupo muscular','','type="search"')}
 <label>Ejercicio del catálogo<select id="catalog-choice"><option value="">${original?'Mantener ejercicio':'Selecciona un ejercicio'}</option></select></label>
 <div id="catalog-custom" hidden>${input('catalog-name','Nombre del ejercicio personalizado','','maxlength="100"')}</div>
 <div id="catalog-info"></div>
 <div class="form-grid">${input('catalog-sets','Series previstas',original?.sets,'type="number" min="1" max="30"')}
 ${input('catalog-reps','Repeticiones previstas',original?.reps,'type="number" min="1" max="300"')}
 ${group==='strength'?input('catalog-weight','Peso previsto (kg)',original?.weight,'inputmode="decimal"'):''}</div>
 <button type="button" class="primary" data-action="catalog-apply">Aplicar en esta sesión</button>
 ${original?'<button type="button" class="danger text-btn" data-action="exercise-delete">Quitar ejercicio</button>':''}
 <button type="button" class="text-btn" data-action="catalog-close">Cancelar</button></fieldset>`;
 const search=panel.querySelector('[name=catalog-search]');
 const choice=panel.querySelector('#catalog-choice');
 const updateOptions=()=>{
  const query=normalizeExercise(search.value);
  const matching=editing.picker.entries.map((entry,i)=>({entry,i})).filter(({entry})=>normalizeExercise([entry.name,...(entry.primary||[]),...(entry.secondary||[]),entry.level].join(' ')).includes(query));
  const labels=[...new Set(matching.map(({entry})=>entry.level||'Fuerza'))];
  choice.innerHTML='<option value="">'+(original?'Mantener ejercicio':'Selecciona un ejercicio')+'</option>'+
   labels.map(label=>`<optgroup label="${esc(label)}">${matching.filter(({entry})=>(entry.level||'Fuerza')===label).map(({entry,i})=>`<option value="${i}">${esc(entry.name)}</option>`).join('')}</optgroup>`).join('')+'<option value="other">Otro</option>';
 };
 search.addEventListener('input',updateOptions);
 choice.addEventListener('change',()=>{
  const entry=choice.value&&choice.value!=='other'?editing.picker.entries[Number(choice.value)]:null;
  panel.querySelector('#catalog-custom').hidden=choice.value!=='other';
  const info=panel.querySelector('#catalog-info');
  if(entry){
   const recommendation=draftFromCatalog(entry,group);
   info.innerHTML=muscleDetails(entry)+`<p>${esc(entry.note||'')}${entry.equipment?' · '+esc(entry.equipment):''}</p>`+
    (recommendation.lastPerformed?`<p>Última sesión · ${esc(recommendation.lastPerformed)}</p>`:'')+mediaMarkup(entry.name);
   for(const [field,value] of [['sets',recommendation.sets],['reps',recommendation.reps],['weight',recommendation.weight]]){
    const control=panel.querySelector('[name=catalog-'+field+']');
    if(control)control.value=value??'';
   }
  }else{
   info.replaceChildren();
   if(choice.value==='other'){
    panel.querySelector('[name=catalog-sets]').value=2;
    panel.querySelector('[name=catalog-reps]').value='';
    const weight=panel.querySelector('[name=catalog-weight]');if(weight)weight.value='';
   }
  }
 });
 updateOptions();
 panel.scrollIntoView({block:'nearest'});
 choice.focus({preventScroll:true});
}
function editSessionExercise(button){
 if(editing?.mode!=='report')return;
 const action=button.dataset.action;
 const picker=editing.picker;
 const group=button.dataset.group||picker?.group;
 const index=button.dataset.index!=null?Number(button.dataset.index):picker?.index;
 if(action==='catalog-close'){$('#exercise-picker').hidden=true;editing.picker=null;return;}
 if(!group)return;
 readReport();
 const exercises=reportExercises(group);
 if(action==='catalog-add'||action==='catalog-edit'){openExercisePicker(group,action==='catalog-add'?null:index);return;}
 if(action==='catalog-apply'){
  const panel=$('#exercise-picker'),choice=panel.querySelector('#catalog-choice').value;
  const read=name=>panel.querySelector('[name=catalog-'+name+']')?.value;
  if(!choice&&index==null){toast('Selecciona un ejercicio o elige Otro.');return;}
  let exercise=exercises[index];
  if(choice==='other'){
   const name=read('name').trim();
   if(!name){toast('Escribe el nombre del ejercicio.');return;}
   const item={name,category:group==='strength'?'strength':'plyo',sets:2,reps:10,unit:group==='strength'?'total':'contactos',weight:null,warmup:'',note:''};
   const existing=catalogOptions(group).find(entry=>exerciseKey(entry.name)===exerciseKey(name));
   if(!existing)editing.customExercises.push(item);
   exercise=draftFromCatalog(existing||item,group);
  }else if(choice)exercise=draftFromCatalog(picker.entries[Number(choice)],group);
  const sets=decimalValue(read('sets')),reps=decimalValue(read('reps')),weight=decimalValue(read('weight'));
  if(sets!=null&&(!Number.isInteger(sets)||sets<1||sets>30)||reps!=null&&(!Number.isInteger(reps)||reps<1||reps>300)){toast('Revisa las series y las repeticiones previstas.');return;}
  exercise.sets=sets??exercise.sets;
  if(reps!=null&&exercise.reps!==reps){
   for(const row of exercise.actualSets||[])row.plannedReps=reps;
   exercise.reps=reps;
  }
  if(exercise.maxReps!=null&&exercise.reps>exercise.maxReps)exercise.maxReps=exercise.reps;
  if(group==='strength'&&!choice&&read('weight')==='')exercise.weight=null;
  if(group==='strength'&&read('weight')!==''){
   if(exercise.weight!==weight){for(const row of exercise.actualSets||[])row.plannedWeight=weight;}
   exercise.weight=weight;
  }
  const rows=exercise.actualSets||[];
  exercise.actualSets=choice?Array.from({length:exercise.sets},()=>({})):
   Array.from({length:Math.max(exercise.sets,rows.findLastIndex(set=>['weight','reps','seconds','contacts','distanceMeters','rir','restSeconds','pain','feeling','technique'].some(key=>set[key]!=null&&set[key]!==''))+1)},(_,i)=>rows[i]||{});
  if(index==null)exercises.push(exercise);else exercises[index]=exercise;
 }else if(action==='exercise-delete'){
  if(!exercises[index])return;
  exercises.splice(index,1);
 }else if(action==='exercise-up'||action==='exercise-down'){
  const next=index+(action==='exercise-up'?-1:1);
  if(!exercises[index]||next<0||next>=exercises.length)return;
  [exercises[index],exercises[next]]=[exercises[next],exercises[index]];
 }else if(action==='plyo-add-set'||action==='plyo-remove-set'){
  const rows=exercises[index]?.actualSets;
  if(!rows)return;
  if(action==='plyo-add-set'&&rows.length<30)rows.push({});
  if(action==='plyo-remove-set'&&rows.length>1)rows.pop();
 }
 editing.picker=null;
 renderReport();
 saveReportDraft();
}

const coverageLabels={covered:'Suficiente',pending:'Pendiente',priority:'Prioritario',overdue:'Sin estímulo reciente',unknown:'Datos insuficientes'};
function musclePanel(){
 const coverage=muscleCoverage(data.reports,today,musclePeriod,catalogFor(data,'strength'));
 const active=coverage[selectedMuscle];
 const due=Object.values(coverage).filter(row=>['priority','overdue'].includes(row.coverage));
 const front=['Hombro anterior','Pecho','Hombro lateral','Bíceps','Abdominales','Oblicuos','Flexores de cadera','Aductores','Cuádriceps'];
 const back=['Hombro posterior','Espalda','Tríceps','Musculatura lumbar','Core profundo','Estabilidad pélvica','Glúteos','Abductores','Isquiotibiales','Gemelos','Sóleo'];
 const button=(name,position)=>`<button type="button" style="grid-area:${position}" class="muscle-chip ${coverage[name]?.coverage||'unknown'}" data-action="muscle-select" data-muscle="${esc(name)}" aria-pressed="${selectedMuscle===name}">${esc(name)}</button>`;
 const positions=[[ '1 / 1','2 / 2','1 / 3','2 / 1','3 / 2','3 / 3','4 / 2','5 / 2','5 / 3'],['1 / 1','2 / 2','2 / 3','3 / 2','3 / 1','4 / 2','4 / 1','4 / 3','5 / 2','6 / 1','6 / 3']];
 const check=data.checkIns?.[today];
 const recovery=check?.pain||check?.muscleFatigue>=4?'El registro de hoy aconseja moderar el esfuerzo.':check?.muscleFatigue!=null&&check?.sleep!=null?'Fatiga muscular registrada '+check.muscleFatigue+'/5. Úsala junto con el sueño y las molestias.':'Faltan datos de recuperación de hoy.';
 const next=Object.entries(data.plans).filter(([date,plan])=>date>=today&&!reportFor(data,date)&&plan.type==='gym'&&plan.exercises?.some(e=>groupsOf(e).primary.includes(selectedMuscle))).sort(([a],[b])=>a.localeCompare(b))[0];
 return `<section class="exercise"><h2>Equilibrio muscular</h2>
 <label>Periodo<select id="muscle-period">${[7,14,28].map(days=>`<option value="${days}" ${days===musclePeriod?'selected':''}>${days} días</option>`).join('')}</select></label>
 <div class="muscle-key">${Object.entries(coverageLabels).map(([key,label])=>`<span class="muscle-chip ${key}">${label}</span>`).join('')}</div>
 <div class="muscle-maps">${[['Frontal',front],['Posterior',back]].map(([side,names],view)=>`<section><h3>${side}</h3><div class="body-map">${names.map((name,i)=>button(name,positions[view][i])).join('')}</div></section>`).join('')}</div>
 <p>${Object.values(coverage).filter(row=>row.coverage==='covered').length} de ${Object.keys(coverage).length} grupos con estímulo suficiente.${due.length?' Prioridad · '+esc(due.map(row=>row.name).join(', '))+'.':''}</p>
 <div id="muscle-selection" tabindex="-1"><h3>${esc(active.name)} · ${coverageLabels[active.coverage]}</h3>
 <p>Último estímulo directo · ${active.last?esc(active.last)+' · hace '+active.elapsed+' días':'Sin registro'}.</p>
 <p>${active.direct} series directas · ${active.indirect} secundarias. Días con estímulo en 7, 14 y 28 días · ${[7,14,28].map(n=>active.frequencies[n]).join(' / ')}.</p>
 ${Object.entries(active.load).map(([unit,load])=>`<p>Carga acumulada · ${Math.round(load*10)/10} kg·rep ${unit==='por lado'?'por lado':unit==='total'?'totales':esc(unit)}</p>`).join('')}
 <p>Próximo estímulo directo · ${next?esc(next[0]+' · '+next[1].title):'Pendiente de planificar'}.</p>
 <p>${active.coverage==='unknown'?'Registra series de fuerza para estimar la cobertura.':active.coverage==='covered'?'Mantén el estímulo si la recuperación lo permite.':'Da prioridad a este grupo en una próxima sesión compatible con la recuperación.'} ${esc(recovery)}</p>
 ${active.history.length?`<ul>${active.history.map(item=>`<li>${esc(item.date+' · '+item.name)} · ${item.sets} series</li>`).join('')}</ul>`:''}</div></section>`;
}
function plyoPanel(){
 const rows=plyoHistory(data.reports);
 const jumps=rows.filter(row=>!row.coordination), coordination=rows.filter(row=>row.coordination);
 const weekly=Object.entries(jumps.reduce((weeks,row)=>{const start=weekDates(row.date)[0];weeks[start]=(weeks[start]||0)+row.contacts;return weeks;},{})).sort(([a],[b])=>b.localeCompare(a));
 const contacts=jumps.filter(row=>weekDates(today).includes(row.date)).reduce((sum,row)=>sum+row.contacts,0);
 const table=items=>items.length?`<div class="table-scroll"><table><thead><tr><th>Ejercicio y fecha</th><th>Series realizadas</th><th>Contactos</th><th>Técnica y tolerancia</th></tr></thead><tbody>${items.map(row=>`<tr><th>${esc(row.exercise.name)}<br>${esc(row.date)}</th><td>${esc(row.sets.map(s=>[s.reps!=null?s.reps+' rep.':'',s.seconds!=null?s.seconds+' s':'',s.weight!=null?s.weight+' '+(s.weightUnit==='por lado'?'kg/lado':'kg'):''].filter(Boolean).join(' · ')||'Serie registrada').join(' / '))}</td><td>${row.coordination?'—':row.contacts}</td><td>${esc([row.exercise.technique,row.exercise.landing,row.exercise.difficulty!=null?'Dificultad '+row.exercise.difficulty+'/5':'',row.exercise.painDuring?'Molestia durante: '+row.exercise.painDuring:'',row.exercise.painNextDay?'Día siguiente: '+row.exercise.painNextDay:''].filter(Boolean).join(' · ')||'Sin datos')}</td></tr>`).join('')}</tbody></table></div>`:'<p>Sin series registradas.</p>';
 return `<section class="exercise"><h2>Pliometría y coordinación</h2><p>${contacts} contactos esta semana · ${new Set(jumps.map(row=>row.date)).size} días de pliometría registrados.</p>${weekly.length?`<details><summary>Contactos por semana</summary><ul>${weekly.map(([start,total])=>`<li>${esc(start)} · ${total} contactos</li>`).join('')}</ul></details>`:''}<h3>Historial de pliometría</h3>${table(jumps)}<h3>Historial de coordinación</h3>${table(coordination)}</section>`;
}

data=continuePlanning(data,today).data;window.addEventListener('hashchange',()=>{if(location.hash==='#semana')week=today;render();});render();
