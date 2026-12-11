<script>
	import { resolve } from '$app/paths';
	// Ein Kasten der Seite – gemeinsam benutzt von / (fertige Seite) und /layout (Editor).
	// Typen: video, fact, sticker, text, mini, list, clock, chart, edl, genres, ticker, dots,
	// fluid (3D-Flüssigkeit, Wochenminuten), reel (großes Fenster mit weich überblendeten Clips, Seite zwei), arrow (Pfeil zur anderen Seite).
	// live = false (im Editor): Videos nur als Standbild, damit Verschieben flüssig bleibt.
	// Eingebaute Bewegung (motion): Zahlen zählen hoch, Balken wachsen nach, Lauflicht durch die
	// Uhrzeiten, das gerade klingende Video leuchtet. Am Ende steht immer der echte Wert.
	import VideoBox from './VideoBox.svelte';
	import GenreCube from './GenreCube.svelte';
	import CountUp from './CountUp.svelte';
	import VideoReel from './VideoReel.svelte';
	import Fluid from './Fluid.svelte';
	import Sky from './Sky.svelte';
	import { onMount } from 'svelte';

	let { item, site, reel, live = true, editing = false, motion = true, playing = null, next = null, calm = false, items = [] } = $props();

	const fmt = (n) => Math.round(n).toLocaleString('de-DE');
	const pct = (x) => Math.round(x * 100);
	const mmss = (x) => `${Math.floor(x / 60)}:${(x % 60).toFixed(1).padStart(4, '0')}`;
	const file = (c) => c.label.split(' – ')[0].toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/_$/, '') + '.mov';

	const hours = $derived(site.by_hour_minutes);
	const maxH = $derived(Math.max(...hours));
	const peak = $derived(hours.indexOf(maxH));
	const top = $derived(site.top_artists ?? []);
	const w = $derived(site.wrapped2025 ?? {});

	const clip = $derived(item.type === 'video' ? reel[item.clip ?? 0] : null);
	const tickerText = $derived(
		item.text ||
			(item.reverse
				? [`${fmt(site.total_minutes)} Minuten`, `${site.artists_count} Acts`, `${w.genres} Genres`, `${w.streak_days} Tage am Stück`,
						...top.slice(0, 6).map((a) => `${a.artist} ${fmt(a.hours)} h`)].join('  ●  ').toUpperCase() + '  ●  '
				: reel.map((c) => c.label.toUpperCase()).join('  ✶  ') + '  ✶  ')
	);
	const tag = (fallback) => (item.tag ?? '') || fallback;

	// Seite zwei: Ton gleich an, wenn man per Klick (Pfeil) gekommen ist – sonst erst nach Klick aufs Video.
	// (Beim Entwickeln: sessionStorage.stumm = 1 hält alles stumm.)
	let reelSound = $state(false);
	// Nachtseite: Fakten liegen als Sterne da und zeigen ihre Zahl erst beim Klick
	let wish = $state(false);
	let starBtn = $state(null), popEl = $state(null);
	function toggleWish() {
		wish = !wish;
		if (wish) window.dispatchEvent(new CustomEvent('star-open', { detail: item.id })); // nur ein Pop-up zur Zeit
	}
	$effect(() => {
		if (!wish) return;
		const key = (e) => e.key === 'Escape' && (wish = false);
		const out = (e) => !popEl?.contains(e.target) && !starBtn?.contains(e.target) && (wish = false);
		const other = (e) => e.detail !== item.id && (wish = false);
		window.addEventListener('keydown', key);
		window.addEventListener('pointerdown', out);
		window.addEventListener('star-open', other);
		return () => {
			window.removeEventListener('keydown', key);
			window.removeEventListener('pointerdown', out);
			window.removeEventListener('star-open', other);
		};
	});
	const twinkle = $derived([...(item.id ?? '')].reduce((a, c) => a + c.charCodeAt(0), 0) % 7);
	onMount(() => {
		if (item.type !== 'reel' || editing) return;
		const stumm = import.meta.env.DEV && sessionStorage.getItem('stumm');
		reelSound = !!navigator.userActivation?.hasBeenActive && !stumm;
	});

	// Pfeil: erst die Abgangs-Animation (Startseite / Seite zwei hören auf 'page-leave'), dann wechseln
	function leave(e) {
		e.preventDefault();
		if (editing) return;
		window.dispatchEvent(new CustomEvent('page-leave', { detail: item.href ?? '/zwei' }));
	}
