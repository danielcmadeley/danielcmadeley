import { oldAboutAnchors } from '../lib/history';

/** The homepage used to be About, and before that the village. Send their old links on. */
export function forwardLegacyLink() {
  const query = new URLSearchParams(location.search);
  if (query.has('place') || query.has('time')) {
    const forward = new URLSearchParams();
    for (const key of ['place', 'time']) {
      const value = query.get(key);
      if (value) forward.set(key, value);
    }
    location.replace(`/village/?${forward.toString().replace(/%3A/gi, ':')}`);
    return true;
  }
  const hash = location.hash.slice(1);
  // Same page, so nothing reloads and setup must carry on.
  if (hash === 'lineage') location.replace('#forces');
  if (oldAboutAnchors.some(id => id === hash)) {
    location.replace(`/about/${location.search}${location.hash}`);
    return true;
  }
  return false;
}
