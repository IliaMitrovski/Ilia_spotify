<script>
	// 24-Stunden-Uhr: Hörzeit je Stunde (alle Jahre) als Strahlen um einen Kreis.
	// Hervorgehoben werden die Stunden des aktuellen Kapitels (Tag oder Nacht).
	import { arc } from 'd3';

	let { minutes, mode = 'day', size = 420 } = $props(); // minutes: [24]

	const DAY = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
	const NIGHT = [0, 1, 2, 3, 4];
	const R0 = 0.36, R1 = 0.48; // innerer Radius / max. Länge (Anteil der Größe)
	const max = $derived(Math.max(...minutes));
	const total = $derived(minutes.reduce((a, b) => a + b, 0));
	const hot = $derived(mode === 'night' ? NIGHT : DAY);
	const share = $derived(hot.reduce((s, h) => s + minutes[h], 0) / total);
	let hover = $state(null);

	const fmt = (n) => Math.round(n).toLocaleString('de-DE');
	function wedge(h) {
		const len = Math.sqrt(minutes[h] / max); // Fläche statt Länge proportional
		return arc()({
			innerRadius: size * R0 * 0.62,
			outerRadius: size * (R0 * 0.62 + (R1 - R0 * 0.62) * len),
			startAngle: (h / 24) * 2 * Math.PI + 0.012,
			endAngle: ((h + 1) / 24) * 2 * Math.PI - 0.012,
			cornerRadius: 3
		});
	}
	function labelPos(h, r) {
		const a = (h / 24) * 2 * Math.PI - Math.PI / 2;
		return [Math.cos(a) * size * r, Math.sin(a) * size * r];
	}
</script>

<figure class="clock" style="--w:{size}px">
	<svg
		viewBox="{-size / 2} {-size / 2} {size} {size}"
		role="img"
		aria-label="Uhr mit Hörzeit je Stunde. {mode === 'night' ? 'Nacht, 0 bis 5 Uhr' : 'Tag, 10 bis 20 Uhr'}: {Math.round(share * 100)} Prozent."
	>
		{#each minutes as _, h}
			<path
				d={wedge(h)}
				class="w"
				class:day={mode === 'day' && DAY.includes(h)}
				class:night={mode === 'night' && NIGHT.includes(h)}
				class:hover={hover === h}
				role="presentation"
				onmouseenter={() => (hover = h)}
				onmouseleave={() => (hover = null)}
			/>
		{/each}
		{#each [0, 6, 12, 18] as h}
			{@const [x, y] = labelPos(h, 0.5)}
			<text {x} y={y + 5} class="tick">{h}</text>
		{/each}
		{#if hover !== null}
			<text y="-6" class="mid big">{hover}–{hover + 1} Uhr</text>
			<text y="22" class="mid">{fmt(minutes[hover] / 60)} Stunden</text>
		{:else}
			<text y="-4" class="mid">fahr über</text>
			<text y="20" class="mid">die Uhr</text>
		{/if}
	</svg>
</figure>

<style>
	.clock {
		margin: 0;
		width: min(var(--w), 80vw);
	}
	svg {
		width: 100%;
		height: auto;
		display: block;
		overflow: visible;
	}
	/* Farben mit validate_palette.js gegen #1d1820 geprüft */
	.w {
		fill: #7d6a78;
		opacity: 0.55;
		transition: fill 1.2s ease, opacity 1.2s ease;
	}
	.w.day {
		fill: #b8892a;
		opacity: 1;
	}
	.w.night {
		fill: #7d84d8;
		opacity: 1;
	}
	.w.hover {
		stroke: var(--cream);
		stroke-width: 2;
		opacity: 1;
	}
	.tick {
		fill: var(--cream-dim);
		font: italic 15px var(--display);
		text-anchor: middle;
	}
	.mid {
		fill: var(--cream-dim);
		font: italic 17px var(--display);
		text-anchor: middle;
	}
	.mid.big {
		fill: var(--cream);
		font: 300 44px var(--display);
		font-variant-numeric: lining-nums;
	}
</style>
