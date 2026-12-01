import { spreadsheetRows, planImport, commitImport } from './import.js';
import { STORE, LANG, CONSENT, AUDIO, accountOf, activate, addDivision, clean, csv,
  currentMonth, discountDue, logFollowUp, recordPartial, defaultMessage, effectiveView, guard, integer, issueDues, loadExamples, markets,
  normalize, payDue, planFor, plans, previewDues, readState, reminder, removeExamples, resetOnboarding, saveStudent, saveTemplate,
  setBilling, setIdentity, signIn, viewsFor } from './model.js';
import { animate, motionCatalog, playSound, soundCatalog, stopSound } from './assets.js';
import { configureAnalytics, track } from './analytics.js';
import { catalogPage, home, landing, legalPage, notFound, pageInfo, privateRoutes, publicRoutes } from './public.js';
import { accessPage, dashboard, historyDialog, importDialog, moneyDialog, previewDialog, reminderDialog, setupPage, studentDialog, titleFor } from './screens.js';
import { btn, escape as e, icon, prefixLinks, textFor } from './ui.js';

const root = document.getElementById('root');
const floating = document.getElementById('floating');
const config = JSON.parse(document.getElementById('runtime-config').textContent);
const sampleRequested = new URLSearchParams(location.search).get('sample') === '1';
if (sampleRequested) sessionStorage.setItem('up2date.sampleTab','yes');
const sampleTab = sessionStorage.getItem('up2date.sampleTab') === 'yes';
const storage = sampleTab ? window.sessionStorage : window.localStorage;
const basePath = config.basePath ?? '';
const hosted = path => basePath + path;
const localPath = path => basePath && (path === basePath || path.startsWith(basePath + '/'))
  ? path.slice(basePath.length) || '/' : path;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const ui = { month: currentMonth(), page: 0, search: '', catalog: 'photos' };
const photoList = { value: null, error: false, loading: false };
let state, account, route, lang, t, dialog, toastTimer, dialogTrigger;
const reviewPlayback = { track:null, observer:null, timer:null, direction:1, paused:false };

function read() {
  state = readState(storage);
  account = accountOf(state);
  if (account) normalize(account);
}

function mutate(update) {
  const expected = state.session;
  const task = () => {
    read();
    if (state.session !== expected) throw new Error('session');
    const result = update(account,state);
    storage.setItem(STORE,JSON.stringify(state));
    return result;
  };
  return navigator.locks ? navigator.locks.request(STORE,task) : Promise.resolve().then(task);
}

function go(path,replace = false) {
  if (location.pathname+location.search !== hosted(path)) history[replace ? 'replaceState' : 'pushState']({},'',hosted(path));
  closeDialog(false);
  render();
  window.scrollTo(0,0);
  document.getElementById('main')?.focus({ preventScroll: true });
}

function replacePath(path) {
  history.replaceState({},'',hosted(path));
  route = path;
}

function render(first = false) {
  read();
  const raw = localPath(location.pathname).replace(/\/+$/,'') || '/';
  route = raw;
  const queryLang = new URLSearchParams(location.search).get('lang');
  const isPublic = publicRoutes.includes(raw);
  const isPrivate = privateRoutes.includes(raw);
  if (queryLang === 'es' || queryLang === 'en') storage.setItem(LANG,queryLang);
  lang = isPublic ? (raw === '/en' || raw.startsWith('/en/') ? 'en' : 'es')
    : account?.profile.lang ?? (storage.getItem(LANG) === 'en' ? 'en' : 'es');
  t = textFor(lang);
  if (isPrivate) {
    const next = guard(account);
    const access = raw === '/register' || raw === '/login';
    if (access && account) replacePath(next);
    if (!access && !account) replacePath(next);
    if (account && raw.startsWith('/app') && next !== '/app') replacePath(next);
    if (account && raw === '/setup' && next !== '/setup') replacePath(next);
    if (account && raw === '/confirmed' && next !== '/setup') replacePath(next);
    if (account && raw === '/plans' && account.subscription.status === 'active') replacePath(next);
    if (account && raw === '/checkout' && (account.subscription.status === 'active' || !account.subscription.chosen)) replacePath(next);
    if (account && route === '/app/groups' && !planFor(account).groups) replacePath('/app/collections');
    if (account && route === '/app/sites' && !planFor(account).sites) replacePath('/app/collections');
    root.innerHTML = route.startsWith('/app') ? dashboard(account,route,ui)
      : route === '/setup' ? setupPage(account,ui)
      : accessPage(route,lang,account,ui);
  } else if (!first || !root.querySelector('main') || document.documentElement.lang !== lang) {
    const slug = route.split('/').at(-1);
    if (route === '/' || route === '/en') root.innerHTML = landing(lang);
    else if (isPublic && ['privacy','legal'].includes(slug)) root.innerHTML = legalPage(lang,slug);
    else if (isPublic && slug === 'catalog') root.innerHTML = catalogPage(lang);
    else root.innerHTML = notFound(lang);
  }
  if (basePath) {
    const html = root.innerHTML;
    const corrected = prefixLinks(html,basePath);
    if (html !== corrected) root.innerHTML = corrected;
  }
  const page = pageInfo(isPublic || isPrivate ? route : '/404',lang);
  document.documentElement.lang = lang;
  document.title = (isPrivate ? titleFor(route,lang,account) : page.title) + ' · UP2DATE';
  const robots = document.querySelector('meta[name="robots"]');
  if (robots) robots.content = page.index && config.siteUrl ? 'index,follow' : 'noindex,follow';
  document.getElementById('main')?.setAttribute('tabindex','-1');
  document.querySelector('.skip-link').textContent = t('Ir al contenido','Skip to content');
  let entries = 0;
  for (const element of root.querySelectorAll('[data-enter]')) {
    if (entries++ >= 8) break;
    animate(element,element.dataset.enter);
  }
  if (route.endsWith('/catalog')) renderCatalog();
  soundToggle();
  showCookies();
  updateBackgroundFilm();
  connectReviews();
}

