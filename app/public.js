import { plans } from './model.js';
import { featureForPath, featurePaths, features } from './features.js';
import { brand, btn, escape, icon, link, textFor, WA } from './ui.js';

export const publicRoutes = ['/', '/en', '/privacy', '/en/privacy', '/legal', '/en/legal', ...featurePaths];
export const privateRoutes = ['/register','/login','/plans','/checkout','/confirmed','/setup','/app',
  '/app/collections','/app/students','/app/groups','/app/sites','/app/fees','/app/reminders','/app/settings','/app/plan'];

const marketing = {
  title: ['Sabe quién pagó y a quién recordarle','Know who paid and who needs a reminder'],
  description: [
    'Consulta quién pagó, cuánto falta y a quién debes recordarle su cuota. UP2DATE organiza las mensualidades de tu academia.',
    'See who paid, what is outstanding, and who needs a reminder. UP2DATE organizes your academy’s monthly fees.'
  ]
};
const publicCopy = {
  privacy: ['Privacidad','Privacy','Cómo se guardan los datos y qué hace la analítica opcional.','How the demo stores information and handles optional analytics.'],
  legal: ['Aviso legal','Legal notice','Condiciones de uso de la demostración de UP2DATE.','Terms for using the UP2DATE demo.']
};

export function pageInfo(path, lang) {
  const t = textFor(lang);
  const slug = path.split('/').filter(x => x && x !== 'en').at(-1);
  const feature=featureForPath(path);
  if (feature) return {title:t(...feature.title),description:t(...feature.intro),index:true};
  if (path === '/' || path === '/en') return { title: t(...marketing.title), description: t(...marketing.description), index: true };
  if (publicCopy[slug]) {
    const [es,en,descEs,descEn] = publicCopy[slug];
    return { title: t(es,en), description: t(descEs,descEn), index: true };
  }
  if (path === '/404') return { title: t('Página no encontrada','Page not found'), description: t('Vuelve a la portada de UP2DATE.','Return to the UP2DATE homepage.'), index: false };
  const pages = {
    register:['Registro demo','Demo registration'], login:['Inicio de sesión demo','Demo sign-in'],
    plans:['Planes','Plans'], checkout:['Pago simulado','Simulated checkout'], confirmed:['Pago confirmado','Payment confirmed'], setup:['Configura tu academia','Set up your academy'],
    app:['Panel privado','Private dashboard'], collections:['Cobros','Collections'], students:['Alumnos','Students'],
    groups:['Grupos','Groups'], sites:['Sedes','Locations'], fees:['Mensualidades','Monthly fees'],
    reminders:['Recordatorios','Reminders'], settings:['Configuración','Settings'], plan:['Mi plan','My plan']
  };
  return { title: t(...(pages[slug] ?? pages.app)), description: t('Demostración de UP2DATE para academias.','UP2DATE academy demo.'), index: false };
}

export const home = lang => lang === 'en' ? '/en' : '/';
export const publicPath = (lang,slug) => `${lang === 'en' ? '/en' : ''}/${slug}`;
const external = 'target="_blank" rel="noopener noreferrer"';

export function header(lang, path = home(lang)) {
  const t = textFor(lang);
  const alt = lang === 'en' ? 'es' : 'en';
  const slug = path.replace(/^\/en(?=\/|$)/,'').slice(1);
  const languageHref = featureForPath(path)?.paths[alt] ?? (Object.hasOwn(publicCopy,slug) ? publicPath(alt,slug) : home(alt));
  const language = `<a class="language" data-public-language="${alt}" href="${languageHref}" lang="${alt}">${icon('globe',17)} ${alt.toUpperCase()}</a>`;
  return `<header class="site-header"><div class="wrap nav-main">
    ${brand(home(lang))}
    <nav class="public-nav" aria-label="${t('Navegación principal','Main navigation')}">
      <a href="${home(lang)}#producto">${t('Producto','Product')}</a>
      <a href="${home(lang)}#planes">${t('Planes','Pricing')}</a>
      <a href="${home(lang)}#academias">${t('Academias','Academies')}</a>
      <a href="${home(lang)}#preguntas">FAQ</a>
    </nav>
    <div class="nav-actions">${language}
      <a class="login-link" href="/login${lang === 'en' ? '?lang=en' : ''}">${t('Iniciar sesión','Sign in')}</a>
      ${link(t('Registrarse','Sign up'), '/register' + (lang === 'en' ? '?lang=en' : ''),'outline register-link')}
    </div></div></header>`;
}

