import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
try {
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.clock.install({time:new Date('2026-11-03T11:00:00Z')});
 await page.goto(process.env.RITMO_TEST_URL||'http://127.0.0.1:5173/');
 await page.getByRole('heading',{name:'Mi semana'}).waitFor();
 assert.equal(await page.locator('.day-card').count(),6);
 assert.equal(await page.locator('.day-card[aria-current="date"] strong').first().textContent(),'3');
 assert.equal(await page.locator('.day-card[aria-current="date"]').evaluate(row=>{
  const heading=row.querySelector('.day-heading');
  const body=row.querySelector('.day-body').getBoundingClientRect();
  return [...heading.children].every(child=>child.getBoundingClientRect().right<body.left);
 }),true);
 const current=page.locator('.day-card[aria-current="date"]');
 assert.equal(await current.locator('[data-action=plan]').count(),0);
 assert.equal(await current.getByRole('button',{name:'Registrar entrenamiento'}).count(),1);
 assert.ok(await current.evaluate(row=>parseFloat(getComputedStyle(row.querySelector('.register-training')).fontSize)>parseFloat(getComputedStyle(row.querySelector('.text-btn')).fontSize)));
 await current.getByRole('button',{name:'Registrar entrenamiento'}).click();
 await page.locator('#report-type').selectOption('run');
 await page.locator('[name=distance]').fill('6');
 const image=await page.evaluate(()=>{
  const canvas=document.createElement('canvas');
  canvas.width=100;canvas.height=100;
  const context=canvas.getContext('2d');context.fillStyle='green';context.fillRect(0,0,100,100);
  return canvas.toDataURL('image/png').split(',')[1];
 });
 await page.locator('#split-photos').setInputFiles({name:'parciales.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')});
 await page.getByAltText('Captura de parciales 1').waitFor();
 await page.getByRole('button',{name:'Guardar reporte'}).click();
 const today=page.locator('.day-card[aria-current="date"]');
 assert.equal(await today.locator('.badge').textContent(),'↗ Running');
 assert.match(await today.innerText(),/Previsto · Cuerpo completo/);
 await page.reload();
 await page.locator('[data-action=report][data-date="2026-11-03"]').click();
 await page.getByAltText('Captura de parciales 1').waitFor();
 await page.getByRole('button',{name:'Cerrar',exact:true}).click();
 await page.getByRole('link',{name:'Mi semana'}).click();
 await page.locator('.day-card').nth(6).waitFor();
 assert.equal(await page.locator('.day-card').count(),7);
 assert.equal(await page.locator('.hero,.planning-banner').count(),0);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.getByRole('button',{name:'Añadir reporte'}).click();
 await page.locator('[name=date]').fill('2026-11-04');
 await page.locator('#report-type').selectOption('plyo');
 await page.locator('[name=plyo-reps-0-0]').fill('10');
 assert.match(await page.locator('#plyo-summary').innerText(),/10 contactos/);
 await page.getByText('Técnica, esfuerzo y sensaciones',{exact:true}).first().click();
 await page.locator('[name=technique-0]').selectOption('buena');
 await page.getByRole('button',{name:'Guardar reporte'}).click();
 assert.match(await page.locator('[data-action=report][data-date="2026-11-04"]').locator('xpath=../..').innerText(),/Pliometría/);
 assert.deepEqual(errors,[]);
 console.log('PASS: filas semanales, realizado frente a previsto, fotos y registro de pliometría.');
}finally{await browser.close();}
