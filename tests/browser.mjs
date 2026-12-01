import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createStaticServer } from '../scripts/serve.mjs';

const require=createRequire(import.meta.url);
const { chromium }=require(process.env.UP2DATE_PLAYWRIGHT_MODULE||'playwright');
const build=spawnSync(process.execPath,['scripts/build.mjs'],{
  stdio:'inherit',
  env:{...process.env,UP2DATE_GA_DEBUG:'true',UP2DATE_GA_ID:''}
});
if (build.status!==0) process.exit(build.status??1);
const server=createStaticServer();
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const executablePath=process.env.UP2DATE_CHROMIUM||undefined;
let browser;

const button=(page,action)=>page.locator(`button[data-action="${action}"]`).first();
async function click(page,action) { await button(page,action).click(); }
async function visible(locator) { await locator.waitFor({ state:'visible' }); }
async function headline(page,copy) { await visible(page.getByRole('heading',{ name:copy,level:1 })); }
async function submit(page,form) { await page.locator(`[data-form="${form}"] button[type="submit"]`).click(); }
function field(page,form,name) { return page.locator(`[data-form="${form}"] [name="${name}"]`); }
async function menuLink(page,path) {
  if (await button(page,'menu').isVisible() && await button(page,'menu').getAttribute('aria-expanded')==='false') await click(page,'menu');
  await page.locator(`.sidebar nav a[href="${path}"]`).click();
}
const saved=page=>page.evaluate(()=>{
  const state=JSON.parse(localStorage.getItem('up2date.demo.v1'));
  return state.accounts[state.session];
});
async function focusVisible(page,width) {
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.className),'skip-link');
  assert.equal(await page.evaluate(()=>window.innerWidth),width);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
}

async function setup(page,{ english=false, expanded=false, grouped=expanded, samples=false }={}) {
  let form='setup-identity';
  await headline(page,english?'Your academy':'Tu academia');
  await field(page,form,'name').fill(english?'Motion Academy Demo':'Academia Prisma Demo');
  await field(page,form,'country').selectOption(english?'CA':'CR');
  assert.equal(await field(page,form,'currency').inputValue(),english?'CAD':'CRC');
  await field(page,form,'activity').selectOption('music');
  await submit(page,form);
  await headline(page,english?'How you work':'Cómo trabajas');
  await page.reload();
  await headline(page,english?'How you work':'Cómo trabajas');
  form='setup-work';
  await field(page,form,'studentsExpected').fill('28');
  await field(page,form,'billing').selectOption('individual');
  if (grouped) await field(page,form,'groups').check();
  if (expanded) await field(page,form,'sites').check();
  await submit(page,form);
  await headline(page,english?'What you want to see first':'Qué quieres ver al entrar');
  assert.equal(await page.locator('input[name="view"][value="sites"]').isDisabled(),!expanded);
  assert.equal(await page.locator('input[name="view"][value="groups"]').isDisabled(),!grouped);
  assert.equal(await page.locator('input[name="view"]:checked').inputValue(),expanded?'sites':grouped?'groups':'students');
  await submit(page,'setup-view');
  form='setup-billing';
  await field(page,form,'fee').fill('9500');
  await field(page,form,'dueDay').fill('28');
  await field(page,form,'instructions').fill(english?'Pay at the front desk.':'Paga en la recepción.');
  await submit(page,form);
  await headline(page,english?'Your first records':'Tus primeros registros');
  if (samples) {
    await click(page,'examples');
    await visible(page.locator('.first-records li').first());
    await submit(page,'setup-preview');
    const confirmation=page.locator('input[name=setup-issue]');
    await visible(confirmation);
    assert.equal((await saved(page)).dues.length,0);
    await confirmation.check();
  } else {
    await click(page,'records-empty');
    await visible(page.locator('.notice', { hasText: english?'Your dashboard will start without students.':'El panel empezará sin alumnos.' }));
  }
  await click(page,'finish-setup');
  await headline(page,expanded?(english?'Locations':'Sedes'):grouped?(english?'Groups':'Grupos'):(english?'Students':'Alumnos'));
  assert.equal((await saved(page)).dues.length,samples?4:0);
}

