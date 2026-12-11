<script module>
	// Welche Kästen ein Pop-up haben – und welches. null = kein Pop-up (Videos: Klick = Ton).
	export function detailOf(it, site) {
		const t = `${it.tag ?? ''} ${it.num ?? ''} ${it.txt ?? ''} ${it.text ?? ''} ${it.label ?? ''}`;
		const name = (it.txt ?? '').replace(/\.$/, '');
		if (it.type === 'list') return { kind: 'top30' };
		if (it.type === 'genres') return { kind: 'genres' };
		if (it.type === 'clock' || it.type === 'chart') return { kind: 'hours' };
		if (it.type === 'edl') return { kind: 'set' };
		if (it.type === 'fluid') return { kind: 'weeks', series: it.series ?? 'all', beat: !!it.beat };
		if ((it.type === 'fact' || it.type === 'text') && site.details?.[name]) return { kind: 'artist', artist: name };
		if (/Tage am Stück|Fans|Artists in einem Jahr|Genres \(2025\)|Wrapped/.test(t)) return { kind: 'wrapped' };
		if (it.type === 'mini' && /gesamt|Archiv/.test(t)) return { kind: 'years' };
		if (it.type === 'mini' && /Acts/.test(t)) return { kind: 'top30' };
		return null;
	}
</script>

<script>
	// Pop-up-Fenster mit mehr Daten zu einem Kasten (Startseite). Kippt von unten rein wie der Würfel.
	// Schließen: ×, Esc oder Klick daneben. Alle Zahlen aus static/data/site.json (verarbeitete Daten).
	import { onMount } from 'svelte';

	let { detail, site, reel = [], onclose } = $props();
	let view = $state(detail); // innerhalb des Pop-ups weiterklicken (Top 30 → Artist)

	const fmt = (n, d = 0) => Number(n).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
	const h1 = (n) => fmt(n, n < 100 ? 1 : 0);
	const date = (s) => new Date(s).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
	const mmss = (x) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
	const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

	const d = $derived(view.kind === 'artist' ? site.details[view.artist] : null);
	const file = $derived(
		{ top30: 'top_30.txt', genres: 'genres.txt', hours: 'uhrzeiten.txt', set: 'tracklist.txt', wrapped: 'wrapped_2025.txt', years: 'jahre.txt', weeks: view.series === 'lana' ? 'wochen_lana.txt' : 'wochen.txt' }[
			view.kind
		] ?? `${slug(view.artist ?? 'artist')}.txt`
	);
	const hours = $derived(site.by_hour_minutes.map((m) => m / 60));
	const peak = $derived(hours.indexOf(Math.max(...hours)));
	const w = $derived(site.wrapped2025);
	// Minuten je Woche (Strang): Kennzahlen + alle Wochen als Säulen
	const wk = $derived.by(() => {
		if (view.kind !== 'weeks') return null;
		const a = site.weekly_minutes[view.series] ?? [];
		const start = new Date(site.weekly_minutes.start);
		const max = Math.max(...a), at = a.indexOf(max);
		const day = (i) => new Date(start.getTime() + i * 7 * 864e5);
		const years = [];
		a.forEach((_, i) => { const y = day(i).getFullYear(); if (!years.length || years.at(-1).y !== y) years.push({ y, i }); });
		return { a, max, peak: day(at), avg: a.reduce((x, y) => x + y, 0) / a.length, zero: a.filter((x) => !x).length,
			on: a.filter((x) => x).length, years: years.filter((y, k) => (years[k + 1]?.i ?? a.length) - y.i >= 20), from: start, to: day(a.length - 1) };
	});

	let win;
	onMount(() => {
		const key = (e) => e.key === 'Escape' && onclose();
		window.addEventListener('keydown', key);
		win?.focus();
		return () => window.removeEventListener('keydown', key);
	});
</script>

