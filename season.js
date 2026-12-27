export const triathlonDistances={
 supersprint:{swim:400,bike:7.2,run:3},
 sprint:{swim:750,bike:21,run:4.8},
 olympic:{swim:1500,bike:36,run:9.7},
};
const circuit=[
 ['01-17','27 Carrera Popular Galápagos 3F',null,'C'],
 ['01-31','12 Carrera Never Stop Running «Nunca te rindas»',5,'B'],
 ['02-14','8ª Volta a Peu Runners Ciutat de València',5,'B'],
 ['04-10','8ª Volta a Peu per la Discapacitat',5,'C'],
 ['05-09','12ª Carrera José Antonio Redolat',5,'C'],
 ['05-30','9ª Carrera Marta Fernández de Castro',5,'C'],
 ['09-19','Volta a Peu als Barris de Sant Marcel·lí i Sant Isidre contra la violència de gènere',null,''],
 ['10-03','17ª Volta a Peu de les Falles',null,''],
];
export const seasonEvents=[
 ...circuit.map(([date,name,distanceKm,priority])=>({id:'circuit-'+date,date:'2027-'+date,name,distanceKm,priority,confirmed:false,status:'provisional',sport:'run',homologated:distanceKm===5})),
 {id:'nantes-2027',date:'2027-04-25',name:'Media Maratón de Nantes',location:'Nantes, Francia',sport:'run',distanceKm:21.0975,confirmed:true,status:'confirmed',priority:'A'},
 {id:'mtri-valencia-2027',date:'2027-06-12',endDate:'2027-06-13',name:'Mediterránea Triatlón Valencia',sport:'triathlon',distanceKm:47.2,modality:'olympic',confirmed:false,status:'provisional',priority:'A',evaluationDate:'2027-01-13',registrationDate:'2027-01-14'},
];
const strength=[
 ['Press de piernas',40,'total',10,12,[10,10],'1 × 10'],
 ['Peso muerto rumano',7.5,'por lado',10,12,[10,14],'1 × 10 solo barra'],
 ['Elevaciones de pelvis',null,'peso corporal',12,15,[12,12,12]],
 ['Abducción de cadera en máquina',60,'total',12,15,[12,15]],
 ['Step-ups',null,'por lado',8,12,[8,8]],
 ['Elevaciones de sóleo sentado',10,'total',12,20,[15,15]],
 ['Jalón al pecho',45,'total',10,12,[12,12,12]],
 ['Press inclinado convergente de placas',40,'total',10,12,[12,12]],
 ['Press vertical convergente',40,'total',10,12,[12,12,12]],
 ['Remo en máquina',40,'total',10,12,[12,12,12]],
 ['Press de hombros en máquina',10,'por lado',10,12,[10,10,10]],
 ['Elevaciones laterales',5,'por lado',10,15,[10,14]],
 ['Elevaciones de gemelos en máquina',7.5,'total',12,15,[12,12]],
 ['Plancha lateral',null,'segundos por lado',30,45,[30,30]],
];
export const seasonReferences={
 swim:[{paceSeconds:133,origin:'Última sesión comunicada',context:'Entrenamiento'},
       {paceSeconds:188,origin:'Supersprint de Castellón 2026',context:'Competición'}],
 bike:[{speed:27.13,origin:'Supersprint de Castellón 2026',context:'Competición corta'}],
 running:[{date:'2026-10-25',officialSeconds:7158,origin:'Media Maratón de Valencia'},
          {date:'2026-12-13',officialSeconds:7057,watchSeconds:7064,stravaSeconds:6947,origin:'Media Maratón de Sevilla'}],
 strength:strength.map(([name,weight,unit,min,max,sets,warmup])=>({name,weight,unit,min,max,sets,warmup,origin:'Sesiones comunicadas el 14/12/2026, fecha de realización sin indicar'})),
 additionalStrengthSets:[{name:'Jalón al pecho',weight:45,unit:'total',sets:[12,12],session:'Tren inferior y complementario'}],
};
export function applySeason(data){
 const revision='season-2027-r1';
 if(data.planUpdates?.[revision]||!data.profile)return;
 const {profile}=data;
 for(const event of seasonEvents){
  const found=profile.events.find(old=>old.id===event.id||old.date===event.date&&old.name===event.name);
  if(found)Object.assign(found,{...event,...found});
  else profile.events.push(structuredClone(event));
 }
 profile.references2027??=structuredClone(seasonReferences);
 (data.planUpdates??={})[revision]=true;
}

