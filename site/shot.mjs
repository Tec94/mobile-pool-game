// The page of runout.win/shot/<id> (worker.js serves it): a shot from src/shots.mjs on the page's table, and the preview a
// chat app builds from it. ?n= = the tries the sender took, a number and nothing else, so no one's text travels under this name.
import { made, SHOTS } from './src/shots.mjs';

const CSP = "default-src 'none'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self'; connect-src 'self' https://cloudflareinsights.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
export const shotAt = id => SHOTS.find(s => s.id === id);
export function shotPage(shot, query, ref) {
  const n = /^[1-9]\d?$/.test(query.get('n') ?? '') ? +query.get('n') : 0, url = `https://runout.win/shot/${shot.id}`, next = SHOTS[(SHOTS.indexOf(shot) + 1) % SHOTS.length];
  const title = n ? `${shot.name} ${made(n)} Can you?` : `${shot.name} Can you make this shot?`, keep = ref ? `?ref=${ref}` : '';
  return new Response(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${shot.name} A pool shot to make in your browser · Runout</title>
<meta name="description" content="${shot.say} Real physics, free, nothing to install.">
<meta name="theme-color" content="#0E1B19">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${shot.say} Play it in your browser.">
<meta property="og:image" content="${url}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A pool table set for the shot. ${shot.say}">
<meta property="og:url" content="${url}${n ? `?n=${n}` : ''}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Runout">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${url}">
<link rel="icon" href="/icon.png">
<link rel="apple-touch-icon" href="/icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,800&family=Instrument+Sans:wght@400..700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css">
</head>
<body class="shot" data-shot="${shot.id}">
<header class="bar"><a class="brand" href="/"><img src="/icon.png" alt="" width="36" height="36"> Runout</a></header>
<main class="wrap">
<h1><span>${shot.name}</span> <span id="say" role="status">${n ? `${made(n)} Your turn.` : 'Your turn.'}</span></h1>
<div class="rig"><canvas id="felt" aria-hidden="true"></canvas><canvas id="table" role="img" aria-label="${shot.say}"></canvas></div>
<div class="desk">
<form class="console slab" id="controls">
<label class="cell"><span>Aim</span><div class="dial" id="dial" role="slider" tabindex="0" aria-label="Aim" aria-valuemin="0" aria-valuemax="360"></div></label>
<label class="cell"><span>Power</span><input id="power" type="range" min="0.1" max="1" step="0.01"></label>
<button class="slab gold go"><b>Shoot</b></button>
</form>
<div class="end" id="end" hidden>
<button type="button" class="slab gold go" id="send"><b>Send this shot</b></button>
<a class="slab cream go" href="/shot/${next.id}${keep}"><b>Next shot</b></a>
<a class="slab go" id="full" href="/get${keep}"><b>Play the full game</b></a>
</div>
</div>
<noscript><p>The table runs on JavaScript: turn it on to play the shot.</p></noscript>
</main>
<script type="module" src="/shot.js"></script>
</body>
</html>
`, { headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': CSP, 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'strict-transport-security': 'max-age=31536000' } });
}
