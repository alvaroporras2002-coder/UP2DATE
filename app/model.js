export const STORE = 'up2date.demo.v1';
export const LANG = 'up2date.language';
export const CONSENT = 'up2date.analytics';
export const AUDIO = 'up2date.sound';

export const plans = {
  inicio: { es: 'Inicio', en: 'Start', price: 9, limit: 50, groups: false, sites: false },
  impulso: { es: 'Impulso', en: 'Growth', price: 19, limit: 200, groups: true, sites: false },
  expansion: { es: 'Expansión', en: 'Expansion', price: 39, limit: 500, groups: true, sites: true }
};

export const markets = {
  CR: ['Costa Rica', 'Costa Rica', 'CRC', 'es-CR', 'en-CR'],
  MX: ['México', 'Mexico', 'MXN', 'es-MX', 'en-MX'],
  CO: ['Colombia', 'Colombia', 'COP', 'es-CO', 'en-CO'],
  AR: ['Argentina', 'Argentina', 'ARS', 'es-AR', 'en-AR'],
  CL: ['Chile', 'Chile', 'CLP', 'es-CL', 'en-CL'],
  PE: ['Perú', 'Peru', 'PEN', 'es-PE', 'en-PE'],
  GT: ['Guatemala', 'Guatemala', 'GTQ', 'es-GT', 'en-GT'],
  PA: ['Panamá', 'Panama', 'USD', 'es-PA', 'en-PA'],
  US: ['Estados Unidos', 'United States', 'USD', 'es-US', 'en-US'],
  CA: ['Canadá', 'Canada', 'CAD', 'es-CA', 'en-CA'],
  ES: ['España', 'Spain', 'EUR', 'es-ES', 'en-ES'],
  GB: ['Reino Unido', 'United Kingdom', 'GBP', 'es-GB', 'en-GB'],
  BR: ['Brasil', 'Brazil', 'BRL', 'es-BR', 'en-BR'],
  AU: ['Australia', 'Australia', 'AUD', 'es-AU', 'en-AU'],
  other: ['Otro país', 'Other country', 'USD', 'es', 'en']
};
export const currencies = Intl.supportedValuesOf('currency');
export const activities = {
  dance: ['Baile','Dance'], soccer: ['Fútbol','Soccer'], martial: ['Artes marciales','Martial arts'],
  music: ['Música','Music'], tutoring: ['Tutorías','Tutoring'], other: ['Otra actividad','Other activity']
};
export const defaultMessage = lang => lang === 'en'
  ? 'Hi {name}, your monthly fee of {amount} is due on {due}. {instructions} Thank you!'
  : 'Hola, {name}. Tu mensualidad de {amount} vence el {due}. {instructions} ¡Gracias!';

export function newProfile(lang = 'es') {
  return { name: '', activity: 'dance', country: lang === 'en' ? 'US' : 'CR', lang,
    currency: lang === 'en' ? 'USD' : 'CRC', format: 'auto', studentsExpected: 0, billing: 'same',
    groups: false, sites: false, view: '', fee: 0, dueDay: 10, instructions: '', template: defaultMessage(lang) };
}

export function readState(storage) {
  const empty = { session: null, accounts: {} };
  try {
    const parsed = JSON.parse(storage.getItem(STORE));
    if (!parsed?.accounts || typeof parsed.accounts !== 'object') return empty;
    return parsed;
  } catch {
    return empty;
  }
}

export function accountOf(state) {
  return state.session && Object.hasOwn(state.accounts, state.session) ? state.accounts[state.session] : null;
}

export function normalize(account) {
  account.profile = { ...newProfile(account.profile?.lang), ...account.profile };
  account.onboarding = { step: 1, complete: false, ...account.onboarding };
  account.subscription = { status: 'none', chosen: null, plan: null, ...account.subscription };
  account.students ??= [];
  account.dues ??= [];
  for (const due of account.dues) due.currency ??= account.profile.currency;
  account.groups ??= [];
  account.templates ??= [];
  account.sites ??= [];
  return account;
}

