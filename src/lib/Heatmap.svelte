<script>
	// Tagesrhythmus: Minuten Musik je Wochentag × Stunde (deutsche Zeit).
	import { scaleSequential, interpolateRgbBasis } from 'd3';

	let { minutes } = $props(); // [7][24]

	const days = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
	// Sequenzielle Skala in einem Farbton (Pflaume → Rosé → Creme), Helligkeit steigt monoton
	// (validate_palette.js: monoton + ein Farbton bestanden; das dunkle Ende darf bei
	// sequenziellen Skalen im Hintergrund verschwinden = „fast nichts gehört“): dunkel = wenig, hell = viel
	const ramp = ['#3a2838', '#7a4766', '#a8607e', '#cf8f9c', '#e9bdb9', '#f7e4d6'];
	const max = $derived(Math.max(...minutes.flat()));
	const color = $derived(scaleSequential(interpolateRgbBasis(ramp)).domain([0, max]));
	const C = 18, G = 2, L = 26, T = 18;
	let tip = $state(null);
</script>

<figure class="viz">
	<figcaption>wann ich 2026 musik höre – nach wochentag und uhrzeit</figcaption>
	<div class="wrap">
		<svg
			viewBox="0 0 {L + 24 * (C + G)} {T + 7 * (C + G) + 4}"
			role="img"
			aria-label="Heatmap Hörminuten nach Wochentag und Stunde 2026"
		>
			{#each [0, 6, 12, 18] as h}
				<text x={L + h * (C + G)} y={12} class="ax">{h} uhr</text>
			{/each}
			{#each minutes as row, d}
				<text x={L - 6} y={T + d * (C + G) + C / 2 + 4} class="ax day">{days[d]}</text>
				{#each row as m, h}
					<rect
						x={L + h * (C + G)}
						y={T + d * (C + G)}
						width={C}
						height={C}
						rx="5"
						fill={color(m)}
						class:hot={tip && tip.d === d && tip.h === h}
						role="presentation"
						onmouseenter={() => (tip = { d, h, m })}
						onmouseleave={() => (tip = null)}
					/>
				{/each}
			{/each}
		</svg>
		<p class="tip" aria-live="polite">
			{#if tip}
				<strong>{days[tip.d]}, {tip.h}–{tip.h + 1} Uhr:</strong> {Math.round(tip.m / 60)} stunden musik im jahr
			{:else}
				fahr über ein feld
			{/if}
		</p>
	</div>
</figure>

<style>
	.viz {
		margin: 0;
	}
	figcaption {
		font: italic 400 18px/1.3 var(--display);
		color: var(--cream-dim);
		margin-bottom: 6px;
	}
	svg {
		width: 100%;
		height: auto;
		display: block;
	}
	.ax {
		fill: var(--cream-dim);
		font: italic 11px var(--display);
	}
	.day {
		text-anchor: end;
	}
	rect.hot {
		stroke: var(--cream);
		stroke-width: 2;
	}
	.tip {
		margin: 6px 0 0;
		font: italic 16px var(--display);
		color: var(--cream-dim);
		min-height: 1.4em;
		font-variant-numeric: tabular-nums;
	}
	.tip strong {
		color: var(--cream);
		font-weight: 500;
	}
</style>
