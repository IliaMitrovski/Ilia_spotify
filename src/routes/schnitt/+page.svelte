<script>
	import { resolve } from '$app/paths';
	// Schnitt-Werkzeug (nur zum Arbeiten, nicht Teil der Ausstellung):
	// Einstieg/Ende jedes Tag-Clips nach Gehör auf den Beat legen, Tempo per Tap bestimmen,
	// Übergang pro Clip wählen und vorhören. Speichert automatisch nach static/edits/cuts.json –
	// Film, Zeitschrift und Layout-Editor lesen dieselbe Datei.
	import { onMount } from 'svelte';
	import { chapters } from '#lib/scenes.js';
	import VideoReel from '#lib/VideoReel.svelte';
	import { applyCuts } from '#lib/edits.js';

	let { data } = $props();
	const base = chapters.find((c) => c.key === 'tag').reel;
	let clips = $state(applyCuts(base, data.cuts));
	let sel = $state(0);
	let status = $state('');
	let t = $state(0);
	let playing = $state(false);
	let click = $state(true); // Metronom-Klick an/aus
	let preview = $state(null); // { clips, key } während „Übergang vorhören“
	let taps = [];
	let host;
	let player = null;
	let audio;
	let lastBeat = null;

	const c = $derived(clips[sel]);
	const beatLen = (cl) => (cl?.bpm ? 60 / cl.bpm : null);
	const barLen = (cl) => (cl?.bpm ? 240 / cl.bpm : null);
	const r2 = (x) => Math.round(x * 100) / 100;

	// Position im Takt relativ zum Einstieg (Einstieg = Takt 1, Schlag 1)
	const beatInfo = $derived.by(() => {
		const b = beatLen(c);
		if (!b) return null;
		const k = Math.floor((t - c.start) / b + 1e-6);
		const frac = (t - c.start) / b - k;
		return { k, bar: Math.floor(k / 4) + 1, beat: (((k % 4) + 4) % 4) + 1, flash: frac < 0.18 };
	});

	const XF_OPTS = [
		{ v: 'cut', label: 'harter Schnitt' },
		{ v: 'b1', label: '1 Schlag' },
		{ v: 'b2', label: '2 Schläge' },
		{ v: 'bar1', label: '1 Takt' },
		{ v: 'bar2', label: '2 Takte' }
	];
	function setXf(i, v) {
		const cl = clips[i];
		const b = beatLen(cl) ?? 0.5;
		cl.xf = r2({ cut: 0, b1: b, b2: 2 * b, bar1: 4 * b, bar2: 8 * b }[v]);
	}

	// bei jeder Änderung (kurz verzögert) in static/edits/cuts.json speichern
	let first = true;
	let saveTimer;
	$effect(() => {
		const cuts = Object.fromEntries(clips.map((x) => [x.id, { start: x.start, end: x.end, bpm: x.bpm ?? null, xf: x.xf ?? 0 }]));
		const json = JSON.stringify(cuts);
		if (first) return void (first = false);
		clearTimeout(saveTimer);
		saveTimer = setTimeout(() => {
			status = 'speichert …';
			fetch('/__save/cuts', { method: 'POST', body: json })
				.then((r) => (status = r.ok ? 'gespeichert ✓' : 'Fehler beim Speichern'))
				.catch(() => (status = 'Fehler – läuft npm run dev?'));
		}, 400);
	});

	function loadApi() {
		if (window.YT?.Player) return Promise.resolve();
		return new Promise((resolve) => {
			const prev = window.onYouTubeIframeAPIReady;
			window.onYouTubeIframeAPIReady = () => {
				prev?.();
				resolve();
			};
			const s = document.createElement('script');
			s.src = 'https://www.youtube.com/iframe_api';
			document.head.appendChild(s);
		});
	}

	function playFrom(sec) {
		preview = null;
		if (!player?.seekTo) return;
		player.unMute();
		player.setVolume(100);
		player.seekTo(Math.max(0, sec), true);
		player.playVideo();
	}
	function pause() {
		player?.pauseVideo?.();
	}
	function select(i) {
		sel = i;
		preview = null;
		player?.cueVideoById?.({ videoId: clips[i].id, startSeconds: Math.max(0, clips[i].start - 2) });
	}

	function tap() {
		const now = performance.now();
		if (taps.length && now - taps.at(-1) > 2000) taps = [];
		taps.push(now);
		if (taps.length > 9) taps.shift();
		if (taps.length >= 4) {
			const d = (taps.at(-1) - taps[0]) / (taps.length - 1);
			c.bpm = Math.round((60000 / d) * 10) / 10;
		}
	}

	function barsToEnd(n) {
		const bl = barLen(c);
		if (bl) c.end = r2(c.start + n * bl);
	}

	function listen(i) {
		// Übergang von Clip i zu Clip i+1 vorhören: ~6 s vor der Blende einsteigen
		const a = clips[i];
		const b = clips[(i + 1) % clips.length];
		pause();
		preview = {
			key: Date.now(),
			clips: [{ ...a, start: Math.max(a.start, r2(a.end - a.xf - 6)) }, { ...b, xf: 1 }]
		};
	}

	function blip(accent) {
		if (!click) return;
		audio ??= new AudioContext();
		const o = audio.createOscillator();
		const g = audio.createGain();
		o.frequency.value = accent ? 1760 : 1100;
		g.gain.setValueAtTime(0.25, audio.currentTime);
		g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.05);
		o.connect(g).connect(audio.destination);
		o.start();
		o.stop(audio.currentTime + 0.06);
	}

	const code = $derived(
		'reel: [\n' +
			clips
				.map(
					(x) =>
						`\t{ id: '${x.id}', start: ${r2(x.start)}, end: ${r2(x.end)}, bpm: ${x.bpm ?? null}, xf: ${x.xf ?? 0}, label: '${x.label}' }`
				)
				.join(',\n') +
			'\n]'
	);

	function onKey(e) {
		if (e.target.closest('input, textarea, select')) return;
		const k = e.key.toLowerCase();
		const step = e.shiftKey ? 0.25 : 0.05;
		if (k === 'i') c.start = r2(t);
		else if (k === 'o') c.end = r2(t);
		else if (k === 't') tap();
		else if (k === ' ') {
			e.preventDefault();
			playing ? pause() : playFrom(c.start - 2);
		} else if (k === 'arrowleft') c.start = r2(c.start - step);
		else if (k === 'arrowright') c.start = r2(c.start + step);
		else if (k === 'arrowdown') c.end = r2(c.end - step);
		else if (k === 'arrowup') c.end = r2(c.end + step);
		else return;
		e.preventDefault();
	}

	onMount(() => {
		const q = +new URLSearchParams(location.search).get('clip');
		if (q > 0 && q < clips.length) sel = q;
		let timer;
		loadApi().then(() => {
			player = new window.YT.Player(host, {
				videoId: clips[sel].id,
				host: 'https://www.youtube-nocookie.com',
				playerVars: { controls: 1, playsinline: 1, rel: 0, modestbranding: 1, cc_load_policy: 0, start: Math.max(0, Math.floor(clips[sel].start - 2)) },
				events: {
					onStateChange: (e) => (playing = e.data === window.YT.PlayerState.PLAYING)
				}
			});
			timer = setInterval(() => {
				const now = player?.getCurrentTime?.();
				if (now == null) return;
				t = now;
				const bi = beatInfo;
				if (playing && bi && bi.k !== lastBeat && bi.k >= 0) {
					lastBeat = bi.k;
					blip(bi.beat === 1);
				}
			}, 25);
		});
		return () => {
			clearInterval(timer);
			player?.destroy?.();
		};
	});
