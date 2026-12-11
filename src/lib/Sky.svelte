<script>
	// Nachtseite: Linien zwischen den Fakten-Sterne – zwei Sternbilder mit eigener Bedeutung:
	// „wann ich nachts höre“ (Uhrzeit, Wochentag, Serien, Jahre) und „was ich nachts höre“ (Genres, Ethel Cain).
	// Liegt als Kasten über dem ganzen Raster (unter den Videos); Linien laufen von Kasten-Mitte zu Kasten-Mitte.
	let { item, items = [] } = $props();

	const byId = $derived(Object.fromEntries(items.map((it) => [it.id, it])));
	const mid = (it) => [
		((it.x - item.x + it.w / 2) / item.w) * 100,
		((it.y - item.y + it.h / 2) / item.h) * 100
	];
	const segs = $derived(
		(item.lines ?? [])
			.filter(([a, b]) => byId[a] && byId[b])
			.map(([a, b, g]) => ({ p: [...mid(byId[a]), ...mid(byId[b])], g: g ?? 'wann' }))
	);
	const legend = $derived(Object.entries(item.legend ?? {}));
</script>

<svg class="lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
	{#each segs as { p: [x1, y1, x2, y2], g }, i}
		<line class={g} {x1} {y1} {x2} {y2} pathLength="1" style="animation-delay:{0.8 + i * 0.3}s" />
	{/each}
</svg>
{#if legend.length}
	<ul class="legend">
		{#each legend as [g, label]}
			<li><svg viewBox="0 0 30 2" aria-hidden="true"><line class={g} x1="0" y1="1" x2="30" y2="1" /></svg>{label}</li>
		{/each}
	</ul>
{/if}

<style>
	.lines { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
	line { stroke-width: 1; vector-effect: non-scaling-stroke; }
	/* wann: lavendel, durchgezogen · was: helles Rosé, gepunktet */
	.wann { stroke: #c9a8e8; }
	.was { stroke: #f2c4d6; stroke-dasharray: 0.012 0.012; }
	.lines line { opacity: 0.35; }
	.lines line.wann { stroke-dasharray: 1; stroke-dashoffset: 1; animation: draw 2.6s ease forwards; }
	.lines line.was { animation: fade 2.6s ease both; }
	@keyframes draw { to { stroke-dashoffset: 0; } }
	@keyframes fade { from { opacity: 0; } }
	.legend { position: absolute; left: 130px; bottom: 18px; /* rechts neben dem Zurück-Pfeil */ margin: 0; padding: 0; list-style: none; display: flex; gap: 22px;
		font: italic 13px/1 var(--display, serif); color: #f3ede2; opacity: 0.7; }
	.legend li { display: flex; align-items: center; gap: 8px; }
	.legend svg { width: 30px; height: 2px; overflow: visible; }
	.legend .was { stroke-dasharray: 3 3; }
	@media (prefers-reduced-motion: reduce) { .lines line { animation: none; stroke-dashoffset: 0; } }
</style>