export function footer(lang) {
  const t = textFor(lang);
  return `<footer class="site-footer"><div class="wrap footer-inner">
    <div>${brand(home(lang))}<p>${t('Mensualidades en orden para academias independientes.','Organized monthly fees for independent academies.')}</p></div>
    <nav aria-label="${t('Recursos y legal','Resources and legal')}">
      <a href="${publicPath(lang,'privacy')}">${t('Privacidad','Privacy')}</a>
      <a href="${publicPath(lang,'legal')}">${t('Aviso legal','Legal notice')}</a>
      <a href="${home(lang)}#producto">${t('Funciones','Features')}</a>
      ${btn(t('Preferencias de cookies','Cookie preferences'),'cookies','text-button')}
    </nav></div></footer>`;
}

const cta = lang => link(`${textFor(lang)('Prueba UP2DATE','Try UP2DATE')} ${icon('arrow',19)}`, '/register' + (lang === 'en' ? '?lang=en' : ''),'primary big','data-track="cta_click" data-motion="button"');

export function planCards(lang, interactive = false, current = '') {
  const t = textFor(lang);
  return Object.entries(plans).map(([key,plan]) => {
    const core = [
      t('Directorio con importación Excel y CSV','Directory with Excel and CSV import'),
      t('Emisión mensual y tarifas por alumno','Monthly fee issuance and individual rates'),
      t('Pagos, abonos, descuentos e historial','Payments, partial payments, discounts and history'),
      t('Recordatorios por WhatsApp y notas','WhatsApp reminders and follow-up notes')
    ];
    const growth = [
      t('Organización de alumnos por grupo','Student organization by group'),
      t('Filtros por grupo y estado del alumno','Filters by group and student status'),
      t('Filtro de cobros por estado de pago','Fee filtering by payment status'),
      t('Plantillas reutilizables para recordatorios','Reusable reminder templates'),
      t('Exportación de mensualidades en CSV','Monthly fee CSV export')
    ];
    const multiSite = [
      t('Administración de varias sedes','Multi-location management'),
      t('Totales y reportes por sede','Location totals and reports'),
      t('Vista consolidada de todas las sedes','Consolidated view across locations')
    ];
    const audience = {
      inicio: t('Para empezar a ordenar los cobros de tu academia.','For getting your academy’s monthly fees organized.'),
      impulso: t('Para academias que manejan varios grupos y necesitan más control.','For academies managing several groups that need more control.'),
      expansion: t('Para academias que gestionan cobros en varias sedes.','For academies managing collections across multiple locations.')
    };
    const benefits = [
      t(`Hasta ${plan.limit} alumnos activos`,`Up to ${plan.limit} active students`),
      ...core, ...(plan.groups ? growth : []), ...(plan.sites ? multiSite : [])
    ];
    return `<article class="plan-card ${key === 'impulso' ? 'featured' : ''}" data-motion="plan">
      ${key === 'impulso' ? `<span class="plan-recommended">${t('Opción recomendada','Recommended plan')}</span>` : ''}
      <h3>UP2DATE ${plan[lang]}</h3><p class="plan-price"><small>US$</small>${plan.price}<span>/ ${t('mes','month')}</span></p>
      <p class="plan-audience">${audience[key]}</p>
      <ul>${benefits.map(item => `<li>${icon('check',17)} ${item}</li>`).join('')}</ul>
      ${interactive ? btn(current === key ? t('Plan actual','Current plan') : t('Elegir','Select') + ' ' + plan[lang], 'choose-plan', key === 'impulso' ? 'primary' : 'outline', `data-key="${key}" ${current === key ? 'disabled' : ''}`) : ''}</article>`;
  }).join('');
}

