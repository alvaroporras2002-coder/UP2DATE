import { activities, breakdown, currentMonth, currencies, daysLate, dueBalance, duePaid, dueStatus, effectiveView, formatDay,
  localeOf, markets, money, planFor, plans, previewDues, reminder, suggestedView, viewsFor } from './model.js';
import { planCards, home, pageInfo } from './public.js';
import { brand, btn, check, escape as e, field, icon, link, option, submit, textFor } from './ui.js';

const viewNames = {
  collections: ['Cobros','Collections','wallet'], students: ['Alumnos','Students','people'],
  groups: ['Grupos','Groups','people'], sites: ['Sedes','Locations','building'],
  fees: ['Mensualidades','Monthly fees','wallet'], reminders: ['Recordatorios','Reminders','message'],
  settings: ['Configuración','Settings','settings'], plan: ['Mi plan','My plan','grid']
};
const statusNames = { paid: ['Pagada','Paid'], pending: ['Pendiente','Pending'], overdue: ['Vencida','Overdue'] };
const form = (kind,body,extra = '') => `<form data-form="${kind}" class="stack" ${extra}>${body}</form>`;
const input = (name,value = '',extra = '') => `<input name="${name}" value="${e(value)}" ${extra}>`;
const select = (name,options,extra='') => `<select name="${name}" ${extra}>${options.join('')}</select>`;
const textarea = (name,value,max,required = false) => `<textarea name="${name}" maxlength="${max}" rows="3" ${required ? 'required' : ''}>${e(value)}</textarea>`;
const note = (copy,style='') => `<p class="notice ${style}" data-enter="banner">${copy}</p>`;
const empty = (copy,body='') => `<div class="empty"><span class="icon-box">${icon('wallet')}</span><h3>${copy}</h3>${body}</div>`;
const panel = (title,body,attribute='') => `<section class="panel" ${attribute}><h2>${title}</h2>${body}</section>`;
const heading = (title,sub='',action='') => `<div class="panel-heading"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${action}</div>`;
const amountOf = (profile,row) => money(row.amount, row.currency ?? profile.currency,localeOf(profile));
const demoTag = t => `<span class="status example">${t('Ejemplo','Sample')}</span>`;
const monthFormat = (month,locale) => new Intl.DateTimeFormat(locale,{ month:'long', year:'numeric',timeZone:'UTC' }).format(new Date(month+'-01'));
const monthInput = (month,t) => field(t('Mes','Month'),input('month',month,'type="month" min="2000-01" max="2099-12" data-change="month" required'));

function frame(lang,content,wide = false,account = null) {
  const t = textFor(lang);
  return `<header class="flow-header"><div class="wrap nav-main">${brand(home(lang))}
  <div class="nav-actions"><span class="demo-label">${icon('lock',14)} ${t('Modo demo','Demo mode')}</span>
  ${btn(lang === 'es' ? 'EN' : 'ES','language','quiet','data-motion="sidebar"')}
  ${account ? btn(t('Cerrar sesión','Sign out'),'logout','quiet') : ''}</div></div></header>
  <main id="main" class="flow-main ${wide ? 'wide' : ''}">${content}</main>
  <footer class="flow-footer"><a href="${lang === 'en' ? '/en/privacy' : '/privacy'}">${t('Privacidad','Privacy')}</a>${btn(t('Preferencias de cookies','Cookie preferences'),'cookies','text-button')}</footer>`;
}

export function accessPage(route,lang,account,ui) {
  const t = textFor(lang);
  if (['/register','/login'].includes(route)) {
    const login = route === '/login';
    return frame(lang,`<section class="flow-card" data-enter="view">
      <div class="icon-box">${icon('people')}</div><h1>${login ? t('Entra a tu academia','Sign in to your academy') : t('Prueba UP2DATE','Try UP2DATE')}</h1>
      <p>${t('Usa un correo ficticio terminado en .test o el perfil de Google de prueba.','Use a fictional email ending in .test or the Google test profile.')}</p>
      ${form('sign-in',field(t('Correo de prueba','Test email'),input('email','','type="email" maxlength="120" placeholder="academia@example.test" autocomplete="off" required'))+submit(login ? t('Iniciar sesión demo','Sign in to demo') : t('Crear perfil demo','Create demo profile')))}
      ${btn(t('Continuar con Google · demo','Continue with Google · demo'),'google','outline full')}
      <p class="switch-access">${login ? t('¿Primera vez?','First visit?') : t('¿Ya tienes perfil?','Already have a profile?')} <a href="${login ? '/register' : '/login'}${lang === 'en' ? '?lang=en' : ''}">${login ? t('Registrarse','Sign up') : t('Iniciar sesión','Sign in')}</a></p></section>`,false,null);
  }
  if (route === '/plans') {
    return frame(lang,`${heading(t('Elige tu plan','Choose your plan'),t('La compra se simula y no requiere tarjeta.','Checkout is simulated and requires no card.'))}<div class="three">${planCards(lang,true)}</div>`,true,account);
  }
  if (route === '/confirmed') {
    return frame(lang,`<section class="flow-card" data-enter="success"><div class="icon-box">${icon('check')}</div>
      <h1>${t('Pago simulado confirmado','Simulated payment confirmed')}</h1><p>UP2DATE ${planFor(account)[lang]}</p>
      ${link(t('Configurar mi academia','Set up my academy'),'/setup','primary')}</section>`,false,account);
  }
  const choice = plans[account.subscription.chosen] ?? plans.inicio;
  return frame(lang,`<section class="flow-card" data-enter="checkout"><div class="icon-box">${icon('wallet')}</div>
    <h1>${t('Pago simulado','Simulated checkout')}</h1><p>${t('La demo no solicita datos de tarjeta ni realiza cargos.','The demo never asks for card details or charges you.')}</p>
    <div class="checkout-plan"><strong>UP2DATE ${choice[lang]}</strong><b>US$${choice.price} / ${t('mes','month')}</b></div>
    ${ui.paymentFailed ? `<div role="alert" class="notice danger" data-enter="alert">${t('El pago simulado falló. Puedes volver a intentarlo.','The simulated payment failed. You can try again.')}</div>` : ''}
    <div class="stack">${btn(t('Simular pago exitoso','Simulate successful payment'),'pay-success','primary')}
    ${btn(t('Simular pago fallido','Simulate failed payment'),'pay-fail','outline')}${link(t('Cambiar selección','Change selection'),'/plans','quiet')}</div></section>`,false,account);
}

