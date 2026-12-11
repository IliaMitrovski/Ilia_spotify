<script module>
	// Das Effekt-Set (4.12.): alles bleibt im eigenen Kasten, waagerecht, nichts ragt raus
	// oder hinterlässt Lücken – das Raster bleibt heil.
	//   Kippen     – wie der Genre-Würfel: nach oben weg, von unten wieder rein
	//   Rollen     – wie eine Anzeigetafel: nach oben raus, von unten nach
	//   Schieben   – seitlich raus und von rechts wieder rein
	//   Wischen    – ein Farbbalken wischt einmal über den Kasten
	//   Aufleuchten– die Fläche leuchtet kurz in der Akzentfarbe auf
	//   Scanlinie  – ein heller Streifen läuft von oben nach unten (Röhrenbildschirm)
	//   Zittern    – Akzent für einzelne Kästen
	//   Tippen     – der Inhalt wird von links nach rechts getippt, ein Cursor-Balken läuft mit
	//   Invertieren– der Kasten kehrt kurz seine Farben um, wie ein ausgewähltes Icon am Desktop
	//   Auswahlrahmen – gestrichelte Linie läuft innen am Rand entlang (wie eine Auswahl in Photoshop)
	// Die wiederkehrenden Effekte laufen als Welle in Leserichtung über die Seite.
	// Zahlen zählen hoch, sobald ihr Kasten wieder ankommt.
	// [Schlüssel, Name im Editor, Standard-Tempo in Sekunden]
	export const ANIMS = [
		['', 'keine', 0],
		['flip', 'Kippen (wie Würfel)', 7],
		['roll', 'Rollen (Anzeigetafel)', 7],
		['push', 'Schieben (seitlich)', 7],
		['wipe', 'Wischen (Farbbalken)', 6],
		['glow', 'Aufleuchten', 5],
		['scan', 'Scanlinie', 3.5],
		['shake', 'Zittern', 0.35],
		['type', 'Tippen (Schreibmaschine)', 7],
		['invert', 'Invertieren (Auswahl)', 7],
		['ants', 'Auswahlrahmen', 0.8]
	];
	const WAVE = new Set(['flip', 'roll', 'push', 'wipe', 'glow', 'scan', 'type', 'invert']);
	export const animSpeed = (key) => ANIMS.find(([k]) => k === key)?.[2] ?? 1;
</script>

