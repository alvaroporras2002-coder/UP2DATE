import test from 'node:test';
import assert from 'node:assert/strict';
import { STORE, accountOf, activate, addDivision, breakdown, csv, dueDate, effectiveView, guard,
  issueDues, loadExamples, normalize, payDue, planFor, previewDues, readState, reminder,
  removeExamples, resetOnboarding, saveStudent, saveTemplate, setBilling, setIdentity, signIn, suggestedView } from '../app/model.js';

function sample(plan='inicio', lang='es') {
  const state=readState({ getItem:()=>null });
  const account=signIn(state,'owner@example.test',lang);
  activate(account,plan);
  return {state,account};
}

test('guards first payment, setup completion, cancellation and reactivation',()=>{
  const state=readState({getItem:()=>null});
  assert.equal(guard(accountOf(state)),'/register');
  const a=signIn(state,'first@example.test','es');
  assert.equal(guard(a),'/plans');
  a.subscription.chosen='impulso';
  assert.equal(guard(a),'/checkout');
  activate(a,'impulso');
  assert.equal(guard(a),'/setup');
  a.onboarding.step=3;
  const storage={getItem:key=>key===STORE?JSON.stringify(state):null};
  const resumed=accountOf(readState(storage));
  assert.equal(resumed.onboarding.step,3);
  assert.equal(guard(resumed),'/setup');
  resumed.onboarding.complete=true;
  assert.equal(guard(resumed),'/app');
  resumed.subscription.status='canceled';
  assert.equal(guard(resumed),'/checkout');
  activate(resumed,'expansion');
  assert.equal(guard(resumed),'/app');
  assert.equal(resumed.onboarding.step,3);
});

test('demo profile switching isolates data and rejects real email',()=>{
  const {state,account}=sample();
  saveStudent(account,{name:'Private sample',active:true});
  assert.throws(()=>signIn(state,'owner@gmail.com','es'),{message:'email'});
  const second=signIn(state,'second@example.test','en');
  assert.equal(second.students.length,0);
  assert.notEqual(accountOf(state),account);
  assert.equal(signIn(state,'OWNER@EXAMPLE.TEST','es').students.length,1);
});

test('monthly issuance is idempotent and fee, division, currency and due date are snapshots',()=>{
  const {account:a}=sample('expansion');
  setIdentity(a,{ name:'Demo', activity:'music',country:'CR',lang:'es',currency:'CRC' });
  setBilling(a,{ fee:12050,dueDay:31,template:'{name} · {amount} · {due} · {instructions}',instructions:'Prueba' });
  addDivision(a,'sites','Centro');
  saveStudent(a,{ name:'Alicia Demo', active:true, sites:a.sites[0].id, phone:'+506 0000-0000' });
  const before=previewDues(a,'2028-02');
  assert.equal(before[0].due,'2028-02-29');
  assert.equal(a.dues.length,0);
  assert.equal(issueDues(a,'2028-02'),1);
  assert.equal(issueDues(a,'2028-02'),0);
  const historic=a.dues[0];
  setIdentity(a,{ name:'Demo', activity:'dance',country:'US',lang:'en',currency:'USD' });
  setBilling(a,{ fee:41.25,dueDay:7 });
  saveStudent(a,{ name:'Alicia Demo', active:true, fee:33.25 },a.students[0].id);
  assert.equal(issueDues(a,'2028-03'),1);
  assert.deepEqual([historic.amount,historic.currency,historic.due,historic.sites],[12050,'CRC','2028-02-29',a.sites[0].id]);
  assert.deepEqual([a.dues[1].amount,a.dues[1].currency,a.dues[1].due],[33.25,'USD','2028-03-07']);
  assert.equal(breakdown(a.dues,'USD','2028-03-02').CRC.overdue,12050);
  assert.equal(breakdown(a.dues,'USD','2028-03-02').USD.pending,33.25);
  payDue(a,historic.id,true);
  assert.equal(breakdown(a.dues,'USD','2028-03-02').CRC.paid,12050);
  payDue(a,historic.id,false);
  assert.equal(historic.paidAt,null);
  assert.match(reminder(a,historic),/Alicia Demo.*CRC/);
  assert.throws(()=>dueDate('2028-13',1),{message:'month'});
});

test('all three active-student limits, historical gating and hidden relations',()=>{
  for (const [key,limit] of [['inicio',50],['impulso',200],['expansion',500]]) {
    const {account}=sample(key);
    assert.equal(planFor(account).limit,limit);
    for (let index=0;index<limit;index++) saveStudent(account,{name:'Sample '+index,active:true});
    assert.throws(()=>saveStudent(account,{name:'Overflow',active:true}),{message:'limit'});
    saveStudent(account,{name:'Waitlist',active:false});
    assert.throws(()=>saveStudent(account,{name:'Waitlist',active:true},account.students.at(-1).id),{message:'limit'});
    saveStudent(account,{name:'Changed while active',active:true},account.students[0].id);
    assert.equal(account.students.length,limit+1);
  }
  const {account}=sample('expansion');
  addDivision(account,'sites','Demo location');
  addDivision(account,'groups','Demo group');
  saveTemplate(account,'Late','Hello {name}');
  saveTemplate(account,'late','Updated');
  account.profile.sites=true;
  assert.equal(suggestedView(account),'sites');
  account.profile.view='sites';
  saveStudent(account,{name:'Sample',active:true,sites:account.sites[0].id,groups:account.groups[0].id});
  activate(account,'inicio');
  assert.equal(effectiveView(account),'collections');
  assert.equal(account.profile.view,'sites');
  saveStudent(account,{name:'New name',active:true},account.students[0].id);
  assert.equal(account.students[0].sites,account.sites[0].id);
  assert.equal(account.templates[0].message,'Updated');
  assert.throws(()=>addDivision(account,'groups','Unavailable'),{message:'plan'});
  assert.throws(()=>saveTemplate(account,'Blocked','Body'),{message:'plan'});
  activate(account,'expansion');
  assert.equal(effectiveView(account),'sites');
});

