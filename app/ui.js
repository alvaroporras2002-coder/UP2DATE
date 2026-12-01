export const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
export const textFor = lang => (es,en) => lang === 'en' ? en : es;
export const WA = 'https://wa.me/50660698932';

const paths = {
  arrow:'M5 12h14m-6-6 6 6-6 6', check:'m5 12 4 4L19 6', grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  wallet:'M3 6h15v14H3zM3 6V4h13m2 6h3v6h-3m-3-3h.01', people:'M16 21H3v-2a4 4 0 0 1 4-4h5a4 4 0 0 1 4 4zm1-6a4 4 0 0 1 4 4v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0m3-4a4 4 0 0 1 0 8',
  message:'M4 4h16v12H9l-5 4zm4 5h8m-8 3h5', chart:'M3 4v16h18M7 16v-4m5 4V8m5 8v-7',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0m-10-5v5l3 2', globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2c6 5 6 15 0 20m0-20C6 7 6 17 12 22',
  settings:'M4 6h16M4 12h16M4 18h16M9 4v4m6 2v4m-6 2v4', building:'M3 21h18M6 21V4h12v17M10 8h4m-4 4h4m-4 4h4',
  plus:'M12 5v14M5 12h14', help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0m-13-3a3 3 0 1 1 4 3c-1 1-1 1-1 2m0 3h.01',
  close:'m5 5 14 14M19 5 5 19', search:'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0m-1 5 5 5',
  play:'m8 5 12 7-12 7z', back:'M19 12H5m6 6-6-6 6-6', lock:'M5 10h14v11H5zm3 0V7a4 4 0 1 1 8 0v3',
  menu:'M4 7h16M4 12h16M4 17h16', sound:'M3 9h4l5-4v14l-5-4H3zm13 0a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12',
  spark:'M12 2c.4 5.4 4.6 9.6 10 10-5.4.4-9.6 4.6-10 10C11.6 16.6 7.4 12.4 2 12c5.4-.4 9.6-4.6 10-10'
};
export function icon(key, size = 22) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key] ?? paths.grid}"/></svg>`;
}
export const brand = (href = '/') => `<a class="brand" href="${href}" aria-label="UP2DATE"><img src="/brand.svg" width="35" height="35" alt=""><span>UP2DATE<span class="brand-dot">.</span></span></a>`;
export const btn = (label, action, style = '', attributes = '') =>
  `<button type="button" class="button ${style}" data-action="${action}" ${attributes}>${label}</button>`;
export const link = (label, href, style = '', attr = '') => `<a class="button ${style}" href="${href}" ${attr}>${label}</a>`;
export const submit = label => `<button class="button primary" type="submit">${label} ${icon('arrow',17)}</button>`;
export const option = (value,label,selected) => `<option value="${escape(value)}"${value === selected ? ' selected' : ''}>${escape(label)}</option>`;
export const field = (label,input,help = '') => `<label class="field"><span>${label}</span>${input}${help ? `<small>${help}</small>` : ''}</label>`;
export const check = (name,label,value = false) => `<label class="check-field"><input type="checkbox" name="${name}" ${value ? 'checked' : ''}> <span>${label}</span></label>`;

export function prefixLinks(html, basePath) {
  if (!basePath) return html;
  const prefixed = path => path === basePath || path.startsWith(basePath + '/') ? path : basePath + path;
  return html
    .replace(/(href|src|poster)="(\/(?!\/)[^"]*)"/g, (_,name,path) => `${name}="${prefixed(path)}"`)
    .replace(/\bsrcset="([^"]*)"/g, (_,sources) =>
      `srcset="${sources.replace(/(^|,\s*)(\/(?!\/)[^,\s]+)(?=\s)/g, (_match,separator,path) => separator + prefixed(path))}"`);
}