function updateBackgroundFilm() {
  const film = root.querySelector('.hero-film');
  if (!film) return;
  if (reducedMotion.matches) {
    film.pause();
    if (film.hasAttribute('src')) {
      film.removeAttribute('src');
      film.load();
    }
    return;
  }
  if (!film.hasAttribute('src')) {
    film.src = hosted(film.dataset.film);
    film.muted = true;
    film.play().catch(() => {});
  }
}

reducedMotion.addEventListener('change', updateBackgroundFilm);

function moveReviews(track,direction) {
  const card=track?.firstElementChild;
  if (!card) return;
  const distance=card.getBoundingClientRect().width+parseFloat(getComputedStyle(track).columnGap);
  track.scrollBy({left:direction*distance,behavior:reducedMotion.matches?'instant':'smooth'});
}

function updateReviewButton() {
  const toggle=root.querySelector('[data-action=review-toggle]');
  if (!toggle) return;
  toggle.hidden=reducedMotion.matches;
  toggle.textContent=reviewPlayback.paused?t('Reanudar','Resume'):t('Pausar','Pause');
}

function connectReviews() {
  const track=root.querySelector('#review-track');
  if (track===reviewPlayback.track) return;
  reviewPlayback.observer?.disconnect();
  clearInterval(reviewPlayback.timer);
  reviewPlayback.track=track;
  if (!track) return;
  const section=track.closest('section');
  reviewPlayback.direction=1;
  updateReviewButton();
  reviewPlayback.observer=new IntersectionObserver(([entry])=>{
    clearInterval(reviewPlayback.timer);
    if (entry.intersectionRatio<.5) return;
    reviewPlayback.timer=setInterval(()=>{
      if (reviewPlayback.paused || reducedMotion.matches || document.hidden ||
          section.matches(':hover') || section.contains(document.activeElement)) return;
      const max=track.scrollWidth-track.clientWidth;
      if (max<2) return;
      if (track.scrollLeft>=max-2) reviewPlayback.direction=-1;
      else if (track.scrollLeft<2) reviewPlayback.direction=1;
      moveReviews(track,reviewPlayback.direction);
    },5000);
  },{threshold:.5});
  reviewPlayback.observer.observe(track);
}

reducedMotion.addEventListener('change',updateReviewButton);

function toast(message, type='success') {
  const el = dialog?.querySelector('.dialog-toast') ?? document.getElementById('toast');
  el.textContent = message;
  el.classList.add('toast');
  el.classList.toggle('error',type==='error');
  clearTimeout(toastTimer);
  animate(el,type);
  toastTimer = setTimeout(() => { el.textContent=''; el.classList.remove('toast','error'); },4400);
}

function currentAccount(value) {
  if (!value) throw new Error('session');
  return value;
}