test('sample cleanup and onboarding reset preserve manually entered records',()=>{
  const {account}=sample('impulso');
  account.onboarding={step:5,complete:true};
  loadExamples(account);
  loadExamples(account);
  saveStudent(account,{name:'Manual demo',active:true});
  issueDues(account,'2026-12');
  assert.equal(account.dues.length,5);
  resetOnboarding(account,false);
  assert.equal(account.students.length,5);
  assert.equal(account.onboarding.step,1);
  removeExamples(account);
  assert.equal(account.students.length,1);
  assert.equal(account.dues.length,1);
  assert.equal(account.dues[0].name,'Manual demo');
});

test('older state defaults safely and CSV uses currency fallback and formula protection',()=>{
  const data=normalize({ profile:{ name:'Old',lang:'en' },students:[],dues:[{name:'=1+1',amount:25}] });
  assert.equal(data.onboarding.step,1);
  assert.equal(data.profile.currency,'USD');
  assert.match(csv(data.dues,'USD'),/"'=1\+1".*"USD"/);
  assert.deepEqual(data.templates,[]);
});

test('analytics loads after permission, emits allowlisted events, and disables on revocation',async()=>{
  const {configureAnalytics,track}=await import('../app/analytics.js');
  let consent=null;
  const notices=[];
  const scripts=[];
  const storage={getItem:()=>consent};
  const config={gaId:'G-SAMPLE123',gaDebug:true};
  const scope={
    CustomEvent, location:new URL('https://example.test/register?ignored=demo@example.test'),
    document:{createElement:()=>({}),head:{append:script=>scripts.push(script)}},
    dispatchEvent:event=>notices.push(event.detail)
  };
  configureAnalytics(config,storage,scope);
  track('demo_registration',{email:'demo@example.test'},config,storage,scope);
  assert.deepEqual([scripts.length,notices.length,scope['ga-disable-G-SAMPLE123']],[0,0,true]);
  consent='yes';
  configureAnalytics(config,storage,scope);
  configureAnalytics(config,storage,scope);
  assert.equal(scripts.length,1);
  assert.match(scripts[0].src,/googletagmanager\.com\/gtag\/js\?id=G-SAMPLE123$/);
  track('plan_select',{plan:'impulso',email:'demo@example.test',phone:'+12025550101'},config,storage,scope);
  track('user_email',{email:'demo@example.test'},config,storage,scope);
  assert.deepEqual(notices,[{event:'plan_select',parameters:{plan:'impulso'}}]);
  assert.deepEqual([...scope.dataLayer.at(-1)],['event','plan_select',{
    plan:'impulso',page_location:'https://example.test/register',page_referrer:'',debug_mode:true
  }]);
  consent='no';
  configureAnalytics(config,storage,scope);
  track('demo_purchase',{plan:'impulso'},config,storage,scope);
  assert.equal(scope['ga-disable-G-SAMPLE123'],true);
  assert.equal(notices.length,1);
});

test('imports only valid unique students within plan capacity',async()=>{
  const { csvRows,planImport,commitImport }=await import('../app/import.js');
  const {account}=sample('inicio');
  for (let i=0;i<48;i++) saveStudent(account,{ name:'Existing '+i,active:true });
  const rows=csvRows('Nombre;Teléfono;Tarifa\r\n"Sol; Norte";+12025550101;12000\r\n"Sol; Norte";+12025550101;12000\r\nRío;bad;\r\nMar;;\r\nLuz;;');
  assert.deepEqual(planImport(account,rows).map(row=>row.status),['ready','duplicate','invalid','ready','limit']);
  assert.equal(account.students.length,48);
  assert.equal(commitImport(account,rows),2);
  assert.equal(commitImport(account,rows),0);
});

test('partial payments, discounts and follow-ups preserve the original fee',async()=>{
  const { recordPartial, discountDue, dueBalance, duePaid, daysLate, logFollowUp }=await import('../app/model.js');
  const {account}=sample();
  account.profile.fee=100;
  saveStudent(account,{ name:'Demo',active:true });
  issueDues(account,'2026-11');
  const row=account.dues[0];
  recordPartial(account,row.id,40);
  discountDue(account,row.id,10);
  assert.equal(dueBalance(row),50);
  assert.equal(duePaid(row),40);
  assert.equal(row.amount,100);
  assert.equal(daysLate(row,'2026-11-30'),20);
  assert.equal(breakdown(account.dues,'CRC','2026-11-30').CRC.overdue,50);
  assert.throws(()=>recordPartial(account,row.id,51),{message:'payment'});
  logFollowUp(account,row.id,{sent:true,note:'Pagará el viernes'});
  assert.equal(row.followUps[0].sent,true);
  payDue(account,row.id,true);
  assert.equal(dueBalance(row),0);
  payDue(account,row.id,false);
  assert.equal(dueBalance(row),50);
  assert.equal(row.paidAt,null);
});