export const clean = (value, max) => String(value ?? '').trim().slice(0, max);

export function signIn(state, email, lang, provider = 'email') {
  const value = clean(email, 120).toLowerCase();
  if (provider !== 'google' && !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.test$/.test(value)) throw new Error('email');
  const id = `${provider}:${value}`;
  if (!Object.hasOwn(state.accounts, id)) {
    state.accounts[id] = normalize({ profile: newProfile(lang), subscription: { status: 'none', chosen: null, plan: null } });
  }
  state.session = id;
  return normalize(state.accounts[id]);
}

export function guard(account) {
  if (!account) return '/register';
  if (account.subscription.status !== 'active') return account.subscription.chosen ? '/checkout' : '/plans';
  if (!account.onboarding?.complete) return '/setup';
  return '/app';
}

export function activate(account, plan) {
  if (!Object.hasOwn(plans, plan)) throw new Error('plan');
  account.subscription = { status: 'active', chosen: plan, plan };
}

export function planFor(account) {
  return plans[account.subscription?.plan] ?? plans.inicio;
}

export function viewsFor(account) {
  const plan = planFor(account);
  return ['collections', 'students', ...(plan.groups ? ['groups'] : []), ...(plan.sites ? ['sites'] : [])];
}

export function effectiveView(account) {
  return viewsFor(account).includes(account.profile.view) ? account.profile.view : 'collections';
}

export function suggestedView(account) {
  const { sites, groups, studentsExpected } = account.profile;
  const plan = planFor(account);
  if (sites && plan.sites) return 'sites';
  if (groups && plan.groups) return 'groups';
  return studentsExpected >= 25 ? 'students' : 'collections';
}

export function integer(value, low, high, error) {
  const number = Number(value);
  if (value === '' || !Number.isInteger(number) || number < low || number > high) throw new Error(error);
  return number;
}

export function moneyNumber(value, currency) {
  const digits = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || number > 1000000000) throw new Error('amount');
  return Number(number.toFixed(digits));
}

export function setIdentity(account, values) {
  const { lang, country, activity, currency, format = account.profile.format } = values;
  const name = clean(values.name, 80);
  if (!name || !['es','en'].includes(lang) || !Object.hasOwn(markets,country)
    || !Object.hasOwn(activities,activity) || !currencies.includes(currency)
    || (format !== 'auto' && !Object.hasOwn(markets,format))) throw new Error('fields');
  if (account.profile.template === defaultMessage(account.profile.lang)) account.profile.template = defaultMessage(lang);
  Object.assign(account.profile, { name, lang, country, activity, currency, format });
}

export function setBilling(account, values) {
  const fee = moneyNumber(values.fee, account.profile.currency);
  const dueDay = integer(values.dueDay, 1, 31, 'date');
  const instructions = clean(values.instructions, 300);
  const template = clean(values.template, 640) || defaultMessage(account.profile.lang);
  Object.assign(account.profile, { fee, dueDay, instructions, template });
}

export function addDivision(account, type, value) {
  const name = clean(value, 50);
  if (!['groups','sites'].includes(type) || !planFor(account)[type]) throw new Error('plan');
  if (!name || account[type].length >= 200 || account[type].some(row => row.name.toLowerCase() === name.toLowerCase())) {
    throw new Error('fields');
  }
  account[type].push({ id: crypto.randomUUID(), name });
}

