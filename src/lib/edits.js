// Gespeicherte Bearbeitungen aus dem Layout-Editor (/layout) und dem Schnitt-Werkzeug (/schnitt).
// Liegen als JSON in static/edits/ und werden zur Laufzeit geladen (beim Build mit ausgeliefert).
import { asset } from '$app/paths';
import { chapters } from './scenes.js';

const get = (fetch, url) =>
	fetch(url, { cache: 'no-store' })
		.then((r) => (r.ok ? r.json() : null))
		.catch(() => null);

export async function loadEdits(fetch) {
	const [layout, layout2, cuts] = await Promise.all([
		get(fetch, asset('/edits/layout.json')),
		get(fetch, asset('/edits/layout2.json')),
		get(fetch, asset('/edits/cuts.json'))
	]);
	return { layout, layout2, cuts: cuts ?? {} };
}

// Schnittzeiten (start/end/bpm/xf je Video-ID) über die Clips aus scenes.js legen
export const applyCuts = (reel, cuts) => reel.map((c) => ({ ...c, ...(cuts?.[c.id] ?? {}) }));

// Sets mit eingesetzten Schnitten (cuts.json gilt je Video-ID, also für beide Seiten)
export const withCuts = (cuts) => chapters.map((c) => ({ ...c, reel: applyCuts(c.reel, cuts) }));
export const reelOf = (key, cuts) => applyCuts(chapters.find((c) => c.key === key).reel, cuts);
