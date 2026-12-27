import test from 'node:test';
import assert from 'node:assert/strict';
import {calendarEvents, competitionPlan, phaseFor, updateCompetitionCalendar} from '../competition-calendar.js';

test('La migración mantiene Nantes visible y activa Valencia como objetivo con fecha',()=>{
 const data={plans:{},reports:[],profile:{events:[
  {id:'nantes-2027',date:'2027-04-25',name:'Media Maratón de Nantes',priority:'A',confirmed:true,sport:'run',distanceKm:21.0975},
  {id:'mtri-valencia-2027',date:'2027-06-12',endDate:'2027-06-13',name:'Mediterránea Triatlón Valencia',priority:'A',confirmed:false,status:'provisional'},
 ]}};
 updateCompetitionCalendar(data);
 updateCompetitionCalendar(data);
 const events=calendarEvents(data.profile);
 assert.equal(events.length,2);
 assert.equal(events.find(event=>event.id==='nantes-2027').date,null);
 assert.equal(events.find(event=>event.id==='nantes-2027').status,'postponed');
 assert.equal(events.find(event=>event.id==='mtri-valencia-2027').confirmed,true);
 assert.equal(competitionPlan('2027-04-25',null,events),null);
 assert.match(phaseFor('2027-04-25',events),/multidisciplinar/);
});

test('El calendario responde a la confirmación de una nueva fecha sin asignar un día de salida al triatlón',()=>{
 const nantes={id:'nantes-2027',date:'2027-05-02',name:'Media Maratón de Nantes',priority:'A',status:'confirmed',confirmed:true,sport:'run',distanceKm:21.0975};
 const tri={id:'mtri-valencia-2027',date:'2027-06-12',endDate:'2027-06-13',name:'Mediterránea Triatlón Valencia',priority:'A',confirmed:true,sport:'triathlon'};
 const events=[nantes,tri];
 assert.match(phaseFor('2027-04-30',events),/Puesta a punto.*Nantes/);
 assert.match(phaseFor('2027-05-04',events),/Recuperación.*Nantes/);
 assert.equal(competitionPlan('2027-05-02',null,events).eventId,nantes.id);
 assert.equal(competitionPlan('2027-06-12',null,events),null);
});