function identityFields(profile,t) {
  const names = new Intl.DisplayNames([profile.lang],{ type:'currency' });
  return field(t('Nombre de la academia','Academy name'),input('name',profile.name,'required maxlength="80" autocomplete="organization"'))+
    `<div class="form-grid">${field(t('Actividad','Activity'),select('activity',Object.entries(activities).map(([key,value])=>option(key,t(...value),profile.activity))))}
    ${field(t('País','Country'),select('country',Object.entries(markets).map(([key,value])=>option(key,t(value[0],value[1]),profile.country)),'data-change="country"'))}
    ${field(t('Idioma','Language'),select('lang',[option('es','Español',profile.lang),option('en','English',profile.lang)]),'')}
    ${field(t('Moneda de las cuotas','Fee currency'),select('currency',currencies.map(key=>option(key,`${key} · ${names.of(key)}`,profile.currency))),t('La sugerimos según tu país. Puedes cambiarla.','Suggested from your country. You can change it.'))}
    ${field(t('Formato regional','Regional format'),select('format',[option('auto',t('Automático según el país','Automatic from country'),profile.format),
    ...Object.entries(markets).filter(([key])=>key!=='other').map(([key,value])=>option(key,t(value[0],value[1]),profile.format))]),
    t('Se aplica a fechas y números.','Applies to dates and numbers.'))}</div>`;
}

function billingFields(profile,t) {
  return `<div class="form-grid">${field(t('Cuota habitual','Default monthly fee')+' ('+profile.currency+')',input('fee',profile.fee,'type="number" min="0" max="1000000000" step="any" required'))}
    ${field(t('Día de vencimiento mensual','Monthly due day'),input('dueDay',profile.dueDay,'type="number" min="1" max="31" step="1" required'),t('Si el mes es más corto, se usa su último día.','Shorter months use their last day.'))}</div>
    ${field(t('Instrucciones de pago','Payment instructions'),textarea('instructions',profile.instructions,300))}
    ${field(t('Mensaje de recordatorio','Reminder message'),textarea('template',profile.template,640),'{name} · {amount} · {due} · {instructions}')}`;
}

function viewChooser(account,lang,selected,onboarding = false) {
  const t = textFor(lang);
  const descriptions = {
    collections:[t('Cuotas pendientes, vencidas y pagos recientes.','Pending and overdue fees and recent payments.'),t('Pendientes · Vencidas · Pagos recientes','Pending · Overdue · Recent payments')],
    students:[t('Listado, búsqueda e historial por alumno.','Directory, search and individual student history.'),t('Buscar alumnos · Historial','Find students · History')],
    groups:[t('Alumnos y cobros por grupo.','Students and collections by group.'),t('Grupos · Alumnos activos · Totales','Groups · Active students · Totals')],
    sites:[t('Resumen consolidado y totales por sede.','Consolidated summary and totals by location.'),t('Todas las sedes · Total por sede','All locations · Totals by location')]
  };
  const allowed = viewsFor(account);
  const suggestion = suggestedView(account);
  return `<fieldset class="view-options"><legend>${t('Vista inicial','Home view')}</legend>
    ${Object.entries(descriptions).map(([key,[description,preview]]) => {
      const [es,en,i] = viewNames[key], permitted = allowed.includes(key);
      return `<label data-motion="preview"><input type="radio" name="view" value="${key}" data-change="view"
      data-preview="${e(preview)}" ${(selected || suggestion) === key ? 'checked' : ''} ${permitted ? '' : 'disabled'}>
      <span>${icon(i,20)} <strong>${t(es,en)}</strong><small>${description}</small>
      ${!permitted ? `<small>${t('Disponible en','Available in')} ${(key === 'groups' ? plans.impulso : plans.expansion)[lang]}</small>` :
      onboarding && key === suggestion ? `<small class="recommended">${t('Sugerida para tu academia','Suggested for your academy')}</small>` : ''}</span></label>`;
    }).join('')}</fieldset>
    <div class="view-preview" data-enter="preview"><span>${t('Vista previa','Preview')}</span>
    <strong id="view-preview">${descriptions[selected || suggestion]?.[1] ?? descriptions.collections[1]}</strong></div>`;
}