function startDialog(title,content) {
  closeDialog(false);
  dialogTrigger = document.activeElement;
  floating.insertAdjacentHTML('beforeend',`<dialog class="dialog"><div class="dialog-inner" data-enter="dialog">
    <div class="dialog-head"><h2 id="dialog-title">${e(title)}</h2>
    ${btn(icon('close',19),'close-dialog','icon-button',`aria-label="${t('Cerrar','Close')}"`)}</div>${prefixLinks(content,basePath)}<div class="dialog-toast" role="status" aria-live="polite"></div></div></dialog>`);
  dialog = floating.querySelector('dialog');
  dialog.setAttribute('aria-labelledby','dialog-title');
  dialog.addEventListener('close',() => { if (dialog?.open === false) closeDialog(); },{ once:true });
  dialog.showModal();
  animate(dialog.querySelector('.dialog-inner'),'dialog');
}

function closeDialog(restore = true) {
  if (!dialog) return;
  const previous = dialog;
  dialog = null;
  if (previous.open) previous.close();
  previous.remove();
  if (restore && dialogTrigger?.isConnected) dialogTrigger.focus();
  dialogTrigger = null;
}

function confirmation(heading, description, action, extra='') {
  startDialog(heading,`<p>${description}</p>${extra}<div class="actions">${btn(t('Confirmar','Confirm'),action,'primary')}
    ${btn(t('Volver','Back'),'close-dialog','outline')}</div>`);
}

function cookiesHTML() {
  return `<h2>${t('Preferencias de cookies','Cookie preferences')}</h2>
  <p>${t('El almacenamiento esencial conserva tu sesión y configuración. La analítica opcional mide el uso de la demo si la autorizas.','Essential storage keeps your session and settings. Optional analytics measures demo usage if you allow it.')}</p>
  <div class="actions">${btn(t('Rechazar analítica','Reject analytics'),'analytics-no','outline')}
  ${btn(t('Aceptar analítica','Accept analytics'),'analytics-yes','primary')}</div>`;
}

function showCookies() {
  document.getElementById('cookie-banner')?.remove();
  if (storage.getItem(CONSENT)) return;
  floating.insertAdjacentHTML('afterbegin',`<section class="cookie-banner" id="cookie-banner" aria-label="${t('Preferencias de cookies','Cookie preferences')}">${cookiesHTML()}</section>`);
}

function soundToggle() {
  const button = document.getElementById('sound-toggle');
  if (!button) return;
  const enabled = storage.getItem(AUDIO) === 'yes';
  button.textContent = enabled ? t('Silenciar sonido','Mute sound') : t('Activar sonido','Enable sound');
  button.setAttribute('aria-pressed',String(enabled));
}

function play(id) {
  return playSound(id,storage.getItem(AUDIO)==='yes').catch(() => false);
}

function analytics(event,metadata) {
  track(event,metadata,config,storage);
}

async function logIn(email,provider) {
  const result = await mutate((old,state) => {
    const count=Object.keys(state.accounts).length;
    const next=signIn(state,email,lang,provider);
    return { next:guard(next), created:Object.keys(state.accounts).length>count };
  });
  if (result.created) analytics('demo_registration');
  go(result.next);
}

function getValues(form) {
  const data = Object.fromEntries(new FormData(form));
  for (const input of form.querySelectorAll('input[type=checkbox]')) data[input.name]=input.checked;
  return data;
}

function assertActive(value) {
  if (!value || value.subscription.status !== 'active') throw new Error('session');
  return value;
}

function requireStep(value,step) {
  if (value.onboarding.complete || value.onboarding.step!==step) throw new Error('session');
}

function errorText(error) {
  const errors = {
    import:['Revisa el formato del archivo. Usa la plantilla y hasta 1.000 filas.','Check the file format. Use the template and up to 1,000 rows.'],
    payment:['Revisa el importe. No puede exceder el saldo disponible.','Check the amount. It cannot exceed the available balance.'],
    email:['Usa un correo ficticio válido que termine en .test.','Use a valid fictional email ending in .test.'],
    amount:['Introduce un importe entre 0 y 1.000.000.000.','Enter an amount between 0 and 1,000,000,000.'],
    date:['El vencimiento debe estar entre 1 y 31.','The due day must be between 1 and 31.'],
    month:['Selecciona un mes válido.','Select a valid month.'],
    student:['Añade un nombre y verifica el teléfono internacional si lo indicas.','Add a name and verify the international phone number if provided.'],
    limit:['Alcanzaste el límite de alumnos activos de tu plan.','You reached the active student limit for your plan.'],
    plan:['Esta función requiere otro plan.','This feature requires another plan.'],
    session:['Actualiza la página para continuar desde tu sesión actual.','Refresh to continue from your current session.'],
    clipboard:['Puedes seleccionar y copiar el texto manualmente.','You can select and copy the text manually.']
  };
  return t(...(errors[error.message] ?? ['Revisa los datos y vuelve a intentarlo.','Check your entries and try again.']));
}

