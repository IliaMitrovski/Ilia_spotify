<script>
	// Zählt die (eine) Zahl in einem Text immer wieder von 0 hoch, z. B. „1.466 h“.
	// Texte mit keiner oder mehreren Zahlen (z. B. „2019–2026“) bleiben stehen.
	// Am Ende steht immer der echte Wert – die Bewegung verfälscht nichts.
	// Liegt die Zahl in einem kippenden/rollenden/schiebenden Kasten, zählt sie jedes Mal, wenn der Kasten
	// von unten wieder ankommt – sonst alle `every` Sekunden (every = 0: nur einmal, z. B. auf Seite zwei).
	import { onMount } from 'svelte';

	let { text = '', run = true, every = 7, dur = 1.3 } = $props();

	const RE = /\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g;
	const parts = $derived.by(() => {
		const m = [...String(text).matchAll(RE)];
		if (m.length !== 1) return null;
		const raw = m[0][0];
		const dec = raw.includes(',') ? raw.split(',')[1].length : 0;
		const value = parseFloat(raw.replace(/\./g, '').replace(',', '.'));
		const grouped = raw.includes('.') || value >= 10000;
		return { pre: text.slice(0, m[0].index), post: text.slice(m[0].index + raw.length), value, dec, grouped };
	});

	let k = $state(1); // Fortschritt 0..1
	let el;
	const shown = $derived.by(() => {
		if (!parts) return text;
		const v = parts.value * k;
		const s = v.toLocaleString('de-DE', { minimumFractionDigits: parts.dec, maximumFractionDigits: parts.dec, useGrouping: parts.grouped });
		return parts.pre + s + parts.post;
	});

	onMount(() => {
		if (!run || !parts || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		let raf;
		const go = () => {
			const t0 = performance.now();
			const step = (now) => {
				const p = Math.min(1, Math.max(0, (now - t0) / (dur * 1000)));
				k = 1 - Math.pow(1 - p, 3);
				if (p < 1) raf = requestAnimationFrame(step);
			};
			raf = requestAnimationFrame(step);
		};
		const flip = el?.closest('.a-flip, .a-roll, .a-push');
		const onIter = (e) => e.target === flip && go();
		let t;
		if (flip) flip.addEventListener('animationiteration', onIter);
		else {
			go();
			if (every > 0) t = setInterval(go, every * 1000 + Math.random() * 1500);
		}
		return () => {
			flip?.removeEventListener('animationiteration', onIter);
			clearInterval(t);
			cancelAnimationFrame(raf);
			k = 1;
		};
	});
</script>

<span bind:this={el}>{shown}</span>
