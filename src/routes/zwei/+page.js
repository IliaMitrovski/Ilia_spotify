import { asset } from '$app/paths';
// Lädt die kleine, verarbeitete Datei für die Website (nie Rohdaten!) + gespeicherte Bearbeitungen.
import { loadEdits } from '#lib/edits.js';

export async function load({ fetch }) {
	const [site, edits] = await Promise.all([fetch(asset('/data/site.json')).then((r) => r.json()), loadEdits(fetch)]);
	return { site, ...edits };
}
