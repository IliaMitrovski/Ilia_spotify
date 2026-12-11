import { asset } from '$app/paths';
// Lädt die kleine, verarbeitete Datei für die Website (nie Rohdaten!) + gespeicherte Bearbeitungen.
import { loadEdits } from '#lib/edits.js';

export async function load({ fetch }) {
	const [site, edits, versions] = await Promise.all([
		fetch(asset('/data/site.json')).then((r) => r.json()),
		loadEdits(fetch),
		fetch(asset('/edits/versions.json'), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).catch(() => [])
	]);
	return { site, ...edits, versions };
}
