const strength = (name, primary, secondary, equipment, note, options={})=>({
 name, primary:primary.split('|'), secondary:secondary?secondary.split('|'):[], equipment, note,
 sets:2,reps:10,maxReps:12,unit:'total',weight:null,warmup:'',...options,
});
const bodyweight={unit:'peso corporal'};
const timed={unit:'segundos',reps:null,durationSeconds:30,maxReps:null};
const leg={lowerBody:true};
export const strengthCatalog=[
 strength('Jalón al pecho','Espalda','Bíceps','Polea','Tira con los codos hacia abajo y evita balancear el tronco.'),
 strength('Press vertical convergente','Pecho','Tríceps|Hombro anterior','Máquina','Ajusta el asiento y controla el regreso.'),
 strength('Remo en máquina','Espalda','Bíceps|Hombro posterior','Máquina','Lleva los codos atrás sin elevar los hombros.'),
 strength('Press de hombros en máquina','Hombro anterior','Tríceps|Hombro lateral','Máquina','Mantén las costillas controladas.',{unit:'por lado'}),
 strength('Elevaciones laterales','Hombro lateral','Hombro anterior','Mancuernas','Eleva los brazos sin impulso.',{unit:'por lado'}),
 strength('Pájaros con mancuernas','Hombro posterior','Espalda','Mancuernas','Inclina el torso y abre los brazos sin encoger los hombros.',{unit:'por lado'}),
 strength('Tríceps en polea','Tríceps','','Polea','Mantén los codos cerca del cuerpo.'),
 strength('Bíceps en polea','Bíceps','','Polea','Flexiona el codo con el tronco quieto.'),
 strength('Press de piernas','Cuádriceps|Glúteos','Isquiotibiales','Prensa','Mantén la pelvis apoyada y dirige las rodillas hacia los pies.',leg),
 strength('Peso muerto rumano','Isquiotibiales|Glúteos','Musculatura lumbar|Core profundo','Barra','Lleva la cadera atrás, con la carga cerca del cuerpo.',{...leg,unit:'por lado'}),
 strength('Peso muerto unilateral','Isquiotibiales|Glúteos','Estabilidad pélvica|Musculatura lumbar','Mancuernas','Haz bisagra sobre una pierna sin girar la pelvis.',{...leg,perSide:true}),
 strength('Flexión de cadera con kettlebell en el pie','Flexores de cadera','Abdominales|Estabilidad pélvica','Kettlebell','Sujétate a un apoyo y eleva la rodilla con el pie controlado.',{...leg,perSide:true}),
 strength('Step-up runner con elevación de rodilla','Cuádriceps|Glúteos','Flexores de cadera|Estabilidad pélvica','Escalón','Sube con la pierna de apoyo, eleva la otra rodilla y baja con control.',{...leg,...bodyweight,perSide:true}),
 strength('Zancadas con barra','Cuádriceps|Glúteos','Aductores|Estabilidad pélvica','Barra','Da una zancada estable y conserva el control del tronco.',{...leg,unit:'por lado',perSide:true}),
 strength('Zancadas con mancuernas','Cuádriceps|Glúteos','Aductores|Estabilidad pélvica','Mancuernas','Baja en vertical y empuja desde el pie delantero.',{...leg,unit:'por lado',perSide:true}),
 strength('Elevaciones de gemelos de pie','Gemelos','Sóleo','Apoyo o máquina','Eleva el talón y baja lentamente.',leg),
 strength('Elevaciones de gemelos unilaterales','Gemelos','Sóleo|Estabilidad pélvica','Escalón o apoyo','Apóyate si es necesario y mantén la rodilla casi extendida.',{...leg,...bodyweight,perSide:true}),
 strength('Elevaciones de sóleo sentado','Sóleo','Gemelos','Máquina o carga','Con la rodilla flexionada, eleva el talón sin rebotes.',leg),
 strength('Sentadilla búlgara','Cuádriceps|Glúteos','Aductores|Estabilidad pélvica','Banco','Apoya el pie posterior y baja controlando la rodilla delantera.',{...leg,perSide:true}),
 strength('Hip thrust con barra','Glúteos','Isquiotibiales|Core profundo','Barra y banco','Extiende la cadera sin arquear la espalda.',{...leg,unit:'por lado'}),
 strength('Puente de glúteos unilateral','Glúteos|Estabilidad pélvica','Isquiotibiales|Core profundo','Esterilla','Eleva la pelvis manteniendo ambos lados nivelados.',{...leg,...bodyweight,perSide:true}),
 strength('Elevaciones de pelvis','Glúteos','Isquiotibiales|Estabilidad pélvica','Esterilla','Eleva la pelvis sin extender la zona lumbar.',{...leg,...bodyweight}),
 strength('Abducción de cadera en máquina','Abductores','Estabilidad pélvica|Glúteos','Máquina','Abre las piernas sin impulso y controla el cierre.',leg),
 strength('Abducción de cadera','Abductores','Estabilidad pélvica|Glúteos','Banda o polea','Separa la pierna sin desplazar el tronco.',{...leg,perSide:true}),
 strength('Descenso controlado desde escalón (step-down)','Cuádriceps|Estabilidad pélvica','Glúteos|Abductores','Escalón bajo','Toca el suelo con el talón libre sin dejar caer la pelvis.',{...leg,...bodyweight,perSide:true}),
 strength('Presión de aductores con pelota','Aductores','Estabilidad pélvica','Pelota blanda','Presiona de forma progresiva sin provocar molestias.',{...leg,...timed}),
 strength('Press Pallof','Oblicuos|Core profundo','Estabilidad pélvica','Polea o banda','Extiende los brazos sin dejar que el tronco rote.',{perSide:true,core:true}),
 strength('Plancha frontal','Abdominales|Core profundo','Estabilidad pélvica','Esterilla','Mantén costillas y pelvis alineadas.',{...timed,core:true}),
 strength('Plancha lateral','Oblicuos|Estabilidad pélvica','Abductores|Core profundo','Esterilla','Mantén cadera, hombro y tobillo alineados.',{...timed,perSide:true,core:true}),
 strength('Dead bug','Abdominales|Core profundo','Estabilidad pélvica','Esterilla','Estira brazo y pierna contrarios sin arquear la espalda.',{...bodyweight,perSide:true,core:true}),
 strength('Extensión lumbar controlada','Musculatura lumbar','Glúteos|Core profundo','Banco de extensiones','Haz una bisagra corta manteniendo la columna neutra.',{...bodyweight,core:true}),
 strength('Bird dog','Core profundo|Estabilidad pélvica','Musculatura lumbar|Glúteos','Esterilla','Extiende brazo y pierna contrarios sin girar la pelvis.',{...bodyweight,perSide:true,core:true}),
 strength('Crunch abdominal','Abdominales','Oblicuos','Esterilla','Acerca las costillas a la pelvis sin tirar del cuello.',{...bodyweight,core:true}),
 strength('Crunch en polea','Abdominales','Oblicuos','Polea','Flexiona el tronco sin mover las caderas.',{core:true}),
 strength('Crunch en máquina','Abdominales','Oblicuos','Máquina','Mantén la pelvis estable y controla la vuelta.',{core:true}),
 strength('Crunch inverso','Abdominales','Flexores de cadera','Esterilla','Enrolla la pelvis sin balancear las piernas.',{...bodyweight,core:true}),
 strength('Elevaciones de rodillas','Abdominales|Flexores de cadera','Core profundo','Barra o respaldo','Eleva las rodillas sin impulso.',{...bodyweight,core:true}),
 strength('Elevaciones de piernas','Abdominales|Flexores de cadera','Core profundo','Esterilla o barra','Reduce el recorrido si se arquea la zona lumbar.',{...bodyweight,core:true}),
 strength('Farmer walk','Core profundo','Espalda|Oblicuos','Mancuernas','Camina erguido y evita balancearte.',{...timed,core:true}),
 strength('Suitcase carry','Oblicuos|Core profundo','Estabilidad pélvica','Mancuerna','Camina con una carga en una mano sin inclinarte.',{...timed,perSide:true,core:true}),
 strength('Rueda abdominal','Abdominales|Core profundo','Hombro anterior','Rueda abdominal','Acorta el recorrido y mantén control lumbar.',{...bodyweight,core:true}),
];