export function phaseFor(date){
 if(date<'2026-12-14'||date>'2027-06-13')return null;
 const phases=[
  ['2026-12-20','Recuperación tras Sevilla'],
  ['2027-01-31','Continuidad y base aeróbica'],
  ['2027-02-28','Base aeróbica e introducción del ciclismo si está disponible'],
  ['2027-03-31','Resistencia, velocidad y umbral'],
  ['2027-04-17','Preparación específica de Nantes'],
  ['2027-04-25','Descarga y Media Maratón de Nantes'],
  ['2027-05-04','Recuperación tras Nantes'],
  ['2027-05-31','Triatlón específico y transiciones'],
  ['2027-06-11','Puesta a punto del triatlón'],
  ['2027-06-13','Mediterránea Triatlón Valencia'],
 ];
 return phases.find(([end])=>date<=end)[1];
}

export function estimateTriathlon(modality,{swimPace,bikeSpeed,runPace,t1,t2}){
 const distances=triathlonDistances[modality];
 if(!distances||![swimPace,bikeSpeed,runPace].every(v=>Number.isFinite(v)&&v>0)||![t1,t2].every(v=>Number.isFinite(v)&&v>=0))return null;
 const segments=[distances.swim/100*swimPace,t1,distances.bike/bikeSpeed*3600,t2,distances.run*runPace];
 const total=segments.reduce((n,v)=>n+v,0);
 return {segments,total,percent:segments.map(v=>v/total*100)};
}

export function triathlonAssessment(reports,end='2027-01-13'){
 const recent=reports.filter(r=>r.date>='2026-12-21'&&r.date<=end&&r.status==='completed');
 const max=(rows,metric)=>Math.max(0,...rows.map(row=>Number(row[metric])||0));
 const swim=recent.filter(r=>r.type==='swim');
 const bike=recent.filter(r=>r.type==='bike'&&r.rpe!=null&&r.rpe<=6);
 const run=recent.filter(r=>r.type==='run'&&r.rpe!=null&&r.rpe<=6);
 const measures=[max(swim,'continuousMeters'),max(swim,'distance')*1000,max(bike,'distance'),max(run,'distance')];
 const concerns=recent.some(r=>r.feeling==='Molestias'||r.feeling==='Cansado');
 const recommendation=!recent.length?'Faltan registros para recomendar una modalidad.':
  !concerns&&measures.every((value,i)=>value>=[500,1000,25,8][i])?'Valora el olímpico si la recuperación y la disponibilidad son sostenibles.':
  'Valora sprint como opción conservadora. Revisa las métricas que faltan y la recuperación antes de decidir.';
 return {measures,recommendation,count:recent.length};
}

export function competitionPlan(date,plan,events){
 const active=events.filter(e=>e.confirmed&&e.priority&&e.status!=='cancelled'&&(!e.endDate||e.competitionDay)).map(e=>({...e,date:e.competitionDay||e.date}));
 const exact=active.find(e=>e.date===date);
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
 if(!plan||plan.type==='rest'||plan.eventId)return null;
 const intense=['series','tempo','umbral','tirada larga','intenso','carrera'].includes(plan.intensity);
 const legs=plan.type==='plyo'||plan.type==='gym'&&(!plan.exercises?.length||plan.exercises.some(e=>e.lowerBody));
 const race=active.find(e=>{
  const delta=(Date.parse(e.date)-Date.parse(date))/86400000;
  return (e.priority==='A'&&delta>=-3&&delta<=6)||(e.priority==='B'&&delta>=-1&&delta<=3)||(e.priority==='C'&&delta===1&&legs);
 });
 if(!race||(!intense&&!legs))return null;
 return {type:'rest',title:'Recuperación · '+race.name,details:'Se retira el trabajo exigente de piernas o de resistencia en este día para proteger la competición y su recuperación.'};
}
