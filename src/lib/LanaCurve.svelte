<script>
	// Stunden Lana Del Rey pro Jahr – eine Reihe, aktive Jahre hervorgehoben.
	import { scaleBand, scaleLinear } from 'd3';

	let { data, active = [] } = $props(); // data: [{year, hours}]

	const W = 360, H = 190, M = { t: 24, r: 8, b: 24, l: 8 };
	const x = $derived(scaleBand().domain(data.map((d) => d.year)).range([M.l, W - M.r]).padding(0.28));
	const y = $derived(scaleLinear().domain([0, Math.max(...data.map((d) => d.hours))]).range([H - M.b, M.t]));
	let hover = $state(null);

	// Balken mit 4px abgerundetem Datenende, unten eckig an der Basislinie
	function bar(d) {
		const x0 = x(d.year), w = x.bandwidth(), y0 = y(d.hours), y1 = y(0);
		const r = Math.min(4, (y1 - y0) / 2, w / 2);
		if (y1 - y0 <= 0) return '';
		return `M${x0},${y1}V${y0 + r}Q${x0},${y0} ${x0 + r},${y0}H${x0 + w - r}Q${x0 + w},${y0} ${x0 + w},${y0 + r}V${y1}Z`;
	}
</script>

<figure class="viz">
	<figcaption>stunden lana del rey, jahr für jahr</figcaption>
	<svg viewBox="0 0 {W} {H}" role="img" aria-label="Balkendiagramm: Stunden Lana Del Rey pro Jahr, {data.map((d) => `${d.year}: ${Math.round(d.hours)} Stunden`).join(', ')}">
		<line x1={M.l} x2={W - M.r} y1={y(0)} y2={y(0)} class="base" />
		{#each data as d (d.year)}
			{@const on = active.includes(d.year)}
			<path d={bar(d)} class:on class="bar" />
			{#if on || hover === d.year}
				<text x={x(d.year) + x.bandwidth() / 2} y={y(d.hours) - 7} class="val">{Math.round(d.hours)} h</text>
			{/if}
			<text x={x(d.year) + x.bandwidth() / 2} y={H - 6} class="tick" class:on>{String(d.year).slice(2)}</text>
			<!-- Hover-Fläche größer als der Balken -->
			<rect
				x={x(d.year) - (x.step() - x.bandwidth()) / 2}
				y={M.t - 16}
				width={x.step()}
				height={H - M.t - M.b + 16}
				fill="transparent"
				role="presentation"
				onmouseenter={() => (hover = d.year)}
				onmouseleave={() => (hover = null)}
			/>
		{/each}
	</svg>
</figure>

<style>
	.viz {
		margin: 0;
		/* geprüft mit validate_palette.js gegen #1d1820: Akzent im Helligkeitsband, Kontrast >= 3:1 */
		--text-primary: var(--cream);
		--text-secondary: var(--cream-dim);
		--accent: var(--rose);
		--muted: var(--mauve);
	}
	figcaption {
		font: italic 400 17px/1.2 var(--display);
		color: var(--text-secondary);
		margin-bottom: 4px;
	}
	svg {
		width: 100%;
		height: auto;
		display: block;
		overflow: visible;
	}
	.base {
		stroke: rgb(243 230 216 / 0.2);
		stroke-width: 1;
	}
	.bar {
		fill: var(--muted);
		transition: fill 1.2s ease;
	}
	.bar.on {
		fill: var(--accent);
	}
	.val {
		fill: var(--text-primary);
		font: 500 15px var(--display);
		text-anchor: middle;
		font-variant-numeric: tabular-nums;
	}
	.tick {
		fill: var(--text-secondary);
		font: italic 13px var(--display);
		text-anchor: middle;
	}
	.tick.on {
		fill: var(--text-primary);
	}
</style>
