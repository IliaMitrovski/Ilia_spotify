// Online-Fassung ohne YouTube: spielt eigene, kurze Ausschnitte (static/clips/<id>.mp4) ab und
// bietet dieselben Befehle wie der YouTube-Player (mute, seekTo, playVideo …), damit VideoBox
// unverändert bleiben kann. Jede Datei beginnt bei OFFSET[id] Sekunden des Originalvideos.
import { asset } from '$app/paths';
import OFFSET from './clips.json';

// Schalter: nur beim Online-Build gesetzt (VITE_CLIPS=1), lokal läuft weiter YouTube
export const useClips = import.meta.env.VITE_CLIPS === '1';
export const STATE = { PLAYING: 1, PAUSED: 2, BUFFERING: 3 };

export class ClipPlayer {
	constructor(host, { videoId, playerVars = {}, events = {} }) {
		this.off = OFFSET[videoId] ?? 0;
		const v = (this.v = document.createElement('video'));
		v.src = asset(`/clips/${videoId}.mp4`);
		v.muted = true;
		v.playsInline = true;
		v.preload = 'auto';
		v.setAttribute('playsinline', '');
		v.setAttribute('muted', '');
		v.style.cssText = 'object-fit:cover;display:block'; // Größe + Anschnitt wie beim YouTube-Player (VideoBox-CSS)
		host.replaceWith(v);
		const fire = (data) => events.onStateChange?.({ data, target: this });
		v.addEventListener('playing', () => fire(STATE.PLAYING));
		v.addEventListener('pause', () => fire(STATE.PAUSED));
		v.addEventListener('waiting', () => fire(STATE.BUFFERING));
		v.addEventListener(
			'loadedmetadata',
			() => {
				if (playerVars.start != null) this.seekTo(playerVars.start);
				events.onReady?.({ target: this });
				if (playerVars.autoplay) this.playVideo();
			},
			{ once: true }
		);
	}
	playVideo() {
		this.v.play().catch(() => {});
	}
	pauseVideo() {
		this.v.pause();
	}
	seekTo(t) {
		this.v.currentTime = Math.max(0, t - this.off);
	}
	getCurrentTime() {
		return this.v.currentTime + this.off;
	}
	getPlayerState() {
		return this.v.paused ? STATE.PAUSED : STATE.PLAYING;
	}
	mute() {
		this.v.muted = true;
	}
	unMute() {
		this.v.muted = false;
	}
	isMuted() {
		return this.v.muted;
	}
	setVolume(x) {
		this.v.volume = Math.min(1, Math.max(0, x / 100));
	}
	getVolume() {
		return Math.round(this.v.volume * 100);
	}
	unloadModule() {}
	destroy() {
		this.v.pause();
		this.v.removeAttribute('src');
		this.v.load();
		this.v.remove();
	}
}
