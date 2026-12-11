// Tab-Icon: tagsüber pinker Stern, nachts dunkelblauer Stern.
// Der Link wird jedes Mal neu angelegt (mit Versionsnummer) – sonst zeigt der Browser
// nach einem Seitenwechsel gern wieder ein altes, zwischengespeichertes Icon.
import { asset } from '$app/paths';

export function setIcon(mode) {
	const href = `${asset(`/star-${mode === 'night' ? 'night' : 'day'}.svg`)}?v=3`;
	const old = document.querySelectorAll('link[rel~="icon"]');
	if (old.length === 1 && old[0].getAttribute('href') === href) return;
	old.forEach((l) => l.remove());
	const link = document.createElement('link');
	link.rel = 'icon';
	link.type = 'image/svg+xml';
	link.href = href;
	document.head.appendChild(link);
}
