<script>
	// Übergang Tag ↔ Nacht: im Dunkeln läuft groß eine Uhr (z. B. 20:00 → 00:00), dann blendet sie aus.
	// Nur die Uhrzeit, keine Zahlen zur Hörzeit – soll eher ein Gefühl sein als eine Erklärung.
	let { from = '20:00', to = '00:00', run = false, wait = 600, dur = 2000, tint = '#c9a8e8' } = $props();

	const min = (s) => {
		const [h, m] = s.split(':').map(Number);
		return h * 60 + m;
	};
	let shown = $state(from);
	let on = $state(false);

	$effect(() => {
		if (!run) return;
		let raf, t0, t2;
		const a = min(from), b0 = min(to), b = b0 <= a ? b0 + 24 * 60 : b0; // über Mitternacht weiterzählen
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const step = (now) => {
			const p = Math.max(0, Math.min(1, (now - t0) / dur));
			const e = (1 - Math.cos(Math.PI * p)) / 2; // gleichmäßig an- und auslaufen (vorher: früh fast stehen geblieben)
			const m = Math.round((a + (b - a) * e) / 5) * 5 % (24 * 60); // in 5-Minuten-Schritten
			shown = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
			if (p < 1) raf = requestAnimationFrame(step);
			else t2 = setTimeout(() => (on = false), 900); // erst ausblenden, wenn die Uhr wirklich angekommen ist
		};
		const t1 = setTimeout(() => {
			shown = from; // beim zweiten Mal nicht mit der alten Endzeit anfangen
			on = true;
			t0 = performance.now(); // Zeit ab jetzt messen – ein verspäteter erster Frame verkürzt die Uhr nicht
			if (reduce) {
				shown = to;
				t2 = setTimeout(() => (on = false), dur + 900);
			}
			else raf = requestAnimationFrame(step);
		}, wait);
		return () => {
			clearTimeout(t1);
			clearTimeout(t2);
			cancelAnimationFrame(raf);
		};
	});
</script>

<div class="clock" class:on style="--tint:{tint}" aria-hidden="true">{shown}</div>

<style>
	.clock {
		position: fixed; left: 50%; top: 50%; z-index: 2200; transform: translate(-50%, -50%);
		font: italic 300 clamp(64px, 11vw, 180px)/1 var(--display, 'Cormorant Garamond', serif);
		font-variant-numeric: tabular-nums; letter-spacing: 0.02em; color: var(--tint);
		opacity: 0; filter: blur(6px); pointer-events: none;
		transition: opacity 0.9s ease, filter 0.9s ease;
	}
	.clock.on { opacity: 0.9; filter: blur(0); }
</style>
