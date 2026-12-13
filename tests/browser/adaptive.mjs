import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
try {
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.clock.install({time:new Date('2026-12-10T11:00:00Z')});
 await page.goto(process.env.RITMO_TEST_URL||'http://127.0.0.1:5173/');
 await page.getByRole('heading',{name:'Mi semana'}).waitFor();
 const bundle={
  format:'ritmo-training-1',
  plans:{'2026-12-09':{type:'run',title:'Series',details:'Trabajo de calidad',intensity:'series'}},
  reports:[{id:'swim-fixture',date:'2026-12-04',type:'swim',title:'Natación',status:'completed',distance:0.8,duration:'17:48'}],
 };
 await page.locator('#training-import').setInputFiles({name:'history.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(bundle))});
 await page.getByRole('button',{name:'Incorporar datos'}).click();
 const hero=page.locator('.day-card.is-today');
 await hero.getByRole('button',{name:'Ajustar sesión'}).click();
 await page.getByText('Cuéntame qué ha cambiado').click();
 await page.getByLabel('Mensaje al entrenador').fill('Ayer no pude entrenar');
 await page.getByRole('button',{name:'Interpretar mensaje'}).click();
 assert.match(await page.locator('#adjustment-preview').innerText(),/Trote opcional/);
 await page.getByRole('button',{name:'Aplicar propuesta'}).click();
 await page.reload();
 assert.match(await hero.innerText(),/Activación suave/);
 await page.getByRole('button',{name:'Sensaciones de hoy'}).click();
 await page.getByLabel('Calidad del sueño').fill('2');
 await page.getByRole('button',{name:'Guardar sensaciones'}).click();
 assert.match(await hero.innerText(),/Calidad del sueño 2\/5/);
 await page.getByRole('link',{name:'Mi semana'}).click();
 await page.getByRole('button',{name:'Mes',exact:true}).click();
 assert.equal(await page.locator('.month-day').count(),31);
 await page.locator('.month-day[data-date="2026-12-13"]').click();
 await page.getByRole('button',{name:'Versiones del plan'}).click();
 assert.match(await page.locator('#editor').innerText(),/2026-12-09 · Series/);
 assert.deepEqual(errors,[]);
 console.log('PASS: incorporación, entrenador, descarga, sensaciones y calendario mensual en móvil.');
} finally {
 await browser.close();
}