const plyo=(name,level,reps,note,options={})=>({
 name,level,category:'plyo',sets:2,reps,unit:'contactos',weight:null,warmup:'',restSeconds:60,
 objective:'Reactividad y control del aterrizaje',note,...options,
});
export const plyoCatalog=[
 plyo('Pogo jumps con ambos pies','Inicial',10,'Salta bajo desde los tobillos. Mantén las rodillas suaves y el apoyo silencioso.'),
 plyo('Saltos verticales controlados','Inicial',5,'Impúlsate con ambos pies. Aterriza suave y estabiliza antes de repetir.'),
 plyo('Saltos laterales sobre una línea con ambos pies','Inicial',8,'Salta una línea corta y mantén las rodillas alineadas.'),
 plyo('Saltos hacia delante y atrás sobre una línea','Inicial',6,'Cruza la línea con saltos pequeños. Controla el regreso.'),
 plyo('Saltos de sentadilla sin peso','Inicial',5,'Parte de una sentadilla corta y frena la caída antes de repetir.'),
 plyo('Saltos cortos hacia delante','Inicial',5,'Aterriza con ambos pies, estabiliza y repite.',{measureDistance:true}),
 plyo('Saltos a cajón bajo','Inicial',5,'Salta al cajón con ambos pies, estabiliza y baja dando un paso.',{measureHeight:true}),
 plyo('Saltos verticales desde banco sin peso','Inicial',5,'Parte sentado sin impulso previo. Aterriza suave.',{measureHeight:true}),
 plyo('Pogo jumps unipodales','Intermedio',5,'Salta bajo sobre un pie y evita inclinar la pelvis.',{perSide:true}),
 plyo('Saltos laterales a una pierna','Intermedio',5,'Salta lateralmente y estabiliza cada apoyo.',{perSide:true}),
 plyo('Saltos hacia delante a una pierna','Intermedio',5,'Usa una distancia corta y aterriza sobre el mismo pie.',{perSide:true,measureDistance:true}),
 plyo('Saltos de patinador (skater jumps)','Intermedio',6,'Alterna apoyos laterales y controla cada caída.'),
 plyo('Saltos alternos en zancada','Intermedio',6,'Cambia de pierna en el aire y mantén la recepción estable.'),
 plyo('Multisaltos hacia delante','Intermedio',5,'Encadena saltos cortos con apoyos suaves.',{measureDistance:true}),
 plyo('Saltos reactivos sobre obstáculos bajos','Intermedio',5,'Pasa cada obstáculo con baja amplitud y control.',{measureHeight:true}),
 plyo('Step-up explosivo con elevación de rodilla','Intermedio',5,'Sube rápido, baja con control y evita perder la alineación.',{perSide:true,measureHeight:true}),
 plyo('Saltos verticales desde banco con carga ligera','Intermedio',5,'Parte sentado y usa carga solo si controlas la recepción.',{measureWeight:true,measureHeight:true}),
 plyo('Sentadilla búlgara con salto','Avanzado',4,'Mantén el pie posterior apoyado y aterriza sobre la pierna delantera.',{perSide:true,measureWeight:true}),
 plyo('Saltos laterales en sentadilla búlgara','Avanzado',4,'Con el pie posterior fijo, desplaza poco el apoyo delantero.',{perSide:true}),
 plyo('Drop jumps','Avanzado',4,'Desciende dando un paso y rebota con control. Registra el apoyo reactivo y la recepción final.',{measureHeight:true,contactsPerRep:2}),
 plyo('Depth jumps','Avanzado',4,'Baja dando un paso, absorbe y salta. Prioriza la alineación de rodillas.',{measureHeight:true,contactsPerRep:2}),
 plyo('Multisaltos unipodales','Avanzado',4,'Encadena saltos sobre un pie con recorrido corto.',{perSide:true,measureDistance:true}),
 plyo('Saltos de sentadilla con carga','Avanzado',4,'Usa una carga controlable y frena la caída antes de repetir.',{measureWeight:true}),
 plyo('Saltos reactivos consecutivos a una pierna','Avanzado',4,'Encadena apoyos breves y conserva la alineación.',{perSide:true}),
 plyo('Bounds o zancadas explosivas','Avanzado',5,'Alterna piernas con impulsos largos y recepción controlada.',{measureDistance:true}),
 ...[
  ['Escalones laterales · abrir y cerrar piernas',true],
  ['Escalón central · juntar arriba y separar abajo',true],
  ['Skipping bajo',false],['Skipping alto',false],
  ['Carrera con pasos rápidos',false],['Escalera de agilidad',false],
 ].map(([name,measureHeight])=>plyo(name,'Coordinación',null,'Practica el patrón a velocidad controlable y mantén apoyos precisos.',{category:'coordination',objective:'Coordinación y velocidad de pies',measureHeight,measureDuration:true,durationSeconds:20})),
];
export const initialPlyo=plyoCatalog.slice(0,3);
export const normalizeExercise=name=>String(name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const aliases=new Map([
 ['plancha','plancha frontal'],['plancha en el suelo','plancha frontal'],['prensa de piernas','press de piernas'],
 ['press de pecho convergente','press vertical convergente'],['press de pecho en máquina','press vertical convergente'],
 ['press militar en máquina','press de hombros en máquina'],['tríceps en polea con barra','tríceps en polea'],
 ['curl de bíceps en polea','bíceps en polea'],['elevaciones de gemelos','elevaciones de gemelos de pie'],
 ['pogo jumps','pogo jumps con ambos pies'],['saltos laterales con ambos pies','saltos laterales sobre una línea con ambos pies'],
].map(([oldName,name])=>[normalizeExercise(oldName),normalizeExercise(name)]));
export const exerciseKey=name=>aliases.get(normalizeExercise(name))||normalizeExercise(name);
export function catalogExercise(name,catalog=strengthCatalog){
 return catalog.find(item=>exerciseKey(item.name)===exerciseKey(name));
}
export function landingContacts(exercise,set){
 if(set.contacts!=null)return set.contacts;
 if(exercise.category==='coordination'||set.reps==null)return null;
 return set.reps*(exercise.perSide?2:1)*(exercise.contactsPerRep||1);
}
export function catalogFor(data,category){
 const list=category==='strength'?strengthCatalog:plyoCatalog;
 return [...list,...(data.profile?.customExercises||[]).filter(entry=>entry.category===category)];
}