export function saveStudent(account, values, id = null) {
  const existing = account.students.find(row => row.id === id);
  const plan = planFor(account);
  const name = clean(values.name, 80);
  const phone = clean(values.phone, 18).replace(/[\s()-]/g, '');
  if (!name || (phone && !/^\+[1-9][0-9]{6,14}$/.test(phone))) throw new Error('student');
  if (values.active && !existing?.active && account.students.filter(row => row.active).length >= plan.limit) {
    throw new Error('limit');
  }
  const fee = values.fee === '' || values.fee == null ? null : moneyNumber(values.fee, account.profile.currency);
  const relation = type => plan[type] && values[type] !== undefined
    ? account[type].find(row => row.id === values[type])?.id ?? '' : existing?.[type] ?? '';
  const record = { name, phone, fee, active: Boolean(values.active), groups: relation('groups'), sites: relation('sites') };
  if (existing) Object.assign(existing, record);
  else account.students.push({ ...record, id: crypto.randomUUID() });
}

export function localDay(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}
export const currentMonth = (date = new Date()) => localDay(date).slice(0, 7);

export function dueDate(month, day) {
  if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(month)) throw new Error('month');
  const [year, index] = month.split('-').map(Number);
  return `${month}-${String(Math.min(day, new Date(year, index, 0).getDate())).padStart(2,'0')}`;
}

export function previewDues(account, month) {
  const profile = account.profile;
  const due = dueDate(month, profile.dueDay);
  const issued = new Set(account.dues.filter(row => row.month === month).map(row => row.studentId));
  return account.students.filter(row => row.active && !issued.has(row.id)).map(student => ({
    studentId: student.id, name: student.name, month, due, amount: student.fee ?? profile.fee,
    currency: profile.currency, groups: student.groups, sites: student.sites, example: Boolean(student.example), paidAt: null
  }));
}

export function issueDues(account, month) {
  const rows = previewDues(account, month).map(row => ({ ...row, id: `${row.month}:${row.studentId}` }));
  account.dues.push(...rows);
  return rows.length;
}

function findDue(account,id) {
  const row=account.dues.find(due=>due.id===id);
  if (!row) throw new Error('fields');
  return row;
}

const precision = (row,value) => moneyNumber(value,row.currency ?? 'USD');
export const duePaid = row => row.payments ? precision(row,row.payments.reduce((sum,payment)=>sum+payment.amount,0)) : row.paidAt ? row.amount : 0;
export const dueBalance = row => precision(row,Math.max(0,row.amount-(row.discount ?? 0)-duePaid(row)));
export const daysLate = (row,today=localDay()) => Math.max(0,Math.round((Date.parse(today)-Date.parse(row.due))/86400000));

function updatePaidAt(row) {
  row.paidAt = dueBalance(row)===0 ? row.payments.at(-1)?.at ?? new Date().toISOString() : null;
}

export function recordPartial(account,id,raw) {
  const row=findDue(account,id);
  const amount=precision(row,raw);
  if (amount<=0 || amount>dueBalance(row)) throw new Error('payment');
  row.payments ??= [];
  row.payments.push({amount,at:new Date().toISOString()});
  updatePaidAt(row);
}

export function discountDue(account,id,raw) {
  const row=findDue(account,id);
  const amount=precision(row,raw);
  if (amount>precision(row,row.amount-duePaid(row))) throw new Error('payment');
  if (!row.payments && row.paidAt) row.payments=[{amount:row.amount,at:row.paidAt}];
  row.payments ??= [];
  row.discount=amount;
  updatePaidAt(row);
}

export function payDue(account,id,paid) {
  const row=findDue(account,id);
  if (paid) {
    const remaining=dueBalance(row);
    if (remaining>0) recordPartial(account,id,remaining);
    else if (!row.paidAt) {
      row.payments ??= [];
      updatePaidAt(row);
    }
    return;
  }
  if (row.payments) { row.payments.pop(); updatePaidAt(row); }
  else row.paidAt=null;
}

export function logFollowUp(account,id,{ sent,note }) {
  const row=findDue(account,id);
  const message=clean(note,250);
  if (!sent && !message) throw new Error('fields');
  row.followUps ??= [];
  if (row.followUps.length>=100) throw new Error('fields');
  row.followUps.push({ sent:Boolean(sent),note:message,at:new Date().toISOString() });
}