function dashboardPreview(lang) {
  const t = textFor(lang);
  return `<div class="hero-art" data-enter="hero">
    <figure class="dashboard-mock" aria-label="${t('Vista previa del panel con datos de ejemplo','Dashboard preview with sample data')}">
      <div class="mock-top"><span><i></i><i></i><i></i></span><span>UP2DATE / ${t('Panel','Dashboard')}</span><span></span></div>
      <div class="mock-body"><aside class="mock-nav" aria-hidden="true">
        <img src="/brand.svg" alt="" width="31" height="31"><span class="mock-selected">${icon('grid',17)}</span>${icon('people',17)}${icon('wallet',17)}${icon('message',17)}
      </aside><div class="mock-content">
        <div class="mock-heading"><div><small>${t('Academia de ejemplo','Example academy')}</small><strong>${t('Resumen de cobros','Collections overview')}</strong></div><span>${t('Noviembre','November')} ▾</span></div>
        <div class="mock-metrics"><div><small>${t('Cobrado','Collected')}</small><b>$1,840</b></div><div><small>${t('Pendiente','Pending')}</small><b>$320</b></div><div><small>${t('Vencido','Overdue')}</small><b>$120</b></div></div>
        <div class="mock-table"><b>${t('Mensualidades','Monthly fees')}</b>
          <div><i>LM</i><span>${t('Luna Ejemplo','Robin Demo')}</span><strong>$80</strong><em class="status paid">${t('Pagada','Paid')}</em></div>
          <div><i>SR</i><span>${t('Sol Ejemplo','Taylor Demo')}</span><strong>$80</strong><em class="status pending">${t('Pendiente','Pending')}</em></div>
          <div><i>MV</i><span>${t('Mar Ejemplo','Casey Demo')}</span><strong>$80</strong><em class="status overdue">${t('Vencida','Overdue')}</em></div>
        </div></div></div>
    </figure>
    <div class="preview-note" aria-hidden="true">${icon('check',18)} ${t('Pago registrado','Payment recorded')}</div>
  </div>`;
}

const faqs = [
  ['¿UP2DATE recibe los pagos de mis alumnos?','Does UP2DATE accept student payments?','Las familias pagan directamente a la academia por el medio que ya usa. En UP2DATE registras el pago y preparas recordatorios.','Families pay your academy directly through your existing payment method. UP2DATE records payments and prepares reminders.'],
  ['¿Mis alumnos necesitan una cuenta?','Do students need an account?','Pueden recibir los recordatorios desde WhatsApp sin abrir una cuenta. La academia revisa el mensaje y decide cuándo enviarlo.','They can receive WhatsApp reminders without an account. Your academy reviews each message and decides when to send it.'],
  ['¿Puedo probar el registro y el pago?','Can I try registration and checkout?','Sí. Usa un perfil de prueba. La suscripción y los pagos registrados son simulados y no requieren tarjeta.','Yes. Use a test profile. Subscriptions and recorded payments are simulated and require no card.'],
  ['¿En qué moneda se muestran las cuotas?','What currency is used for fees?','La academia elige la moneda de sus cuotas. Los precios de suscripción a UP2DATE siempre se muestran en USD.','The academy chooses its fee currency. UP2DATE subscription prices are always in USD.'],
  ['¿Qué pasa si cambio a un plan menor?','What happens if I downgrade?','Tus registros se conservan. Se ajustan las vistas, funciones y cupos a los del nuevo plan.','Your records stay saved. Views, features and student capacity follow the new plan.']
];

const examples = [
  ['dance','Escenario de baile','Dance scenario','Ordena las cuotas de dos grupos y revisa quién tiene un saldo vencido antes de enviar un recordatorio.','Organize fees for two classes and see who is overdue before sending a reminder.','Dos personas practican salsa en una academia de baile','Two people practice salsa at a dance academy'],
  ['soccer','Escenario de fútbol','Soccer scenario','Registra un pago recibido por transferencia y consulta el historial del alumno cuando la familia pregunte.','Record a bank transfer and look up the student’s history when their family asks.','Un entrenador explica un ejercicio a dos futbolistas','A coach explains a drill to two soccer players'],
  ['music','Escenario de música','Music scenario','Organiza tarifas individuales y conserva el importe emitido cada mes cuando cambie una tarifa.','Set individual fees and keep past amounts intact when someone’s rate changes.','Una profesora guía a un alumno en una clase de piano','A teacher guides a student through a piano lesson']
];

