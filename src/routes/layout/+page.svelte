<script>
	import { resolve } from '$app/paths';
	// Layout-Editor für die Startseite (Seite 1) und /zwei (Seite 2) – oben umschaltbar.
	// Kästen ziehen = verschieben, rosa Ecke = Größe ändern, ⇧-Klick = mehrere auswählen.
	// Pro Kasten: Farben, Bewegung, Schriftgröße, Rahmen, sperren, ausblenden.
	// Speichert automatisch nach static/edits/layout.json bzw. layout2.json (Schnitte nach cuts.json, Versionen nach versions.json).
	import { onMount } from 'svelte';
	import Board, { ANIMS, animSpeed } from '#lib/Board.svelte';
	import { chapters } from '#lib/scenes.js';
	import { applyCuts } from '#lib/edits.js';

	let { data } = $props();
	const site = data.site;
	const tagReel = chapters.find((c) => c.key === 'tag').reel;
	const leiseReel = chapters.find((c) => c.key === 'leise').reel;
	const EMPTY2 = { cols: 24, row: 34, lines: false, gap: 0, page: '#12101a', items: [] };
	const initials = { 1: JSON.stringify(data.layout), 2: JSON.stringify(data.layout2 ?? EMPTY2) };
	const stash = { 1: null, 2: null }; // ungespeicherter Stand der gerade nicht gezeigten Seite
	let seite = $state(1);
	let initial = $derived(initials[seite]);

	let layout = $state(structuredClone(data.layout));
	let cuts = $state(structuredClone(data.cuts));
	let versions = $state(data.versions ?? []);
	const reel = $derived(applyCuts(seite === 2 ? leiseReel : tagReel, cuts));
	function switchPage(n) {
		if (n === seite) return;
		clearTimeout(saveTimer);
		persist(seite === 2 ? 'layout2' : 'layout', $state.snapshot(layout));
		stash[seite] = $state.snapshot(layout);
		layout = structuredClone(stash[n] ?? JSON.parse(initials[n]));
		seite = n;
		selIds = [];
		history = [];
		future = [];
	}
	let selIds = $state([]);
	let live = $state(false);
	let motion = $state(true);
	let status = $state('');
	let board = $state(null);
	let clipboard = null;
	let history = [];
	let future = [];

	const byId = (id) => layout.items.find((it) => it.id === id);
	const sels = $derived(selIds.map(byId).filter(Boolean));
	const sel = $derived(sels.length === 1 ? sels[0] : null);
	const selCut = $derived(sel?.type === 'video' ? cuts[reel[sel.clip ?? 0]?.id] : null);

	const TYPES = [
		['video', 'Video'], ['fact', 'Zahl + Satz'], ['sticker', 'Sticker'], ['text', 'Text'],
		['genres', 'Genre-Würfel'], ['mini', 'Mini-Zahl'], ['ticker', 'Laufband'], ['list', 'Top-10-Liste'], ['clock', 'Uhrzeiten-Tabelle'],
		['chart', 'Säulendiagramm'], ['edl', 'Tracklist'], ['dots', 'Punkte (Deko)'], ['fluid', 'Flüssigkeit 3D (Wochen)'],
		['reel', 'Großes Video (überblendet)'], ['arrow', 'Pfeil zur anderen Seite']
	];
	const typeName = (t) => TYPES.find(([k]) => k === t)?.[1] ?? t;
	const DEFAULTS = {
		video: { w: 8, h: 6, clip: 0 },
		fact: { w: 6, h: 4, tag: '', num: '00 %', txt: 'Satz zur Zahl' },
		sticker: { w: 6, h: 3, text: '„…“', color: 'pink' },
		text: { w: 6, h: 3, text: 'Text' },
		mini: { w: 4, h: 2, num: '0', label: 'Label' },
		ticker: { w: 24, h: 1, text: '', reverse: false },
		list: { w: 7, h: 12 }, genres: { w: 6, h: 10, hold: 2.4 }, clock: { w: 5, h: 5 }, chart: { w: 7, h: 4 }, edl: { w: 7, h: 5 }, dots: { w: 4, h: 4 }, fluid: { w: 12, h: 2, series: 'all', flow: 0.8, dir: 1, ground: 'white', tint: 'yellow', beat: false },
		reel: { w: 14, h: 16 }, arrow: { w: 2, h: 2, text: '→', href: '/zwei' }
	};
	const SWATCHES = ['#ff2e88', '#2f6bff', '#141414', '#f3ede2', '#ffffff', '#c6ff3d', '#ffe600', '#00e5ff', '#9b5cff', '#ff6a00'];
	const AUTO_TAG = ['list', 'chart', 'clock', 'edl', 'genres'];

	// ── Videos, die sich berühren (auch nur an einer Ecke) ──
	const touching = $derived.by(() => {
		const v = layout.items.filter((it) => it.type === 'video' && !it.hidden);
		const pairs = [];
		for (let i = 0; i < v.length; i++)
			for (let j = i + 1; j < v.length; j++) {
				const a = v[i], b = v[j];
				if (a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h) pairs.push([a.id, b.id]);
			}
		return pairs;
	});
	const warn = $derived(new Set(touching.flat()));

	// ── Speichern (automatisch, kurz nach jeder Änderung) ──
	let saveTimer;
	function persist(name, obj) {
		status = 'speichert …';
		return fetch(`/__save/${name}`, { method: 'POST', body: JSON.stringify(obj) }).then((r) => {
			status = r.ok ? 'gespeichert ✓' : 'Fehler beim Speichern';
		}).catch(() => (status = 'Fehler beim Speichern – läuft npm run dev?'));
	}
	function changed(alsoCuts = false) {
		clearTimeout(saveTimer);
		saveTimer = setTimeout(() => {
			persist(seite === 2 ? 'layout2' : 'layout', $state.snapshot(layout));
			if (alsoCuts) persist('cuts', $state.snapshot(cuts));
		}, 400);
	}
	function snapshot() {
		history.push(JSON.stringify(layout));
		if (history.length > 150) history.shift();
		future = [];
	}
	function undo() {
		if (!history.length) return;
		future.push(JSON.stringify(layout));
		layout = JSON.parse(history.pop());
		changed();
	}
	function redo() {
		if (!future.length) return;
		history.push(JSON.stringify(layout));
		layout = JSON.parse(future.pop());
		changed();
	}

	// ── Auswahl ──
	function pick(id, add) {
		if (add) selIds = selIds.includes(id) ? selIds.filter((x) => x !== id) : [...selIds, id];
		else selIds = [id];
	}

	// ── Ziehen / Größe ändern (mehrere Kästen gleichzeitig) ──
	let drag = null;
	function onpick(e, it, mode) {
		if (e.button !== 0) return;
		e.preventDefault();
		if (e.shiftKey) return pick(it.id, true);
		if (!selIds.includes(it.id) || mode === 'resize') selIds = [it.id];
		const r = board.getBoundingClientRect();
		const g = layout.gap ?? 0;
		const movers = (mode === 'move' ? sels : [it]).filter((x) => !x.locked);
		if (!movers.length) return;
		drag = {
			mode, sx: e.clientX, sy: e.clientY, moved: false,
			stepX: (r.width + g) / layout.cols, stepY: layout.row + g,
			start: movers.map((x) => ({ it: x, x: x.x, y: x.y, w: x.w, h: x.h }))
		};
	}
	function onmove(e) {
		if (!drag) return;
		const dx = Math.round((e.clientX - drag.sx) / drag.stepX);
		const dy = Math.round((e.clientY - drag.sy) / drag.stepY);
		if (!drag.moved && (dx || dy)) {
			snapshot();
			drag.moved = true;
		}
		for (const s of drag.start) {
			const it = s.it;
			if (drag.mode === 'move') {
				it.x = Math.min(Math.max(1, s.x + dx), layout.cols - it.w + 1);
				it.y = Math.max(1, s.y + dy);
			} else {
				it.w = Math.min(Math.max(1, s.w + dx), layout.cols - it.x + 1);
				it.h = Math.max(1, s.h + dy);
			}
		}
	}
	function onup() {
		if (drag?.moved) changed();
		drag = null;
	}

	// ── Kästen hinzufügen / ändern ──
	const nextId = () => 'k' + (Math.max(0, ...layout.items.map((it) => +it.id.slice(1) || 0)) + 1);
	const topZ = () => Math.max(1, ...layout.items.map((it) => it.z ?? 1));
	const bottom = () => Math.max(1, ...layout.items.map((it) => it.y + it.h));
	function add(type) {
		snapshot();
		const it = { id: nextId(), type, x: 1, y: bottom(), z: topZ() + 1, ...structuredClone(DEFAULTS[type]) };
		layout.items.push(it);
		selIds = [it.id];
		changed();
		setTimeout(() => document.querySelector('.item.sel')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50);
	}
	function remove() {
		if (!sels.length) return;
		snapshot();
		layout.items = layout.items.filter((it) => !selIds.includes(it.id));
		selIds = [];
		changed();
	}
	function clone(list, offset) {
		const made = [];
		let z = topZ();
		for (const src of list) {
			const it = { ...structuredClone($state.snapshot(src)), id: nextId(), z: ++z, locked: false };
			it.x = Math.min(it.x + offset, layout.cols - it.w + 1);
			it.y = it.y + offset;
			layout.items.push(it);
			made.push(it.id);
		}
		selIds = made;
	}
	function duplicate() {
		if (!sels.length) return;
		snapshot();
		clone(sels, 1);
		changed();
	}
	function copy() {
		if (sels.length) clipboard = JSON.stringify($state.snapshot(sels));
	}
	function paste() {
		if (!clipboard) return;
		snapshot();
		clone(JSON.parse(clipboard), 1);
		changed();
	}
	function layer(dir) {
		if (!sels.length) return;
		snapshot();
		const zs = layout.items.map((it) => it.z ?? 1);
		let z = dir > 0 ? Math.max(...zs) : Math.min(...zs) - sels.length;
		for (const it of sels) it.z = ++z;
		changed();
	}
	function setAll(key, value) {
		snapshot();
		for (const it of sels) {
			if (value === '' || value == null) delete it[key];
			else it[key] = value;
			if (key === 'anim' && value && !it.speed) it.speed = animSpeed(value);
		}
		changed();
	}
	function align(how) {
		if (sels.length < 2) return;
		snapshot();
		const minX = Math.min(...sels.map((i) => i.x)), minY = Math.min(...sels.map((i) => i.y));
		const maxR = Math.max(...sels.map((i) => i.x + i.w)), maxB = Math.max(...sels.map((i) => i.y + i.h));
		for (const it of sels) {
			if (how === 'left') it.x = minX;
			if (how === 'top') it.y = minY;
			if (how === 'right') it.x = maxR - it.w;
			if (how === 'bottom') it.y = maxB - it.h;
			if (how === 'w') it.w = sels[0].w;
			if (how === 'h') it.h = sels[0].h;
		}
		changed();
	}
	function toggle(it, key) {
		snapshot();
		it[key] = !it[key];
		changed();
	}
	function edit() {
		changed();
	}
	function setGlobal(key, value) {
		snapshot();
		if (value === '' || value == null) delete layout[key];
		else layout[key] = value;
		changed();
	}
	// Raster feiner (×2) oder gröber (÷2) – das Layout bleibt gleich, nur die Schritte ändern sich
	function rescale(f) {
		const ok = f > 1 || (layout.cols % 2 === 0 && layout.items.every((it) => (it.x - 1) % 2 === 0 && (it.y - 1) % 2 === 0 && it.w % 2 === 0 && it.h % 2 === 0));
		if (!ok) return alert('Gröber geht nur, wenn alle Kästen auf geraden Rasterpunkten liegen.');
		snapshot();
		layout.cols = Math.round(layout.cols * f);
		layout.row = Math.round(layout.row / f);
		for (const it of layout.items) {
			it.x = Math.round((it.x - 1) * f) + 1;
			it.y = Math.round((it.y - 1) * f) + 1;
			it.w = Math.max(1, Math.round(it.w * f));
			it.h = Math.max(1, Math.round(it.h * f));
		}
		changed();
	}
	function reset() {
		if (!confirm('Alle Änderungen seit dem Öffnen des Editors verwerfen?')) return;
		snapshot();
		layout = JSON.parse(initial);
		selIds = [];
		changed();
	}

	// ── Versionen (Schnappschüsse in static/edits/versions.json) ──
	function saveVersion() {
		const name = prompt('Name für diese Version:', new Date().toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }));
		if (!name) return;
		versions = [{ name, date: new Date().toISOString(), layout: $state.snapshot(layout) }, ...versions];
		persist('versions', $state.snapshot(versions));
	}
	function loadVersion(v) {
		if (!confirm(`Version „${v.name}“ laden? (Rückgängig mit ⌘Z möglich)`)) return;
		snapshot();
		layout = structuredClone($state.snapshot(v.layout));
		selIds = [];
		changed();
	}
	function deleteVersion(v) {
		if (!confirm(`Version „${v.name}“ löschen?`)) return;
		versions = versions.filter((x) => x !== v);
		persist('versions', $state.snapshot(versions));
	}

	function onkey(e) {
		if (e.target.closest?.('input, textarea, select')) return;
		const mod = e.metaKey || e.ctrlKey;
		const k = e.key.toLowerCase();
		if (mod && k === 'z') { e.preventDefault(); return e.shiftKey ? redo() : undo(); }
		if (mod && k === 'd') { e.preventDefault(); return duplicate(); }
		if (mod && k === 'c') return copy();
		if (mod && k === 'v') { e.preventDefault(); return paste(); }
		if (mod && k === 'a') { e.preventDefault(); selIds = layout.items.map((it) => it.id); return; }
		if (e.key === 'Escape') return (selIds = []);
		if (!sels.length) return;
		const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
		if (arrows[e.key]) {
			e.preventDefault();
			snapshot();
			const [dx, dy] = arrows[e.key];
			for (const it of sels.filter((x) => !x.locked)) {
				if (e.shiftKey) {
					it.w = Math.min(Math.max(1, it.w + dx), layout.cols - it.x + 1);
					it.h = Math.max(1, it.h + dy);
				} else {
					it.x = Math.min(Math.max(1, it.x + dx), layout.cols - it.w + 1);
					it.y = Math.max(1, it.y + dy);
				}
			}
			changed();
		} else if (e.key === 'Backspace' || e.key === 'Delete') {
			e.preventDefault();
			remove();
		} else if (e.key === ']') layer(1);
		else if (e.key === '[') layer(-1);
		else if (k === 'h') sels.forEach((it) => toggle(it, 'hidden'));
		else if (k === 'l') sels.forEach((it) => toggle(it, 'locked'));
	}

	onMount(() => {
		// Einen Rückgängig-Punkt setzen, bevor in einem Eingabefeld getippt wird
		const onFocus = (e) => {
			if (e.target.closest('.props')) snapshot();
		};
		document.addEventListener('focusin', onFocus);
		return () => document.removeEventListener('focusin', onFocus);
	});

	const layers = $derived([...layout.items].sort((a, b) => (b.z ?? 1) - (a.z ?? 1)));
	const short = (it) =>
		it.type === 'video' ? reel[it.clip ?? 0]?.label : it.num ? `${it.num} ${it.txt ?? it.label ?? ''}` : it.text || typeName(it.type);
