import { loadEdits } from '#lib/edits.js';
export async function load({ fetch }) {
	return await loadEdits(fetch);
}