function studentFields(account,t,student = {}) {
  const plan = planFor(account);
  return field(t('Nombre del alumno','Student name'),input('name',student.name,'maxlength="80" required'))+
    `<div class="form-grid">${field(t('WhatsApp internacional','International WhatsApp number'),input('phone',student.phone,'type="tel" maxlength="18" placeholder="+50600000000"'),t('Opcional. Incluye el prefijo internacional.','Optional. Include the country calling code.'))}
    ${field(t('Tarifa individual','Individual rate')+' ('+account.profile.currency+')',input('fee',student.fee,'type="number" min="0" max="1000000000" step="any"'),t('Vacío usa la cuota habitual.','Leave blank to use the default monthly fee.'))}
    ${['groups','sites'].filter(type=>plan[type]).map(type=>field(t(...viewNames[type].slice(0,2)),select(type,[option('',t('Sin asignar','Unassigned'),student[type]),...account[type].map(row=>option(row.id,row.name,student[type]))]))).join('')}</div>`+
    check('active',t('Alumno activo','Active student'),student.active ?? true);
}

export function setupPage(account,ui) {
  const lang = account.profile.lang, t = textFor(lang), profile = account.profile;
  const {step} = account.onboarding;
  const plan = planFor(account);
  const steps = [t('Tu academia','Your academy'),t('Cómo trabajas','How you work'),t('Qué quieres ver al entrar','What you want to see first'),t('Cómo cobras','How you charge'),t('Tus primeros registros','Your first records')];
  let content = '';
  const next = t('Guardar y continuar','Save and continue');
  if (step === 1) content = form('setup-identity',identityFields(profile,t)+submit(next));
  if (step === 2) content = form('setup-work',
    field(t('¿Cuántos alumnos tienes?','How many students do you have?'),input('studentsExpected',profile.studentsExpected,'type="number" min="0" max="100000" required'),t(`Tu plan admite ${plan.limit} alumnos activos.`,`Your plan supports ${plan.limit} active students.`))+
    field(t('Forma de asignar tarifas','How you set fees'),select('billing',[option('same',t('La misma cuota para todos','Same fee for everyone'),profile.billing),option('individual',t('Tarifas individuales','Individual rates'),profile.billing)]))+
    (plan.groups ? check('groups',t('Organizo alumnos por grupos','I organize students into groups'),profile.groups) : note(t('Los grupos están disponibles desde Impulso.','Groups are available on Growth and above.')))+
    (plan.sites ? check('sites',t('Trabajo en varias sedes','I run multiple locations'),profile.sites) : note(t('Las sedes están disponibles en Expansión.','Locations are available on Expansion.')))+submit(next));
  if (step === 3) content = form('setup-view',viewChooser(account,lang,profile.view && viewsFor(account).includes(profile.view) ? profile.view : '',true)+submit(next));
  if (step === 4) content = form('setup-billing',billingFields(profile,t)+note(profile.billing==='individual' ? t('Agrega las tarifas individuales en la ficha de cada alumno. Si la dejas vacía, se usará la cuota habitual.','Enter individual rates on each student’s record. The default fee applies when the rate is blank.') : t('Esta cuota se aplica a cada alumno. Puedes hacer excepciones con una tarifa individual.','This fee applies to each student. You can set an individual rate for exceptions.'))+submit(next));
  if (step === 5) {
    const count = account.students.length;
    const choice = account.onboarding.records;
    const preview = ui.previewMonth ? previewDues(account,ui.previewMonth) : [];
    content = `<p>${t('Agrega un alumno, carga ejemplos ficticios o abre el panel con los registros que ya tengas. Una academia nueva puede empezar vacía.','Add a student, load fictional samples, or open the dashboard with the records you already have. New academies can start empty.')}</p>
      <div class="actions">
      ${btn(t('Agregar alumno','Add student'),'add-student','outline')}
      ${btn(t('Cargar ejemplos','Load samples'),'examples','outline','data-motion="field"')}
      ${!count ? btn(t('Empezar vacío','Start empty'),'records-empty',choice === 'empty' ? 'selected outline' : 'outline') : ''}
      </div>${count ? `<ul class="first-records">${account.students.slice(0,8).map(row=>`<li>${e(row.name)} ${row.example ? demoTag(t) : ''}</li>`).join('')}</ul>` : ''}
      ${choice === 'empty' ? note(t('El panel empezará sin alumnos.','Your dashboard will start without students.')) : ''}
      ${count ? form('setup-preview',monthInput(ui.month,t)+submit(t('Previsualizar primer mes','Preview first month'))) : ''}
      ${ui.previewMonth ? `<div class="view-preview" data-enter="preview"><span>${t('Vista previa de cuotas','Fee preview')} · ${e(monthFormat(ui.previewMonth,localeOf(profile)))}</span>
        <strong>${preview.length} ${t('cuotas nuevas','new monthly fees')}</strong>${preview.length ? `<ul>${preview.slice(0,8).map(row=>`<li>${e(row.name)} · ${e(amountOf(profile,row))} · ${e(formatDay(row.due,localeOf(profile)))}</li>`).join('')}</ul>${preview.length > 8 ? `<p>${t('Y otras','And others')}: ${preview.length - 8}</p>` : ''}${check('setup-issue',t('Crear estas cuotas al confirmar','Issue these fees when I confirm'))}` : ''}</div>` : ''}
      ${btn(t('Confirmar y abrir el panel','Confirm and open dashboard'),'finish-setup','primary')}`;
  }
  return frame(lang,`<section class="flow-card setup-card" data-enter="wizard"><div class="step-head">
    <p class="kicker">${t('Configuración inicial','Initial setup')} · ${step}/5</p><div class="steps" aria-label="${t('Progreso','Progress')}">${steps.map((label,i)=>`<span title="${label}" class="${i<step ? 'done' : ''}"></span>`).join('')}</div></div>
    <h1>${steps[step-1]}</h1>${content}
    ${step>1 ? btn(`${icon('back',17)} ${t('Paso anterior','Previous step')}`,'setup-back','quiet') : ''}</section>`,false,account);
}