const saveMessage = () => toast(t('Cambios guardados','Changes saved'));

function setView(value,choice) {
  if (!viewsFor(value).includes(choice)) throw new Error('plan');
  value.profile.view=choice;
}

const setupForms = {
  'setup-identity':[1,(value,values)=>setIdentity(value,values)],
  'setup-work':[2,(value,values)=>{
    const plan=planFor(value);
    value.profile.studentsExpected=integer(values.studentsExpected,0,100000,'fields');
    value.profile.billing=values.billing==='individual'?'individual':'same';
    if (plan.groups) value.profile.groups=values.groups;
    if (plan.sites) value.profile.sites=values.sites;
  }],
  'setup-view':[3,(value,values)=>setView(value,values.view)],
  'setup-billing':[4,(value,values)=>setBilling(value,values)]
};
const dashboardForms = {
  profile:(value,values)=>setIdentity(value,values),
  billing:(value,values)=>setBilling(value,values),
  'home-view':(value,values)=>setView(value,values.view),
  division:(value,values,key)=>addDivision(value,key,values.name),
  student:(value,values,key)=>saveStudent(value,values,key),
  partial:(value,values,key)=>recordPartial(value,key,values.amount),
  discount:(value,values,key)=>discountDue(value,key,values.amount),
  'follow-up':(value,values,key)=>logFollowUp(value,key,values),
  template:(value,values)=>saveTemplate(value,values.name,values.template)
};

document.addEventListener('submit',async event => {
  const form=event.target.closest('[data-form]');
  if (!form) return;
  event.preventDefault();
  const kind=form.dataset.form;
  const values=getValues(form);
  const button=event.submitter;
  if (button) button.disabled=true;
  try {
    if (kind==='import-preview') {
      let table;
      try { table=await spreadsheetRows(values.file); }
      catch { throw new Error('import'); }
      const rows=planImport(account,table);
      ui.importTable=table;
      startDialog(t('Importar alumnos','Import students'),importDialog(t,rows));
      return;
    }
    if (kind==='sign-in') return await logIn(values.email,'email');
    if (kind==='setup-preview') {
      previewDues(account,values.month);
      ui.previewMonth=values.month;
      ui.month=values.month;
      render();
      document.querySelector('input[name=setup-issue]')?.focus();
      return;
    }
    if (Object.hasOwn(setupForms,kind)) {
      const [step,apply]=setupForms[kind];
      await mutate(value=>{
        assertActive(value);
        requireStep(value,step);
        apply(value,values);
        value.onboarding.step=step+1;
      });
      render();
      document.querySelector('.setup-card h1')?.setAttribute('tabindex','-1');
      document.querySelector('.setup-card h1')?.focus();
      return;
    }
    if (Object.hasOwn(dashboardForms,kind)) {
      await mutate(value=>{
        assertActive(value);
        if (kind!=='student' && !value.onboarding.complete) throw new Error('session');
        dashboardForms[kind](value,values,form.dataset.key);
        if (kind==='student' && !value.onboarding.complete) value.onboarding.records='manual';
      });
      ui.previewMonth=null;
      closeDialog();
      render();
      saveMessage();
    }
  } catch (error) {
    toast(errorText(error),'error');
  } finally {
    if (button) button.disabled=false;
  }
});

async function selectPlan(key) {
  if (!Object.hasOwn(plans,key)) throw new Error('plan');
  if (account?.subscription.status==='active') {
    ui.planChange=key;
    const next=plans[key];
    confirmation(t('Cambiar plan','Change plan'),
      t(`Simula el cambio a UP2DATE ${next[lang]} por US$${next.price} al mes. Tus registros se conservan.`,
        `Simulate switching to UP2DATE ${next[lang]} for US$${next.price} a month. Your records stay saved.`),'confirm-plan');
  } else {
    await mutate(value=>{ currentAccount(value).subscription.chosen=key; });
    analytics('plan_select',{ plan:key });
    ui.paymentFailed=false;
    go('/checkout');
  }
}