</script>

{#snippet colors(key, label)}
	{@const cur = sels.length === 1 ? sels[0][key] : ''}
	<div class="colors">
		<span>{label}</span>
		{#each SWATCHES as c}<button class="sw" class:on={cur === c} style="background:{c}" title={c} onclick={() => setAll(key, c)}></button>{/each}
		<input type="color" value={cur || '#ffffff'} oninput={(e) => setAll(key, e.currentTarget.value)} />
		<button class="sw none" title="Standard" onclick={() => setAll(key, '')}>×</button>
	</div>
{/snippet}

<svelte:window onpointermove={onmove} onpointerup={onup} onkeydown={onkey} />
<svelte:head><title>Layout-Editor</title></svelte:head>

<div class="app">
	<div class="canvas" role="presentation" onpointerdown={(e) => { if (e.target === e.currentTarget) selIds = []; }}>
		<Board {layout} {site} {reel} {live} {motion} {warn} calm={seite === 2} editing selected={selIds} {onpick} bind:board />
	</div>

	<aside>
		<header>
			<b>Layout-Editor</b>
			<span class="status">{status}</span>
		</header>

		<section>
			<div class="row">
				<button onclick={undo} title="⌘Z">↶ Rückgängig</button>
				<button onclick={redo} title="⇧⌘Z">↷</button>
				<a class="btn" href={resolve(seite === 2 ? '/zwei' : '/')} target="_blank">Vorschau ↗</a>
			</div>
			<div class="row">
				<button class:on={seite === 1} onclick={() => switchPage(1)}>Seite 1 · laut</button>
				<button class:on={seite === 2} onclick={() => switchPage(2)}>Seite 2 · leise</button>
			</div>
			{#if touching.length}
				<div class="alert">
					<b>⚠ {touching.length} × berühren sich Videos</b>
					{#each touching as [a, b]}<button onclick={() => (selIds = [a, b])}>{a} ↔ {b}</button>{/each}
				</div>
			{:else}
				<p class="ok">✓ Keine Videos berühren sich.</p>
			{/if}
		</section>

		<details open>
			<summary>Seite</summary>
			<section>
				<label><input type="checkbox" bind:checked={live} /> Videos im Editor abspielen</label>
				<label><input type="checkbox" bind:checked={motion} /> Bewegung im Editor zeigen</label>
				<label><input type="checkbox" bind:checked={layout.lines} onchange={edit} /> Netzlinien</label>
				<label><input type="checkbox" bind:checked={layout.dither} onchange={edit} /> Pixel-Raster auf Videos</label>
				<div class="grid4">
					<label>Zeilenhöhe px <input type="number" min="6" max="120" bind:value={layout.row} oninput={edit} /></label>
					<label>Spalten <input type="number" min="6" max="96" bind:value={layout.cols} oninput={edit} /></label>
					<label>Abstand px (Bento) <input type="number" min="0" max="40" value={layout.gap ?? 0} oninput={(e) => setGlobal('gap', +e.currentTarget.value || 0)} /></label>
					<label>Ecken rund px <input type="number" min="0" max="60" value={layout.radius ?? 0} oninput={(e) => setGlobal('radius', +e.currentTarget.value || 0)} /></label>
				</div>
				<div class="colors">
					<span>Hintergrund</span>
					{#each SWATCHES as c}<button class="sw" class:on={layout.page === c} style="background:{c}" onclick={() => setGlobal('page', c)}></button>{/each}
					<input type="color" value={layout.page || '#f3ede2'} oninput={(e) => setGlobal('page', e.currentTarget.value)} />
					<button class="sw none" title="Standard" onclick={() => setGlobal('page', '')}>×</button>
				</div>
				<div class="row">
					<button onclick={() => rescale(2)} title="Doppelt so viele Spalten/Zeilen, Layout bleibt gleich">Raster feiner ×2</button>
					<button onclick={() => rescale(0.5)}>gröber ÷2</button>
				</div>
			</section>
		</details>

		<details open>
			<summary>Hinzufügen</summary>
			<div class="adds">
				{#each TYPES as [t, name]}<button onclick={() => add(t)}>+ {name}</button>{/each}
			</div>
		</details>

		{#if sels.length}
			<section class="props">
				{#if sel}
					<h3>{typeName(sel.type)} <small>{sel.id}</small></h3>
					<div class="grid4">
						<label>x <input type="number" min="1" bind:value={sel.x} oninput={edit} /></label>
						<label>y <input type="number" min="1" bind:value={sel.y} oninput={edit} /></label>
						<label>Breite <input type="number" min="1" bind:value={sel.w} oninput={edit} /></label>
						<label>Höhe <input type="number" min="1" bind:value={sel.h} oninput={edit} /></label>
					</div>

					{#if sel.type === 'video'}
						<label>Clip
							<select bind:value={sel.clip} onchange={edit}>
								{#each reel as c, i}<option value={i}>{String(i + 1).padStart(2, '0')} {c.label}</option>{/each}
							</select>
						</label>
						{#if selCut}
							<div class="grid4">
								<label>Einstieg s <input type="number" step="0.05" bind:value={selCut.start} oninput={() => changed(true)} /></label>
								<label>Ende s <input type="number" step="0.05" bind:value={selCut.end} oninput={() => changed(true)} /></label>
								<label>BPM <input type="number" step="0.1" bind:value={selCut.bpm} oninput={() => changed(true)} /></label>
								<label>Übergang s <input type="number" step="0.05" min="0" bind:value={selCut.xf} oninput={() => changed(true)} /></label>
							</div>
							<p class="hint">Der Ton springt von Clip 01 → 02 → … weiter. Nach Gehör feinjustieren:
								<a href="{resolve('/schnitt')}?clip={sel.clip ?? 0}" target="_blank">Schnitt-Werkzeug ↗</a></p>
						{/if}
					{:else if sel.type === 'fact'}
						<label>Kleine Zeile oben <input bind:value={sel.tag} oninput={edit} /></label>
						<label>Zahl (zählt hoch) <input bind:value={sel.num} oninput={edit} /></label>
						<label>Satz <textarea rows="2" bind:value={sel.txt} oninput={edit}></textarea></label>
						<label><input type="checkbox" bind:checked={sel.big} onchange={edit} /> große Zahl</label>
					{:else if sel.type === 'sticker'}
						<label>Text <textarea rows="2" bind:value={sel.text} oninput={edit}></textarea></label>
						<label>Fläche
							<select bind:value={sel.color} onchange={edit}>
								<option value="pink">Pink</option><option value="blue">Blau</option><option value="none">keine</option>
							</select>
						</label>
					{:else if sel.type === 'fluid'}
						<label>Daten
							<select bind:value={sel.series} onchange={edit}>
								<option value="all">Minuten je Woche, gesamt</option><option value="lana">Minuten je Woche, Lana Del Rey</option>
							</select>
						</label>
						<label>Wochen pro Sekunde <input type="number" min="0.2" max="6" step="0.1" bind:value={sel.flow} oninput={edit} /></label>
						<label>Richtung
							<select bind:value={sel.dir} onchange={edit}><option value={1}>links → rechts</option><option value={-1}>rechts → links</option></select>
						</label>
						<label>Hintergrund
							<select bind:value={sel.ground} onchange={edit}><option value="white">Weiß</option><option value="trip">Blau-Violett (Marmor)</option><option value="blue">Blau</option><option value="lime">Grün</option></select>
						</label>
						<label>Farbe
							<select bind:value={sel.tint} onchange={edit}><option value="yellow">Gelb</option><option value="blue">Blau</option><option value="black">Schwarz</option><option value="zopf">3 Stränge: Schwarz · Blau · Schwarz</option></select>
						</label>
						<label><input type="checkbox" bind:checked={sel.beat} onchange={edit} /> Bass-Puls im Takt des laufenden Videos</label>
					{:else if sel.type === 'text'}
						<label>Text <textarea rows="5" bind:value={sel.text} oninput={edit}></textarea></label>
					{:else if sel.type === 'mini'}
						<label>Zahl (zählt hoch) <input bind:value={sel.num} oninput={edit} /></label>
						<label>Label <input bind:value={sel.label} oninput={edit} /></label>
					{:else if sel.type === 'ticker'}
						<label>Text (leer = automatisch) <textarea rows="2" bind:value={sel.text} oninput={edit}></textarea></label>
						<label><input type="checkbox" bind:checked={sel.reverse} onchange={edit} /> andere Richtung, schwarz</label>
						<label>Tempo: Sekunden pro Durchlauf <input type="number" min="4" step="1" placeholder="40" bind:value={sel.tspeed} oninput={edit} /></label>
					{:else if sel.type === 'arrow'}
						<label>Zeichen <input bind:value={sel.text} oninput={edit} /></label>
						<label>Ziel
							<select bind:value={sel.href} onchange={edit}>
								<option value="/zwei">Seite 2 (/zwei)</option><option value="/">Seite 1 (/)</option>
							</select>
						</label>
					{:else if sel.type === 'reel'}
						<p class="hint">Spielt alle Clips von Seite 2 nacheinander, weich überblendet (Bild + Ton). Schnitte in scenes.js / cuts.json.</p>
					{:else if sel.type === 'genres'}
						<label>Sekunden pro Genre <input type="number" step="0.2" min="0.6" bind:value={sel.hold} oninput={edit} /></label>
					{/if}
					{#if AUTO_TAG.includes(sel.type)}
						<label>Kleine Zeile oben (leer = Standard) <input bind:value={sel.tag} oninput={edit} /></label>
						<p class="hint">Inhalt kommt automatisch aus deinen Daten.</p>
					{/if}
				{:else}
					<h3>{sels.length} Kästen ausgewählt</h3>
					<div class="row">
						<button onclick={() => align('left')}>⇤ links</button>
						<button onclick={() => align('right')}>rechts ⇥</button>
						<button onclick={() => align('top')}>⤒ oben</button>
						<button onclick={() => align('bottom')}>unten ⤓</button>
						<button onclick={() => align('w')}>gleiche Breite</button>
						<button onclick={() => align('h')}>gleiche Höhe</button>
					</div>
				{/if}

				<h3>Aussehen</h3>
				{@render colors('bg', 'Fläche')}
				{@render colors('fg', 'Text')}
				{@render colors('ac', 'Akzent')}
				<div class="grid4">
					<label>Bewegung
						<select value={sel?.anim ?? ''} onchange={(e) => setAll('anim', e.currentTarget.value)}>
							{#each ANIMS as [k, name]}<option value={k}>{name}</option>{/each}
						</select>
					</label>
					<label>Tempo s <input type="number" step="0.1" min="0.2" value={sel?.speed ?? ''} oninput={(e) => setAll('speed', +e.currentTarget.value || '')} /></label>
					<label>Schrift % <input type="number" step="5" min="30" max="400" value={sel?.fs ?? 100} oninput={(e) => setAll('fs', +e.currentTarget.value || '')} /></label>
					<label class="cb"><input type="checkbox" checked={sel ? sel.border !== false : true} onchange={(e) => setAll('border', e.currentTarget.checked ? '' : false)} /> Rahmen</label>
				</div>

				<div class="row">
					<button onclick={() => layer(1)} title="]">nach vorne</button>
					<button onclick={() => layer(-1)} title="[">nach hinten</button>
					<button onclick={duplicate} title="⌘D">duplizieren</button>
					<button onclick={() => sels.forEach((it) => toggle(it, 'hidden'))} title="H">{sel?.hidden ? 'einblenden' : 'ausblenden'}</button>
					<button onclick={() => sels.forEach((it) => toggle(it, 'locked'))} title="L">{sel?.locked ? 'entsperren' : 'sperren'}</button>
					<button class="danger" onclick={remove} title="⌫">löschen</button>
				</div>
			</section>
		{:else}
			<p class="hint">Kasten anklicken zum Bearbeiten · ⇧-Klick für mehrere.</p>
		{/if}

		<details>
			<summary>Ebenen ({layout.items.length})</summary>
			<ul class="layers">
				{#each layers as it (it.id)}
					<li class:on={selIds.includes(it.id)} class:dim={it.hidden}>
						<button class="name" onclick={(e) => pick(it.id, e.shiftKey)}><small>{it.id}</small> {typeName(it.type)} <i>{short(it)}</i></button>
						<button class="ic" title="ein-/ausblenden" onclick={() => toggle(it, 'hidden')}>{it.hidden ? '◌' : '●'}</button>
						<button class="ic" title="sperren" onclick={() => toggle(it, 'locked')}>{it.locked ? '🔒' : '·'}</button>
					</li>
				{/each}
			</ul>
		</details>

		<details>
			<summary>Versionen ({versions.length})</summary>
			<section>
				<button onclick={saveVersion}>+ aktuelle Version sichern</button>
				{#each versions as v}
					<div class="ver">
						<span>{v.name}</span>
						<button onclick={() => loadVersion(v)}>laden</button>
						<button class="danger" onclick={() => deleteVersion(v)}>×</button>
					</div>
				{/each}
			</section>
		</details>

		<section class="help">
			<h3>Tastatur</h3>
			<p><kbd>Ziehen</kbd> verschieben · <kbd>rosa Ecke</kbd> Größe · <kbd>⇧</kbd>+Klick mehrere<br />
				<kbd>←↑→↓</kbd> verschieben · <kbd>⇧</kbd>+Pfeile Größe<br />
				<kbd>⌘C</kbd> <kbd>⌘V</kbd> kopieren · <kbd>⌘D</kbd> duplizieren · <kbd>⌘A</kbd> alle<br />
				<kbd>]</kbd> <kbd>[</kbd> Ebene · <kbd>H</kbd> ausblenden · <kbd>L</kbd> sperren · <kbd>⌫</kbd> löschen<br />
				<kbd>⌘Z</kbd> rückgängig · <kbd>Esc</kbd> abwählen</p>
			<button onclick={reset}>Änderungen seit Öffnen verwerfen</button>
		</section>
	</aside>
</div>

<style>
	.app { display: grid; grid-template-columns: 1fr 340px; height: 100vh; font: 14px/1.4 system-ui, sans-serif; }
	.canvas { overflow: auto; padding: 24px; background: #2a2530; }
	aside { overflow: auto; background: #18141b; color: #eee; border-left: 1px solid #333; padding: 14px; display: grid; gap: 12px; align-content: start; }
	header { display: flex; justify-content: space-between; align-items: baseline; }
	.status { font-size: 12px; opacity: 0.7; }
	section { display: grid; gap: 8px; border-top: 1px solid #333; padding-top: 12px; }
	details { border-top: 1px solid #333; padding-top: 10px; }
	details > section { border: 0; padding-top: 8px; }
	summary { cursor: pointer; font-size: 13px; text-transform: uppercase; letter-spacing: 0.06em; opacity: 0.85; }
	h3 { margin: 4px 0 0; font-size: 13px; text-transform: uppercase; letter-spacing: 0.06em; opacity: 0.8; }
	h3 small { text-transform: none; opacity: 0.5; font-weight: 400; }
	label { display: grid; gap: 3px; font-size: 12px; }
	label:has(input[type='checkbox']) { display: flex; align-items: center; gap: 6px; font-size: 13px; }
	input, textarea, select { font: inherit; font-size: 13px; background: #0f0d10; color: #eee; border: 1px solid #444; padding: 4px 6px; }
	input[type='number'] { width: 100%; box-sizing: border-box; }
	button, .btn { font: inherit; font-size: 13px; background: #2a2530; color: #eee; border: 1px solid #555; padding: 4px 9px; cursor: pointer; text-decoration: none; }
	button:hover, .btn:hover { border-color: #ff2e88; }
	.danger:hover { background: #7a1030; }
	.row { display: flex; gap: 6px; flex-wrap: wrap; }
	.adds { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; margin-top: 8px; }
	.adds button { text-align: left; }
	.grid4 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; align-items: end; }
	.hint { margin: 0; font-size: 12px; opacity: 0.7; }
	.hint a { color: #ff8fbf; }
	.ok { margin: 0; font-size: 12px; color: #9be89b; }
	.alert { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; padding: 8px; background: #3a1410; border: 1px solid #ff3b1f; font-size: 12px; }
	.alert b { width: 100%; }
	.alert button { font-size: 12px; padding: 2px 6px; }
	.colors { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; font-size: 12px; }
	.colors span { width: 62px; opacity: 0.8; }
	.sw { width: 18px; height: 18px; padding: 0; border: 1px solid #666; }
	.sw.on { outline: 2px solid #fff; outline-offset: 1px; }
	.sw.none { background: none; font-size: 11px; line-height: 1; }
	.colors input[type='color'] { width: 22px; height: 20px; padding: 0; border: 1px solid #666; }
	.layers { list-style: none; margin: 8px 0 0; padding: 0; display: grid; gap: 2px; max-height: 320px; overflow: auto; }
	.layers li { display: flex; gap: 2px; }
	.layers li.on .name { border-color: #ff2e88; background: #3a1a2a; }
	.layers li.dim { opacity: 0.45; }
	.layers .name { flex: 1; text-align: left; font-size: 12px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
	.layers .name i { opacity: 0.6; }
	.layers .ic { width: 28px; padding: 2px; font-size: 12px; }
	.ver { display: flex; gap: 4px; align-items: center; font-size: 12px; }
	.ver span { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.help p { margin: 0; font-size: 12px; line-height: 1.8; opacity: 0.8; }
	kbd { font: 11px ui-monospace, monospace; border: 1px solid #666; padding: 0 4px; }
	.row button.on { background: #141414; color: #fff; }
</style>