function landingPhoto(key,alt) {
  const admin=key==='admin';
  const sizes=admin ? '(max-width: 749px) calc(100vw - 2rem), (max-width: 1200px) 40vw, 470px'
    : '(max-width: 699px) calc(100vw - 2rem), (max-width: 1200px) 31vw, 378px';
  const sources=[400,800,1200].map(width=>`/landing/${key}-${width}.webp ${width}w`).join(', ');
  return `<img src="/landing/${key}-800.webp" srcset="${sources}" sizes="${sizes}" alt="${escape(alt)}"
    width="1200" height="${admin?900:750}" loading="lazy" decoding="async" data-landing-photo${admin?'':' data-motion="photo"'}>`;
}

function reviewCarousel(lang) {
  const t = textFor(lang);
  const samples = [
    ['Estudio Paso Claro','PC',5,t('Cargué la lista de alumnas desde Excel y revisé los duplicados antes de emitir las cuotas.','I uploaded the student list from Excel and checked for duplicates before issuing fees.'),'es'],
    ['Cedar Court Sports Lab','CC',4,t('El filtro de atraso me ayudó a decidir a quién escribir primero después del entrenamiento.','The overdue filter helped me decide who to contact first after practice.'),'en'],
    ['Aula Horizonte','AH',5,t('Una familia pagó en dos partes. Registré cada abono y pude ver lo que seguía pendiente.','A family paid in two parts. I recorded each payment and could still see what was owed.'),'es'],
    ['Northline Arts Workshop','NA',5,t('Pude revisar los cobros de cada sede y luego consultar el total de ambas.','I could review collections by location and then see the combined total.'),'en'],
    ['Cantera del Valle','CV',4,t('Dejé una nota cuando un encargado se comprometió a pagar el viernes.','I left a note when a parent said they would pay on Friday.'),'es']
  ];
  return `<section class="wrap reviews" id="opiniones" aria-labelledby="review-title">
    <div class="review-header">
      <div><h2 id="review-title">${t('Cómo podría usarlo tu academia','How your academy could use it')}</h2><p>${t('Reseñas ficticias de ejemplo. Los nombres, las calificaciones y los comentarios son inventados.','Fictional example reviews. Names, ratings and comments are invented.')}</p></div>
      <div class="actions">
        ${btn(t('Anterior','Previous'),'review-slide','outline','data-key="-1" aria-controls="review-track"')}
        ${btn(t('Siguiente','Next'),'review-slide','outline','data-key="1" aria-controls="review-track"')}
        ${btn(t('Pausar','Pause'),'review-toggle','outline','aria-controls="review-track" hidden')}
      </div>
    </div>
    <ul id="review-track" class="review-track" tabindex="0" aria-label="${t('Carrusel de reseñas ficticias','Fictional review carousel')}">
      ${samples.map(([name,logo,rating,quote,language],index)=>`<li class="review-card">
        <span class="review-rating" aria-label="${t(`${rating} de 5 estrellas`,`${rating} out of 5 stars`)}"><span aria-hidden="true">${'★'.repeat(rating)}${'☆'.repeat(5-rating)}</span></span>
        <blockquote><p>${quote}</p></blockquote>
        <div class="review-author">
          <span class="review-logo review-logo-${index+1}" aria-hidden="true">${logo}</span>
          <div><strong lang="${language}">${name}</strong><small>${t('Empresa ficticia','Fictional company')}</small></div>
        </div>
      </li>`).join('')}
    </ul>
    ${link(t('Compartir mi experiencia real','Share my real experience'),WA+'?text='+encodeURIComponent(t('Hola, quiero compartir mi experiencia con UP2DATE.','Hi, I’d like to share my feedback about UP2DATE.')),'outline',external)}
  </section>`;
}