const actions = {
  'review-slide':direction=>moveReviews(reviewPlayback.track,Number(direction)),
  'review-toggle':()=>{
    reviewPlayback.paused=!reviewPlayback.paused;
    updateReviewButton();
  },
  'import-students':()=>{
    ui.importTable=null;
    startDialog(t('Importar alumnos','Import students'),importDialog(t));
  },
  'import-template':()=>{
    const file=new Blob(['\uFEFF'+t('Nombre,Teléfono,Tarifa','Name,Phone,Fee')+'\r\n'],{type:'text/csv;charset=utf-8'});
    const url=URL.createObjectURL(file);
    const anchor=document.createElement('a');
    anchor.href=url; anchor.download='up2date-students.csv'; anchor.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  },
  'confirm-import':async ()=>{
    const table=ui.importTable;
    if (!table) return;
    ui.importTable=null;
    const count=await mutate(value=>commitImport(assertActive(value),table));
    closeDialog(); render();
    toast(t(`${count} alumnos importados`,`${count} students imported`));
  },
  'manage-due':key=>startDialog(t('Abonos y descuento','Payments and discount'),moneyDialog(account,key,t)),
  google:()=>logIn('up2date.google@example.test','google'),
  logout:async ()=>{
    await mutate((value,state)=>{ state.session=null; });
    Object.assign(ui,{ month:currentMonth(),search:'',page:0,previewMonth:null,groups:'',sites:'',studentStatus:'',feeStatus:'' });
    go('/login');
  },
  language:async ()=>{
    const next=lang==='es'?'en':'es';
    if (account) await mutate(value=>{
      const profile=currentAccount(value).profile;
      if (profile.template===defaultMessage(profile.lang)) profile.template=defaultMessage(next);
      profile.lang=next;
    });
    storage.setItem(LANG,next);
    if (location.search.includes('lang=')) history.replaceState({},'',hosted(route));
    render();
  },
  cookies:()=>startDialog(t('Cookies y analítica','Cookies and analytics'),cookiesHTML()),
  'analytics-yes':()=>setConsent(true),
  'analytics-no':()=>setConsent(false),
  'toggle-sound':()=>{
    const mute=storage.getItem(AUDIO)==='yes';
    storage.setItem(AUDIO,mute?'no':'yes');
    if (mute) stopSound();
    soundToggle();
  },
  'close-dialog':()=>closeDialog(),
  'choose-plan':selectPlan,
  'pay-fail':()=>{
    ui.paymentFailed=true;
    render();
    document.querySelector('[data-action=pay-success]')?.focus();
    play('sound-warning-soft');
  },
  'pay-success':async ()=>{
    const result=await mutate(value=>{
      currentAccount(value);
      if (value.subscription.status==='active') return { next:guard(value) };
      const key=value.subscription.chosen;
      activate(value,key);
      return { next:value.onboarding.complete?'/app':'/confirmed', key };
    });
    if (result.key) analytics('demo_purchase',{ plan:result.key });
    ui.paymentFailed=false;
    play('sound-payment-soft');
    go(result.next);
  },
  'confirm-plan':async ()=>{
    const key=ui.planChange;
    await mutate(value=>activate(assertActive(value),key));
    analytics('plan_select',{ plan:key });
    analytics('demo_purchase',{ plan:key });
    play('sound-unlock-soft');
    go('/app');
    toast(t('Plan actualizado','Plan updated'));
  },
  renew:async ()=>{
    await mutate(value=>{ assertActive(value); activate(value,value.subscription.plan); });
    toast(t('Renovación simulada confirmada','Simulated renewal confirmed'));
  },
  'cancel-plan':()=>confirmation(t('Cancelar suscripción demo','Cancel demo subscription'),
    t('El panel quedará bloqueado hasta simular una reactivación. Tus registros se conservan.','The dashboard will be locked until you simulate reactivation. Your records stay saved.'),'confirm-cancel'),
  'confirm-cancel':async ()=>{
    await mutate(value=>{ assertActive(value).subscription.status='canceled'; });
    go('/checkout');
  },
  'setup-back':async ()=>{
    await mutate(value=>{
      assertActive(value);
      if (value.onboarding.complete) throw new Error('session');
      value.onboarding.step=Math.max(1,value.onboarding.step-1);
    });
    ui.previewMonth=null;
    render();
  },
  examples:async ()=>{
    await mutate(value=>{ assertActive(value); requireStep(value,5); loadExamples(value); value.onboarding.records='samples'; });
    ui.previewMonth=null;
    render();
    toast(t('Alumnos de ejemplo agregados','Sample students added'));
  },
  'records-empty':async ()=>{
    await mutate(value=>{ assertActive(value); requireStep(value,5); value.onboarding.records='empty'; });
    render();
  },
  'finish-setup':async ()=>{
    const month=ui.previewMonth;
    const issue=document.querySelector('input[name=setup-issue]')?.checked;
    await mutate(value=>{
      assertActive(value);
      requireStep(value,5);
      if (issue && month) issueDues(value,month);
      value.onboarding.complete=true;
    });
    ui.previewMonth=null;
    play('sound-setup-soft');
    go('/app');
  },
  'add-student':()=>startDialog(t('Agregar alumno','Add student'),studentDialog(account,null,t)),
  'edit-student':key=>startDialog(t('Editar alumno','Edit student'),studentDialog(account,key,t)),
  history:key=>startDialog(t('Historial del alumno','Student history'),historyDialog(account,key,t)),
  'preview-fees':()=>startDialog(t('Vista previa de mensualidades','Monthly fee preview'),previewDialog(account,ui.month,t)),
  'issue-fees':async key=>{
    const count=await mutate(value=>issueDues(assertActive(value),key));
    closeDialog(); render();
    toast(t(`${count} cuotas creadas`,`${count} fees issued`));
    play('sound-confirmation-soft');
  },
  'record-payment':key=>setPayment(key,true),
  'reverse-payment':key=>setPayment(key,false),
  'open-reminder':key=>startDialog(t('Recordatorio de cuota','Fee reminder'),reminderDialog(account,key,t)),
  'copy-message':async ()=>{
    const text=messageText();
    try { await navigator.clipboard.writeText(text); }
    catch { dialog?.querySelector('textarea[name=message]')?.select(); throw new Error('clipboard'); }
    toast(t('Mensaje copiado','Message copied'),'copy');
    play('sound-reminder-soft');
  },
  whatsapp:key=>{
    if (!/^\+[1-9][0-9]{6,14}$/.test(key)) throw new Error('student');
    const url='https://wa.me/'+key.slice(1)+'?text='+encodeURIComponent(messageText());
    window.open(url,'_blank','noopener,noreferrer');
  },
  export:()=>{
    if (!planFor(account).groups) throw new Error('plan');
    const rows=account.dues.filter(row=>row.month===ui.month);
    const uri=URL.createObjectURL(new Blob(['\uFEFF',csv(rows,account.profile.currency)],{ type:'text/csv;charset=utf-8' }));
    const a=document.createElement('a'); a.href=uri; a.download='up2date-'+ui.month+'.csv'; a.click();
    setTimeout(()=>URL.revokeObjectURL(uri),1000);
  },
  'remove-template':async key=>{
    await mutate(value=>{
      assertActive(value);
      if (!planFor(value).groups) throw new Error('plan');
      value.templates=value.templates.filter(item=>item.id!==key);
    });
    render(); saveMessage();
  },
  'remove-examples':()=>confirmation(t('Quitar datos de ejemplo','Remove sample data'),
    t('Se eliminarán los alumnos de ejemplo y sus mensualidades de esta academia.','This removes sample students and their monthly fees from this academy.'),'confirm-remove-examples'),
  'confirm-remove-examples':async ()=>{
    await mutate(value=>removeExamples(assertActive(value)));
    closeDialog(); render(); saveMessage();
  },
  'reset-setup':()=>confirmation(t('Reiniciar configuración','Restart setup'),
    t('Volverás al primer paso. Puedes conservar todos tus registros o borrar los alumnos de ejemplo y sus mensualidades.','You will return to the first step. Keep all records or remove sample students and their fees.'),'confirm-reset-setup',
    `<label class="check-field"><input type="checkbox" name="erase-examples"> ${t('Borrar alumnos de ejemplo y sus cuotas','Delete sample students and their fees')}</label>`),
  'confirm-reset-setup':async ()=>{
    const erase=dialog?.querySelector('input[name=erase-examples]').checked;
    await mutate(value=>resetOnboarding(assertActive(value),erase));
    ui.previewMonth=null; go('/setup');
  },
  'delete-demo':()=>confirmation(t('Borrar este perfil demo','Delete this demo profile'),
    t('Se eliminarán su suscripción simulada, configuración, alumnos, grupos, sedes y mensualidades de este navegador.','This removes this profile’s simulated subscription, settings, students, groups, locations and fees from this browser.'),'confirm-delete'),
  'confirm-delete':async ()=>{
    await mutate((value,state)=>{ delete state.accounts[state.session]; state.session=null; });
    Object.assign(ui,{ search:'',page:0,previewMonth:null,groups:'',sites:'' });
    go('/register'); toast(t('Perfil demo eliminado','Demo profile deleted'));
  },
  menu:(_,element)=>{
    const open = document.querySelector('.dashboard').classList.toggle('menu-open');
    element.setAttribute('aria-expanded',String(open));
  },
  paginate:key=>{ ui.page=Number(key); render(); },
  'catalog-tab':key=>{ ui.catalog=key; renderCatalog(); },
  'play-motion':(key,element)=>{
    animate(element.closest('.asset-entry').querySelector('.motion-sample'),key);
  },
  'play-sound':async key=>{
    if (storage.getItem(AUDIO)!=='yes') return toast(t('Activa el sonido para escuchar la muestra.','Enable sound to preview the sample.'),'alert');
    if (!await play(key)) toast(t('El navegador no pudo reproducir la muestra.','Your browser could not play the sample.'),'error');
  }
};

