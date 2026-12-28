let activeLang = 'de';
let activeDict = null;

export function setActiveI18nDict(lang, dict) {
  activeLang = lang || 'de';
  activeDict = dict && typeof dict === 'object' ? dict : null;
}

export function getActiveLang() {
  return activeLang;
}

export function tr(key, fallback = '') {
  if (activeDict && typeof activeDict[key] === 'string') return activeDict[key];
  return fallback || key;
}