function featurePhotos(lang, photos) {
  return `<div class="feature-photos">${photos.map(photo=>
    `<img src="/${escape(photo.file)}" alt="${escape(photo[lang])}" width="260" height="260" loading="lazy" decoding="async" data-feature-photo>`).join('')}</div>`;
}

function featureTeasers(lang, selection, photoData) {
  const t=textFor(lang);
  return `<div class="feature-teasers">${selection.map(feature=>{
    const photos=feature.photos.map(key=>photoData[key][0]);
    return `<article class="feature-teaser">
      ${featurePhotos(lang,photos)}
      <div class="feature-text">
        <h3><a href="${feature.paths[lang]}">${t(...feature.name)} ${icon('arrow',18)}</a></h3>
        <p>${t(...feature.intro)}</p>
      </div>
    </article>`;
  }).join('')}</div>`;
}

export function featurePage(lang, feature, photoData) {
  const t=textFor(lang);
  return `${header(lang,feature.paths[lang])}<main id="main">
    <section class="feature-hero"><div class="wrap">
      <a href="${home(lang)}#producto">${t('Todas las funciones','All features')}</a>
      <p class="kicker">${t(...feature.plan)}</p>
      <h1>${t(...feature.title)}</h1>
      <p>${t(...feature.intro)}</p>
      <div class="actions">${cta(lang)}${link(t('Ver planes','View plans'),home(lang)+'#planes','outline')}</div>
    </div></section>
    ${feature.sections.map((section,sectionIndex)=>`<section class="section feature-section"><div class="wrap">
      <div class="section-head"><h2>${t(...section.title)}</h2></div>
      <div class="three">${section.cards.map(([es,en,esBody,enBody],cardIndex)=>{
        const photos=feature.photos.map(key=>photoData[key][1+sectionIndex*3+cardIndex]);
        return `<article class="feature-teaser">
          ${featurePhotos(lang,photos)}
          <div class="feature-text"><h3>${t(es,en)}</h3><p>${t(esBody,enBody)}</p></div>
        </article>`;
      }).join('')}</div>
    </div></section>`).join('')}
    <section class="section wrap">
      <h2>${t('También puedes explorar','More features to explore')}</h2>
      <nav class="actions feature-related" aria-label="${t('Otras funciones','Other features')}">
        ${features.filter(item=>item.key!==feature.key).map(item=>link(t(...item.name),item.paths[lang],'outline')).join('')}
      </nav>
    </section>
  </main>${footer(lang)}`;
}