function setConsent(allowed) {
  storage.setItem(CONSENT,allowed?'yes':'no');
  configureAnalytics(config,storage);
  closeDialog();
  showCookies();
}

function messageText() {
  const text=clean(dialog?.querySelector('textarea[name=message]')?.value,1000);
  if (!text) throw new Error('fields');
  return text;
}

async function setPayment(key,paid) {
  await mutate(value=>payDue(assertActive(value),key,paid));
  render();
  toast(paid ? t('Pago registrado','Payment recorded') : t('Pago revertido','Payment reversed'));
  if (paid) {
    const row=[...document.querySelectorAll('[data-action=reverse-payment]')].find(btn=>btn.dataset.key===key)?.closest('tr');
    animate(row,'paid');
    play('sound-payment-soft');
  }
}

async function renderCatalog() {
  const content=document.getElementById('catalog-content');
  if (!content) return;
  for (const tab of root.querySelectorAll('[data-action=catalog-tab]')) tab.setAttribute('aria-pressed',String(tab.dataset.key===ui.catalog));
  if (ui.catalog==='photos') {
    if (!photoList.value && !photoList.error) {
      content.innerHTML=`<p data-enter="loading">${t('Cargando catálogo de fotografías…','Loading photo catalog…')}</p>`;
      animate(content.firstElementChild,'loading');
      if (photoList.loading) return;
      photoList.loading=true;
      try {
        const response=await fetch(hosted('/photos.json'));
        if (!response.ok) throw new Error('photos');
        photoList.value=await response.json();
      } catch { photoList.error=true; }
      finally { photoList.loading=false; }
      if (ui.catalog==='photos') renderCatalog();
      return;
    }
    if (photoList.error) {
      content.textContent=t('No se pudo cargar el catálogo de fotografías.','The photo catalog could not be loaded.');
      return;
    }
    content.innerHTML=`<p class="muted">${photoList.value.length} ${t('fotografías de referencia generadas','generated reference photographs')} · <a href="https://openai.com/policies/terms-of-use/" target="_blank" rel="noopener noreferrer">${t('Términos de uso de OpenAI','OpenAI Terms of Use')}</a></p>
      <div class="photo-catalog">${photoList.value.map(row=>`<figure data-motion="photo"><img loading="lazy" decoding="async" width="260" height="260"
      src="${e(hosted('/'+row.file))}" alt="${e(row[lang])}"><figcaption><strong>${e(row[lang])}</strong><small>${e(row.id)} · ${t('Generada con OpenAI','Generated with OpenAI')}</small>
      <small>${t('Uso sujeto a términos de OpenAI','Use subject to OpenAI terms')}</small></figcaption></figure>`).join('')}</div>`;
    return;
  }
  const isMotion=ui.catalog==='motions';
  const entries=isMotion?motionCatalog:soundCatalog;
  content.innerHTML=`<p class="muted">${entries.length} ${isMotion?t('animaciones','animations'):t('efectos de sonido','sound effects')}</p>
    <div class="asset-grid">${entries.map(item=>`<article class="asset-entry">
      ${isMotion?`<span class="motion-sample" aria-hidden="true">${icon('spark',19)}</span>`:icon('sound',19)}
      <div><strong>${e(item[lang])}</strong><small>${e(item.id)}</small></div>
      ${btn(icon('play',16),isMotion?'play-motion':'play-sound','icon-button',`data-key="${item.id}" aria-label="${t('Previsualizar','Preview')} ${e(item[lang])}"`)}</article>`).join('')}</div>`;
}

