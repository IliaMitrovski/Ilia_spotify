<script>
	// Ein Kasten im Zeitschriften-Raster: EIN offizielles YouTube-Video, das einen kurzen
	// Ausschnitt in Schleife spielt (eingebettet, nichts wird heruntergeladen).
	// Stumm; Klick auf den Kasten schaltet den Ton an (und alle anderen Kästen stumm).
	// Der Player startet erst, wenn der Kasten ins Bild kommt (danach läuft er stumm weiter).
	// Playlist: Ist der Ton an und der Ausschnitt zu Ende, wandert der Ton zum nächsten Video (next).
	//
	// Zwei Player pro Kasten: YouTube blendet nach jedem Zurückspulen (seekTo) für 2–3 s ein großes
	// Play/Pause-Symbol in die Mitte. Darum wird das sichtbare Video nie gespult. Der verdeckte zweite
	// Player spult PREP s vor dem Ende auf (Einstieg − PREP), spielt stumm vor (das Symbol verschwindet
	// in der Zeit) und ist genau am Ende beim Einstieg – dann wird umgeschaltet.
	import { onMount } from 'svelte';
	import { useClips, ClipPlayer, STATE } from './clipPlayer.js';

	let { id, start = 0, end = 20, label = '', mood = 'day', next = null, zoom = null, delay = 0 } = $props();
	// zoom: stärker anschneiden, z. B. bei Videos mit eingebauten schwarzen Balken (Standard 1,35)

	// mood 'dream' (Seite zwei): der Ton blendet beim Weitergeben weich über (FADE s) statt hart umzuschalten.
	// svelte-ignore state_referenced_locally
	const FADE = mood === 'dream' ? 3 : 0;
	const LEAD = useClips ? 0.5 : 4; // Vorlauf beim ersten Start, damit YouTubes Start-Einblendung nicht zu sehen ist
	// YouTube springt beim Start oft auf ein späteres Schlüsselbild – deshalb erst zeigen, wenn das Video HIDE ms am Stück läuft.
	const HIDE = useClips ? 400 : 3800; // eigene Clips haben keine YouTube-Einblendung
	const PREP = 6; // so viele Sekunden vor dem Ende startet der verdeckte Player seinen Vorlauf
	const CUE = 4.5; // so viele Sekunden vor der Ton-Übergabe bereitet das nächste Video seinen Einstieg vor

	let box;
	const hosts = [null, null];
	const players = [null, null];
	const since = [0, 0]; // seit wann der jeweilige Player ohne Unterbrechung läuft (0 = gerade nicht)
	const CLEAN = useClips ? 0 : 3000; // so lange muss der verdeckte Player laufen, bevor er gezeigt wird (YouTube-Symbol ist dann weg)
	let active = $state(0); // welcher Player gerade oben liegt
	const P = () => players[active];
	const other = () => players[1 - active];

	let ready = $state(false);
	let veiled = $state(false); // nach einem Notfall-Spulen kurz das Vorschaubild zeigen (YouTube-Symbol verdecken)
	let loud = $state(false);
	let timer, rampT;
	let playingSince = 0;
	let started = false;
	let pendingLoud = false; // Ton kam an, bevor der Player geladen war
	let cued = false; // Ton-Übergabe an das nächste Video schon angekündigt
	let prepped = false; // verdeckter Player läuft auf den Einstieg zu
	let swapOnSound = false; // verdeckter Player wurde fürs Ton-Übernehmen vorbereitet
	let fading = null; // Player, der gerade ausblendet (nicht vorzeitig anhalten)

	function ramp(p, to, sec, done) {
		clearInterval(rampT);
		const from = p?.getVolume?.() ?? 0;
		const n = Math.max(1, Math.round(sec * 20));
		let k = 0;
		rampT = setInterval(() => {
			k += 1;
			p?.setVolume?.(Math.round(from + ((to - from) * k) / n));
			if (k >= n) {
				clearInterval(rampT);
				done?.();
			}
		}, 50);
	}
	function soundOn() {
		const p = P();
		p.unMute();
		if (FADE) {
			p.setVolume(0);
			ramp(p, 100, FADE);
		} else p.setVolume(100);
	}
	function soundOff(wasLoud) {
		const p = P();
		other()?.mute?.();
		if (FADE && wasLoud) {
			fading = p;
			ramp(p, 0, FADE, () => {
				p?.mute?.();
				if (fading === p) fading = null;
				if (p !== P()) p?.pauseVideo?.();
			});
		} else {
			clearInterval(rampT);
			p.mute();
		}
	}

	// Umschalten auf den verdeckten Player (der gerade beim Einstieg ist)
	function swap() {
		const old = P(), nxt = other();
		if (!nxt?.getCurrentTime) return false;
		if (loud) {
			nxt.unMute();
			nxt.setVolume(old.getVolume?.() ?? 100);
			old.mute();
		}
		active = 1 - active;
		if (fading !== old) old.pauseVideo?.(); // pausieren spart Rechenzeit; das Symbol sieht man hinten nicht
		prepped = false;
		swapOnSound = false;
		return true;
	}
	// verdeckten Player so starten, dass er in `inSec` Sekunden beim Einstieg ist
	function prep(inSec) {
		const o = other();
		if (!o?.seekTo) return false;
		o.mute();
		o.seekTo(Math.max(0, start - inSec), true);
		since[1 - active] = 0; // nach dem Spulen zeigt YouTube kurz sein Symbol
		o.playVideo();
		prepped = true;
		return true;
	}

	function boot() {
		if (started) return;
		started = true;
		if (useClips) create(0, true);
		else loadApi().then(() => create(0, true));
	}

	function loadApi() {
		if (window.YT?.Player) return Promise.resolve();
		return new Promise((resolve) => {
			const prev = window.onYouTubeIframeAPIReady;
			window.onYouTubeIframeAPIReady = () => {
				prev?.();
				resolve();
			};
			if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
				const s = document.createElement('script');
				s.src = 'https://www.youtube.com/iframe_api';
				document.head.appendChild(s);
			}
		});
	}

	function create(k, first) {
		const pl = new (useClips ? ClipPlayer : window.YT.Player)(hosts[k], {
			videoId: id,
			host: 'https://www.youtube-nocookie.com',
			playerVars: {
				autoplay: first ? 1 : 0, mute: 1, controls: 0, playsinline: 1, rel: 0, modestbranding: 1,
				iv_load_policy: 3, disablekb: 1, fs: 0, cc_load_policy: 0,
				start: Math.max(0, Math.floor(start - (first ? LEAD : PREP))) // YouTube nimmt hier nur ganze Sekunden
			},
			events: {
				onReady: (e) => {
					players[k] = e.target;
					e.target.mute();
					if (!first) return;
					e.target.playVideo();
					if (pendingLoud) {
						pendingLoud = false;
						soundOn();
					}
				},
				onStateChange: (e) => {
					const YTS = useClips ? STATE : window.YT.PlayerState;
					if (e.data === YTS.PLAYING) since[k] ||= performance.now();
					else since[k] = 0;
					if (k === active && !ready) {
						if (e.data === YTS.PLAYING && !playingSince) playingSince = performance.now();
						if (e.data !== YTS.PLAYING) playingSince = 0; // Puffern = Leiste kommt wieder
					}
					if (e.data === YTS.PLAYING) {
						try {
							e.target.unloadModule?.('captions');
							e.target.unloadModule?.('cc');
						} catch {}
					}
				}
			}
		});
		if (first) players[0] = pl;
		if (import.meta.env.DEV) (window.__vb ??= {})[id] = players; // nur zum Testen
		if (first) timer = setInterval(tick, 100);
	}

	function tick() {
		const p = P();
		const t = p?.getCurrentTime?.();
		if (t == null) return;
		// Spielposition des lauten Videos melden – der Strang pulsiert im Takt (BPM aus scenes.js)
		if (loud) window.dispatchEvent(new CustomEvent('videobox-time', { detail: { id, t, start } }));
		if (!ready && t >= start && playingSince && performance.now() - playingSince > HIDE) {
			ready = true;
			window.dispatchEvent(new CustomEvent('videobox-ready', { detail: id }));
			// zweiten Player erst jetzt laden, dann ruckelt der Start nicht. Liegt der Kasten in der noch
			// unsichtbaren, vorgeladenen Nachtseite: erst wenn sie eingeblendet wird (spart Rechenzeit auf Seite 1)
			if (box.closest('.night:not(.on)') && !window.__nightShown) window.addEventListener('night-show', () => setTimeout(() => create(1, false), 1500), { once: true });
			else setTimeout(() => create(1, false), 1500);
		}
		// Ton-Übergabe ankündigen: das nächste Video bereitet seinen Einstieg vor
		if (loud && next && next !== id && !cued && t >= end - FADE - CUE) {
			cued = true;
			window.dispatchEvent(new CustomEvent('videobox-cue', { detail: { id: next, lead: CUE } }));
		}
		// weiche Übergabe: der nächste blendet schon ein, während dieser hier ausklingt
		if (FADE && loud && next && next !== id && t >= end - FADE)
			window.dispatchEvent(new CustomEvent('videobox-sound', { detail: next }));
		// Schleife vorbereiten: verdeckter Player läuft auf den Einstieg zu
		if (!prepped && t >= end - PREP && t < end) prep(end - t);
		// Ton ist angekündigt und der verdeckte Player läuft schon auf den Einstieg zu: bis der Ton kommt
		// einfach stumm weiterlaufen lassen (sonst würde der Song nicht am Einstieg beginnen)
		if (t >= end && swapOnSound && t < end + CUE + 2) return;
		// Der verdeckte Player läuft noch nicht lange genug (Titel/Pause-Symbol wären zu sehen):
		// das sichtbare Video läuft einfach ein paar Sekunden weiter.
		const waited = t - end;
		if (t >= end && other()?.getCurrentTime && waited < 8 && (!since[1 - active] || performance.now() - since[1 - active] < CLEAN)) {
			if (!prepped) prep(1);
			return;
		}
		if (t >= end) {
			const handOver = !FADE && loud && next && next !== id;
			const late = other()?.getCurrentTime && (!since[1 - active] || performance.now() - since[1 - active] < CLEAN);
			if (late) {
				// nach 8 s immer noch nicht sauber: Wechsel hinter dem Vorschaubild
				veiled = true;
				setTimeout(() => (veiled = false), 3000);
			}
			if (!swap()) {
				// Notlösung, falls der zweite Player noch nicht geladen ist: spulen und das Symbol kurz verdecken
				p.seekTo(start, true);
				veiled = true;
				setTimeout(() => (veiled = false), 3000);
			}
			if (handOver) window.dispatchEvent(new CustomEvent('videobox-sound', { detail: next }));
			cued = false;
		}
	}

	function toggleSound() {
		if (!P()?.unMute) return;
		window.dispatchEvent(new CustomEvent('videobox-sound', { detail: loud ? null : id }));
	}

	onMount(() => {
		const onSound = (e) => {
			if (!P()?.mute) {
				pendingLoud = e.detail === id;
				loud = pendingLoud;
				if (pendingLoud) boot();
				return;
			}
			const wasLoud = loud;
			if (e.detail === id) {
				if (!loud && swapOnSound) swap(); // vorbereiteter Player ist beim Einstieg – ohne Spulen übernehmen
				loud = true;
				cued = false;
				soundOn();
			} else {
				swapOnSound = false;
				loud = false;
				soundOff(wasLoud);
			}
		};
		window.addEventListener('videobox-sound', onSound);
		const onCue = (e) => {
			if (e.detail.id !== id) return;
			if (!P()?.seekTo) return boot();
			if (prep(e.detail.lead)) swapOnSound = true;
		};
		window.addEventListener('videobox-cue', onCue);

		const io = new IntersectionObserver(
			([entry]) => {
				// nur beim ersten Sichtbarwerden starten – danach NICHT pausieren,
				// sonst blendet YouTube beim Weiterspielen sein Overlay ein
				if (!entry.isIntersecting) return;
				// vorgeladene, noch unsichtbare Nacht: nur das erste Video läuft vor, die übrigen starten
				// erst beim Einblenden (sonst laufen auf Seite 1 zu viele Player und es ruckelt)
				if (delay && box.closest('.night:not(.on)'))
					window.addEventListener('night-show', () => setTimeout(boot, delay / 3), { once: true });
				else if (delay) setTimeout(boot, delay);
				else boot();
			},
			{ rootMargin: '200px' }
		);
		io.observe(box);
		// Im Hintergrund pausiert YouTube – beim Zurückkommen weiterspielen
		const wake = () => document.visibilityState === 'visible' && P()?.getPlayerState?.() === 2 && P().playVideo();
		document.addEventListener('visibilitychange', wake);
		return () => {
			document.removeEventListener('visibilitychange', wake);
			io.disconnect();
			window.removeEventListener('videobox-sound', onSound);
			window.removeEventListener('videobox-cue', onCue);
			clearInterval(timer);
			clearInterval(rampT);
			players.forEach((p) => p?.destroy?.());
		};
	});
