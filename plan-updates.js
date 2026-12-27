import {applySeason} from './season.js';
// Dated, explicit changes agreed with the owner, separate from training reports.
const e=(name,sets,reps,note,extra={})=>({name,sets,reps,weight:null,unit:'total',warmup:'',note,...extra});
export const planRevision='week-2026-11-09-r2';
export const revisedWeek={
 '2026-11-09':{type:'rest',title:'Descanso',details:'Recuperación.'},
 '2026-11-10':{type:'gym',sport:'hybrid',title:'HYATLON · familiarización y transición',details:'Sesión técnica, sin fallo ni fatiga importante antes del fin de semana. Calentamiento: 6–8 min de trote suave y movilidad, según el plan anterior. Remo: 500 m, 250 m suaves + 250 m a ritmo controlado. Descansa 60–90 s entre tandas de farmer carry. Las cargas quedan a elección según técnica y sensaciones; no se fuerza el peso de competición.',exercises:[
  e('Remo · ergómetro',1,null,'Familiarización: 250 m suaves + 250 m a ritmo controlado.',{distanceMeters:500,kind:'ergometer'}),
  e('Farmer carry',3,null,'Primera tanda ligera; segunda y tercera acercándote progresivamente a la carga de competición solo si la manejas bien. Descansa 60–90 s.',{distanceMeters:30,unit:'por mano'}),
  e('Goblet lunges',2,8,'8 pasos por tanda. Primera ligera y segunda moderada; no fuerces 20 kg si no estás habituado.',{lowerBody:true}),
  e('Transición a carrera',1,null,'800 m suaves inmediatamente después de la última tanda de zancadas.',{distanceMeters:800,kind:'run'}),
  e('Wall balls',2,8,'Técnica, profundidad de sentadilla y coordinación del lanzamiento.'),
  e('Vuelta a la calma',1,null,'Caminar y movilidad suave durante 5 minutos.',{unit:'segundos',durationSeconds:300}),
 ]},
 '2026-11-11':{type:'rest',title:'Descanso',details:'Descanso habitual, sueño y recuperación.'},
 '2026-11-12':{type:'run',title:'Activación precompetición · running suave',distanceKm:3,maxDistanceKm:4,intensity:'suave',details:'Objetivo: activar. RPE 2–3/10.\n5 min caminando y movilidad dinámica de tobillos, caderas y rodillas.\n3–4 km de carrera totalmente conversacional, sin perseguir ritmo ni pulsaciones.\n3 progresivos de 15 s solo si las piernas están frescas, de forma gradual y sin esprintar. Recupera caminando 60–90 s.\nTermina con 3–5 min caminando y movilidad suave.'},
 '2026-11-13':{type:'rest',title:'Descanso previo a la competición',details:'Descanso, hidratación, alimentación y sueño. Sin añadir fuerza pesada.'},
 '2026-11-14':{type:'run',sport:'hybrid',distanceKm:6,intensity:'carrera',title:'HYATLON',details:'Competición confirmada: HYATLON por parejas mixtas. Según el plan previo, seis tramos de 1 km de carrera intercalados con remo, farmer carry, goblet lunges, burpee broad jumps, slam ball step box over y wall balls. Mantén el reparto acordado con tu pareja. Registra las distancias y tiempos reales; no se asigna un ritmo objetivo de running a una prueba híbrida. Conserva margen para recuperar de cara al domingo.'},
 '2026-11-15':{type:'run',intensity:'carrera',distanceKm:10,title:'10K · Sagunto',details:'10 km el día después del HYATLON. Decide el esfuerzo según recuperación, fatiga y sensaciones del sábado; no se fija un intento de marca automático.'},
};
const recoveryRevision='week-2026-12-14-r1';
const recoveryWeek={
 '2026-12-14':{type:'rest',title:'Descanso',details:'Prioriza la recuperación después de la media maratón.'},
 '2026-12-15':{type:'gym',title:'Gimnasio · tren superior moderado',details:'Usa cargas conocidas y mantén margen. Evita la fuerza exigente de piernas.',exercises:[
  e('Jalón al pecho',2,10,'Intensidad moderada. Conserva margen.',{maxReps:12}),
  e('Remo en máquina',2,10,'Intensidad moderada. Conserva margen.',{maxReps:12}),
  e('Press de pecho convergente',2,10,'Intensidad moderada. Conserva margen.',{maxReps:12}),
 ]},
 '2026-12-16':{type:'rest',title:'Descanso',details:'Continúa con la recuperación.'},
 '2026-12-17':{type:'run',title:'Running suave · 4–5 km',distanceKm:4,maxDistanceKm:5,intensity:'suave',details:'Ritmo conversacional. Acorta o descansa si las piernas siguen fatigadas.'},
 '2026-12-18':{type:'swim',title:'Natación suave · opcional',intensity:'suave',details:'Técnica de crol y ritmo cómodo si te encuentras recuperado.'},
 '2026-12-19':{type:'rest',title:'Descanso o movilidad',details:'Movilidad suave si te resulta cómoda.'},
 '2026-12-20':{type:'run',title:'Running suave · 6–8 km',distanceKm:6,maxDistanceKm:8,intensity:'suave',details:'Ritmo conversacional. Ajusta la distancia a tu recuperación. No compenses sesiones perdidas.'},
};