<script>
	// Das Raster der Seite: Kästen frei auf einem Spaltenraster (Standard 24 Spalten,
	// Zeilen à 34 px). Kästen dürfen sich überlappen (z = Ebene). Layout kommt aus
	// static/edits/layout.json und wird im Editor (/layout) bearbeitet.
	import { onMount } from 'svelte';
	import Cell from './Cell.svelte';
	import Detail, { detailOf } from './Detail.svelte';

	let {
		layout,
		site,
		reel,
		live = true,
		editing = false,
		motion = true,
		selected = [], // IDs der ausgewählten Kästen (Editor)
		warn = new Set(), // IDs mit Warnung (z. B. Videos, die sich berühren)
		onpick = null, // (event, item, 'move' | 'resize') – nur im Editor
		calm = false, // Seite zwei: dunkel, leise, Kästen kommen langsam nacheinander
		enter = false, // Rückkehr von Seite zwei: Kästen fliegen von den Rändern herein
		hold = false, // Nacht vorgeladen, aber noch unsichtbar: Kästen warten, bis sie eingeblendet wird
		board = $bindable(null)
	} = $props();

	const items = $derived(editing ? layout.items : layout.items.filter((it) => !it.hidden));
	const rows = $derived(Math.max(1, ...items.map((it) => it.y + it.h - 1)) + (editing ? 8 : 0));
	const gap = $derived(layout.gap ?? 0);

	// Playlist: Videos in Reihenfolge der Clips; der Ton wandert jeweils zum nächsten.
	const order = $derived(
		[...new Set(items.filter((it) => it.type === 'video').map((it) => it.clip ?? 0))].sort((a, b) => a - b).map((i) => reel[i]?.id)
	);
	const nextOf = (id) => (order.length > 1 ? order[(order.indexOf(id) + 1) % order.length] : null);

	let playing = $state(null);
	// Klick auf einen Kasten (Startseite) öffnet ein Pop-up mit mehr Daten
	let open = $state(null);
	const detailFor = (it) => (editing || calm ? null : detailOf(it, site));
	let arrived = $state(false); // Seite zwei: erst wenn das erste Video läuft, kommen die übrigen Kästen
	let leaving = $state(false);
	let incoming = $state(''); // '' | 'out' (draußen) | 'in' (fliegt herein)
	onMount(() => {
		const on = (e) => (playing = e.detail);
		const onReady = () => !hold && (arrived = true);
		// Abgang (Pfeil): jeder Kasten fliegt waagerecht oder senkrecht zur nächsten Bildschirmkante raus
		const aim = () => {
			const W = innerWidth, H = innerHeight;
			for (const el of board.querySelectorAll(':scope > .item')) {
				const r = el.getBoundingClientRect();
				const cx = (r.left + r.width / 2) / W - 0.5, cy = (r.top + r.height / 2) / H - 0.5;
				const horiz = Math.abs(cx) > Math.abs(cy);
				const tx = horiz ? (cx < 0 ? -(r.right + 40) : W - r.left + 40) : 0;
				const ty = horiz ? 0 : cy < 0 ? -(r.bottom + 40) : H - r.top + 40;
				el.style.setProperty('--tx', `${Math.round(tx)}px`);
				el.style.setProperty('--ty', `${Math.round(ty)}px`);
				el.style.setProperty('--d', `${(Math.random() * 0.35).toFixed(2)}s`);
			}
		};
		const onLeave = (e) => {
			if (editing || !board) return;
			// beide Seiten können gleichzeitig da sein (Nacht ist auf der Startseite vorgeladen):
			// der Pfeil der Startseite führt nach /zwei, der der Nacht zurück
			if (calm ? e.detail === '/zwei' : e.detail !== '/zwei') return;
			aim();
			leaving = true;
		};
		// Rückkehr: Kästen starten draußen an der nächsten Kante und fliegen herein (Spiegelbild des Abgangs)
		if (enter && !editing && board && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
			aim();
			incoming = 'out';
			requestAnimationFrame(() => requestAnimationFrame(() => (incoming = 'in')));
			setTimeout(() => (incoming = ''), 2000);
		}
		window.addEventListener('videobox-sound', on);
		window.addEventListener('reel-now', on);
		window.addEventListener('reel-ready', onReady);
		window.addEventListener('videobox-ready', onReady);
		window.addEventListener('page-leave', onLeave);
		const fallback = setTimeout(onReady, calm ? 250 : 9000); // Seite zwei: sofort (Vorschaubilder stehen schon da); sonst falls YouTube nicht lädt
		return () => {
			clearTimeout(fallback);
			window.removeEventListener('videobox-sound', on);
			window.removeEventListener('reel-now', on);
			window.removeEventListener('reel-ready', onReady);
			window.removeEventListener('videobox-ready', onReady);
			window.removeEventListener('page-leave', onLeave);
		};
	});
	// vorgeladene Nacht wird eingeblendet: erst das erste Video (langsam), danach die übrigen Kästen
	$effect(() => {
		if (!calm || hold || arrived) return;
		const t = setTimeout(() => (arrived = true), 2200);
		return () => clearTimeout(t);
	});
	// Seite zwei: das erste Video der Playlist ist sofort da, die übrigen Kästen tauchen nacheinander auf
	const isLead = (it) => it.type === 'reel' || (it.type === 'video' && reel[it.clip ?? 0]?.id === order[0]);
	const enterRank = $derived(
		new Map(items.filter((it) => !isLead(it)).sort((a, b) => a.y - b.y || a.x - b.x).map((it, i) => [it.id, i]))
	);

	// Welle: wiederkehrende Effekte starten nacheinander in Leserichtung (oben links → unten rechts)
	const waveRank = $derived(
		new Map(items.filter((it) => WAVE.has(it.anim)).sort((a, b) => a.y - b.y || a.x - b.x).map((it, i) => [it.id, i]))
	);
	const delayOf = (it) => {
		const s = it.speed || 7;
		return -(s - ((waveRank.get(it.id) * 0.55) % s));
	};

	const styleOf = (it) =>
		[
			`grid-column:${it.x} / span ${it.w}`,
			`grid-row:${it.y} / span ${it.h}`,
			`z-index:${it.z ?? 1}`,
			it.bg ? `--bg:${it.bg}` : '',
			it.fg ? `--fg:${it.fg}` : '',
			it.ac ? `--accent:${it.ac}` : '',
			it.anim ? `--speed:${it.speed || 1}s` : '',
			WAVE.has(it.anim) ? `--delay:${delayOf(it).toFixed(2)}s` : '',
			it.fs && it.fs !== 100 ? `--fs:${it.fs / 100}` : '',
			calm && enterRank.has(it.id) ? `--enter:${(0.15 + enterRank.get(it.id) * 0.15).toFixed(2)}s` : ''
		].filter(Boolean).join(';');
