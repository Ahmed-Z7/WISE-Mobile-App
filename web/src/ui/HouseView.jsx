import { useEffect, useRef, useState } from 'preact/hooks';
import { House } from '../three/house';

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The 3D home. `scene` is the target state; `labels` = [{ id, text, value, status }]. */
export function HouseView({ scene, labels = [], onPick, onReady, class: cls = '', label }) {
  const host = useRef(), house = useRef(), tags = useRef({}), pick = useRef(onPick), [flat, setFlat] = useState(false);
  pick.current = onPick;
  useEffect(() => {
    try { house.current = new House(host.current, { calm: calm(), onPick: r => pick.current?.(r) }); }
    catch { setFlat(true); return; }
    house.current.set(scene); house.current.snap(); onReady?.(house.current);
    return () => { house.current.dispose(); house.current = null; };
  }, []);
  useEffect(() => { house.current?.set(scene); if (calm()) house.current?.draw(performance.now()); }, [scene]);
  useEffect(() => { if (house.current) house.current.labels = labels.map(l => ({ id: l.id, el: tags.current[l.id] })).filter(l => l.el); });
  return (
    <div class={`house ${cls}`} ref={host} role="img" aria-label={label || 'WISE 3D home'}>
      {flat && <img class="house-flat" src={`${import.meta.env.BASE_URL}img/gateway.webp`} alt="" />}
      <div class="tags">{labels.map(l => <span key={l.id} ref={el => { tags.current[l.id] = el; }} class={`tag ${l.status || 'safe'}`}><b>{l.text}</b>{l.value && <i dir="ltr">{l.value}</i>}</span>)}</div>
    </div>
  );
}