const upperBodyDate='2026-12-15';
const upperBodyRevision='upper-body-2026-12-15-r1';
const upperBodyPlan={
 type:'gym',sport:'strength',title:'Fuerza de tren superior',
 details:'Sesión realizada el martes 15 de diciembre.',
 exercises:[
  e('Jalón al pecho',3,12,'',{weight:45}),
  e('Press vertical convergente',3,12,'',{weight:40}),
  e('Remo en máquina',3,12,'',{weight:40}),
  e('Press de hombros en máquina',3,10,'',{weight:10,unit:'por lado'}),
  e('Elevaciones laterales',2,12,'',{weight:5,unit:'por lado'}),
  e('Tríceps en polea',2,12,'',{weight:25}),
  e('Bíceps en polea',2,10,'',{weight:30}),
  e('Plancha',3,null,'',{unit:'segundos',durationSeconds:45}),
 ],
};

function applyUpperBodyCorrection(data){
 if(data.planUpdates[upperBodyRevision])return;
 const previous=data.plans[upperBodyDate];
 if(previous){
  data.planArchive??={};
  data.planArchive[upperBodyRevision]={[upperBodyDate]:structuredClone(previous)};
 }
 const plan={...structuredClone(upperBodyPlan),source:'agreed',revision:upperBodyRevision};
 data.plans[upperBodyDate]=plan;
 const existing=data.reports.find(report=>report.date===upperBodyDate);
 const exercises=plan.exercises.map(exercise=>({
  ...exercise,actualWarmup:existing?.exercises?.find(item=>item.name===exercise.name)?.actualWarmup??'',
  actualSets:Array.from({length:exercise.sets},()=>({
   weight:exercise.weight,reps:exercise.reps,seconds:exercise.durationSeconds??null,
  })),
 }));
 const performed={date:upperBodyDate,type:'gym',sport:'strength',title:plan.title,status:'completed',exercises};
 if(existing)Object.assign(existing,performed);
 else data.reports.push({id:'gym-2026-12-15',origin:'manual',planned:structuredClone(previous||plan),...performed});
 data.planUpdates[upperBodyRevision]=true;
}


