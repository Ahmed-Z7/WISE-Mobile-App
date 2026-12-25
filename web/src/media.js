// Films shown on the site. Files live in web/public/media.
const BASE = import.meta.env.BASE_URL;
const film = name => ({ src: `${BASE}media/${name}.mp4`, poster: `${BASE}media/${name}.webp` });
export const FILMS = {
  omraneya: film('omraneya'),   // animated re-creation, muted, onboarding scene 2
  mai: film('mai'),             // Mai presents the prototype, one minute
  prototype: film('prototype'), // the full prototype film, two minutes
};
export const APK = `${BASE}download/WISE-Home-4.0.apk`;
export const img = name => `${BASE}img/${name}.webp`;
