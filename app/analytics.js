import { CONSENT, plans } from './model.js';

export const EVENTS = ['cta_click','demo_registration','plan_select','demo_purchase'];
let loaded = false;

export function configureAnalytics(config, storage, scope = window) {
  const permission = storage.getItem(CONSENT) === 'yes';
  const id = config.gaId;
  if (!/^G-[A-Z0-9]+$/.test(id ?? '')) return;
  scope['ga-disable-' + id] = !permission;
  if (!permission || loaded) return;
  scope.dataLayer = scope.dataLayer || [];
  scope.gtag = function () { scope.dataLayer.push(arguments); };
  scope.gtag('js', new Date());
  scope.gtag('config', id, {
    send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
    ...(config.gaDebug ? { debug_mode: true } : {})
  });
  const script = scope.document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  scope.document.head.append(script);
  loaded = true;
}

export function track(event, metadata, config, storage, scope = window) {
  if (!EVENTS.includes(event) || storage.getItem(CONSENT) !== 'yes') return;
  const parameters = {};
  if (event === 'plan_select' || event === 'demo_purchase') {
    if (Object.hasOwn(plans, metadata?.plan)) parameters.plan = metadata.plan;
  }
  if (config.gaDebug) {
    scope.dispatchEvent(new scope.CustomEvent('up2date:analytics', { detail: { event, parameters } }));
  }
  scope.gtag?.('event', event, { ...parameters, page_location: scope.location.origin + scope.location.pathname,
    page_referrer: '', ...(config.gaDebug ? { debug_mode: true } : {}) });
}