export function landing(lang, photoData) {
  const t = textFor(lang);
  return `${header(lang)}<main id="main">
    <section class="hero hero-video">
      <video class="hero-film" autoplay muted playsinline loop preload="none" poster="/academies-poster.webp?v=2" data-film="/academies.mp4?v=2" aria-hidden="true"></video>
      <div class="wrap hero-grid">
      <div class="hero-copy"><p class="kicker"><span></span> ${t('Para academias independientes','For independent academies')}</p>
      <h1>${t('Sabe quién pagó','Know who paid')} <em>${t('y a quién recordarle.','and who needs a reminder.')}</em></h1>
      <p class="lead">${t('Mira quién pagó, cuánto te deben y a quién debes recordarle su cuota. Dedica menos tiempo a revisar mensajes y comprobantes.','See who paid, what’s outstanding, and who needs a reminder. Spend less time searching messages and receipts.')}</p>
      <div class="actions">${cta(lang)}
      ${link(t('Explorar una academia de ejemplo','Explore an example academy'),'/app?sample=1&lang='+lang,'outline',external)}</div><p class="hero-hint">${icon('check',15)} ${t('Demo sin tarjeta','No card for the demo')}</p></div>
      ${dashboardPreview(lang)}
    </div></section>
    <section class="section wrap" id="producto"><div class="section-head"><h2>${t('Todo el mes, a la vista','See your whole month')}</h2><p>${t('De la primera cuota al último recordatorio, en un solo lugar.','From the first fee to the last reminder, in one place.')}</p></div>
      ${featureTeasers(lang,features.slice(0,3),photoData)}
      <div class="flow" aria-label="${t('Flujo de cobro','Collection workflow')}">
        <div>${icon('people')} <span>${t('Agrega a tus alumnos','Add your students')}</span></div>${icon('arrow',20)}
        <div>${icon('wallet')} <span>${t('Emite sus cuotas','Issue monthly fees')}</span></div>${icon('arrow',20)}
        <div>${icon('check')} <span>${t('Registra pagos y da seguimiento','Record payments and follow up')}</span></div>
      </div></section>
    <section class="section workflow-detail alternate"><div class="wrap split-story">
      ${landingPhoto('admin',t('Administradora de una academia con su computadora y su registro de cuotas','Academy administrator with her laptop and tuition ledger'))}
      <div><h2>${t('Del listado de alumnos al próximo recordatorio','From your student list to the next reminder')}</h2>
        <ol class="story-steps">
          <li><strong>${t('Trae tu lista de alumnos','Bring your student list')}</strong><p>${t('Importa tu hoja de Excel o CSV y revisa qué filas están listas.','Import your Excel or CSV sheet and review which rows are ready.')}</p></li>
          <li><strong>${t('Consulta el saldo real','See the outstanding balance')}</strong><p>${t('Registra abonos y descuentos en cada mensualidad para saber cuánto queda por cobrar.','Record partial payments and discounts on each fee to see what is still owed.')}</p></li>
          <li><strong>${t('Da seguimiento a las cuotas vencidas','Follow up on overdue fees')}</strong><p>${t('Filtra por días de atraso, prepara el mensaje y guarda una nota del seguimiento.','Filter by days overdue, prepare a message and save a follow-up note.')}</p></li>
        </ol></div>
    </div></section>
    <section class="section alternate" id="planes"><div class="wrap"><div class="section-head"><h2>${t('Un plan para cada academia','A plan for every academy')}</h2><p>${t('Precios mensuales de suscripción en USD.','Monthly subscription prices in USD.')}</p></div><div class="three">${planCards(lang)}</div>
      <div class="section-action">${cta(lang)}</div></div></section>
    <section class="section wrap"><div class="section-head">
      <h2>${t('Organiza una academia que crece','Organize a growing academy')}</h2>
      <p>${t('Separa tus clases por grupo y tus cobros por sede según tu plan.','Separate classes by group and collections by location according to your plan.')}</p>
    </div>${featureTeasers(lang,features.slice(3),photoData)}</section>
    <section class="section wrap" id="academias"><div class="section-head"><h2>${t('Para quienes enseñan y entrenan','Built for teaching and coaching')}</h2><p>${t('Escenarios de ejemplo para academias de distintos tipos.','Illustrative scenarios for different kinds of academies.')}</p></div>
      <div class="three">${examples.map(([id,es,en,des,den,altEs,altEn]) => `<article class="example-card">${landingPhoto(id,t(altEs,altEn))}<div><h3>${t(es,en)}</h3><p>${t(des,den)}</p></div></article>`).join('')}</div></section>
    ${reviewCarousel(lang)}
    <section class="section alternate" id="preguntas"><div class="wrap faq"><div><h2>${t('Preguntas frecuentes','Frequently asked questions')}</h2><p>${t('Habla con nosotros si tienes otra consulta.','Talk to us if you have another question.')}</p>${link(`${icon('message',19)} WhatsApp`,WA,'outline',external)}</div>
    <div>${faqs.map(([es,en,ansEs,ansEn]) => `<details data-motion="accordion"><summary>${t(es,en)}<span aria-hidden="true">+</span></summary><p>${t(ansEs,ansEn)}</p></details>`).join('')}</div></div></section>
    <section class="closing"><div class="wrap"><h2>${t('Empieza con tus próximas mensualidades','Start with your next monthly fees')}</h2>${cta(lang)}</div></section>
  </main>${footer(lang)}<a class="floating-wa" href="${WA}" ${external} aria-label="WhatsApp Costa Rica +506 6069-8932">${icon('message',21)} <span>WhatsApp</span></a>`;
}

