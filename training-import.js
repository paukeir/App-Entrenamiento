import { reportFor, validateData } from './model.js';

export function previewTrainingImport(data,bundle){
 if(!bundle||bundle.format!=='ritmo-training-1'||!Array.isArray(bundle.reports))throw Error('Selecciona un archivo de incorporación de historial de RITMO.');
 const plans=bundle.plans??{},profile=bundle.profile??{};
 const values=Object.fromEntries(Object.entries(profile).filter(([key])=>['objective','context','athlete','goals','benchmarks','equipment','availability'].includes(key)));
 const entries=structuredClone(bundle.reports);
 validateData({version:1,reports:entries,plans});
 const next=structuredClone(data);
 const added=[],existing=[];
 for(const report of entries){
  if(!report.date)throw Error('Cada reporte nuevo necesita una fecha.');
  const stored=reportFor(data,report.date)||data.reports.find(r=>r.id===report.id);
  if(stored){
   const normalize=name=>name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
   const sameRace=stored.date===report.date&&stored.type==='run'&&stored.status!=='skipped'&&report.isRace&&
     (stored.id===report.id||normalize(stored.title).includes(normalize(report.title)));
   const sameRun=stored.date===report.date&&stored.type==='run'&&report.type==='run'&&stored.status==='completed'&&report.status==='completed'&&
     (stored.id===report.id||stored.duration===report.duration&&stored.distance===report.distance);
   const keys=['officialSeconds','officialDistanceKm','stravaSeconds','duration','distance','heartRate','splits','isRace','pace','elevation','calories'];
   const fill=(sameRace||sameRun)?Object.fromEntries(keys.filter(key=>(stored[key]==null||stored[key]==='')&&report[key]!=null).map(key=>[key,report[key]])):{};
   if(Object.keys(fill).length){
    Object.assign(next.reports.find(r=>r.id===stored.id),fill);
    added.push(report.date+' · '+report.title+' (datos que faltaban)');
   }else existing.push(report.date+' · '+report.title);
  }
  else {
   next.reports.push({...report,origin:report.origin??'manual'});
   added.push(report.date+' · '+report.title);
  }
 }
 for(const [date,plan] of Object.entries(plans)){
  if(data.plans[date]||reportFor(data,date))existing.push(date+' · '+plan.title+' (plan)');
  else {
   next.plans[date]=structuredClone(plan);
   added.push(date+' · '+plan.title+' (plan)');
  }
 }
 const profileAdded=[];
 for(const [key,value] of Object.entries(values)){
  if(['goals','benchmarks'].includes(key)&&Array.isArray(value)&&Array.isArray(next.profile[key])){
   const field=key==='goals'?'title':'label';
   const additions=value.filter(item=>!next.profile[key].some(existing=>existing[field]===item[field]));
   if(additions.length){next.profile[key].push(...structuredClone(additions));profileAdded.push(key);}
   continue;
  }
  if(key==='athlete'&&value&&next.profile.athlete){
   const missing=Object.entries(value).filter(([field])=>next.profile.athlete[field]==null);
   if(missing.length){Object.assign(next.profile.athlete,Object.fromEntries(missing));profileAdded.push(key);}
   continue;
  }
  if(value!=null&&(next.profile[key]==null||
    ['objective','context'].includes(key)&&bundle.previousProfile?.[key]===next.profile[key])){
   next.profile[key]=structuredClone(value);
   profileAdded.push(key);
  }
 }
 for(const event of profile.events??[]){
  if(!next.profile.events.some(e=>e.id&&e.id===event.id||event.date&&e.date===event.date)) {
   next.profile.events.push(structuredClone(event));
   added.push(event.date+' · '+event.name+' (competición)');
  }
 }
 return {data:validateData(next),added,existing,profileAdded};
}
