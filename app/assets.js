const families = [
  ['hero','Portada','Hero','y',1],['view','Cambio de vista','View change','x',-1],
  ['sidebar','Navegación','Navigation','x',1],['button','Acción principal','Primary action','scale',1],
  ['field','Selección de campo','Field selection','y',-1],['error','Error de formulario','Form error','x',1],
  ['success','Confirmación','Confirmation','scale',-1],['checkout','Pago de suscripción','Checkout','y',1],
  ['wizard','Paso del asistente','Setup step','x',1],['preview','Vista previa','Preview','scale',1],
  ['banner','Aviso','Notice','y',-1],['alert','Advertencia','Warning','x',-1],
  ['table','Tabla','Table','y',1],['row','Registro','Record','x',-1],
  ['paid','Cuota pagada','Paid fee','scale',1],['overdue','Cuota vencida','Overdue fee','y',-1],
  ['metric','Indicador','Metric','scale',-1],['chart','Gráfico','Chart','y',1],
  ['photo','Fotografía','Photo','scale',1],['accordion','Pregunta frecuente','FAQ','y',-1],
  ['dialog','Diálogo','Dialog','y',1],['copy','Recordatorio copiado','Reminder copied','x',1],
  ['loading','Carga','Loading','scale',-1],['settings','Ajustes','Settings','x',1],
  ['plan','Tarjeta de plan','Plan card','y',-1]
];
const gestures = [
  ['rise','Entrada','Entrance',[1,.28,0],[.65,.97,1]],
  ['return','Ida y vuelta','Out and back',[0,1,-.30,0],[1,.88,1,1]],
  ['spring','Rebote','Bounce',[1,-.42,.20,-.06,0],[.8,1,1,1,1]],
  ['pulse','Pulso doble','Double pulse',[0,.7,0,1,0],[1,.78,1,.9,1]],
  ['arc','Arco','Arc',[1,.78,.36,0],[.74,.92,1,1]]
];
const intensities = [
  ['subtle','Leve','Subtle',5,190],['quick','Veloz','Quick',10,250],
  ['clear','Marcada','Pronounced',19,365],['slow','Pausada','Slow',30,500]
];
export const motionCatalog = families.flatMap(([family,es,en,axis,direction], familyIndex) =>
  gestures.flatMap(([gesture,ges,gen,points,opacity], gestureIndex) =>
    intensities.map(([strength,ses,sen,distance,duration]) => ({
      id: `motion-${family}-${gesture}-${strength}`, type: 'animation', file: 'app/assets.js',
      family, es: `${es} · ${ges} · ${ses}`, en: `${en} · ${gen} · ${sen}`,
      duration: duration + (familyIndex % 5) * 12,
      frames: points.map((point,index) => {
        const travel = point * direction * distance;
        const cross = Math.sin(Math.PI * index / (points.length - 1)) *
          (gesture === 'arc' ? distance * .52 : 1.4 + familyIndex * .32);
        const turn = point * ((familyIndex % 8) - 3.5) * (distance / 18);
        return { opacity: opacity[index], transform: `translate(${axis === 'x' ? travel : cross}px, ${axis === 'y' ? travel : cross}px) rotate(${turn}deg) scale(${axis === 'scale' ? 1 + travel / 115 : 1})` };
      })
    }))));
const motionById = new Map(motionCatalog.map(item => [item.id,item]));
const motionByFamily = Object.groupBy(motionCatalog, item => item.family);
const cursors = {};
const running = new WeakMap();

export function animate(element, key) {
  if (!element || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const options = motionByFamily[key];
  if (options) {
    const stored = cursors[key] ?? Number(sessionStorage.getItem('up2date.motion.' + key) ?? -1);
    cursors[key] = ((Number.isInteger(stored) ? stored : -1) + 1) % options.length;
    sessionStorage.setItem('up2date.motion.' + key,String(cursors[key]));
  }
  const entry = options?.[cursors[key]] ?? motionById.get(key);
  if (!entry) return;
  running.get(element)?.cancel();
  running.set(element, element.animate(entry.frames, { duration: entry.duration, easing: 'cubic-bezier(.2,.75,.3,1)' }));
}

const instruments = [
  ['confirmation','Confirmación','Confirmation','sine',[0,7,12],.14],
  ['payment','Pago','Payment','triangle',[0,4,7,12],.105],
  ['reminder','Recordatorio','Reminder','sine',[7,0,7],.13],
  ['warning','Advertencia','Warning','triangle',[0,-4,-7],.13],
  ['setup','Configuración','Setup','sine',[0,5,9],.12],
  ['switch','Cambio de vista','View switch','triangle',[0,12],.095],
  ['registry','Registro','Record','sine',[0,3,10],.11],
  ['unlock','Plan','Plan','triangle',[0,5,7,14],.11],
  ['ambient','Ambiente','Ambient','sine',[0,2,7,2],.16],
  ['closure','Cierre','Closing','triangle',[12,7,0],.14]
];
const motifs = [
  ['soft','Suave','Soft',0,.9,0],['warm','Cálido','Warm',-3,1.15,-2],
  ['bright','Brillante','Bright',5,.9,2],['low','Grave','Low',-8,1.02,0],
  ['light','Ligero','Light',7,.65,-3],['echo','Eco','Echo',2,1.3,5],
  ['airy','Aéreo','Airy',12,1.05,-5],['rounded','Redondo','Rounded',-5,.82,3],
  ['slow','Lento','Slow',-1,1.65,1],['sharp','Nítido','Crisp',3,.54,4]
];
export const soundCatalog = instruments.flatMap(([family,es,en,wave,notes,pace], index) =>
  motifs.map(([id,mes,men,shift,speed,ending]) => ({
    id: `sound-${family}-${id}`, type: 'sound', file: 'app/assets.js', family,
    es: `${es} · ${mes}`, en: `${en} · ${men}`, wave, pace: pace * speed,
    tones: notes.map((note,i) => 220 * 2 ** ((note + shift + index + (i === notes.length - 1 ? ending : 0)) / 12))
  })));
const sounds = new Map(soundCatalog.map(item => [item.id,item]));
let context;
let playing = [];

export async function playSound(id, enabled) {
  if (!enabled || !sounds.has(id) || !window.AudioContext) return false;
  const sound = sounds.get(id);
  context ??= new AudioContext();
  if (context.state === 'suspended') await context.resume();
  stopSound();
  playing = sound.tones.map((frequency,index) => {
    const tone = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime + index * sound.pace * .74;
    const end = start + sound.pace;
    tone.type = sound.wave;
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.exponentialRampToValueAtTime(.11,start + .015);
    gain.gain.exponentialRampToValueAtTime(.0001,end);
    tone.connect(gain).connect(context.destination);
    tone.start(start);
    tone.stop(end);
    tone.onended = () => { tone.disconnect(); gain.disconnect(); };
    return tone;
  });
  return true;
}

export function stopSound() {
  for (const tone of playing) { try { tone.stop(); } catch {} }
  playing = [];
}