const dueBadge = (row,t) => {
  const status = dueStatus(row);
  return `<span class="status ${status}" ${status === 'overdue' ? 'data-motion="overdue"' : ''}>${t(...statusNames[status])}</span>`;
};

function metrics(rows,profile,t) {
  const totals=Object.entries(breakdown(rows,profile.currency));
  return `<div class="three metrics">${['paid','pending','overdue'].map((status,i)=>
    `<article class="metric" data-motion="metric"><span class="icon-box">${icon(['check','clock','wallet'][i],20)}</span><div><span>${[
    t('Total cobrado','Collected'),t('Pendiente','Pending'),t('Vencido','Overdue')][i]}</span>
    ${totals.map(([code,total])=>`<strong>${e(money(total[status],code,localeOf(profile)))}</strong>`).join('')}</div></article>`).join('')}</div>`;
}

function duesTable(account,rows,t,compact = false) {
  const profile=account.profile,locale=localeOf(profile);
  if (!rows.length) return empty(t('No hay mensualidades para esta vista','No monthly fees in this view'),
    link(t('Ir a mensualidades','Go to monthly fees'),'/app/fees','outline'));
  return `<div class="table-scroll" data-enter="table"><table><thead><tr>
    ${[t('Alumno','Student'),t('Vencimiento','Due date'),t('Importe','Amount'),t('Estado','Status'),...(compact?[]:[t('Acciones','Actions')])].map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>
    ${rows.map(row=>`<tr data-motion="row"><th scope="row">${e(row.name)} ${row.example ? demoTag(t) : ''}</th>
      <td>${e(formatDay(row.due,locale))}</td><td>${e(amountOf(profile,row))}${row.discount || duePaid(row) ? `<br><small>${t('Saldo','Balance')} ${e(amountOf(profile,{...row,amount:dueBalance(row)}))}</small>` : ''}</td><td>${dueBadge(row,t)}</td>
      ${compact ? '' : `<td><div class="actions">${btn(row.paidAt ? t('Revertir pago','Reverse payment') : t('Registrar pago','Record payment'),row.paidAt ? 'reverse-payment' : 'record-payment','small outline',`data-key="${e(row.id)}"`)}
      ${btn(t('Abonos y descuento','Payments and discount'),'manage-due','small quiet',`data-key="${e(row.id)}"`)}
      ${row.paidAt ? '' : btn(t('Recordatorio','Reminder'),'open-reminder','small quiet',`data-key="${e(row.id)}"`)}</div></td>`}</tr>`).join('')}</tbody></table></div>`;
}

function activeMonth(account,ui) {
  return account.dues.filter(row=>row.month===ui.month);
}

function collectionChart(rows,profile,t) {
  if (!rows.length) return '';
  return panel(t('Progreso del mes','Monthly progress'),
    Object.entries(breakdown(rows,profile.currency)).map(([code,total])=>{
      const all=total.paid+total.pending+total.overdue;
      const percentage=all ? Math.round(total.paid/all*100) : 0;
      return `<div class="collection-chart" data-motion="chart" data-enter="chart"><label>${code} · ${t('Porcentaje cobrado','Percentage collected')}
        <meter min="0" max="100" value="${percentage}">${percentage}%</meter></label><strong>${percentage}%</strong></div>`;
    }).join(''));
}