async function studentAndFee(page,english) {
  await menuLink(page,'/app/students');
  await click(page,'add-student');
  await field(page,'student','name').fill('Luz Ficticia');
  await field(page,'student','phone').fill('+12025550101');
  await field(page,'student','fee').fill('8600');
  await submit(page,'student');
  await visible(page.getByText('Luz Ficticia',{ exact:true }));
  await menuLink(page,'/app/fees');
  await click(page,'preview-fees');
  await visible(page.getByRole('dialog').getByText('Luz Ficticia',{ exact:true }));
  assert.equal((await saved(page)).dues.length,0);
  await click(page,'issue-fees');
  await visible(page.locator('main table').getByText('Luz Ficticia',{ exact:true }));
  await click(page,'preview-fees');
  assert.equal(await button(page,'issue-fees').count(),0);
  await page.keyboard.press('Escape');
  await click(page,'record-payment');
  await visible(page.locator('.status.paid').first());
  await click(page,'reverse-payment');
  await visible(button(page,'record-payment'));
  assert.equal(await page.locator('.status.paid').count(),0);
  await menuLink(page,'/app/reminders');
  const row=page.locator('li',{ hasText:'Luz Ficticia' });
  await row.locator('[data-action=open-reminder]').click();
  const message=page.locator('textarea[name=message]');
  assert.match(await message.inputValue(),english?/Luz Ficticia.*CAD.*front desk/:/Luz Ficticia.*CRC.*recepción/);
  await message.fill('Texto editado de prueba');
  await click(page,'copy-message');
  await visible(page.getByText(english?'Message copied':'Mensaje copiado',{exact:true}));
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'Texto editado de prueba');
  await page.evaluate(()=>{ window.open=(url)=>{ window.openedReminder=url; }; });
  await click(page,'whatsapp');
  assert.equal(await page.evaluate(()=>window.openedReminder),'https://wa.me/12025550101?text=Texto%20editado%20de%20prueba');
  await page.keyboard.press('Escape');
}

async function runScenario(viewport,english) {
  const context=await browser.newContext({ viewport, permissions:['clipboard-read','clipboard-write'],
    isMobile:english, hasTouch:english, reducedMotion:english?'reduce':'no-preference' });
  const errors=[];
  await context.addInitScript(()=>{
    window.metrics=[];
    window.addEventListener('up2date:analytics',event=>window.metrics.push(event.detail));
  });
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin+(english?'/en':'/'));
  await headline(page,english?'Track monthly fees for your academy':'Controla las mensualidades de tu academia');
  await focusVisible(page,viewport.width);
  const film=page.locator('.hero-film');
  assert.equal(await film.getAttribute('controls'),null);
  assert.equal(await film.evaluate(video=>video.muted&&video.loop&&video.playsInline),true);
  if (english) assert.equal(await film.getAttribute('src'),null);
  else await page.waitForFunction(()=>document.querySelector('.hero-film')?.currentTime>0);
  await visible(page.locator('#opiniones h2'));

  await click(page,english?'analytics-no':'analytics-yes');
  const landingPhotos=page.locator('img[data-landing-photo]');
  assert.equal(await landingPhotos.count(),4);
  for (const photo of await landingPhotos.all()) {
    await photo.scrollIntoViewIfNeeded();
    await photo.evaluate(image=>image.decode());
    assert.match(await photo.evaluate(image=>image.currentSrc),/landing\/[a-z]+-(400|800|1200)\.webp$/);
  }
  const featurePhotos=page.locator('img[data-feature-photo]');
  assert.equal(await featurePhotos.count(),10);
  for (const photo of [featurePhotos.first(),featurePhotos.last()]) {
    await photo.scrollIntoViewIfNeeded();
    await photo.evaluate(image=>image.decode());
    assert.ok(await photo.evaluate(image=>image.naturalWidth>0));
  }
  const reviewTrack=page.locator('#review-track');
  assert.equal(await reviewTrack.locator('.review-logo').count(),25);
  if (english) {
    assert.equal(await button(page,'review-toggle').isVisible(),false);
  } else {
    await reviewTrack.scrollIntoViewIfNeeded();
    await page.mouse.move(0,0);
    await page.waitForFunction(()=>document.getElementById('review-track').scrollLeft>5,{},{timeout:8000});
    await click(page,'review-toggle');
    assert.equal(await button(page,'review-toggle').textContent(),'Reanudar');
  }
  const cta=page.getByRole('link',{name:english?'Try UP2DATE':'Prueba UP2DATE',exact:true}).first();
  await cta.click();
  await headline(page,english?'Try UP2DATE':'Prueba UP2DATE');
  await field(page,'sign-in','email').fill(english?'mobile@example.test':'desktop@example.test');
  await submit(page,'sign-in');
  await headline(page,english?'Choose your plan':'Elige tu plan');
  await page.locator(`[data-action=choose-plan][data-key=${english?'inicio':'expansion'}]`).click();
  await headline(page,english?'Simulated checkout':'Pago simulado');
  await click(page,'pay-fail');
  await visible(page.getByRole('alert'));
  assert.equal((await saved(page)).subscription.status,'none');
  await click(page,'pay-success');
  await headline(page,english?'Simulated payment confirmed':'Pago simulado confirmado');
  await page.getByRole('link',{name:english?'Set up my academy':'Configurar mi academia'}).click();
  await setup(page,{ english, expanded:!english });
  await studentAndFee(page,english);
  await menuLink(page,'/app/settings');
  await page.locator('input[name=view][value=students]').check();
  await submit(page,'home-view');
  assert.equal((await saved(page)).dues.length,1);
  await page.waitForFunction(()=>document.querySelector('.sidebar nav a').getAttribute('href')==='/app/students');
  if (!english) {
    await field(page,'home-view','view').last().check();
    await submit(page,'home-view');
    await menuLink(page,'/app/plan');
    await page.locator('[data-action=choose-plan][data-key=inicio]').click();
    await click(page,'confirm-plan');
    await headline(page,'Resumen de cobros');
    assert.equal((await saved(page)).profile.view,'sites');
    assert.equal(await page.locator('.sidebar a[href="/app/sites"]').count(),0);
    assert.equal((await saved(page)).dues.length,1);
    await menuLink(page,'/app/fees');
    assert.equal(await button(page,'export').count(),0);
    await menuLink(page,'/app/plan');
    await click(page,'cancel-plan');
    await click(page,'confirm-cancel');
    await headline(page,'Pago simulado');
    await click(page,'pay-success');
    await headline(page,'Resumen de cobros');
    await menuLink(page,'/app/plan');
    await page.locator('[data-action=choose-plan][data-key=impulso]').click();
    await click(page,'confirm-plan');
    await page.waitForURL(origin+'/app');
    await visible(page.locator('.sidebar a[href="/app/groups"]'));
    assert.equal((await saved(page)).subscription.plan,'impulso');
    assert.equal(await page.locator('.sidebar a[href="/app/sites"]').count(),0);
    await menuLink(page,'/app/fees');
    assert.equal(await button(page,'export').count(),1);
  } else {
    assert.equal(await page.evaluate(()=>window.metrics.length),0);
  }
  await page.goto(origin+'/app');
  await headline(page,english?'Students':'Resumen de cobros');
  assert.equal((await saved(page)).dues.length,1);
  const missing=await page.goto(origin+'/missing-direct');
  assert.equal(missing.status(),404);
  await headline(page,english?'That page couldn’t be found':'Esta página no existe');
  assert.deepEqual(errors,[]);
  await context.close();
  console.log(`${english?'Mobile 390 px, English/CAD':'Desktop 1440 px, Spanish/CRC'}: checkout, setup, student, fee, payment, reminder and direct routes passed`);
}