<div class="back" role="presentation" onclick={onclose}>
	<div class="win" role="dialog" aria-modal="true" aria-label={file} tabindex="-1" bind:this={win} onclick={(e) => e.stopPropagation()}>
		<div class="bar">
			<b>{file}</b>
			{#if view !== detail}<button class="nav" onclick={() => (view = detail)}>← zurück</button>{/if}
			<button class="x" onclick={onclose} aria-label="Schließen">_ □ ×</button>
		</div>

		<div class="body">
			{#if view.kind === 'top30'}
				<p class="tag">Top 30 · Stunden seit {site.first_year}</p>
				<ol class="rank">
					{#each site.top30 as a, i}
						<li>
							<b>{String(i + 1).padStart(2, '0')}</b>
							<button class="who" onclick={() => (view = { kind: 'artist', artist: a.artist })}>{a.artist}<small>{a.top_song}</small></button>
							<span class="meter"><i style="width:{(a.hours / site.top30[0].hours) * 100}%; animation-delay:{i * 0.03}s"></i></span>
							<span class="p">{h1(a.hours)} h</span>
						</li>
					{/each}
				</ol>
			{:else if view.kind === 'artist' && d}
				<p class="tag">Nr. {d.rank}</p>
				<h2>{view.artist}</h2>
				<p class="big">{h1(d.hours)} h</p>
				<dl class="kv">
					<dt>Starts</dt><dd>{fmt(d.plays)}</dd>
					<dt>Songs</dt><dd>{d.songs}</dd>
					<dt>Erstes Mal</dt><dd>{date(d.first)}</dd>
				</dl>
				<div class="cols">
					<section>
						<p class="tag">Top-Songs</p>
						<ol class="songs">
							{#each d.top_songs as [song, h], i}
								<li><span>{song}</span><span class="p">{h1(h)} h</span></li>
							{/each}
						</ol>
					</section>
					<section>
						<p class="tag">Stunden je Jahr</p>
						<div class="yrs">
							{#each Object.entries(d.by_year) as [y, h]}
								{@const max = Math.max(...Object.values(d.by_year))}
								<div class="yr"><i style="height:{(h / max) * 100}%"></i><small>{y.slice(2)}</small></div>
							{/each}
						</div>
						<p class="tag">Uhrzeit</p>
						<div class="day">
							{#each d.by_hour as s, h}
								<i class:on={s === Math.max(...d.by_hour)} style="height:{(s / Math.max(...d.by_hour)) * 100}%" title="{h} Uhr"></i>
							{/each}
						</div>
						<span class="axis"><b>0</b><b>6</b><b>12</b><b>18</b><b>23</b></span>
					</section>
				</div>
			{:else if view.kind === 'genres'}
				<p class="tag">Genres · Anteil an der Hörzeit</p>
				{#each site.genres as g}
					<div class="genre">
						<div class="gh"><b>{g.genre}</b><span class="p">{Math.round(g.share * 100)} % · {fmt(g.hours)} h · {g.count} Artists</span></div>
						<span class="meter wide"><i style="width:{(g.share / site.genres[0].share) * 100}%"></i></span>
						<p class="names">{[...g.artists, ...(g.more ?? [])].join(' · ')}</p>
					</div>
				{/each}
			{:else if view.kind === 'hours'}
				<p class="tag">Stunden je Uhrzeit · {site.first_year}–{site.last_year}</p>
				<ol class="clock">
					{#each hours as h, i}
						<li class:on={i === peak}>
							<b>{String(i).padStart(2, '0')} Uhr</b>
							<span class="meter"><i style="width:{(h / hours[peak]) * 100}%; animation-delay:{i * 0.02}s"></i></span>
							<span class="p">{fmt(h)} h</span>
						</li>
					{/each}
				</ol>
			{:else if view.kind === 'years'}
				<p class="tag">Jahre</p>
				<table class="tbl">
					<thead><tr><th></th><th>Minuten</th><th>Artists</th><th>Songs</th><th>Top 3</th></tr></thead>
					<tbody>
						{#each site.years as y}
							<tr><td><b>{y.year}</b></td><td>{fmt(y.hours * 60)}</td><td>{fmt(y.artists)}</td><td>{fmt(y.tracks)}</td><td>{y.top.join(' · ')}</td></tr>
						{/each}
					</tbody>
				</table>
			{:else if view.kind === 'wrapped'}
				<p class="tag">Spotify Wrapped 2025</p>
				<ul class="grid">
					<li><b>{fmt(w.minutes)}</b> Minuten</li>
					<li><b>{fmt(w.artists)}</b> Artists</li>
					<li><b>{fmt(w.tracks)}</b> Songs</li>
					<li><b>{fmt(w.albums)}</b> Alben komplett</li>
					<li><b>{fmt(w.genres)}</b> Genres</li>
					<li><b>{w.streak_days}</b> Tage am Stück</li>
					<li><b>Top {fmt(w.top_fan_percent, 2)} %</b> Lana-Del-Rey-Fans</li>
				</ul>
			{:else if view.kind === 'weeks' && wk}
				<p class="tag">Minuten je Woche · {view.series === 'lana' ? 'nur Lana Del Rey' : 'gesamt'} · {date(wk.from)} – {date(wk.to)}</p>
				<ul class="grid">
					<li><b>{fmt(wk.a.length)}</b> Wochen</li>
					<li><b>{fmt(wk.avg)}</b> Ø Minuten / Woche</li>
					<li><b>{fmt(wk.max)}</b> Minuten in der stärksten Woche</li>
					<li><b>{date(wk.peak)}</b> stärkste Woche ab</li>
					{#if view.series === 'lana'}<li><b>{wk.on} / {wk.a.length}</b> Wochen mit Lana</li>{:else}<li><b>{wk.zero}</b> Wochen ohne Musik</li>{/if}
				</ul>
				<div class="weeks" aria-label="Minuten je Woche">
					{#each wk.a as v, i}<i class:pk={v === wk.max} style="height:{(v / wk.max) * 100}%" title="{fmt(v)} min"></i>{/each}
				</div>
				<div class="wyears">{#each wk.years as y}<span style="left:{(y.i / wk.a.length) * 100}%">{y.y}</span>{/each}</div>
				<p class="tag">Strang: Dicke = Minuten je Woche · {view.series === 'lana' ? 'läuft von rechts nach links' : 'läuft von links nach rechts'}{#if view.beat} · Puls = Tempo (BPM) des Videos mit Ton{/if}</p>
			{:else if view.kind === 'set'}
				<p class="tag">Videos</p>
				<ol class="songs">
					{#each reel as c, i}
						<li><span>{String(i + 1).padStart(2, '0')} {c.label}</span><span class="p">{mmss(c.start)}–{mmss(c.end)}</span></li>
					{/each}
				</ol>
			{/if}
		</div>
	</div>
</div>

<style>
	.weeks { display: flex; align-items: flex-end; gap: 0; height: 120px; margin: 14px 0 4px; border-bottom: 1px solid currentColor; }
	.weeks i { flex: 1; background: #f5c400; min-height: 1px; animation: grow 0.6s ease both; transform-origin: bottom; }
	.weeks i.pk { background: var(--accent, #e8467f); }
	.wyears { position: relative; height: 16px; font: 11px/1 ui-monospace, Menlo, monospace; margin-bottom: 10px; }
	.wyears span { position: absolute; top: 2px; border-left: 1px solid currentColor; padding-left: 3px; }
	.back { position: fixed; inset: 0; z-index: 3000; display: grid; place-items: center; background: rgb(20 20 20 / 0.45);
		animation: fade 0.25s ease both; }
	@keyframes fade { from { opacity: 0; } }
	.win { width: min(760px, 92vw); max-height: 84vh; display: flex; flex-direction: column; background: var(--paper, #f3ede2);
		color: var(--ink, #141414); border: 1px solid var(--ink, #141414); box-shadow: 10px 10px 0 var(--accent, #ff2e88); outline: none;
		animation: flipin 0.6s cubic-bezier(0.2, 0.9, 0.3, 1.1) both; font-family: var(--body); }
	@keyframes flipin { from { transform: perspective(1200px) rotateX(-90deg); } }
	.bar { display: flex; align-items: center; gap: 12px; height: 26px; flex: none; padding: 0 10px; background: var(--accent, #ff2e88);
		color: #fff; font: 12px/1 ui-monospace, Menlo, monospace; }
	.bar button { all: unset; cursor: pointer; }
	.bar .x { margin-left: auto; letter-spacing: 0.2em; }
	.bar .nav { text-decoration: underline; }
	.body { overflow: auto; padding: 18px 22px 22px; }

	.tag { margin: 0 0 8px; font: 11px/1 ui-monospace, Menlo, monospace; text-transform: uppercase; letter-spacing: 0.08em; opacity: 0.7; }
	h2 { margin: 0; font-weight: 400; font-size: 34px; line-height: 1.05; }
	.big { margin: 4px 0 10px; font-size: 56px; line-height: 1; color: var(--accent, #ff2e88); font-variant-numeric: tabular-nums; }
	.p { font: 12px ui-monospace, Menlo, monospace; text-align: right; white-space: nowrap; }

	.meter { height: 6px; background: rgb(0 0 0 / 0.1); }
	.meter i { display: block; height: 100%; background: var(--accent, #ff2e88); transform-origin: left; animation: fill 0.9s ease-out both; }
	@keyframes fill { from { transform: scaleX(0); } }

	.rank, .clock, .songs { list-style: none; margin: 0; padding: 0; }
	.rank li, .clock li { display: grid; grid-template-columns: 24px 1fr 120px 64px; gap: 10px; align-items: center;
		border-bottom: 1px solid rgb(0 0 0 / 0.12); padding: 4px 0; font-size: 15px; line-height: 1.15; }
	.rank b, .clock b { font: 11px ui-monospace, Menlo, monospace; opacity: 0.6; }
	.clock li { grid-template-columns: 60px 1fr 64px; }
	.clock li.on { background: var(--accent, #ff2e88); color: #fff; }
	.clock li.on .meter i { background: #fff; }
	.who { all: unset; cursor: pointer; }
	.who:hover { color: var(--accent, #ff2e88); }
	.who small { display: block; font-size: 11px; opacity: 0.6; font-style: italic; }

	.kv { display: grid; grid-template-columns: auto 1fr; gap: 2px 16px; margin: 0 0 16px; font-size: 15px; }
	.kv dt { font: 11px/1.9 ui-monospace, Menlo, monospace; text-transform: uppercase; opacity: 0.6; }
	.kv dd { margin: 0; }
	.facts, .grid { list-style: none; margin: 0 0 16px; padding: 0; display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 15px; }
	.grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px 24px; }
	.grid li { border-top: 1px solid var(--ink, #141414); padding-top: 6px; }
	.grid b { display: block; font-weight: 400; font-size: 32px; line-height: 1.05; color: var(--accent, #ff2e88); }
	.cols { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
	.songs li { display: flex; justify-content: space-between; gap: 12px; border-bottom: 1px solid rgb(0 0 0 / 0.12); padding: 5px 0; font-size: 15px; }
	.yrs { display: flex; align-items: flex-end; gap: 4px; height: 70px; margin-bottom: 14px; }
	.yr { flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 2px; }
	.yr i { width: 100%; background: var(--ink, #141414); transform-origin: bottom; animation: grow 0.8s ease-out both; }
	.yr small { font: 10px ui-monospace, Menlo, monospace; opacity: 0.6; }
	.day { display: flex; align-items: flex-end; gap: 1px; height: 50px; }
	.day i { flex: 1; background: var(--ink, #141414); opacity: 0.8; transform-origin: bottom; animation: grow 0.8s ease-out both; }
	.day i.on { background: var(--accent, #ff2e88); opacity: 1; }
	@keyframes grow { from { transform: scaleY(0); } }
	.axis { display: flex; justify-content: space-between; font: 10px ui-monospace, Menlo, monospace; opacity: 0.6; }
	.axis b { font-weight: 400; }

	.genre { margin-bottom: 12px; }
	.gh { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
	.gh b { font-weight: 400; font-size: 22px; }
	.meter.wide { display: block; margin: 4px 0; }
	.names { margin: 0; font-size: 13px; opacity: 0.75; }

	.tbl { width: 100%; border-collapse: collapse; font-size: 14px; }
	.tbl th { font: 11px ui-monospace, Menlo, monospace; text-transform: uppercase; opacity: 0.6; text-align: left; font-weight: 400; padding: 4px 6px 4px 0; }
	.tbl td { border-top: 1px solid rgb(0 0 0 / 0.12); padding: 5px 6px 5px 0; font-variant-numeric: tabular-nums; }
	.tbl td:last-child { font-size: 13px; opacity: 0.8; }

	@media (max-width: 640px) { .cols { grid-template-columns: 1fr; } }
	@media (prefers-reduced-motion: reduce) { .win, .back, .meter i, .yr i, .day i { animation: none; } }
</style>