</script>

{#if item.type === 'video' && clip && calm}
	<!-- Seite zwei: nur das Bildstück, ohne Fensterleiste -->
	<div class="piece" class:on={playing === clip.id}>
		{#if live}
			{#key `${clip.id}-${clip.start}-${clip.end}`}
				<VideoBox {...clip} {next} mood="dream" delay={(item.clip ?? 0) === 0 ? 0 : 1200 + (item.clip ?? 0) * 350} />
				<!-- erstes Video lädt allein und startet sofort, die anderen danach gestaffelt -->
			{/key}
		{:else}
			<div class="thumb" style="background-image:url(https://i.ytimg.com/vi/{clip.id}/hqdefault.jpg)"><span>{clip.label}</span></div>
		{/if}
	</div>
{:else if item.type === 'video' && clip}
	<div class="win" class:on={playing === clip.id}>
		<div class="bar">
			<s class="rec"></s><b>{String((item.clip ?? 0) + 1).padStart(2, '0')}_{file(clip)}</b><i>{mmss(clip.start)}–{mmss(clip.end)}</i>
			{#if playing === clip.id}<u>♪ läuft</u>{/if}<em>_ □ ×</em>
		</div>
		{#if live}
			{#key `${clip.id}-${clip.start}-${clip.end}`}
				<VideoBox {...clip} {next} mood="day" />
			{/key}
		{:else}
			<div class="thumb" style="background-image:url(https://i.ytimg.com/vi/{clip.id}/hqdefault.jpg)">
				<span>{clip.label}</span>
			</div>
		{/if}
	</div>
{:else if item.type === 'sky'}
	<div class="cell skycell"><Sky {item} {items} /></div>
{:else if item.type === 'fact' && calm && !editing}
	<div class="cell wishcell" class:open={wish} class:toleft={item.x > 26} class:up={item.y > 30}
		style="--tw:{twinkle * 0.9}s; --tl:{4.5 + (twinkle % 3)}s">
		<button class="wish" bind:this={starBtn} onclick={toggleWish} aria-expanded={wish} aria-label="Stern: {item.tag}">
			<span class="halo" aria-hidden="true"></span>
			<svg class="star" viewBox="0 0 24 36" aria-hidden="true">
				<path d="M12 0 C12.5 11, 13.4 16.2, 24 18 C13.4 19.8, 12.5 25, 12 36 C11.5 25, 10.6 19.8, 0 18 C10.6 16.2, 11.5 11, 12 0 Z" />
			</svg>
		</button>
		{#if wish}
			<div class="pop" role="dialog" aria-label={item.tag} bind:this={popEl}>
				<button class="close" onclick={() => (wish = false)} aria-label="schließen">×</button>
				<span class="tag">{item.tag}</span>
				<span class="num"><CountUp text={item.num} run={true} /></span>
				<span class="txt">{item.txt}</span>
				{#if item.more}<p class="more">{item.more}</p>{/if}
				{#if item.bars}
					{@const max = Math.max(...item.bars.map((b) => b.v))}
					<ul class="bars">
						{#each item.bars as b, i}
							<li style="--v:{b.v / max}; --i:{i}"><span class="l">{b.l}</span><span class="b"></span><span class="s">{b.s}</span></li>
						{/each}
					</ul>
				{/if}
			</div>
		{/if}
	</div>
{:else if item.type === 'fact'}
	<div class="cell" class:big={item.big}>
		{#if item.tag}<span class="tag">{item.tag}</span>{/if}
		<span class="num">{#key motion}<CountUp text={item.num} run={motion && !editing && !calm} />{/key}</span>
		<span class="txt">{item.txt}</span>
	</div>
{:else if item.type === 'sticker'}
	<div class="cell sticker {item.color ?? 'pink'}"><span>{item.text}</span></div>
{:else if item.type === 'fluid'}
	<!-- flüssiger 3D-Streifen: eine Woche = ein Stachel, Höhe = Minuten (gesamt oder nur Lana) -->
	<div class="cell fluid">{#if live}<Fluid series={site.weekly_minutes?.[item.series ?? 'all'] ?? []} speed={item.flow ?? 0.8} dir={item.dir ?? 1} ground={item.ground ?? 'white'} tint={item.tint === 'zopf' ? ['black', 'blue', 'black'] : (item.tint ?? 'yellow')} beat={item.beat ?? false} clips={reel} {motion} />{/if}</div>
{:else if item.type === 'text'}
	<div class="cell text"><p>{item.text}</p></div>
{:else if item.type === 'mini'}
	<div class="cell mini"><b>{#key motion}<CountUp text={item.num} run={motion && !editing && !calm} every={9} />{/key}</b><small>{item.label}</small></div>
{:else if item.type === 'list'}
	<div class="cell list" class:run={motion}>
		<span class="tag">{tag(`Top 10 · Stunden seit ${site.first_year}`)}</span>
		<ol>
			{#each top as a, i}
				<li>
					<b>{String(i + 1).padStart(2, '0')}</b>
					<span class="who">{a.artist}<small>{a.top_song}</small></span>
					<span class="meter"><i style="width:{(a.hours / top[0].hours) * 100}%; animation-delay:{i * 0.15}s"></i></span>
					<span class="p">{fmt(a.hours)} h</span>
				</li>
			{/each}
		</ol>
	</div>
{:else if item.type === 'clock'}
	<div class="cell clock" class:run={motion}>
		<span class="tag">{tag('Stunden je Uhrzeit')}</span>
		<div class="hours">
			{#each hours as m, h}
				<span class:peak={h === peak} style="animation-delay:{h * 0.15}s"><small>{String(h).padStart(2, '0')}</small>{fmt(m / 60)}</span>
			{/each}
		</div>
	</div>
{:else if item.type === 'chart'}
	<div class="cell chart" class:run={motion}>
		<span class="tag">{tag('Wann ich höre · Minuten je Uhrzeit')}</span>
		<div class="bars">
			{#each hours as m, h}
				<i class:on={h === peak} style="height:{(m / maxH) * 100}%; animation-delay:{h * 0.06}s" title="{h} Uhr: {fmt(m / 60)} h"></i>
			{/each}
		</div>
		<span class="axis"><b>0</b><b>6</b><b>12</b><b>18</b><b>23</b></span>
	</div>
{:else if item.type === 'edl'}
	<div class="cell edl" class:credits={calm}>
		<span class="tag">{tag('Tracklist · dieses Set')}</span>
		{#if calm}
			<ol>
				{#each reel as c}
					{@const [t, a] = c.label.split(' – ')}
					<li class:on={playing === c.id}><i>{t}</i><span>{a}</span></li>
				{/each}
			</ol>
		{:else}
		<table>
			<tbody>
				{#each reel as c, i}
					<tr class:on={playing === c.id}><td>{playing === c.id ? '▶' : String(i + 1).padStart(2, '0')}</td><td>{c.label}</td><td>{mmss(c.start)}</td><td>{mmss(c.end)}</td></tr>
				{/each}
			</tbody>
		</table>
		{/if}
	</div>
{:else if item.type === 'genres'}
	<GenreCube genres={site.genres ?? []} hold={item.hold ?? 2.4} label={tag('Top-Genre')} run={motion} />
{:else if item.type === 'ticker'}
	<div class="ticker" class:rev={item.reverse} class:still={!motion}><span style={item.tspeed ? `animation-duration:${item.tspeed}s` : ''}>{tickerText}{tickerText}</span></div>
{:else if item.type === 'reel'}
	<button class="reelbox" class:loud={reelSound} onclick={() => !editing && (reelSound = !reelSound)}
		aria-label="Ton {reelSound ? 'aus' : 'an'}">
		{#if live && reel.length}
			<VideoReel clips={reel} sound={reelSound} mood="dream" />
		{:else if reel.length}
			<div class="thumb" style="background-image:url(https://i.ytimg.com/vi/{reel[0].id}/hqdefault.jpg)"><span>{reel[0].label}</span></div>
		{/if}
		<span class="snd">{reelSound ? '♪' : '♪ Ton an'}</span>
	</button>
{:else if item.type === 'arrow'}
	<a class="cell arrow" class:back={item.href === '/'} href={resolve(item.href ?? '/zwei')} onclick={leave} aria-label={item.label ?? 'weiter'}>
		<span>{item.text ?? '→'}</span>
	</a>
{:else if item.type === 'dots'}
	<div class="dots" class:run={motion} aria-hidden="true"></div>
{/if}

<style>
	.win, .cell, .ticker, .dots, .thumb, .piece { position: absolute; inset: 0; }
	.piece { display: flex; background: #0b0a10; }
	.piece :global(.vbox) { flex: 1; min-height: 0; }
	.win { display: flex; flex-direction: column; background: #111; }
	.bar { display: flex; gap: 10px; align-items: center; height: 22px; flex: none; padding: 0 8px; overflow: hidden; white-space: nowrap;
		background: var(--paper); border-bottom: 1px solid var(--ink); color: var(--ink); font: 12px/1 ui-monospace, Menlo, monospace; }
	.bar i { font-style: normal; opacity: 0.55; }
	.bar u { text-decoration: none; font-weight: 700; }
	.bar em { margin-left: auto; font-style: normal; letter-spacing: 0.2em; }
	.rec { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--accent); animation: rec 1.2s steps(1) infinite; }
	.win.on .bar { background: var(--accent); color: #fff; }
	/* neuer Song: das Fenster kippt von unten rein (wie der Würfel) */
	.win.on { animation: flipin 0.8s cubic-bezier(0.2, 0.9, 0.3, 1.15); }
	@keyframes flipin { from { transform: perspective(900px) rotateX(-90deg); } to { transform: perspective(900px) rotateX(0deg); } }
	.win.on .rec { background: #fff; }
	@keyframes rec { 50% { opacity: 0; } }
	.win :global(.vbox) { flex: 1; min-height: 0; }
	/* Pixel-Raster über den Videos (Y2K-Bildschirm), an/aus im Editor */
	:global(.dither) .win::after { content: ''; position: absolute; inset: 22px 0 0 0; z-index: 3; pointer-events: none;
		background: radial-gradient(rgb(0 0 0 / 0.28) 0.7px, transparent 1px) 0 0 / 3px 3px; mix-blend-mode: multiply; }
	.thumb { position: relative; flex: 1; background: #111 center / cover no-repeat; }
	.thumb span { position: absolute; left: 0; bottom: 0; padding: 4px 8px; background: rgb(0 0 0 / 0.55); color: #fff; font-size: 13px; font-style: italic; }

	.cell { display: flex; flex-direction: column; justify-content: flex-end; gap: 4px; padding: 10px 12px; overflow: hidden; color: inherit; }
	.tag { position: absolute; top: 8px; left: 12px; font: 11px/1 ui-monospace, Menlo, monospace; text-transform: uppercase; letter-spacing: 0.08em; opacity: 0.7; }
	.num { font-size: clamp(30px, 3.6vw, 60px); line-height: 1; color: var(--accent); font-variant-numeric: tabular-nums; }
	.big .num { font-size: clamp(56px, 7.5vw, 128px); }
	.txt { font-size: 16px; line-height: 1.3; }

	.text { justify-content: flex-start; }
	.text p { margin: 0; font-size: 18px; line-height: 1.35; white-space: pre-wrap; }

	.mini { justify-content: center; align-items: flex-start; gap: 0; }
	.mini b { font-weight: 500; font-size: 20px; line-height: 1.1; font-variant-numeric: tabular-nums; }
	.mini small { font: 11px ui-monospace, Menlo, monospace; opacity: 0.6; text-transform: uppercase; }

	.sticker { justify-content: center; align-items: center; overflow: visible; }
	.sticker.pink { background: var(--accent); }
	.sticker.blue { background: var(--blue); }
	.sticker.none { background: transparent; }
	.fluid { position: absolute; inset: 0; padding: 0; background: #fff; overflow: hidden; }
	.sticker span { display: block; padding: 10px 14px; background: var(--paper); border: 1px solid var(--ink);
		box-shadow: 6px 6px 0 var(--blue); font-size: clamp(20px, 2.2vw, 34px);
		font-style: italic; color: var(--accent); text-align: center; }
	.sticker.blue span { box-shadow: 6px 6px 0 var(--accent); }

	.clock .hours { display: grid; grid-template-columns: repeat(6, 1fr); gap: 1px; background: var(--ink); border: 1px solid var(--ink); }
	.hours span { background: var(--paper); color: var(--ink); font: 12px/1.15 ui-monospace, Menlo, monospace; padding: 3px 4px; }
	.hours small { display: block; font-size: 9px; opacity: 0.6; }
	.hours span.peak { background: var(--ink); color: var(--paper); }
	.clock.run .hours span:not(.peak) { animation: lauf 3.6s steps(1) infinite; }
	@keyframes lauf { 0% { background: var(--accent); color: #fff; } 4.2% { background: var(--paper); color: var(--ink); } }

	.list { justify-content: flex-start; padding-top: 28px; }
	.list ol { list-style: none; margin: 0; padding: 0; }
	.list li { display: grid; grid-template-columns: 22px 1fr 60px 54px; gap: 8px; align-items: center;
		border-bottom: 1px solid rgb(0 0 0 / 0.15); padding: 4px 0; font-size: 15px; line-height: 1.15; }
	.list li b { font: 11px ui-monospace, Menlo, monospace; opacity: 0.6; }
	.list .who small { display: block; font-size: 11px; opacity: 0.6; font-style: italic; }
	.list .meter { height: 6px; background: rgb(0 0 0 / 0.1); }
	.list .meter i { display: block; height: 100%; background: var(--accent); transform-origin: left; }
	.list.run .meter i { animation: fill 6s ease-out infinite both; }
	@keyframes fill { 0% { transform: scaleX(0); } 22%, 100% { transform: scaleX(1); } }
	.list .p { font: 12px ui-monospace, Menlo, monospace; text-align: right; }

	.chart { justify-content: space-between; padding-top: 28px; }
	.bars { flex: 1; display: flex; align-items: flex-end; gap: 2px; }
	.bars i { flex: 1; background: currentColor; opacity: 0.85; transform-origin: bottom; }
	.bars i.on { background: var(--accent); opacity: 1; }
	.chart.run .bars i { animation: grow 5s cubic-bezier(0.3, 1.4, 0.5, 1) infinite both; }
	@keyframes grow { 0% { transform: scaleY(0); } 18%, 100% { transform: scaleY(1); } }
	.axis { display: flex; justify-content: space-between; font: 11px ui-monospace, Menlo, monospace; }
	.axis b { font-weight: 400; }

	.edl { justify-content: flex-start; padding-top: 28px; }
	.edl table { border-collapse: collapse; font: 12px/1.3 ui-monospace, Menlo, monospace; width: 100%; }
	.edl td { border-bottom: 1px dashed rgb(0 0 0 / 0.3); padding: 4px 4px 4px 0; }
	.edl td:nth-child(n + 3) { text-align: right; opacity: 0.7; }
	.edl tr.on { background: var(--accent); color: #fff; }
	/* Nacht: klein und rechtsbündig wie ein Abspann, ohne Zeiten und Linien */
	.credits { align-items: flex-end; text-align: right; }
	.credits .tag { left: auto; right: 12px; }
	.credits ol { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 9px; }
	.credits li { display: flex; flex-direction: column; opacity: 0.45; transition: opacity 0.8s ease; }
	.credits li i { font: italic 400 clamp(12px, 0.95vw, 15px)/1.2 var(--display); }
	.credits li span { font: 9px/1.4 ui-monospace, Menlo, monospace; text-transform: uppercase; letter-spacing: 0.08em; }
	.credits li.on { opacity: 1; }

	.ticker { overflow: hidden; white-space: nowrap; background: var(--accent); color: #fff; display: flex; align-items: center; font-size: 15px; letter-spacing: 0.08em; }
	.ticker span { display: inline-block; animation: tick 40s linear infinite; }
	.ticker.rev { background: var(--ink); color: var(--paper); }
	.ticker.rev span { animation-direction: reverse; animation-duration: 55s; }
	.ticker.still span { animation-play-state: paused; }
	@keyframes tick { from { transform: translateX(0); } to { transform: translateX(-50%); } }

	.dots { background: radial-gradient(var(--ink) 1.2px, transparent 1.4px) 0 0 / 12px 12px, var(--paper); }
	.dots.run { animation: dots 1.5s linear infinite; }
	@keyframes dots { to { background-position: 12px 0, 0 0; } }

	.reelbox { position: absolute; inset: 0; padding: 0; border: 0; background: #0b090c; cursor: pointer; font: inherit; color: inherit; }
	.reelbox .thumb { position: absolute; inset: 0; }
	.snd { position: absolute; right: 10px; bottom: 8px; z-index: 3; font: 12px/1 ui-monospace, Menlo, monospace; color: #fff; opacity: 0;
		transition: opacity 0.6s; letter-spacing: 0.06em; }
	.reelbox:hover .snd, .reelbox:not(.loud) .snd { opacity: 0.75; }

	/* Nacht: Fakt als Stern – leuchtet langsam auf, Klick öffnet ein kleines Pop-up mit Details */
	.wishcell { position: absolute; inset: 0; overflow: visible; padding: 0; } /* volle Kastenhöhe: Stern sitzt genau auf dem Linien-Ende */
	.wish { position: absolute; left: 50%; top: 50%; width: 0; height: 0; padding: 0; border: 0; background: none; cursor: pointer; }
	.wish::before { content: ''; position: absolute; inset: -24px; border-radius: 50%; } /* Klickfläche */
	.wish .star { position: absolute; left: 0; top: 0; width: clamp(22px, 2.1vw, 36px); height: auto; translate: -50% -50%;
		fill: #fff; filter: drop-shadow(0 0 2px #fff); animation: wish var(--tl) ease-in-out var(--tw) infinite; transition: scale 0.6s ease; pointer-events: none; }
	/* runder, weicher Schein statt eines Schattens in Sternform */
	.wish .halo { position: absolute; left: 0; top: 0; width: clamp(56px, 5vw, 90px); aspect-ratio: 1; translate: -50% -50%; border-radius: 50%;
		background: radial-gradient(circle, rgb(255 255 255 / 0.5) 0%, rgb(201 168 232 / 0.35) 20%, rgb(201 168 232 / 0.12) 45%, transparent 70%);
		animation: halo var(--tl) ease-in-out var(--tw) infinite; pointer-events: none; }
	.wish:hover .star, .wish:focus-visible .star, .open .wish .star { scale: 1.2; }
	.wish:focus-visible { outline: none; }
	.wish:focus-visible .halo { box-shadow: 0 0 0 1px rgb(201 168 232 / 0.7); }
	@keyframes wish { 0%, 100% { opacity: 0.55; transform: scale(0.85) rotate(0deg); } 50% { opacity: 1; transform: scale(1.1) rotate(12deg); } }
	@keyframes halo { 0%, 100% { opacity: 0.4; scale: 0.85; } 50% { opacity: 1; scale: 1.08; } }

	/* Pop-up: kein Kasten, sondern ein weicher Nebel, in dem die Schrift leuchtet */
	.pop { position: absolute; left: calc(50% + 26px); top: calc(50% - 40px); z-index: 5; width: 280px; box-sizing: border-box;
		display: flex; flex-direction: column; gap: 4px; padding: 26px 30px 30px; text-align: left; cursor: auto;
		color: #f3ede2; text-shadow: 0 0 12px rgb(201 168 232 / 0.45); animation: pop 1.1s ease both; isolation: isolate; }
	/* Nebel: verwischt, was dahinter liegt (auch Videos), und läuft weich aus */
	.pop::before { content: ''; position: absolute; inset: -30px; z-index: -1;
		background: radial-gradient(ellipse at 50% 50%, rgb(22 18 44 / 0.9) 0%, rgb(28 22 56 / 0.8) 50%, rgb(40 30 80 / 0.4) 70%, transparent 82%);
		backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
		mask-image: radial-gradient(ellipse at 50% 50%, #000 52%, transparent 76%); -webkit-mask-image: radial-gradient(ellipse at 50% 50%, #000 52%, transparent 76%); }
	.toleft .pop { left: auto; right: calc(50% + 26px); text-align: right; align-items: flex-end; }
	.up .pop { top: auto; bottom: calc(50% - 40px); }
	@keyframes pop { from { opacity: 0; filter: blur(8px); translate: 0 8px; } }
	.pop .tag { position: static; font: italic 400 13px/1 var(--display); letter-spacing: 0.18em; text-transform: lowercase; opacity: 0.7; }
	.pop .num { font: italic 300 clamp(38px, 3.2vw, 54px)/1 var(--display); color: #e6d4f7; text-shadow: 0 0 18px rgb(201 168 232 / 0.8); margin-top: 4px; }
	.pop .txt { font: italic 16px/1.3 var(--display); opacity: 0.85; }
	.pop .more { margin: 8px 0 0; font: italic 400 15px/1.45 var(--display); opacity: 0.8; }
	.pop .close { position: absolute; top: 6px; right: 14px; border: 0; background: none; color: inherit; font: 300 22px/1 var(--display); opacity: 0.4; cursor: pointer; padding: 4px; text-shadow: none; }
	.toleft .pop .close { right: auto; left: 14px; }
	.pop .close:hover { opacity: 0.9; }
	/* Balken als feine Lichtspuren mit einem kleinen Stern am Ende */
	.bars { list-style: none; margin: 10px 0 0; padding: 0; display: flex; flex-direction: column; gap: 6px; width: 100%; }
	.bars li { width: 100%; display: grid; grid-template-columns: 74px 1fr 44px; align-items: center; gap: 8px; font: italic 13px/1 var(--display); text-align: left; }
	.bars .l { opacity: 0.7; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
	.bars .s { text-align: right; opacity: 0.85; }
	.bars .b { position: relative; height: 1px; background: linear-gradient(90deg, rgb(201 168 232 / 0.1), rgb(230 212 247 / 0.9));
		width: calc(var(--v) * 100%); animation: trail 1.2s ease calc(0.3s + var(--i) * 0.08s) both; }
	.bars .b::after { content: ''; position: absolute; right: -2px; top: 50%; width: 4px; height: 4px; translate: 0 -50%; border-radius: 50%;
		background: #fff; box-shadow: 0 0 6px 2px rgb(201 168 232 / 0.8); }
	@keyframes trail { from { width: 0; opacity: 0; } }
	@media (prefers-reduced-motion: reduce) { .wish .star, .wish .halo, .bars .b, .pop { animation: none; } }
	.skycell { position: absolute; inset: 0; padding: 0; overflow: visible; pointer-events: none; }
	.arrow { justify-content: center; align-items: center; text-decoration: none; color: var(--fg, inherit); cursor: pointer; }
	.arrow span { font-size: clamp(22px, 2.4vw, 40px); line-height: 1; transition: transform 0.3s ease; }
	.arrow:hover span { transform: translateX(6px); }
	.arrow.back:hover span { transform: translateX(-6px); }
	.arrow:focus-visible { outline: 2px solid var(--accent); outline-offset: -4px; }

	@media (prefers-reduced-motion: reduce) {
		.ticker span, .rec, .clock.run .hours span, .list.run .meter i, .chart.run .bars i, .dots.run { animation: none !important; }
	}
</style>