function collections(account,ui,t) {
  const rows=activeMonth(account,ui);
  const recent=[...rows.filter(row=>row.paidAt)].sort((a,b)=>b.paidAt.localeCompare(a.paidAt)).slice(0,5);
  const outstanding=rows.filter(row=>!row.paidAt).sort((a,b)=>a.due.localeCompare(b.due));
  const sampleDue = ui.sampleTab ? account.dues.find(row=>dueStatus(row)==='overdue' && dueBalance(row)>0) : null;
  const sampleTask = sampleDue ? panel(t('Prueba preparar un recordatorio','Try preparing a reminder'),
    `<p>${e(sampleDue.name)} · <strong>${e(amountOf(account.profile,{...sampleDue,amount:dueBalance(sampleDue)}))}</strong> · ${t('Cuota vencida','Overdue fee')}</p>
    ${btn(t('Preparar recordatorio','Prepare reminder'),'open-reminder','primary',`data-key="${e(sampleDue.id)}"`)}`,'data-sample-task') : '';
  return heading(t('Resumen de cobros','Collections overview'),'',monthInput(ui.month,t))+sampleTask+metrics(rows,account.profile,t)+
    panel(t('Pendientes y vencidas','Pending and overdue'),duesTable(account,outstanding.slice(0,8),t,true))+
    panel(t('Pagos recientes','Recent payments'),duesTable(account,recent,t,true))+collectionChart(rows,account.profile,t);
}

function students(account,ui,t) {
  const plan=planFor(account);
  const available=['groups','sites'].filter(v=>plan[v]);
  const rows=account.students.filter(row=>!ui.search || row.name.toLocaleLowerCase(account.profile.lang).includes(ui.search.toLocaleLowerCase(account.profile.lang)))
    .filter(row=>!plan.groups || (ui.studentStatus==='active' ? row.active : ui.studentStatus==='inactive' ? !row.active : true))
    .filter(row=>available.every(type=>!ui[type] || row[type]===ui[type]));
  const filters=plan.groups ? field(t('Estado','Status'),select('studentStatus',[option('',t('Todos','All'),ui.studentStatus),option('active',t('Activos','Active'),ui.studentStatus),option('inactive',t('Inactivos','Inactive'),ui.studentStatus)],'data-change="studentStatus"'))+
    available.map(type=>field(t(...viewNames[type].slice(0,2)),select(type,[option('',t('Todos','All'),ui[type]),...account[type].map(row=>option(row.id,row.name,ui[type]))],`data-change="${type}"`))).join('') : '';
  return heading(t('Alumnos','Students'),t(`${account.students.filter(row=>row.active).length} de ${plan.limit} alumnos activos`,`${account.students.filter(row=>row.active).length} of ${plan.limit} active students`),
    `<div class="actions">${btn(t('Importar alumnos','Import students'),'import-students','outline')}${btn(`${icon('plus',18)} ${t('Agregar alumno','Add student')}`,'add-student','primary')}</div>`)+
    `<section class="panel"><div class="filters">${field(t('Buscar por nombre','Search by name'),input('search',ui.search,'type="search" maxlength="80" data-input="search"'))}${filters}</div>
    <div id="student-results">${studentResults(rows,account,ui,t)}</div></section>`;
}

function studentResults(rows,account,ui,t) {
  if (!rows.length) return empty(account.students.length ? t('Sin resultados','No results') : t('Aún no tienes alumnos','No students yet'),
    account.students.length ? '' : btn(t('Agregar primer alumno','Add your first student'),'add-student','outline'));
  const page=Math.max(0,Math.min(ui.page,Math.ceil(rows.length/20)-1));
  return `<ul class="student-list">${rows.slice(page*20,page*20+20).map(row=>`<li data-motion="row"><span class="avatar">${e(row.name.slice(0,2).toUpperCase())}</span>
    <div><strong>${e(row.name)}</strong> ${row.example ? demoTag(t) : ''}<small>${row.active ? t('Activo','Active') : t('Inactivo','Inactive')}</small></div>
    <div class="actions">${btn(t('Historial','History'),'history','small quiet',`data-key="${e(row.id)}"`)}
    ${btn(t('Editar','Edit'),'edit-student','small outline',`data-key="${e(row.id)}"`)}</div></li>`).join('')}</ul>
    ${rows.length>20 ? `<div class="pagination">${btn(t('Anterior','Previous'),'paginate','small outline',`data-key="${page-1}" ${page===0?'disabled':''}`)}
    <span>${page+1} / ${Math.ceil(rows.length/20)}</span>${btn(t('Siguiente','Next'),'paginate','small outline',`data-key="${page+1}" ${(page+1)*20>=rows.length?'disabled':''}`)}</div>` : ''}`;
}

function fees(account,ui,t) {
  const rows=activeMonth(account,ui);
  const plan=planFor(account);
  const visible=rows.filter(row=>!plan.groups||!ui.feeStatus||dueStatus(row)===ui.feeStatus);
  return heading(t('Mensualidades','Monthly fees'),t('Emite cuotas por mes y actualiza los pagos recibidos por tu academia.','Issue monthly fees and update payments your academy has received.'))+
    `<section class="panel"><div class="filters">${monthInput(ui.month,t)}
    ${plan.groups ? field(t('Estado','Status'),select('feeStatus',[option('',t('Todos','All'),ui.feeStatus),...Object.entries(statusNames).map(([key,value])=>option(key,t(...value),ui.feeStatus))],'data-change="feeStatus"')) : ''}
    ${btn(t('Previsualizar cuotas','Preview fees'),'preview-fees','primary')}
    ${plan.groups ? btn(t('Exportar CSV','Export CSV'),'export','outline') : ''}</div>
    ${visible.length ? duesTable(account,visible,t) : empty(t('Aún no hay mensualidades para esta vista','No monthly fees yet in this view'),link(t('Ver alumnos','View students'),'/app/students','outline'))}</section>`;
}

