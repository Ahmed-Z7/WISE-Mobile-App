// Stands in for src/data/supabase.js: a public page must never reach a real home's valves.
const off = () => { throw new Error('The website shows the demo home only'); };
export const sendCommandLive = off;
export const pollCommand = off;
export const startLive = () => {};
export const stopLive = () => {};
