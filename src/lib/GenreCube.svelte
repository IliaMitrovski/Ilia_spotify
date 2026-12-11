<script>
	// Top-Genres als drehender Würfel (wie eine Werbetafel): vorne steht Genre n,
	// der Würfel kippt nach oben weg und von unten kommt Genre n+1.
	// Daten: site.genres (Stunden je Genre, siehe data/genre_map.json).
	let { genres, hold = 2.4, turn = 0.8, label = 'Top-Genre', run = true } = $props();

	let i = $state(0);
	let turning = $state(false);
	const n = $derived(genres.length);
	const next = $derived((i + 1) % n);
	const pct = (x) => Math.round(x * 100);
	const two = (k) => String(k).padStart(2, '0');
	// zu lange Namen zweizeilig setzen, damit sie im Raster bleiben
	const LINES = { Electropop: ['Electro-', 'Pop'] };
	const lines = (name) => LINES[name] ?? [name];

	$effect(() => {
		if (n < 2 || !run) return;
		let t2;
		const t = setInterval(() => {
			turning = true;
			t2 = setTimeout(() => {
				i = (i + 1) % n;
				turning = false;
			}, turn * 1000);
		}, (hold + turn) * 1000);
		return () => {
			clearInterval(t);
			clearTimeout(t2);
		};
	});
</script>

{#snippet face(k)}
	{@const g = genres[k]}
	{@const ls = lines(g.genre)}
	<span class="k">{label}</span>
	<span class="rank">{two(k + 1)}<small>/{two(n)}</small></span>
	<b class="name" class:two={ls.length > 1}>{#each ls as l, j}{#if j}<br />{/if}{l}{/each}</b>
	<span class="p">{pct(g.share)} %</span>
	<small class="who">{g.artists.join(' · ')}</small>
{/snippet}

<div class="stage" style="--turn:{turn}s">
	<div class="cube" class:turning>
		<div class="face front c{i % 4}">{@render face(i)}</div>
		<div class="face bottom c{next % 4}">{@render face(next)}</div>
	</div>
</div>

<style>
	.stage { position: absolute; inset: 0; overflow: hidden; perspective: 1100px; container-type: size; background: var(--ink); }
	.cube { position: absolute; inset: 0; transform-style: preserve-3d; transform: translateZ(-50cqh) rotateX(0deg); }
	.cube.turning { transition: transform var(--turn) cubic-bezier(0.65, -0.15, 0.3, 1.2); transform: translateZ(-50cqh) rotateX(90deg); }
	.face { position: absolute; inset: 0; backface-visibility: hidden; box-sizing: border-box; padding: 6cqmin 7cqmin;
		display: grid; grid-template-rows: auto 1fr auto auto; grid-template-columns: 1fr auto; align-items: end; overflow: hidden; }
	.front { transform: translateZ(50cqh); }
	.bottom { transform: rotateX(-90deg) translateZ(50cqh); }

	.c0 { background: var(--accent); color: #fff; }
	.c1 { background: var(--blue); color: #fff; }
	.c2 { background: var(--ink); color: var(--accent); }
	.c3 { background: var(--paper); color: var(--ink); }
	.c3 .name { color: var(--accent); }

	.k { grid-column: 1; align-self: start; font: 11px/1 ui-monospace, Menlo, monospace; text-transform: uppercase; letter-spacing: 0.1em; }
	.rank { grid-column: 2; grid-row: 1 / 3; align-self: start; font-weight: 800; font-size: 22cqmin; line-height: 0.8; letter-spacing: -0.04em; }
	.rank small { font-size: 0.3em; font-weight: 500; letter-spacing: 0; opacity: 0.7; }
	.name { grid-column: 1 / -1; grid-row: 3; font-weight: 800; text-transform: uppercase; line-height: 0.85; letter-spacing: -0.03em;
		font-size: min(15cqw, 24cqh); white-space: nowrap; }
	.name.two { font-size: min(15cqw, 17cqh); line-height: 0.88; }
	.p { grid-column: 1 / -1; grid-row: 2; align-self: end; font-weight: 800; font-size: 13cqmin; line-height: 1; }
	.who { grid-column: 1 / -1; grid-row: 4; margin-top: 2cqmin; font: 12px/1.2 ui-monospace, Menlo, monospace; opacity: 0.85; }

	@media (prefers-reduced-motion: reduce) { .cube.turning { transition: none; } }
</style>