function divisions(account,ui,t,type) {
  const rows=activeMonth(account,ui);
  return heading(t(...viewNames[type].slice(0,2)),t('Consulta los alumnos y las cuotas del mes por sección.','Review students and monthly fees by section.'),monthInput(ui.month,t))+
    (type==='sites' ? metrics(rows,account.profile,t) : '')+
    panel(type==='sites' ? t('Agregar sede','Add location') : t('Agregar grupo','Add group'),
      form('division',field(t('Nombre','Name'),input('name','','required maxlength="50"'))+submit(t('Agregar','Add')),`data-key="${type}"`))+
    (account[type].length ? account[type].map(group=>{
      const groupRows=rows.filter(row=>row[type]===group.id);
      const enrolled=account.students.filter(row=>row.active&&row[type]===group.id);
      return panel(e(group.name),`<p>${enrolled.length} ${t('alumnos activos','active students')}</p>
        ${enrolled.length ? `<ul class="first-records">${enrolled.map(row=>`<li>${e(row.name)} ${row.example ? demoTag(t) : ''}</li>`).join('')}</ul>` : ''}
        ${metrics(groupRows,account.profile,t)}${duesTable(account,groupRows,t,true)}`);
    }).join('') : '')+
    (rows.some(row=>!row[type]) ? panel(t('Sin asignar','Unassigned'),duesTable(account,rows.filter(row=>!row[type]),t,true)) : '');
}

function reminders(account,ui,t) {
  const rows=account.dues.filter(row=>!row.paidAt && (ui.allMonths || row.month===ui.month))
    .filter(row=>ui.aging==='upcoming'?daysLate(row)===0:ui.aging==='30'?daysLate(row)>=30:ui.aging==='1'?daysLate(row)>0&&daysLate(row)<30:true)
    .sort((a,b)=>a.due.localeCompare(b.due));
  const filters=`<div class="filters">${field(t('Atraso','Days overdue'),select('aging',[
    option('',t('Todos','All'),ui.aging??''),option('upcoming',t('Al día','Not overdue'),ui.aging),option('1',t('1–29 días','1–29 days'),ui.aging),
    option('30',t('30 días o más','30 days or more'),ui.aging)],'data-change="aging"'))}
    <label class="check-field"><input type="checkbox" data-change="allMonths" ${ui.allMonths?'checked':''}> ${t('Todos los meses','All months')}</label></div>`;
  return heading(t('Recordatorios','Reminders'),t('Revisa el texto y elige cómo compartirlo.','Review the text and choose how to share it.'),monthInput(ui.month,t))+
    panel(t('Cuotas por cobrar','Outstanding fees'),filters+(rows.length ? `<ul class="student-list">${rows.map(row=>`<li><div><strong>${e(row.name)}</strong> ${row.example ? demoTag(t) : ''}<small>${e(amountOf(account.profile,{...row,amount:dueBalance(row)}))} · ${e(formatDay(row.due,localeOf(account.profile)))}${daysLate(row)?` · ${daysLate(row)} ${t('días de atraso','days overdue')}`:''}</small>
    ${row.followUps?.findLast(item=>item.sent) ? `<small>${t('Último envío registrado','Last marked sent')} · ${e(formatDay(row.followUps.findLast(item=>item.sent).at,localeOf(account.profile)))}</small>` : ''}</div>
    ${btn(t('Preparar recordatorio','Prepare reminder'),'open-reminder','outline',`data-key="${e(row.id)}"`)}</li>`).join('')}</ul>` : empty(t('No hay recordatorios pendientes','No pending reminders'))))+
    (planFor(account).groups ? panel(t('Plantillas reutilizables','Reusable templates'),
      (account.templates.length ? `<ul class="first-records">${account.templates.map(item=>`<li>${e(item.name)} ${btn(t('Quitar','Remove'),'remove-template','small quiet',`data-key="${e(item.id)}"`)}</li>`).join('')}</ul>` : '')+
      form('template',field(t('Nombre de la plantilla','Template name'),input('name','','maxlength="50" required'))+
      field(t('Mensaje','Message'),textarea('template',account.profile.template,640,true),t('Guarda hasta 12 plantillas. Usa el mismo nombre para actualizar una.','Save up to 12 templates. Use the same name to update one.')+' {name} · {amount} · {due} · {instructions}')+submit(t('Guardar plantilla','Save template')))) : '');
}