document.addEventListener('click',async event=>{
  const target=event.target.closest('a,button');
  if (!target) return;
  if (target.dataset.publicLanguage) storage.setItem(LANG,target.dataset.publicLanguage);
  if (target.dataset.track) analytics(target.dataset.track);
  if (target.dataset.motion) animate(target,target.dataset.motion);
  const action=target.dataset.action;
  if (action && Object.hasOwn(actions,action)) {
    if (target.disabled) return;
    try { await actions[action](target.dataset.key,target); }
    catch (error) { toast(errorText(error),'error'); }
    return;
  }
  if (event.button!==0 || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || target.tagName!=='A'
    || target.target || !target.href?.startsWith(location.origin+'/') || target.hash) return;
  const url=new URL(target.href);
  if (basePath && !url.pathname.startsWith(basePath + '/')) return;
  const path=localPath(url.pathname).replace(/\/+$/,'')||'/';
  if (privateRoutes.includes(path)) {
    event.preventDefault();
    go(path+url.search);
  }
});

document.addEventListener('change',event=>{
  const input=event.target;
  const key=input.dataset.change;
  if (key==='country') {
    input.form.elements.currency.value=markets[input.value][2];
    animate(input,'field');
  } else if (key==='reminder-template') {
    const row=account.dues.find(item=>item.id===input.dataset.row);
    const template=account.templates.find(item=>item.id===input.value);
    if (row && dialog) dialog.querySelector('textarea[name=message]').value=reminder(account,row,template?.message);
  } else if (key==='view') {
    const preview=input.closest('form')?.querySelector('#view-preview');
    if (preview) { preview.textContent=input.dataset.preview; animate(preview,'preview'); }
  } else if (key==='allMonths' || key==='aging') {
    ui[key]=key==='allMonths'?input.checked:input.value;
    render();
    root.querySelector(`[data-change="${key}"]`)?.focus();
  } else if (['month','studentStatus','groups','sites','feeStatus'].includes(key) && input.value !== ui[key]) {
    if (key==='month' && (!input.value || !input.validity.valid)) { toast(errorText(new Error('month')),'error'); return; }
    if (key==='month' && route==='/setup') { ui.month=input.value; return; }
    ui[key]=input.value;
    ui.page=0;
    render();
    root.querySelector(`[data-change="${key}"]`)?.focus();
  }
});

