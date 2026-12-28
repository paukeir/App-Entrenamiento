const drill=(name,reps,details)=>({name,sets:2,reps,unit:'contactos',weight:null,warmup:'',note:details});
export const plyometricExercises=[
 drill('Pogo jumps',10,'Busca contactos breves con el suelo y elasticidad de tobillo. Salta bajo, con rodillas suaves. Evita hundirte en cada apoyo.'),
 drill('Saltos verticales controlados',5,'Practica la extensión de cadera y rodillas. Aterriza suave y estabiliza antes de repetir. Evita juntar las rodillas al caer.'),
 drill('Saltos laterales con ambos pies',8,'Entrena el control lateral con saltos cortos a ambos lados de la línea. Mantén el tronco estable. Evita aumentar la amplitud a costa del control.'),
];
export function plyometricProgression(report){
 const exercises=report?.exercises||[];
 const contacts=exercises.flatMap(e=>e.actualSets||[]).reduce((sum,set)=>sum+(set.contacts||0),0);
 if(!contacts)return 'Registra los contactos para tener una referencia de carga.';
 const tolerated=report.status==='completed'&&report.rpe!=null&&report.rpe<=6&&exercises.every(e=>
   e.technique==='buena'&&e.painDuring==='no'&&e.painNextDay==='no'&&e.actualSets.length===e.sets&&e.actualSets.every(s=>s.contacts!=null&&s.reps>=e.reps));
 return tolerated?`${contacts} contactos tolerados. Consolida la carga. Si se repite la buena tolerancia, valora cambiar solo los contactos o la dificultad.`:
 `${contacts} contactos registrados. Mantén o reduce la carga hasta confirmar la técnica, el esfuerzo y la ausencia de molestias al día siguiente.`;
}

export function adjustPlyometricPlan(plan,reports,before,{hold=false}={}){
 const completed=reports.filter(r=>r.type==='plyo'&&r.date<before&&r.status!=='skipped').sort((a,b)=>b.date.localeCompare(a.date)).slice(0,2);
 const confirmed=completed.filter(r=>plyometricProgression(r).includes('contactos tolerados'));
 if(hold||confirmed.length<2)return {...plan,details:plan.details+' Repite la dosis tolerada o descansa si faltan datos de recuperación.'};
 const latest=confirmed[0];
 const contacts=latest.exercises.flatMap(e=>e.actualSets).reduce((sum,set)=>sum+(set.contacts||0),0);
 return {...plan,rationale:'Dos sesiones toleradas con técnica y recuperación registradas. Mantén una sesión semanal y considera añadir hasta dos contactos al total como único cambio.',
  details:plan.details+' Última dosis tolerada: '+contacts+' contactos. Cualquier incremento requiere revisar sensaciones y técnica.'};
}