function settings(account,lang,t) {
  return heading(t('Configuración','Settings'))+
    panel(t('Perfil de la academia','Academy profile'),form('profile',identityFields(account.profile,t)+submit(t('Guardar perfil','Save profile'))))+
    panel(t('Vista de inicio','Home view'),form('home-view',viewChooser(account,lang,effectiveView(account))+submit(t('Guardar vista','Save view'))))+
    panel(t('Preferencias de cobro','Billing preferences'),form('billing',billingFields(account.profile,t)+note(t('Los cambios de tarifa, moneda y vencimiento se aplican a cuotas futuras. Al cambiar la moneda se conserva el valor numérico de las tarifas guardadas.','Rate, currency and due-date changes apply to future fees. Changing currency keeps the numeric value of saved rates.'))+submit(t('Guardar preferencias','Save preferences'))))+
    panel(t('Suscripción y preferencias','Subscription and preferences'),`<div class="actions">${link(t('Mi plan','My plan'),'/app/plan','outline')}
    ${btn(t('Preferencias de cookies','Cookie preferences'),'cookies','outline')}${btn(t('Activar sonido','Enable sound'),'toggle-sound','outline','id="sound-toggle" aria-pressed="false"')}</div>`)+
    panel(t('Datos de la demostración','Demo data'),`<div class="actions">${btn(t('Quitar ejemplos','Remove samples'),'remove-examples','outline')}
    ${btn(t('Reiniciar configuración','Restart setup'),'reset-setup','outline')}${btn(t('Borrar perfil demo','Delete demo profile'),'delete-demo','danger-button')}</div>`);
}

function myPlan(account,lang,t) {
  const plan=planFor(account);
  return heading(t('Mi plan','My plan'),t('Administra tu suscripción de prueba.','Manage your test subscription.'))+
    panel('UP2DATE '+plan[lang],`<p>US$${plan.price} / ${t('mes','month')} · <strong>${t('Activo','Active')}</strong></p>
    <div class="actions">${btn(t('Simular renovación','Simulate renewal'),'renew','outline')}
    ${btn(t('Simular cancelación','Simulate cancellation'),'cancel-plan','danger-button')}</div>`)+
    `<div class="three">${planCards(lang,true,account.subscription.plan)}</div>`;
}

export function dashboard(account,route,ui) {
  const lang=account.profile.lang,t=textFor(lang),plan=planFor(account);
  const initial=effectiveView(account);
  let section=route.split('/')[2]||initial;
  if (!Object.hasOwn(viewNames,section)||(!plan.groups&&section==='groups')||(!plan.sites&&section==='sites')) section='collections';
  const allowed=viewsFor(account);
  const modules=[initial,...allowed.filter(key=>key!==initial),'fees','reminders','settings','plan'];
  const content={
    collections:()=>collections(account,ui,t),students:()=>students(account,ui,t), fees:()=>fees(account,ui,t),
    groups:()=>divisions(account,ui,t,'groups'),sites:()=>divisions(account,ui,t,'sites'),
    reminders:()=>reminders(account,ui,t),settings:()=>settings(account,lang,t),plan:()=>myPlan(account,lang,t)
  }[section]();
  return `<div class="dashboard"><aside class="sidebar" id="dashboard-nav">${brand(home(lang))}
    <a class="academy-card" href="/app"><span class="avatar">${e(account.profile.name.slice(0,2).toUpperCase())}</span>
    <span><strong>${e(account.profile.name)}</strong><small>UP2DATE ${plan[lang]}</small></span></a>
    <nav aria-label="${t('Menú del panel','Dashboard menu')}">
      ${modules.map(key=>`<a href="/app/${key}" ${section===key?'aria-current="page"':''} data-motion="sidebar">${icon(viewNames[key][2],20)} ${t(...viewNames[key].slice(0,2))}</a>`).join('')}
    </nav>
    <div class="sidebar-foot">${btn(lang==='es'?'English':'Español','language','quiet')}${btn(t('Cerrar sesión','Sign out'),'logout','quiet')}</div></aside>
    <div class="dashboard-content"><header class="dashboard-top"><div>
      ${btn(icon('menu'), 'menu','icon-button',`aria-label="${t('Abrir menú','Open menu')}" aria-controls="dashboard-nav" aria-expanded="false"`)}
      <a href="/app">${t('Panel de la academia','Academy dashboard')}</a></div>
      <span class="demo-label">${icon('lock',14)} ${t('Modo demo','Demo mode')}</span></header>
      <main id="main" class="dashboard-main" data-enter="${section==='settings'?'settings':'view'}">${content}</main></div></div>`;
}