document.addEventListener('input',event=>{
  const input=event.target;
  if (input.dataset.input!=='search') return;
  ui.search=clean(input.value,80); ui.page=0;
  const template=document.createElement('template');
  template.innerHTML=prefixLinks(dashboard(account,route,ui),basePath);
  document.getElementById('student-results').replaceChildren(...template.content.querySelector('#student-results').childNodes);
});

const hovered = new WeakMap();
document.addEventListener('pointerover',event=>{
  const target=event.target.closest('[data-motion]');
  if (!target || target.contains(event.relatedTarget) || Date.now()-(hovered.get(target)??0)<550) return;
  hovered.set(target,Date.now());
  animate(target,target.dataset.motion);
});
document.addEventListener('keydown',event=>{
  if (event.key==='Escape' && !dialog) {
    document.querySelector('.dashboard')?.classList.remove('menu-open');
    document.querySelector('[data-action=menu]')?.setAttribute('aria-expanded','false');
  }
});
window.addEventListener('popstate',()=>{ closeDialog(false); render(); });
window.addEventListener('storage',event=>{
  if (event.key===STORE && privateRoutes.includes(route)) { closeDialog(); render(); }
  if (event.key===CONSENT) { configureAnalytics(config,storage); showCookies(); }
  if (event.key===AUDIO) { if (storage.getItem(AUDIO)!=='yes') stopSound(); soundToggle(); }
});
if (sampleRequested) {
  const sampleLang = new URLSearchParams(location.search).get('lang')==='en'?'en':'es';
  const exampleState=readState(storage);
  const sample=signIn(exampleState,'showcase@example.test',sampleLang);
  activate(sample,'expansion');
  if (!sample.onboarding.complete) {
    sample.profile.name=sampleLang==='en'?'Prisma Example Academy':'Academia Prisma de ejemplo';
    sample.profile.fee=sampleLang==='en'?45:15000;
    sample.profile.view='collections';
    sample.onboarding={step:5,complete:true};
    loadExamples(sample);
    const now=new Date();
    const earlier=new Date(now.getFullYear(),now.getMonth()-1,10);
    issueDues(sample,currentMonth(earlier));
    issueDues(sample,currentMonth(now));
    payDue(sample,sample.dues.at(-1).id,true);
  }
  storage.setItem(STORE,JSON.stringify(exampleState));
  history.replaceState({},'',hosted('/app'));
}
configureAnalytics(config,storage);
render(true);