</script>

<div
	class="board"
	class:lines={layout.lines}
	class:gapped={gap > 0}
	class:dither={layout.dither}
	class:still={!motion}
	class:editing
	class:calm
	class:hold
	class:arrived={arrived || editing}
	class:leaving
	class:sounding={!!playing}
	class:incoming-out={incoming === 'out'}
	class:incoming-in={incoming === 'in'}
	bind:this={board}
	style="--cols:{layout.cols}; --row:{layout.row}px; --rows:{rows}; --gap:{gap}px; --radius:{layout.radius ?? 0}px;{layout.page ? ` --page:${layout.page}` : ''}"
>
	{#each items as it (it.id)}
		<div
			class="item {it.type}"
			class:sel={selected.includes(it.id)}
			class:warn={warn.has(it.id)}
			class:ghost={it.hidden}
			class:locked={it.locked}
			class:noborder={it.border === false}
			class:lead={calm && isLead(it)}
			class:on={it.type === 'video' && reel[it.clip ?? 0]?.id === playing}
			style={styleOf(it)}
			class:clickable={!!detailFor(it)}
			onpointerdown={editing ? (e) => onpick?.(e, it, 'move') : undefined}
			onclick={() => { const d = detailFor(it); if (d) open = d; }}
			onkeydown={(e) => { const d = detailFor(it); if (d && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open = d; } }}
			role={detailFor(it) ? 'button' : undefined}
			tabindex={detailFor(it) ? 0 : undefined}
		>
			<div class="inner {it.anim ? 'a-' + it.anim : ''}" class:scaled={it.fs && it.fs !== 100}>
				<Cell
					item={it}
					{items}
					{site}
					{reel}
					{live}
					{editing}
					{motion}
					{playing}
					{calm}
					next={it.type === 'video' ? nextOf(reel[it.clip ?? 0]?.id) : null}
				/>
			</div>
			{#if editing && !it.locked}
				<span class="handle" onpointerdown={(e) => { e.stopPropagation(); onpick?.(e, it, 'resize'); }}></span>
			{/if}
		</div>
	{/each}
</div>
{#if open}
	<Detail detail={open} {site} {reel} onclose={() => (open = null)} />
{/if}

<style>
	.board {
		--ink: #141414;
		--paper: #f3ede2;
		--accent: #ff2e88;
		--blue: #2f6bff;
		display: grid;
		grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
		grid-template-rows: repeat(var(--rows), var(--row));
		gap: var(--gap);
		background: var(--page, var(--paper));
		color: var(--ink);
		position: relative;
		font-family: var(--body);
	}
	.item { position: relative; min-width: 0; min-height: 0; background: var(--bg, var(--paper)); box-sizing: border-box;
		border-radius: var(--radius); overflow: hidden; }
	.item.sticker, .item.ticker, .item.dots, .item.sky { overflow: visible; }
	.item.sky { pointer-events: none; background: none; }
	.calm .item.fact { overflow: visible; } /* Glow der Sterne nicht abschneiden */
	.item:has(:global(.wishcell.open)) { z-index: 60 !important; } /* Pop-up über den Videos */
	.item.ticker, .item.dots, .item.sticker { background: var(--bg, none); }
	.inner { position: absolute; inset: 0; color: var(--fg, var(--ink)); }
	.inner.scaled { zoom: var(--fs); }

	/* Netzlinien: ohne Abstand zeichnet jede Kachel rechts + unten eine Haarlinie, das Brett oben + links.
	   Mit Abstand (Bento) bekommt jede Kachel einen eigenen Rahmen. */
	.lines:not(.gapped) { border-top: 1px solid var(--ink); border-left: 1px solid var(--ink); }
	.lines:not(.gapped) .item { border-right: 1px solid var(--ink); border-bottom: 1px solid var(--ink); }
	.lines.gapped .item { border: 1px solid var(--ink); }
	.lines .item.noborder { border-color: transparent; }

	/* ── Bewegungen (alle innerhalb des Kastens, .item schneidet ab) ── */
	.item:has(> .a-flip), .item:has(> .a-roll), .item:has(> .a-push) { background: var(--ink); } /* dahinter dunkel wie beim Würfel */
	.a-flip, .a-roll, .a-push, .a-glow, .a-type, .a-invert { background: var(--bg, var(--paper)); }
	.a-flip { animation: flip var(--speed) infinite var(--delay, 0s) both; }
	.a-roll { animation: roll var(--speed) infinite var(--delay, 0s) both; }
	.a-push { animation: push var(--speed) infinite var(--delay, 0s) both; }
	.a-glow { animation: glow var(--speed) infinite var(--delay, 0s) both; }
	.a-shake { animation: shake var(--speed) steps(2) infinite; }
	/* nichts darf aus dem Kasten ragen – auch bei Stickern nicht */
	.a-wipe, .a-scan { overflow: hidden; }
	.item:has(> .a-flip), .item:has(> .a-roll), .item:has(> .a-push) { overflow: hidden; }
	.a-wipe::after, .a-scan::after { content: ''; position: absolute; inset: 0; z-index: 4; pointer-events: none; }
	.a-wipe::after { background: var(--accent); animation: wipe var(--speed) infinite var(--delay, 0s) both; }
	.a-scan::after { background: linear-gradient(transparent, rgb(255 255 255 / 0.28) 50%, transparent); height: 22%;
		mix-blend-mode: screen; animation: scan var(--speed) linear infinite var(--delay, 0s); }

	/* Tippen: eine Abdeckung in Kastenfarbe gibt den Inhalt in 16 Schritten frei, der Cursor läuft an ihrer Kante */
	.a-type { overflow: hidden; }
	.a-type::after, .a-type::before { content: ''; position: absolute; top: 0; bottom: 0; z-index: 4; pointer-events: none; }
	.a-type::after { left: 0; width: 100%; background: var(--bg, var(--paper)); animation: type var(--speed) infinite var(--delay, 0s) both; }
	.a-type::before { z-index: 5; width: 3px; background: var(--accent); animation: typecursor var(--speed) infinite var(--delay, 0s) both; }
	/* Invertieren: kurz alle Farben umkehren */
	.a-invert { animation: invert var(--speed) infinite var(--delay, 0s) both; }
	/* Auswahlrahmen: laufende Striche innen am Rand */
	.a-ants::before { content: ''; position: absolute; inset: 2px; z-index: 4; pointer-events: none;
		--c: var(--fg, var(--ink));
		background:
			linear-gradient(90deg, var(--c) 50%, transparent 0) repeat-x 0 0 / 10px 1px,
			linear-gradient(90deg, var(--c) 50%, transparent 0) repeat-x 0 100% / 10px 1px,
			linear-gradient(0deg, var(--c) 50%, transparent 0) repeat-y 0 0 / 1px 10px,
			linear-gradient(0deg, var(--c) 50%, transparent 0) repeat-y 100% 0 / 1px 10px;
		animation: ants var(--speed) linear infinite; }

	@keyframes type {
		0%, 6% { transform: translateX(0); animation-timing-function: steps(16, end); }
		34%, 96% { transform: translateX(101%); animation-timing-function: steps(1, end); }
		100% { transform: translateX(0); }
	}
	@keyframes typecursor {
		0%, 6% { left: 0; opacity: 1; animation-timing-function: steps(16, end); }
		34% { left: calc(100% - 3px); opacity: 1; animation-timing-function: steps(1, end); }
		40% { left: calc(100% - 3px); opacity: 0; }
		100% { left: 0; opacity: 0; }
	}
	@keyframes invert {
		0%, 86%, 94%, 100% { filter: none; }
		87%, 93% { filter: invert(1); }
	}
	@keyframes ants { to { background-position: 10px 0, -10px 100%, 0 -10px, 100% 10px; } }
	@keyframes flip {
		0% { transform: perspective(900px) rotateX(-90deg); animation-timing-function: cubic-bezier(0.2, 0.9, 0.3, 1.15); }
		11%, 88% { transform: perspective(900px) rotateX(0deg); animation-timing-function: cubic-bezier(0.6, 0, 0.9, 0.5); }
		100% { transform: perspective(900px) rotateX(90deg); }
	}
	@keyframes roll {
		0% { transform: translateY(100%); animation-timing-function: cubic-bezier(0.2, 0.9, 0.3, 1.1); }
		9%, 90% { transform: translateY(0); animation-timing-function: cubic-bezier(0.7, 0, 0.9, 0.4); }
		100% { transform: translateY(-100%); }
	}
	@keyframes push {
		0% { transform: translateX(100%); animation-timing-function: cubic-bezier(0.2, 0.9, 0.3, 1.05); }
		9%, 90% { transform: translateX(0); animation-timing-function: cubic-bezier(0.7, 0, 0.9, 0.4); }
		100% { transform: translateX(-100%); }
	}
	@keyframes wipe {
		0%, 78% { transform: translateX(-101%); animation-timing-function: cubic-bezier(0.7, 0, 0.3, 1); }
		86% { transform: translateX(0); animation-timing-function: cubic-bezier(0.7, 0, 0.3, 1); }
		94%, 100% { transform: translateX(101%); }
	}
	@keyframes glow {
		0%, 84%, 100% { background: var(--bg, var(--paper)); }
		88% { background: var(--accent); color: #fff; }
	}
	@keyframes scan { from { transform: translateY(-100%); } to { transform: translateY(460%); } }
	@keyframes shake { 0% { transform: translateX(-3px); } 50% { transform: translateX(3px); } }
	.still :global(*), .still :global(*::after), .still :global(*::before) { animation-play-state: paused !important; }
	@media (prefers-reduced-motion: reduce) { .inner, .inner::after, .inner::before { animation: none !important; } .a-wipe::after, .a-type::after, .a-type::before { display: none; } }

	/* Kästen mit Pop-up: Zeiger + kleines „+“ in der Ecke beim Drüberfahren */
	.item.clickable { cursor: pointer; }
	.item.clickable::after { content: '+'; position: absolute; top: 4px; right: 6px; z-index: 6; font: 16px/1 ui-monospace, Menlo, monospace;
		color: var(--fg, var(--ink)); opacity: 0; transition: opacity 0.2s; pointer-events: none; }
	.item.clickable:hover::after, .item.clickable:focus-visible::after { opacity: 0.9; }
	.item.clickable:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }

	/* ── Abgang (Pfeil): alle Kästen fliegen gerade zur nächsten Kante raus ── */
	.leaving .item { transition: transform 0.95s cubic-bezier(0.55, 0, 0.85, 0.35) var(--d, 0s), opacity 0.95s ease-in var(--d, 0s);
		transform: translate(var(--tx, 0), var(--ty, 0)) !important; opacity: 0.2 !important; pointer-events: none; }

	/* ── Rückkehr: von draußen herein ── */
	.incoming-out .item { transform: translate(var(--tx, 0), var(--ty, 0)); opacity: 0.2; transition: none; }
	.incoming-in .item { transition: transform 1.1s cubic-bezier(0.15, 0.65, 0.3, 1) var(--d, 0s), opacity 1.1s ease var(--d, 0s); }

	/* ── Seite zwei: ruhig ── */
	.calm { --ink: #e9dfd2; --paper: #12101a; --accent: #c9a8e8; --blue: #8fa6d8; color: var(--ink); }
	.calm .item { background: var(--bg, transparent); }
	.calm.lines:not(.gapped) .item, .calm.lines.gapped .item { border-color: rgb(233 223 210 / 0.14); }
	.calm.lines:not(.gapped) { border-color: rgb(233 223 210 / 0.14); }
	.calm :global(.edl td) { border-color: rgb(233 223 210 / 0.12); }
	.calm :global(.edl td:nth-child(n + 3)) { display: none; }
	.calm :global(.edl tr) { opacity: 0.45; transition: opacity 2s, color 2s; }
	.calm :global(.edl tr.on) { background: none; color: var(--accent); opacity: 1; }
	/* Kästen tauchen langsam nacheinander auf, sobald das erste Video läuft */
	.calm:not(.editing) .item:not(.lead) { opacity: 0; transform: translateY(10px); }
	.calm.arrived:not(.leaving) .item:not(.lead) { opacity: 1; transform: none;
		transition: opacity 2.4s ease var(--enter, 0s), transform 2.4s cubic-bezier(0.2, 0.7, 0.2, 1) var(--enter, 0s); }
	.calm:not(.editing) .item.lead { animation: dawn 3s ease both; }
	/* das Video mit Ton ist hell, die anderen dämmern still vor sich hin */
	.calm .item.video > .inner { transition: filter 3s ease; }
	.calm.sounding .item.video:not(.on):not(:hover) > .inner { filter: brightness(0.5) saturate(0.6); }
	.calm.hold .item, .calm.hold .item.lead { opacity: 0; animation: none; transition: none; }
	@keyframes dawn { from { opacity: 0; } }
	@media (prefers-reduced-motion: reduce) {
		.leaving .item { transition: opacity 0.4s; transform: none; }
		.calm .item { transition: none !important; transform: none !important; }
	}

	/* ── Editor ── */
	.editing { background-image: linear-gradient(90deg, rgb(0 0 0 / 0.06) 1px, transparent 1px), linear-gradient(rgb(0 0 0 / 0.06) 1px, transparent 1px);
		background-size: calc((100% + var(--gap)) / var(--cols)) calc(var(--row) + var(--gap)); }
	.editing .item { cursor: move; touch-action: none; user-select: none; }
	.editing .item.locked { cursor: not-allowed; }
	.editing .item > .inner :global(*) { pointer-events: none; }
	.editing .item:hover { outline: 2px dashed var(--blue); outline-offset: -2px; }
	.editing .item.warn { outline: 3px solid #ff3b1f; outline-offset: -3px; }
	.editing .item.ghost { opacity: 0.3; }
	.editing .item.sel { outline: 3px solid var(--accent); outline-offset: -3px; z-index: 900 !important; }
	.handle { position: absolute; right: 0; bottom: 0; width: 16px; height: 16px; background: var(--accent); cursor: nwse-resize; z-index: 5; }
	.item:not(.sel) .handle { opacity: 0; }
	.item:hover .handle { opacity: 0.8; }
</style>