export const dueStatus = (row, today = localDay()) => row.paidAt ? 'paid' : row.due < today ? 'overdue' : 'pending';

export function breakdown(rows, fallbackCurrency, today) {
  const result = {};
  for (const row of rows) {
    const currency = row.currency ?? fallbackCurrency;
    const bucket = result[currency] ??= { paid: 0, pending: 0, overdue: 0 };
    const digits = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
    const status = dueStatus(row, today);
    bucket.paid = Number((bucket.paid + duePaid(row)).toFixed(digits));
    if (status!=='paid') bucket[status] = Number((bucket[status] + dueBalance(row)).toFixed(digits));
  }
  if (!Object.keys(result).length) result[fallbackCurrency] = { paid: 0, pending: 0, overdue: 0 };
  return result;
}

export function loadExamples(account) {
  const lang = account.profile.lang;
  const examples = lang === 'en' ? ['Robin Demo','Taylor Demo','Casey Demo','Avery Demo'] : ['Luna Ejemplo','Río Ejemplo','Sol Ejemplo','Mar Ejemplo'];
  const remaining = planFor(account).limit - account.students.filter(row => row.active).length;
  if (remaining < 1) throw new Error('limit');
  const existing = new Set(account.students.map(row => row.id));
  for (const [index, name] of examples.entries()) {
    if (existing.has(`example-${index}`) || account.students.filter(row => row.active).length >= planFor(account).limit) continue;
    account.students.push({ id: `example-${index}`, name, active: true, phone: '', fee: null, groups: '', sites: '', example: true });
  }
}

export function removeExamples(account) {
  const ids = new Set(account.students.filter(row => row.example).map(row => row.id));
  account.students = account.students.filter(row => !row.example);
  account.dues = account.dues.filter(row => !row.example && !ids.has(row.studentId));
}

export function resetOnboarding(account, eraseExamples) {
  if (eraseExamples) removeExamples(account);
  account.onboarding = { step: 1, complete: false };
}

export const localeOf = profile => {
  const region = profile.format && profile.format !== 'auto' ? profile.format : profile.country;
  return markets[region]?.[profile.lang === 'en' ? 4 : 3] ?? profile.lang;
};

export function money(amount, currency, locale) {
  return new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'code' }).format(amount);
}

export const formatDay = (day, locale) => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(day));

export function reminder(account, row, template = account.profile.template) {
  const profile = account.profile;
  const replacements = {
    name: account.students.find(student => student.id === row.studentId)?.name ?? row.name,
    amount: money(dueBalance(row), row.currency ?? profile.currency, localeOf(profile)),
    due: formatDay(row.due, localeOf(profile)), instructions: profile.instructions
  };
  return template.replace(/\{(name|amount|due|instructions)\}/g, (_, key) => replacements[key]);
}

export function saveTemplate(account, name, message) {
  if (!planFor(account).groups) throw new Error('plan');
  const label = clean(name, 50);
  const text = clean(message, 640);
  if (!label || !text) throw new Error('fields');
  const existing = account.templates.find(item => item.name.toLowerCase() === label.toLowerCase());
  if (existing) existing.message = text;
  else {
    if (account.templates.length >= 12) throw new Error('fields');
    account.templates.push({ id: crypto.randomUUID(), name: label, message: text });
  }
}

export function csv(rows, fallbackCurrency) {
  const line = fields => fields.map(field => {
    let value = String(field ?? '');
    if (/^[\s]*[=+\-@]|^[\t\r\n]/.test(value)) value = "'" + value;
    return '"' + value.replaceAll('"','""') + '"';
  }).join(',');
  return ['name,month,due,amount,currency,paid_at,discount,collected,balance', ...rows.map(row => line([
    row.name, row.month, row.due, row.amount, row.currency ?? fallbackCurrency, row.paidAt, row.discount ?? 0, duePaid(row), dueBalance(row)
  ]))].join('\r\n');
}