</script>

<button class="vbox {mood}" class:ready class:veiled class:loud bind:this={box} onclick={toggleSound}
	style="{zoom ? `--zoom:${zoom};` : ''}--poster:url(https://i.ytimg.com/vi/{id}/mqdefault.jpg)"
	aria-label="{label} – Ton {loud ? 'aus' : 'an'}">
	<div class="frame">
		<div class="layer" class:on={active === 0}><div bind:this={hosts[0]}></div></div>
		<div class="layer" class:on={active === 1}><div bind:this={hosts[1]}></div></div>
	</div>
	<span class="label">{label}</span>
	<span class="sound">{loud ? '♪ an' : '♪ aus'}</span>
</button>

<style>
	.vbox {
		position: relative;
		display: block;
		width: 100%;
		height: 100%;
		min-height: 180px;
		padding: 0;
		border: 0;
		overflow: hidden;
		container-type: size; /* cq-Einheiten fürs Zuschneiden des Videos */
		background: #111;
		cursor: pointer;
		font: inherit;
		color: inherit;
		text-align: left;
	}
	.frame {
		position: absolute;
		inset: 0;
		opacity: 0;
		transition: opacity 0.8s ease;
		isolation: isolate; /* die zwei Player-Ebenen bleiben unter Titel und Ton-Schild */
	}
	.ready .frame { opacity: 1; }
	.ready.veiled .frame { opacity: 0; }
	/* zwei Player übereinander: der aktive liegt oben und verdeckt den, der gerade vorläuft */
	.layer { position: absolute; inset: 0; z-index: 1; }
	.layer.on { z-index: 2; }
	/* Video füllt den Kasten (zuschneiden wie object-fit: cover) */
	.frame :global(iframe),
	.frame :global(video) {
		position: absolute;
		top: 50%;
		left: 50%;
		width: max(100cqw, 177.78cqh);
		height: max(100cqh, 56.25cqw);
		transform: translate(-50%, -50%) scale(var(--zoom, 1.35)); /* Ränder + YouTube-Logo abschneiden */
		border: 0;
		pointer-events: none;
	}
	.night .frame { filter: blur(1px) saturate(0.55) brightness(0.65) contrast(0.9); }
	.night::after {
		content: '';
		position: absolute;
		inset: 0;
		background: radial-gradient(ellipse at 50% 40%, #8f95e0, #2a2450 85%);
		mix-blend-mode: color;
		opacity: 0.55;
		pointer-events: none;
	}
	.day .frame { filter: saturate(1.12) contrast(1.04) brightness(1.05); }
	/* Seite zwei: kleine Bildstücke einer Collage – weich, etwas ausgeblichen, Titel nur beim Drüberfahren */
	/* Vorschaubild steht sofort da, das Video blendet darüber ein */
	.dream { min-height: 0; background: #0b0a10; }
	.vbox::before { content: ''; position: absolute; inset: 0; background: var(--poster) center / cover no-repeat; transform: scale(var(--zoom, 1.35)); }
	.dream::before { filter: saturate(0.85) brightness(0.8) blur(2px); }
	.dream .frame { filter: saturate(0.85) brightness(0.95) contrast(0.94); transition: opacity 2.4s ease; }
	.dream .label, .dream .sound { font: 11px/1.2 ui-monospace, Menlo, monospace; background: rgb(18 16 26 / 0.7); color: #e9dfd2;
		opacity: 0; transition: opacity 0.5s; letter-spacing: 0.04em; }
	.dream .label { font-style: normal; }
	.dream:hover .label, .dream:hover .sound, .dream:focus-visible .label { opacity: 1; }
	.dream.loud .sound { opacity: 0; }
	.label, .sound {
		position: absolute;
		z-index: 2;
		font-size: 13px;
		line-height: 1.2;
		padding: 4px 8px;
		background: rgb(0 0 0 / 0.55);
		color: #fff;
	}
	.label { left: 0; bottom: 0; font-style: italic; }
	.sound { right: 0; top: 0; opacity: 0; transition: opacity 0.2s; }
	.vbox:hover .sound, .vbox:focus-visible .sound, .loud .sound { opacity: 1; }
	.vbox:focus-visible { outline: 3px solid var(--rose); outline-offset: 2px; }
</style>
