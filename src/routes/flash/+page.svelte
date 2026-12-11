<script>
	// Test: Old-School-Tattoo-Flash-Sheet (eigene Motive, keine Kopien bestehender Flash-Vorlagen).
	// Dicke schwarze Konturen, flache Farben, Punkt-Schattierung, Banner.
	import Title from '#lib/Title.svelte';

	const flash = [
		{ id: 'herz', caption: 'Lana Del Rey – seit 2019 jedes Jahr dabei. 1.466 Stunden.' },
		{ id: 'schwalbe', caption: 'Der Tag – ab zehn Uhr fliegt es los.' },
		{ id: 'mond', caption: 'Nach Mitternacht – Mazzy Star, Lael Neale, Ethel Cain.' },
		{ id: 'kassette', caption: 'Das Mixtape 2026 – 1.478 Artists auf einer Kassette.' }
	];
	let active = $state(null);
</script>

<svelte:head><title>Flash-Test</title></svelte:head>

<main>
	<header>
		<Title text="Spotify" tag="h1" class="t" />
		<p class="sub">flash · 2019 – 2026 · walk-ins welcome</p>
	</header>

	<svg width="0" height="0" aria-hidden="true">
		<defs>
			<!-- Punkt-Schattierung (Stipple) wie beim Tätowieren -->
			<pattern id="dots" width="7" height="7" patternUnits="userSpaceOnUse">
				<circle cx="2" cy="2" r="1.6" fill="#111" />
				<circle cx="5.5" cy="5.5" r="1.1" fill="#111" />
			</pattern>
		</defs>
	</svg>

	<div class="sheet">
		{#each flash as f}
			<button class="item" class:on={active === f.id} onclick={() => (active = active === f.id ? null : f.id)}>
				{#if f.id === 'herz'}
					<svg viewBox="0 0 240 220" aria-label="Herz mit Banner">
						<path class="o" fill="#c8312b" d="M120 200 C55 150 18 112 34 72 C50 34 96 34 120 70 C144 34 190 34 206 72 C222 112 185 150 120 200 Z" />
						<path fill="url(#dots)" d="M120 200 C150 176 178 150 196 120 C184 140 160 160 120 182 Z" />
						<path fill="none" stroke="#fff6e0" stroke-width="7" stroke-linecap="round" d="M58 70 C66 56 82 52 94 58" />
						<!-- Banner -->
						<path class="o" fill="#2f7d4e" d="M10 118 L40 108 L40 150 L10 160 L22 138 Z" />
						<path class="o" fill="#2f7d4e" d="M230 118 L200 108 L200 150 L230 160 L218 138 Z" />
						<path class="o" fill="#f3e2c0" d="M30 104 C80 92 160 92 210 104 L210 146 C160 134 80 134 30 146 Z" />
						<text x="120" y="129" class="ban">LANA DEL REY</text>
					</svg>
				{:else if f.id === 'schwalbe'}
					<svg viewBox="0 0 240 210" aria-label="Schwalbe mit Sonne">
						<circle class="o" cx="178" cy="58" r="34" fill="#e8b630" />
						{#each Array(12) as _, i}
							<line class="o" x1={178 + Math.cos((i * Math.PI) / 6) * 42} y1={58 + Math.sin((i * Math.PI) / 6) * 42}
								x2={178 + Math.cos((i * Math.PI) / 6) * 54} y2={58 + Math.sin((i * Math.PI) / 6) * 54} />
						{/each}
						<path class="o" fill="#1f4f8f" d="M150 112 L228 160 L198 124 L236 112 L162 98 Z" />
						<path class="o" fill="#1f4f8f" d="M112 92 C132 44 178 22 214 26 C188 48 166 74 146 104 Z" />
						<path fill="url(#dots)" d="M146 104 C160 82 176 62 196 44 C178 66 164 86 150 106 Z" />
						<path class="o" fill="#1f4f8f" d="M38 106 C50 84 82 76 112 84 C142 92 162 104 164 112 C142 126 92 132 62 122 C48 118 38 112 38 106 Z" />
						<path class="o" fill="#f3e2c0" d="M62 122 C92 132 142 126 164 112 C140 116 100 116 70 110 Z" />
						<path class="o" fill="#c8312b" d="M40 108 C48 118 60 122 72 116 C66 106 54 100 40 108 Z" />
						<path class="o" fill="#1f4f8f" d="M98 100 C88 146 58 178 16 190 C46 162 66 132 76 104 Z" />
						<path fill="url(#dots)" d="M76 104 C70 130 54 156 30 178 C58 160 80 134 90 104 Z" />
						<path class="o" fill="#e8b630" d="M40 104 L18 98 L40 96 Z" />
						<circle cx="52" cy="98" r="4.5" fill="#111" /><circle cx="53.5" cy="96.5" r="1.4" fill="#fff" />
						<text x="120" y="205" class="small">10 – 20 UHR</text>
					</svg>
				{:else if f.id === 'mond'}
					<svg viewBox="0 0 240 220" aria-label="Mond mit Sternen">
						<path class="o" fill="#e8b630" d="M140 26 A82 82 0 0 0 140 190 A110 110 0 0 1 140 26 Z" />
						<path fill="url(#dots)" d="M140 190 A82 82 0 0 1 66 146 A95 95 0 0 0 128 178 Z" />
						<!-- geschlossenes Auge, Wimpern, Mund -->
						<path fill="none" stroke="#111" stroke-width="5" stroke-linecap="round" d="M68 92 Q78 100 88 92" />
						<path stroke="#111" stroke-width="4" stroke-linecap="round" d="M71 97 L67 104 M78 99 L77 107 M85 97 L89 104" />
						<path class="o" fill="#c8312b" d="M76 130 Q83 125 90 130 Q83 137 76 130 Z" />
						{#each [[190, 60, 14], [205, 130, 10], [170, 175, 8], [45, 40, 9]] as [x, y, r]}
							<path class="o" fill="#f3e2c0" d="M{x} {y - r * 1.6} L{x + r * 0.45} {y - r * 0.4} L{x + r * 1.6} {y} L{x + r * 0.45} {y + r * 0.4} L{x} {y + r * 1.6} L{x - r * 0.45} {y + r * 0.4} L{x - r * 1.6} {y} L{x - r * 0.45} {y - r * 0.4} Z" />
						{/each}
						<text x="120" y="214" class="small">NACH MITTERNACHT</text>
					</svg>
				{:else}
					<svg viewBox="0 0 240 200" aria-label="Kassette mit Rose">
						<rect class="o" x="22" y="40" width="196" height="124" rx="12" fill="#c8312b" />
						<rect class="o" x="40" y="54" width="160" height="56" rx="6" fill="#f3e2c0" />
						<text x="120" y="78" class="lab">MIXTAPE</text>
						<text x="120" y="100" class="lab2">2026</text>
						<rect class="o" x="62" y="120" width="116" height="30" rx="15" fill="#111" />
						{#each [86, 154] as cx}
							<circle cx={cx} cy="135" r="11" fill="#f3e2c0" stroke="#111" stroke-width="4" />
							{#each Array(6) as _, i}
								<line x1={cx} y1="135" x2={cx + Math.cos((i * Math.PI) / 3) * 8} y2={135 + Math.sin((i * Math.PI) / 3) * 8} stroke="#111" stroke-width="2.5" />
							{/each}
						{/each}
						<path fill="url(#dots)" d="M218 52 L218 152 Q218 164 206 164 L60 164 Q150 158 206 140 Z" />
						<!-- kleine Rose an der Ecke -->
						<circle class="o" cx="30" cy="40" r="20" fill="#c8312b" />
						<path fill="none" stroke="#111" stroke-width="4" stroke-linecap="round" d="M30 28 C21 30 19 42 28 44 C37 46 39 35 32 33 M17 40 C15 51 28 56 37 51" />
						<path class="o" fill="#2f7d4e" d="M48 52 C64 54 70 66 66 74 C56 70 48 62 48 52 Z" />
					</svg>
				{/if}
				<span class="cap">{f.caption}</span>
			</button>
		{/each}
	</div>
	<p class="note">Test-Blatt · eigene Motive im Old-School-Stil · klick auf ein Motiv</p>
</main>

<style>
	main {
		min-height: 100vh;
		background:
			radial-gradient(ellipse at 50% 40%, transparent 50%, rgb(120 90 50 / 0.25) 100%),
			#efe4cc;
		color: #111;
		padding: 5vh 5vw;
		box-sizing: border-box;
		text-align: center;
	}
	main :global(.t) { font-size: clamp(56px, 7vw, 110px); line-height: 1.1; color: #111; }
	.sub { font: italic 18px 'EB Garamond', serif; letter-spacing: 0.18em; margin: 6px 0 4vh; color: #5a3a2a; }
	.sheet {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 3vw;
		max-width: 1300px;
		margin: 0 auto;
	}
	.item {
		background: none;
		border: 0;
		cursor: pointer;
		padding: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		transition: transform 0.25s;
	}
	.item:hover, .item.on { transform: translateY(-6px) rotate(-2deg); }
	.item svg { width: 100%; overflow: visible; filter: drop-shadow(3px 4px 0 rgb(0 0 0 / 0.12)); }
	.item :global(.o) { stroke: #111; stroke-width: 6; stroke-linejoin: round; stroke-linecap: round; }
	.item :global(line.o) { stroke-width: 6; }
	.ban { font: 700 italic 19px 'EB Garamond', serif; text-anchor: middle; fill: #111; letter-spacing: 0.04em; }
	.small { font: 700 13px 'EB Garamond', serif; text-anchor: middle; fill: #111; letter-spacing: 0.25em; }
	.lab { font: 700 italic 24px 'EB Garamond', serif; text-anchor: middle; fill: #c8312b; }
	.lab2 { font: 700 15px 'EB Garamond', serif; text-anchor: middle; fill: #111; letter-spacing: 0.3em; }
	.cap {
		font: italic 17px/1.35 'EB Garamond', serif;
		color: #3a2a20;
		opacity: 0;
		transition: opacity 0.3s;
		max-width: 26ch;
	}
	.item:hover .cap, .item.on .cap { opacity: 1; }
	.note { margin-top: 5vh; font: italic 15px 'EB Garamond', serif; color: #7a5a40; }
</style>
