// Tiny i18n: JSON dictionaries in ./i18n/<lang>.json, English as fallback. Add a language = add a JSON + one line in LANGS.
export const LANGS = { en: 'English', 'zh-TW': '繁體中文', 'zh-CN': '简体中文' };
let dict = {}, fallback = {}, cur = 'en';
const load = async (l) => (await fetch(`./i18n/${l}.json`)).json();
export function pick() {
  try { const s = localStorage.getItem('lang'); if (LANGS[s]) return s; } catch {}
  const n = (navigator.language || 'en').toLowerCase();
  if (n.startsWith('zh')) return /tw|hk|mo|hant/.test(n) ? 'zh-TW' : 'zh-CN';
  return 'en';
}
export const lang = () => cur;
export async function init(l = pick()) {
  fallback = await load('en'); cur = l; dict = l === 'en' ? fallback : await load(l);
  try { localStorage.setItem('lang', l); } catch {}
}
export const t = (k, v = {}) => String(dict[k] ?? fallback[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
export function apply(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((e) => { e.textContent = t(e.dataset.i18n); });
  root.querySelectorAll('[data-i18n-ph]').forEach((e) => { e.placeholder = t(e.dataset.i18nPh); });
  document.documentElement.lang = cur; document.title = t('app.title');
}
