// Clean paths on the real site; plain #names where the host serves a single page (build with WISE_ROUTER=hash).
import { useEffect, useState } from 'preact/hooks';

const HASH = import.meta.env.VITE_ROUTER === 'hash';
const read = () => (HASH ? location.hash.slice(1) : location.pathname.replace(/^\/|\/$/g, '')) || 'home';
export const hrefOf = id => (HASH ? `#${id}` : id === 'home' ? '/' : `/${id}`);
export function go(id) {
  if (HASH) location.hash = id; else { history.pushState(null, '', hrefOf(id)); dispatchEvent(new Event('popstate')); }
}
export function useRoute() {
  const [id, set] = useState(read);
  useEffect(() => { const f = () => { set(read()); }; addEventListener('popstate', f); addEventListener('hashchange', f); return () => { removeEventListener('popstate', f); removeEventListener('hashchange', f); }; }, []);
  return id;
}
export function Link({ to, children, ...rest }) {
  return <a href={hrefOf(to)} {...rest} onClick={e => { rest.onClick?.(e); if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(to); }}>{children}</a>;
}
