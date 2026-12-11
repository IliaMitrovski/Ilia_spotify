import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { writeFileSync, mkdirSync } from 'node:fs';

// Nur beim Entwickeln: Layout-Editor (/layout) und Schnitt-Werkzeug (/schnitt) speichern
// ihre Änderungen per POST /__save/<name> als JSON nach static/edits/<name>.json.
// Im fertigen Build gibt es diesen Endpunkt nicht – dort werden die Dateien nur gelesen.
const EDITS = ['layout', 'layout2', 'cuts', 'versions'];
function saveEdits() {
	return {
		name: 'save-edits',
		apply: 'serve',
		configureServer(server) {
			server.middlewares.use('/__save', (req, res) => {
				const name = (req.url || '').replace(/^\//, '');
				if (req.method !== 'POST' || !EDITS.includes(name)) {
					res.statusCode = 404;
					return res.end();
				}
				let body = '';
				req.on('data', (c) => (body += c));
				req.on('end', () => {
					try {
						const json = JSON.parse(body); // nur gültiges JSON speichern
						mkdirSync('static/edits', { recursive: true });
						writeFileSync(`static/edits/${name}.json`, JSON.stringify(json, null, '\t') + '\n');
						res.end('ok');
					} catch {
						res.statusCode = 400;
						res.end('bad json');
					}
				});
			});
		}
	};
}

export default defineConfig({
	plugins: [
		saveEdits(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
			// If your environment is not supported, or you settled on a specific environment, switch out the adapter.
			// See https://svelte.dev/docs/kit/adapters for more information about adapters.
			adapter: adapter({ fallback: undefined }),
			// GitHub Pages liegt unter /Ilia_spotify – beim Deploy per BASE_PATH gesetzt, lokal leer
			paths: { base: process.env.BASE_PATH ?? '' }
		})
	],
	// Gespeicherte Edits sollen die Seite nicht neu laden (Editor bleibt, wie er ist)
	server: { watch: { ignored: ['**/static/edits/**'] } }
});