async function analyticsAndOnboarding() {
  const context=await browser.newContext({ reducedMotion:'no-preference' });
  await context.addInitScript(()=>{
    window.metrics=[];
    window.addEventListener('up2date:analytics',event=>window.metrics.push(event.detail));
  });
  const page=await context.newPage();
  await page.goto(origin+'/app/settings');
  await headline(page,'Prueba UP2DATE');
  await page.goto(origin);
  await click(page,'analytics-no');
  await page.getByRole('link',{name:'Prueba UP2DATE',exact:true}).first().click();
  assert.equal(await page.evaluate(()=>window.metrics.length),0);
  await click(page,'cookies');
  await click(page,'analytics-yes');
  await page.evaluate(()=>history.pushState({},'','/'));
  await page.evaluate(()=>dispatchEvent(new PopStateEvent('popstate')));
  await page.getByRole('link',{name:'Prueba UP2DATE',exact:true}).first().click();
  await click(page,'google');
  await page.locator('[data-action=choose-plan][data-key=impulso]').click();
  await click(page,'pay-success');
  await headline(page,'Pago simulado confirmado');
  assert.deepEqual(await page.evaluate(()=>window.metrics),[
    {event:'cta_click',parameters:{}},{event:'demo_registration',parameters:{}},
    {event:'plan_select',parameters:{plan:'impulso'}},{event:'demo_purchase',parameters:{plan:'impulso'}}
  ]);
  assert.equal(await page.locator('script[src*="googletagmanager"]').count(),0);
  await page.goto(origin+'/app');
  await headline(page,'Tu academia');
  await click(page,'logout');
  await click(page,'google');
  await headline(page,'Tu academia');
  await setup(page,{grouped:true,samples:true});
  await menuLink(page,'/app/settings');
  assert.equal(await button(page,'toggle-sound').getAttribute('aria-pressed'),'false');
  await click(page,'toggle-sound');
  assert.equal(await button(page,'toggle-sound').getAttribute('aria-pressed'),'true');
  await click(page,'toggle-sound');
  await page.reload();
  await visible(button(page,'toggle-sound'));
  assert.equal(await button(page,'toggle-sound').getAttribute('aria-pressed'),'false');
  await click(page,'reset-setup');
  await page.locator('input[name=erase-examples]').check();
  await click(page,'confirm-reset-setup');
  await headline(page,'Tu academia');
  assert.equal((await saved(page)).dues.length,0);
  assert.equal((await saved(page)).students.length,0);
  await context.close();
  console.log('Consent, sanitized analytics events, Google demo and audio settings passed');
}

