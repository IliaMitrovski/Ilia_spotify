<script>
	// Anteil der Hörzeit eines Artists in einem Zeitfenster (Tag oder Nacht),
	// mit Linie für den mittleren Artist zum Vergleich.
	let { items, key = 'night', median = 0, mode = 'night' } = $props();

	const pct = (v) => `${Math.round(v * 100)} %`;
	const max = $derived(Math.max(...items.map((d) => d[key]), median));
	let hover = $state(null);
</script>

<figure class="bars {mode}">
	<ul>
		{#each items as d, i}
			<li
				onmouseenter={() => (hover = i)}
				onmouseleave={() => (hover = null)}
				class:dim={hover !== null && hover !== i}
			>
				<span class="name">{d.artist}</span>
				<span class="track">
					<span class="fill" style="width:{(d[key] / max) * 100}%"></span>
					<span class="med" style="left:{(median / max) * 100}%"></span>
				</span>
				<span class="val">{pct(d[key])}</span>
				{#if hover === i}
					<span class="tip"><em>{d.top_song}</em> · {Math.round(d.hours)} Stunden · seit {d.first.slice(0, 4)}</span>
				{/if}
			</li>
		{/each}
	</ul>
	<figcaption>
		<span class="med-key"></span> mittlerer Artist: {pct(median)}
	</figcaption>
</figure>

<style>
	.bars {
		margin: 0;
		width: min(560px, 86vw);
		/* geprüft mit validate_palette.js gegen #1d1820 */
		--accent: #7d84d8;
	}
	.bars.day {
		--accent: #b8892a;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li {
		display: grid;
		grid-template-columns: 9.5em 1fr 3.2em;
		align-items: center;
		gap: 14px;
		padding: 5px 0;
		position: relative;
		transition: opacity 0.4s;
	}
	li.dim {
		opacity: 0.45;
	}
	.name {
		font: italic 400 19px/1.2 var(--display);
		color: var(--cream);
		text-align: right;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.track {
		position: relative;
		height: 10px;
	}
	.fill {
		position: absolute;
		left: 0;
		top: 0;
		bottom: 0;
		background: var(--accent);
		border-radius: 0 4px 4px 0;
	}
	.med {
		position: absolute;
		top: -5px;
		bottom: -5px;
		width: 0;
		border-left: 1px dashed rgb(243 230 216 / 0.55);
	}
	.val {
		font: 300 18px var(--display);
		color: var(--cream-dim);
		font-variant-numeric: tabular-nums lining-nums;
	}
	.tip {
		position: absolute;
		left: calc(9.5em + 14px);
		top: 100%;
		z-index: 2;
		font: italic 15px var(--display);
		color: var(--cream);
		background: rgb(29 24 32 / 0.92);
		padding: 4px 10px;
		border-radius: 6px;
		white-space: nowrap;
		pointer-events: none;
	}
	figcaption {
		margin-top: 14px;
		font: italic 15px var(--display);
		color: var(--cream-dim);
		padding-left: calc(9.5em + 14px);
	}
	.med-key {
		display: inline-block;
		width: 0;
		height: 14px;
		border-left: 1px dashed rgb(243 230 216 / 0.55);
		vertical-align: -2px;
		margin-right: 6px;
	}
</style>