const returnRevision='return-2026-12-28-r1';
const returnDate='2026-12-27';
const referenceExercise = (name,sets,reps,weight,extra={})=>e(name,sets,reps,'Conserva margen y buena técnica.',{weight,...extra});
export const januaryStrength={
 upper:[
  referenceExercise('Jalón al pecho',3,12,45),
  referenceExercise('Press vertical convergente',3,12,40),
  referenceExercise('Remo en máquina',3,12,40),
  referenceExercise('Press de hombros en máquina',3,10,10,{unit:'por lado',maxReps:12}),
  referenceExercise('Elevaciones laterales',2,12,5,{unit:'por lado',maxReps:15}),
  referenceExercise('Tríceps en polea',2,12,25),
  referenceExercise('Bíceps en polea',2,10,30,{maxReps:12}),
  referenceExercise('Plancha',3,null,null,{unit:'segundos',durationSeconds:45}),
  referenceExercise('Dead bug',2,10,null,{unit:'peso corporal',note:'10 por lado. Mantén la zona lumbar estable.'}),
 ],
 lower:[
  referenceExercise('Press de piernas',2,10,40,{lowerBody:true,maxReps:12,warmup:'Una serie suave de aproximación.'}),
  referenceExercise('Peso muerto rumano',2,10,7.5,{unit:'por lado',lowerBody:true,maxReps:14,warmup:'Una serie con la barra. Introduce su peso si lo conoces.'}),
  referenceExercise('Elevaciones de pelvis',3,12,null,{unit:'peso corporal',lowerBody:true,maxReps:15}),
  referenceExercise('Abducción de cadera en máquina',2,12,60,{lowerBody:true,maxReps:15}),
  referenceExercise('Step-ups',2,8,null,{unit:'peso corporal',lowerBody:true,note:'8 por lado. Baja de forma controlada y evita impulsarte con la pierna de atrás.'}),
  referenceExercise('Elevaciones de sóleo sentado',2,15,10,{lowerBody:true}),
  referenceExercise('Jalón al pecho',2,12,45),
  referenceExercise('Press inclinado convergente de placas',2,12,40),
  referenceExercise('Plancha lateral',2,null,null,{unit:'segundos',durationSeconds:30,note:'30 s por lado.'}),
 ],
};
export const returnWeek={
 '2026-12-28':{type:'run',title:'Rodaje suave · 4 km si estás recuperado',details:'Empieza 5 min suave. Completa 4 km a 6:20–6:45/km y a esfuerzo conversacional. Termina con unos minutos de caminata. Si notas fatiga o molestias con las plantillas, sustituye por descanso o movilidad.',distanceKm:4,intensity:'suave',durationMinutes:30},
 '2026-12-29':{type:'gym',title:'Fuerza · tren superior y core',details:'Calienta y haz una serie ligera antes del primer ejercicio de cada grupo. Usa las cargas como referencias y conserva 2–3 RIR.',exercises:januaryStrength.upper,durationMinutes:55},
 '2026-12-30':{type:'run',title:'Calidad · 3 × 500 m',details:'Calienta con 2 km suaves. Haz 3 × 500 m a 5:15–5:25/km, con 2 min de trote entre repeticiones. Termina con 1 km suave. Si tienes fatiga, haz en su lugar un rodaje fácil a esfuerzo conversacional.',distanceKm:4.5,intensity:'series',durationMinutes:35},
 '2026-12-31':{type:'gym',title:'Fuerza · tren inferior y pelvis',details:'Empieza con movilidad y series de aproximación. Usa cargas moderadas y reduce el volumen si persiste la fatiga del miércoles.',exercises:januaryStrength.lower,durationMinutes:55},
 '2027-01-01':{type:'rest',title:'Descanso',details:'Recuperación y movilidad cómoda si te apetece.'},
 '2027-01-02':{type:'swim',title:'Natación en piscina · 1.000 m',details:'200 m suaves. 4 × 50 m de técnica con 20 s de pausa, alternando exhalación bajo el agua y deslizamiento. 4 × 100 m de crol cómodo con 25 s de pausa. 200 m suaves para terminar.',distanceKm:1,intensity:'suave',durationMinutes:35},
 '2027-01-03':{type:'run',title:'Tirada larga suave · 8–10 km',details:'Empieza con 10 min muy suaves. Completa 8 km a esfuerzo conversacional y amplía hasta 10 km solo si has tolerado la carga semanal y estás recuperado. Referencia 6:10–6:45/km. Termina a ritmo fácil.',distanceKm:8,maxDistanceKm:10,intensity:'suave',durationMinutes:65},
};
function applyReturnPlan(data){
 if(data.planUpdates[returnRevision])return;
 const report=data.reports.find(item=>item.date===returnDate);
 const measured={distance:7.01,duration:'43:15',pace:'6:10',heartRate:157,elevation:11,calories:553};
 if(!report){
  data.reports.push({id:'run-2026-12-27',date:returnDate,type:'run',title:'Rodaje aeróbico de vuelta',status:'completed',origin:'manual',...measured});
 }else if(report.type==='run'&&report.status==='completed'){
  for(const [key,value] of Object.entries(measured))if(report[key]==null||report[key]==='')report[key]=value;
 }
 const profile=data.profile;
 if(profile){
  profile.athlete={name:'Pau',heightCm:183,referenceWeightKg:85,...profile.athlete,watch:'Suunto Run 2'};
  profile.benchmarks??=[];
  for(const [label,time] of [['5K','25:47'],['10K','54:14']]){
   if(!profile.benchmarks.some(mark=>mark.label===label))profile.benchmarks.push({label,time});
  }
  profile.temporaryAvailability??={from:'2026-12-28',through:'2027-01-31',days:{1:{rest:false},3:{rest:false}}};
  profile.goals??=[];
  for(const [title,status] of [['5K sub-24','Potencial'],['10K sub-50','Potencial'],['Media maratón sub-1h55','Potencial'],['Media maratón sub-1h50','Aspiración'],['Nadar 1.500 m continuos con comodidad','Potencial']]){
   if(!profile.goals.some(goal=>goal.title===title))profile.goals.push({title,status});
  }
 }
 reviseWeek(data,returnRevision,returnWeek);
}

function reviseWeek(next,revision,week){
 if(next.planUpdates[revision])return false;
 next.planArchive??={};
 const archive=next.planArchive[revision]??={};
 for(const [date,plan] of Object.entries(week)){
  if(next.reports.some(report=>report.date===date))continue;
  if(next.plans[date])archive[date]=structuredClone(next.plans[date]);
  next.plans[date]={...structuredClone(plan),source:'agreed',revision};
 }
 const firstDay=Object.keys(week)[0];
 if(next.drafts?.[firstDay]){
  archive.draft=structuredClone(next.drafts[firstDay]);
  delete next.drafts[firstDay];
 }
 next.planUpdates[revision]=true;
 return true;
}

export function applyPlanUpdates(data){
 const next=structuredClone(data);
 next.planUpdates??={};
 const novemberUpdated=reviseWeek(next,planRevision,revisedWeek);
 const events=next.profile?.events;
 if(novemberUpdated&&events){
  const race=events.find(e=>e.date==='2026-11-15');
  if(race)Object.assign(race,{name:'10K · Sagunto',distanceKm:10,confirmed:true});
  else events.push({date:'2026-11-15',name:'10K · Sagunto',distanceKm:10,confirmed:true});
  if(!events.some(e=>e.date==='2026-11-14'))events.push({date:'2026-11-14',name:'HYATLON',sport:'hybrid',distanceKm:6,confirmed:true});
 }
 reviseWeek(next,recoveryRevision,recoveryWeek);
 applyUpperBodyCorrection(next);
 applySeason(next);
 applyReturnPlan(next);
 return next;
}
