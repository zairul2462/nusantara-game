// One language at a time: English or Bahasa Melayu.
const has = typeof localStorage !== 'undefined';
let lang = (has && localStorage.getItem('nus-lang')) || (typeof navigator !== 'undefined' && /^ms/i.test(navigator.language || '') ? 'bm' : 'en');
export const getLang = () => lang;
export const T = (en, bm) => lang === 'bm' ? bm : en;
export function setLang(l) { lang = l === 'bm' ? 'bm' : 'en'; if (has) localStorage.setItem('nus-lang', lang); applyPage(); window.dispatchEvent(new Event('nus-lang')); }
// page text: the English is in the page, the Malay in data-bm (labels in data-bm-label, hints in data-bm-ph)
export function applyPage() {
  document.documentElement.lang = lang === 'bm' ? 'ms' : 'en';
  document.querySelectorAll('[data-bm]').forEach(e => { if (e.dataset.en === undefined) e.dataset.en = e.innerHTML; e.innerHTML = lang === 'bm' ? e.dataset.bm : e.dataset.en; });
  document.querySelectorAll('[data-bm-label]').forEach(e => { if (e.dataset.enLabel === undefined) e.dataset.enLabel = e.getAttribute('aria-label'); const v = lang === 'bm' ? e.dataset.bmLabel : e.dataset.enLabel; e.setAttribute('aria-label', v); if (e.title) e.title = v; });
  document.querySelectorAll('[data-bm-ph]').forEach(e => { if (e.dataset.enPh === undefined) e.dataset.enPh = e.placeholder; e.placeholder = lang === 'bm' ? e.dataset.bmPh : e.dataset.enPh; });
  document.querySelectorAll('[data-lang]').forEach(e => e.setAttribute('aria-pressed', String(e.dataset.lang === lang)));
}