</script>

<svelte:window onkeydown={onKey} />
<svelte:head><title>Schnitt-Werkzeug</title></svelte:head>

<main>
	<h1>Schnitt-Werkzeug · Tag-Set <small>{status}</small> <a href={resolve('/layout')}>← Layout-Editor</a></h1>

	<ol class="clips">
		{#each clips as x, i}
			<li class:sel={i === sel}>
				<button class="pick" onclick={() => select(i)}>
					<b>{String(i + 1).padStart(2, '0')}</b> {x.label}
					<small>{r2(x.start)} – {r2(x.end)} s · {x.bpm ?? '?'} BPM</small>
				</button>
				<div class="xf">
					<span>→ Übergang</span>
					<select onchange={(e) => setXf(i, e.currentTarget.value)}>
						<option value="" selected disabled>{x.xf === 0 ? 'harter Schnitt' : `${x.xf} s`}</option>
						{#each XF_OPTS as o}<option value={o.v}>{o.label}</option>{/each}
					</select>
					<input type="number" step="0.05" min="0" bind:value={x.xf} aria-label="Übergang in Sekunden" />
					<button onclick={() => listen(i)}>▶ vorhören</button>
				</div>
			</li>
		{/each}
	</ol>

	<section class="stage">
		<div class="video" class:hidden={preview}>
			<div bind:this={host}></div>
		</div>
		{#if preview}
			<div class="video prev">
				{#key preview.key}<VideoReel clips={preview.clips} sound={true} mood="day" />{/key}
				<button class="stop" onclick={() => (preview = null)}>■ Vorhören stoppen</button>
			</div>
		{/if}

		<div class="panel">
			<div class="now">
				<span class="time">{t.toFixed(2)} s</span>
				{#if beatInfo}
					<span class="beat" class:flash={beatInfo.flash && playing} class:one={beatInfo.beat === 1}>
						Takt {beatInfo.bar} · Schlag {beatInfo.beat}
					</span>
				{/if}
			</div>

			<div class="row">
				<button onclick={() => playFrom(c.start - 2)}>▶ Einstieg hören <kbd>Leertaste</kbd></button>
				<button onclick={() => playFrom(c.end - (c.xf || 0) - 6)}>▶ Ende hören</button>
				<button onclick={pause}>⏸</button>
				<label><input type="checkbox" bind:checked={click} /> Metronom-Klick</label>
			</div>

			<div class="row">
				<label>Einstieg <input type="number" step="0.05" bind:value={c.start} /></label>
				<button onclick={() => (c.start = r2(t))}>= jetzt <kbd>I</kbd></button>
				<span class="hint"><kbd>←</kbd><kbd>→</kbd> ±0,05 s (mit ⇧ ±0,25)</span>
			</div>
			<div class="row">
				<label>Ende <input type="number" step="0.05" bind:value={c.end} /></label>
				<button onclick={() => (c.end = r2(t))}>= jetzt <kbd>O</kbd></button>
				<span class="hint"><kbd>↓</kbd><kbd>↑</kbd> ±0,05 s</span>
			</div>
			<div class="row">
				<label>Tempo <input type="number" step="0.1" bind:value={c.bpm} /> BPM</label>
				<button onclick={tap}>Tap <kbd>T</kbd></button>
				{#if c.bpm}
					<span>Ende = Einstieg +</span>
					{#each [8, 10, 12, 16] as n}<button onclick={() => barsToEnd(n)}>{n} Takte</button>{/each}
				{/if}
			</div>
			<p class="hint">
				So geht's: Einstieg so lange verschieben, bis der Klick genau auf der Kick/der „Eins“ sitzt
				(hoher Klick = Schlag 1). Die Blende beginnt bei <i>Ende − Übergang</i> – genau dort steigt der
				nächste Clip auf seiner Eins ein. Bei großen Tempo-Sprüngen klingt ein harter Schnitt besser.
			</p>
		</div>
	</section>

	<details>
		<summary>Werte (werden automatisch gespeichert)</summary>
		<pre>{code}</pre>
		<button onclick={() => navigator.clipboard.writeText(code)}>Kopieren</button>
		<button onclick={() => { if (confirm('Alle Änderungen verwerfen?')) clips = structuredClone(base); }}>Zurücksetzen</button>
	</details>
</main>

<style>
	main { max-width: 1200px; margin: 0 auto; padding: 24px; font: 15px/1.4 system-ui, sans-serif; color: #eee; }
	h1 { font: 600 20px system-ui; margin: 0 0 16px; display: flex; gap: 16px; align-items: baseline; }
	h1 small { font-size: 12px; font-weight: 400; opacity: 0.7; }
	h1 a { font-size: 13px; font-weight: 400; color: #ff8fbf; margin-left: auto; }
	button, select, input { font: inherit; }
	button { background: #2a2530; color: #eee; border: 1px solid #555; padding: 4px 10px; cursor: pointer; }
	button:hover { border-color: #ff2e88; }
	input[type='number'] { width: 80px; background: #111; color: #eee; border: 1px solid #555; padding: 3px 6px; }
	select { background: #111; color: #eee; border: 1px solid #555; }
	kbd { font: 11px ui-monospace, monospace; border: 1px solid #777; padding: 0 4px; margin-left: 4px; }

	.clips { list-style: none; padding: 0; margin: 0 0 20px; display: grid; gap: 4px; }
	.clips li { display: flex; gap: 12px; align-items: center; justify-content: space-between; padding: 6px 8px; background: #1a161d; }
	.clips li.sel { outline: 2px solid #ff2e88; }
	.pick { background: none; border: 0; text-align: left; padding: 0; }
	.pick small { display: block; opacity: 0.6; font: 12px ui-monospace, monospace; }
	.xf { display: flex; gap: 6px; align-items: center; font-size: 13px; }
	.xf input { width: 64px; }

	.stage { display: grid; grid-template-columns: 1.3fr 1fr; gap: 20px; }
	.video { position: relative; aspect-ratio: 16 / 9; background: #000; }
	.video.hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; opacity: 0; }
	.video :global(iframe) { width: 100%; height: 100%; border: 0; }
	.video.prev { overflow: hidden; }
	.stop { position: absolute; left: 8px; bottom: 8px; z-index: 5; }

	.panel { display: grid; gap: 10px; align-content: start; }
	.now { display: flex; gap: 16px; align-items: baseline; }
	.time { font: 600 28px ui-monospace, monospace; }
	.beat { font: 14px ui-monospace, monospace; padding: 2px 8px; border: 1px solid #555; transition: background 0.05s; }
	.beat.flash { background: #2f6bff; }
	.beat.flash.one { background: #ff2e88; }
	.row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
	.hint { font-size: 13px; opacity: 0.7; margin: 0; }
	details { margin-top: 24px; }
	pre { background: #111; padding: 12px; overflow: auto; font-size: 12px; }
	@media (max-width: 900px) { .stage { grid-template-columns: 1fr; } }
</style>