async function sampleWorkflow() {
  const context=await browser.newContext({ reducedMotion:'reduce' });
  const landing=await context.newPage();
  await landing.goto(origin+'/');
  await click(landing,'analytics-no');
  const [page]=await Promise.all([
    context.waitForEvent('page'),
    landing.getByRole('link',{name:'Probar con datos de ejemplo'}).click()
  ]);
  await headline(page,'Resumen de cobros');
  const task=page.locator('[data-sample-task]');
  await task.locator('[data-action="open-reminder"]').click();
  await visible(page.getByRole('dialog').locator('textarea[name="message"]'));
  await page.keyboard.press('Escape');
  assert.equal(await landing.evaluate(()=>localStorage.getItem('up2date.demo.v1')),null);
  await menuLink(page,'/app/students');
  await click(page,'import-students');
  await field(page,'import-preview','file').setInputFiles({
    name:'alumnos.csv',mimeType:'text/csv',
    buffer:Buffer.from('Nombre,Teléfono,Tarifa\nEstudiante Importado,+12025550112,9000\nEstudiante Importado,+12025550112,9000')
  });
  await submit(page,'import-preview');
  await visible(page.getByText('Duplicado',{exact:true}));
  await click(page,'confirm-import');
  try {
    await page.locator('#student-results strong').filter({hasText:'Estudiante Importado'}).waitFor({state:'visible',timeout:8000});
  } catch {
    const reason=await page.evaluate(()=>{
      const state=JSON.parse(sessionStorage.getItem('up2date.demo.v1'));
      const account=state?.accounts[state.session];
      return 'students='+account?.students.length+' dialog='+Boolean(document.querySelector('dialog[open]'))+' '+(document.querySelector('.dialog-toast:not(:empty), #toast:not(:empty)')?.textContent??'');
    });
    throw new Error('Import confirmation: '+reason);
  }
  await menuLink(page,'/app/fees');
  const outstanding=page.locator('tr').filter({has:page.locator('[data-action="record-payment"]')}).first();
  await outstanding.locator('[data-action="manage-due"]').click();
  await field(page,'partial','amount').fill('5000');
  await submit(page,'partial');
  await visible(page.getByText(/Saldo.*10/));
  await menuLink(page,'/app/reminders');
  await page.locator('[data-change="allMonths"]').check();
  await page.locator('[data-change="aging"]').selectOption('1');
  await page.locator('[data-change="aging"]').selectOption('');
  await click(page,'open-reminder');
  await field(page,'follow-up','note').fill('Pagará el viernes');
  await field(page,'follow-up','sent').check();
  await submit(page,'follow-up');
  await visible(page.getByText(/Último envío registrado/));
  await context.close();
  console.log('Example academy, import, partial payment, aging filter and follow-up passed');
}

async function browseFeatures() {
  const context=await browser.newContext({ viewport:{width:390,height:844},reducedMotion:'reduce',hasTouch:true,isMobile:true });
  const page=await context.newPage();
  await page.goto(origin+'/');
  await click(page,'analytics-no');
  await page.locator('#producto').getByRole('link',{name:'Alumnos'}).click();
  await headline(page,'Organiza tu directorio de alumnos');
  assert.equal(await page.locator('.feature-section article').count(),9);
  assert.equal(await page.locator('img[data-feature-photo]').count(),18);
  await page.locator('[data-public-language=en]').click();
  await headline(page,'Organize your student directory');
  await page.locator('.feature-related').getByRole('link',{name:'Monthly fees'}).click();
  await headline(page,'Follow each monthly fee through payment');
  assert.equal(await page.locator('img[data-feature-photo]').count(),18);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await context.close();
  console.log('Bilingual feature pages and contextual photos passed');
}

try {
  browser=await chromium.launch({ executablePath,headless:true,args:['--no-sandbox'] });
  await runScenario({width:1440,height:900},false);
  await runScenario({width:390,height:844},true);
  await analyticsAndOnboarding();
  await sampleWorkflow();
  await browseFeatures();
} finally { await browser?.close(); server.close(); }
