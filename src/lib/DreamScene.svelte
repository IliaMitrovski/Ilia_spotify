<script>
	// Traum-Szene: ein Bild (Adobe Firefly, eigene Prompts) mit leuchtenden Stellen.
	// Klick öffnet ein kleines Fenster im Stil früher Netzkunst (2000er-Desktop).
	// Positionen in % des Bildes; Texte = Fakten aus meinen Daten.
	const spots = [
		{ id: 'figur', x: 43, y: 28, title: 'die_nacht.txt', lines: ['Mazzy Star höre ich fast zur Hälfte nach Mitternacht.', 'Beim Durchschnitt aller Artists sind es 6 %.'] },
		{ id: 'blumen_links', x: 14, y: 46, title: 'neu.txt', lines: ['Michelle Gurevich.', 'Zum ersten Mal am 24. Januar 2026.', 'Danach: der ganze Februar.'] },
		{ id: 'blumen_rechts', x: 63, y: 47, title: 'regen.txt', lines: ['An Regentagen wird meine Musik leiser.', '63 % Traum statt 57 %.'] },
		{ id: 'spiegel', x: 43, y: 75, title: 'neujahr.txt', lines: ['1. Januar 2026.', 'Zbigniew Preisner – Lacrimosa.', 'Ein Requiem zum Jahresanfang.'] },
		{ id: 'stern', x: 51, y: 31, title: 'laut_spotify.txt', lines: ['Laut Spotify bin ich Vater,', 'mache Yoga und höre Country.', '?'] }
	];

	let open = $state([]); // offene Fenster (mehrere gleichzeitig, wie früher)
	let z = $state(10);

	function toggle(s) {
		if (open.find((o) => o.id === s.id)) {
			open = open.filter((o) => o.id !== s.id);
		} else {
			z += 1;
			open = [...open, { ...s, z, ox: (Math.random() - 0.5) * 6, oy: (Math.random() - 0.5) * 6 }];
		}
	}
	function close(id) {
		open = open.filter((o) => o.id !== id);
	}

	// Fenster ziehen
	let drag = null;
	function down(e, o) {
		drag = { id: o.id, x: e.clientX, y: e.clientY };
		o.z = ++z;
		open = [...open];
	}
	function move(e) {
		if (!drag) return;
		const o = open.find((w) => w.id === drag.id);
		const r = document.querySelector('.dream-img')?.getBoundingClientRect();
		if (!o || !r) return;
		o.ox += ((e.clientX - drag.x) / r.width) * 100;
		o.oy += ((e.clientY - drag.y) / r.height) * 100;
		drag.x = e.clientX;
		drag.y = e.clientY;
		open = [...open];
	}
</script>

<svelte:window onpointermove={move} onpointerup={() => (drag = null)} />

<div class="dream-wrap">
	<div class="dream-img">
		<img src="/traum/nacht.webp" alt="Eine leuchtende Gestalt zwischen Blumen am Wasser bei Nacht" />
		{#each spots as s}
			<button
				class="glow"
				class:on={open.find((o) => o.id === s.id)}
				style="left:{s.x}%;top:{s.y}%"
				onclick={() => toggle(s)}
				aria-label={s.title}
			></button>
		{/each}
		{#each open as o (o.id)}
			<div class="win" style="left:{o.x + 4 + o.ox}%;top:{o.y - 6 + o.oy}%;z-index:{o.z}" role="dialog" aria-label={o.title}>
				<div class="bar" onpointerdown={(e) => down(e, o)}>
					<span>{o.title}</span>
					<button onclick={() => close(o.id)} aria-label="Schließen">×</button>
				</div>
				<div class="body">
					{#each o.lines as l}<p>{l}</p>{/each}
				</div>
			</div>
		{/each}
	</div>
	<p class="hint">klick auf das, was leuchtet</p>
</div>

<style>
	.dream-wrap {
		position: absolute;
		inset: 7vh 0;
		display: flex;
		align-items: center;
		justify-content: center;
		background: #0c0b16;
	}
	.dream-img {
		position: relative;
		height: 100%;
		aspect-ratio: 2000 / 1568;
		max-width: 100%;
	}
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
		mask-image: radial-gradient(ellipse at center, #000 62%, transparent 100%);
	}
	.glow {
		position: absolute;
		width: 26px;
		height: 26px;
		transform: translate(-50%, -50%);
		border-radius: 50%;
		border: 0;
		cursor: pointer;
		background: radial-gradient(circle, rgb(255 250 230 / 0.95), rgb(255 240 200 / 0.4) 40%, transparent 70%);
		animation: breathe 3.2s ease-in-out infinite;
	}
	.glow:nth-of-type(2n) { animation-delay: -1.1s; }
	.glow:nth-of-type(3n) { animation-delay: -2.2s; }
	.glow.on { background: radial-gradient(circle, #fff, rgb(212 112 138 / 0.6) 45%, transparent 70%); }
	@keyframes breathe {
		50% { transform: translate(-50%, -50%) scale(1.8); opacity: 0.45; }
	}
	/* Netzkunst-Fenster: früher Desktop, aber in den Farben der Nacht */
	.win {
		position: absolute;
		width: min(290px, 70vw);
		background: #e9e4f2;
		border: 2px solid #f6f4fb;
		border-right-color: #57527a;
		border-bottom-color: #57527a;
		box-shadow: 4px 4px 0 rgb(0 0 0 / 0.45);
		font: 15px/1.45 ui-monospace, Menlo, monospace;
		color: #1d1a2e;
	}
	.bar {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 3px 4px 3px 8px;
		background: linear-gradient(90deg, #2a2560, #7d84d8);
		color: #fff;
		font-size: 13px;
		cursor: grab;
		user-select: none;
	}
	.bar button {
		width: 20px;
		height: 18px;
		padding: 0;
		background: #e9e4f2;
		border: 2px solid #fff;
		border-right-color: #57527a;
		border-bottom-color: #57527a;
		font: 700 13px/1 ui-monospace, monospace;
		cursor: pointer;
	}
	.body {
		padding: 10px 12px;
	}
	.body p {
		margin: 0 0 4px;
	}
	.hint {
		position: absolute;
		bottom: 2vh;
		margin: 0;
		font: italic 300 16px var(--display);
		letter-spacing: 0.25em;
		color: var(--cream-dim);
	}
	@media (prefers-reduced-motion: reduce) {
		.glow { animation: none; }
	}
</style>
