import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../i18n';
import { Icon } from '../../../src/ui/icons';

/** A film that loads only when it is asked for. */
export function Film({ film, title, length }) {
  const ref = useRef(), [on, setOn] = useState(false);
  useEffect(() => { if (on) ref.current?.play().catch(() => {}); }, [on]);
  return (
    <div class="film">
      {on ? <video ref={ref} src={film.src} poster={film.poster} controls playsinline />
        : <button type="button" onClick={() => setOn(true)}><img src={film.poster} alt="" loading="lazy" /><span class="film-play"><Icon name="Play" size={26} /></span><b>{title}</b><i>{length}</i><span class="sr">{t('شغّل الفيديو', 'Play film')}</span></button>}
    </div>
  );
}