export function legalPage(lang,slug) {
  const t = textFor(lang);
  const privacy = slug === 'privacy';
  const sections = privacy ? [
    ['Datos de la demo','Demo data','El navegador conserva los perfiles de prueba, el estado simulado de suscripción, la configuración, los alumnos ficticios y las mensualidades. Cada perfil tiene sus propios registros dentro del mismo navegador. Esta demo está diseñada para datos ficticios.','The browser stores test profiles, simulated subscription status, setup, fictional students and monthly fees. Each profile has its own records in the same browser. Use fictional data in this demo.'],
    ['Almacenamiento y analítica','Storage and analytics','El almacenamiento esencial mantiene la sesión y las preferencias. Si autorizas la analítica y el sitio está configurado, Google Analytics recibe eventos de uso para la CTA, el registro, el plan y el pago simulado. UP2DATE excluye nombres, teléfonos y correos del contenido de esos eventos. Puedes cambiar tu preferencia aquí.','Essential storage keeps the session and preferences. If you opt in and the site is configured, Google Analytics receives usage events for the CTA, sign-up, plan and simulated payment. UP2DATE excludes names, phones and emails from these event payloads. You can change your preference here.'],
    ['WhatsApp y eliminación','WhatsApp and deletion','Abrir un recordatorio en WhatsApp comparte el número y el texto con ese servicio. Puedes borrar el perfil demo desde Configuración o eliminar los datos del sitio desde el navegador.','Opening a WhatsApp reminder shares the number and message with that service. Delete the demo profile in Settings or clear site data in your browser.'],
    ['Datos de publicación pendientes','Publication details pending','Antes del lanzamiento se deben publicar la entidad responsable, domicilio, correo de privacidad, plazos de retención, proveedores y derechos aplicables al mercado de lanzamiento.','Before launch, publish the responsible entity, address, privacy email, retention periods, providers and applicable rights for the launch market.']
  ] : [
    ['Alcance de la demostración','Demo scope','UP2DATE permite probar el registro de mensualidades y la preparación de recordatorios. La suscripción y el registro de pagos son simulados. Las familias pagan directamente a la academia por el método que haya elegido.','UP2DATE lets you try monthly fee records and prepare reminders. Subscriptions and payment records are simulated. Families pay the academy directly using its selected method.'],
    ['Uso de los datos','Use of data','Usa perfiles de prueba y datos ficticios. El estado local puede desaparecer al borrar los datos del sitio. Los precios en USD corresponden a los planes de la demo.','Use test profiles and fictional data. Local records may disappear when site data is cleared. USD prices are demo plan prices.'],
    ['Datos del operador pendientes','Operator details pending','Para publicar la versión comercial falta indicar la razón social, datos de contacto, domicilio, jurisdicción, impuestos, condiciones de facturación, cancelación y reembolsos del mercado aplicable.','Before commercial launch, add the company name, contact information, registered address, jurisdiction, taxes, billing terms, cancellation and refund terms for applicable markets.']
  ];
  return `${header(lang,publicPath(lang,slug))}<main id="main" class="wrap legal-page"><h1>${pageInfo(publicPath(lang,slug),lang).title}</h1>
  ${sections.map(([es,en,des,den]) => `<section><h2>${t(es,en)}</h2><p>${t(des,den)}</p></section>`).join('')}
  ${btn(t('Preferencias de cookies','Cookie preferences'),'cookies','outline')} ${link('WhatsApp',WA,'quiet',external)}</main>${footer(lang)}`;
}

export function notFound(lang) {
  const t = textFor(lang);
  return `${header(lang)}<main id="main" class="wrap legal-page empty-page"><p class="kicker">404</p><h1>${t('Esta página no existe','That page couldn’t be found')}</h1>
  <p>${t('Puedes volver a la portada o abrir el panel de tu academia.','Return to the homepage or open your academy’s dashboard.')}</p>
  ${link(t('Volver a la portada','Back to homepage'),home(lang),'primary')} ${link(t('Abrir mi panel','Open my dashboard'),'/app','outline')}</main>${footer(lang)}`;
}