export function studentDialog(account,id,t) {
  const student = account.students.find(row=>row.id===id);
  return form('student',studentFields(account,t,student)+submit(t('Guardar alumno','Save student')),id ? `data-key="${e(id)}"` : '');
}
export function historyDialog(account,id,t) {
  const rows = account.dues.filter(row=>row.studentId===id).sort((a,b)=>b.month.localeCompare(a.month));
  return rows.length ? duesTable(account,rows,t,true) : empty(t('Todavía no hay cuotas emitidas','No fees issued yet'));
}
export function reminderDialog(account,id,t) {
  const row = account.dues.find(due=>due.id===id);
  if (!row) return '';
  const phone = account.students.find(student=>student.id===row.studentId)?.phone ?? '';
  const validPhone = /^\+[1-9][0-9]{6,14}$/.test(phone);
  return `<p><strong>${e(row.name)}</strong> · ${e(amountOf(account.profile,{...row,amount:dueBalance(row)}))}</p>
    ${planFor(account).groups && account.templates.length ? field(t('Plantilla','Template'),select('template',[
      option('',t('Predeterminada','Default'),''),...account.templates.map(item=>option(item.id,item.name,''))
    ],`data-change="reminder-template" data-row="${e(id)}"`)) : ''}
    ${field(t('Mensaje editable','Editable message'),textarea('message',reminder(account,row),1000,true))}
    <div class="actions">${btn(t('Copiar mensaje','Copy message'),'copy-message','outline')}
    ${btn(t('Abrir WhatsApp','Open WhatsApp'),'whatsapp','primary',`${validPhone ? `data-key="${e(phone)}"` : 'disabled'}`)}</div>
    ${form('follow-up',check('sent',t('Marcar recordatorio como enviado','Mark reminder as sent'))+
      field(t('Nota de seguimiento','Follow-up note'),textarea('note','',250))+submit(t('Guardar seguimiento','Save follow-up')),`data-key="${e(id)}"`)}
    ${row.followUps?.length ? `<h3>${t('Historial de seguimiento','Follow-up history')}</h3><ul>${row.followUps.slice().reverse().map(item=>
      `<li>${e(formatDay(item.at,localeOf(account.profile)))} · ${item.sent?t('Envío registrado','Marked sent'):t('Nota','Note')} ${e(item.note)}</li>`).join('')}</ul>` : ''}
    ${validPhone ? '' : `<p class="muted">${t('Agrega un teléfono internacional al alumno para poder abrir WhatsApp.','Add an international number to the student before opening WhatsApp.')}</p>`}`;
}
export function previewDialog(account,month,t) {
  const rows = previewDues(account,month);
  return `<p>${e(monthFormat(month,localeOf(account.profile)))} · <strong>${rows.length} ${t('cuotas nuevas','new monthly fees')}</strong></p>
  ${rows.length ? duesTable(account,rows.slice(0,15),t,true)+
  (rows.length>15 ? `<p>${t('Cuotas adicionales','Additional fees')}: ${rows.length-15}</p>` : '')+
  btn(t('Confirmar y crear cuotas','Confirm and issue fees'),'issue-fees','primary',`data-key="${e(month)}"`) : note(t('Los alumnos activos ya tienen cuota este mes o aún no hay alumnos activos.','All active students already have a fee this month, or there are no active students yet.'))}`;
}

export function titleFor(route,lang,account) {
  if(route === '/app') return textFor(lang)(...viewNames[effectiveView(account)].slice(0,2));
  return pageInfo(route,lang).title;
}

export function moneyDialog(account,id,t) {
  const row=account.dues.find(item=>item.id===id);
  if (!row) return '';
  const format=amount=>e(amountOf(account.profile,{...row,amount}));
  const key=`data-key="${e(id)}"`;
  return `<p>${t('Mensualidad','Fee')} ${format(row.amount)} · ${t('Pagado','Paid')} ${format(duePaid(row))} · <strong>${t('Saldo','Balance')} ${format(dueBalance(row))}</strong></p>
    ${dueBalance(row)>0 ? form('partial',field(t('Importe del abono','Partial payment'),input('amount','','type="number" min="0" step="any" required'))+submit(t('Registrar abono','Record partial payment')),key) : ''}
    ${form('discount',field(t('Descuento total','Total discount'),input('amount',row.discount??0,'type="number" min="0" step="any" required'))+submit(t('Guardar descuento','Save discount')),key)}
    ${(row.payments?.length || (!row.payments && row.paidAt)) ? btn(t('Revertir último pago','Reverse last payment'),'reverse-payment','outline',key) : ''}
    ${row.payments?.length ? `<ul>${row.payments.map(item=>`<li>${e(formatDay(item.at,localeOf(account.profile)))} · ${format(item.amount)}</li>`).join('')}</ul>` : ''}`;
}

export function importDialog(t,rows=[]) {
  const labels={ready:t('Listo','Ready'),duplicate:t('Duplicado','Duplicate'),invalid:t('Datos inválidos','Invalid data'),limit:t('Límite del plan','Plan limit')};
  return `<p>${t('Selecciona Excel (.xlsx) o CSV. Usa Nombre, Teléfono y Tarifa. El nombre es obligatorio.','Select an Excel (.xlsx) or CSV file. Use Name, Phone and Fee. The name is required.')}</p>
    ${btn(t('Descargar plantilla CSV','Download CSV template'),'import-template','outline')}
    ${form('import-preview',field(t('Archivo','File'),'<input name="file" type="file" accept=".csv,.xlsx" required>')+submit(t('Previsualizar','Preview')))}
    ${rows.length ? `<p>${rows.filter(row=>row.status==='ready').length} ${t('alumnos listos para importar','students ready to import')}</p>
      <div class="table-scroll"><table><thead><tr><th>#</th><th>${t('Nombre','Name')}</th><th>${t('Estado','Status')}</th></tr></thead>
      <tbody>${rows.map(row=>`<tr><td>${row.line}</td><td>${e(row.name)}</td><td>${labels[row.status]}</td></tr>`).join('')}</tbody></table></div>
      ${rows.some(row=>row.status==='ready')?btn(t('Confirmar importación','Confirm import'),'confirm-import','primary'):''}` : ''}`;
}
