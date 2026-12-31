export const styles = `
@font-face {
  font-family: Inter;
  font-weight: 100 900;
  font-display: swap;
  src: url(/_saturday/files/fonts/inter-latin.woff2) format('woff2');
}
*, ::before, ::after { box-sizing: border-box; }
html { scroll-behavior: smooth; background: #000; color: #fff; line-height: 1.5; -webkit-text-size-adjust: 100%; -webkit-tap-highlight-color: transparent; }
body { margin: 0; font-family: Inter, Arial, sans-serif; overflow-x: hidden; }
h1, h2, h3, p { margin: 0; font-size: inherit; font-weight: inherit; }
a { color: inherit; text-decoration: none; }
a:focus-visible, button:focus-visible { outline: 2px solid #fff; outline-offset: 4px; }
img, svg, iframe { display: block; }
img { max-width: 100%; height: auto; }
iframe { border: 0; }
.icon { width: 1.5rem; height: 1.5rem; flex: none; transition: opacity .15s; }
.icon.small { width: 1rem; height: 1rem; }
.icon-link:hover, .home:hover { opacity: .5; }
.icon-link, .home { transition: opacity .15s; }
.wide { max-width: 80rem; margin-inline: auto; }
.sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.display { font-size: 4rem; font-weight: 700; line-height: 1; }

.banner { display: flex; align-items: center; justify-content: center; gap: .5rem; padding: .25rem 0; background: #fff; color: #000; font-weight: 500; }
.banner > *, .edit > * { transition: opacity .15s; }
.banner:hover > *, .edit:hover > * { opacity: .5; }

.nav-bar { position: relative; display: flex; align-items: center; justify-content: center; height: 4.5rem; padding: .5rem 1rem 0; }
.home { position: absolute; left: 1rem; border-radius: 50%; }
.home svg { width: 2.5rem; height: 2.5rem; }
.nav-links { display: none; gap: 1rem; margin-right: 1.5rem; }
.nav-links a, .menu a { border-radius: .375rem; padding: .5rem .75rem; font-size: .875rem; line-height: 1.25rem; font-weight: 500; transition: background-color .15s; }
.nav-links a:hover, .menu a:hover, .menu-button:hover { background: #404040; }
.nav-bar .icon-link { padding: .25rem; }
.menu-button { position: absolute; right: 1rem; padding: .5rem; border: 0; border-radius: .375rem; background: none; color: inherit; cursor: pointer; }
.menu-button .close, .menu-button[aria-expanded=true] .open { display: none; }
.menu-button[aria-expanded=true] .close { display: block; }
.menu { position: absolute; z-index: 1; width: 100%; height: 100%; min-height: 100vh; padding: .5rem .5rem .75rem; background: #000; }
.menu[hidden] { display: none; }
.menu a { display: block; margin-bottom: .25rem; font-size: 1rem; line-height: 1.5rem; }

main { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6rem; padding: 4rem 1rem 1rem; }
section { width: 100%; }
.hero { display: grid; gap: 4rem; }
.hero h1 { margin-bottom: 1rem; }
.hero p { max-width: 24rem; margin-bottom: 4rem; font-size: 1.25rem; line-height: 1.75rem; }
.play { display: inline-flex; align-items: center; gap: 1rem; margin-bottom: 2rem; padding: .5rem 1rem; border-radius: 99px; background: #fff; color: #000; font-weight: 700; transition: opacity .15s; }
.play:hover { opacity: .5; }
.socials { display: flex; align-items: center; gap: 1rem; }

.cards { display: grid; gap: 4rem; }
.card { display: flex; flex-direction: column; gap: 3rem; }
.card-image { position: relative; }
.card-image::after { content: ''; position: absolute; inset: 0; background: linear-gradient(to top, #000, transparent 50%); }
.card h2 { position: absolute; z-index: 1; bottom: -1rem; margin: 0 1rem; font-size: 3rem; line-height: 1; font-weight: 700; }
.card p { flex: 1; margin: 0 1rem; font-size: .875rem; line-height: 1.25rem; }
.card-link { display: flex; align-items: center; gap: 1rem; margin: 0 1rem; }
.card-link .icon { transition: transform .15s; }
.card:hover .card-link .icon { transform: translateX(1rem); }

.schedule h2 { margin-bottom: 4rem; text-align: center; }
.days { display: flex; gap: 1rem; overflow-x: auto; scrollbar-width: none; }
.days::-webkit-scrollbar { display: none; }
.day { flex: 1; padding: 1rem; border: 1px solid #262626; border-radius: .75rem; }
.day h3 { font-weight: 700; }
.slot { min-width: 12rem; margin-top: 1rem; padding: 1rem; border: 1px solid #404040; border-radius: .5rem; background: #262626; }
.slot h4 { margin: 0 0 .5rem; font-size: .875rem; line-height: 1.25rem; font-weight: 400; }
.slot p { margin-bottom: .5rem; padding-bottom: 1rem; color: #a3a3a3; font-size: .875rem; line-height: 1.25rem; }
.label { display: inline-block; margin: 0 .375rem 0 0; padding: .25rem .75rem; border: 1px solid; border-radius: 99px; font-size: .75rem; line-height: 1rem; white-space: nowrap; }
.label + .label { margin-top: .5rem; }
.neutral { background: rgb(82 82 82 / .5); border-color: #e5e5e5; color: #fff; }
.orange { background: rgb(154 52 18 / .5); border-color: #fb923c; color: #fdba74; }
.yellow { background: rgb(133 77 14 / .5); border-color: #facc15; color: #facc15; }
.green { background: rgb(22 101 52 / .5); border-color: #4ade80; color: #4ade80; }
.purple { background: rgb(107 33 168 / .5); border-color: #c084fc; color: #d8b4fe; }
.blue { background: rgb(30 64 175 / .5); border-color: #60a5fa; color: #93c5fd; }
.red { background: rgb(153 27 27 / .5); border-color: #f87171; color: #fca5a5; }

footer { display: grid; gap: 1rem; margin-top: 6rem; padding: 2rem max(2rem, env(safe-area-inset-right)) calc(2rem + env(safe-area-inset-bottom)); background: #262626; text-align: center; font-size: .875rem; line-height: 1.25rem; }
.edit { display: inline-flex; align-items: center; gap: .5rem; }

/* The banner starts above the screen, where the observer below can't see it, so it comes in by itself. */
@keyframes drop { from { opacity: 0; transform: translateY(-75px); } }
.banner { animation: drop .5s ease-out .8s backwards; }

/* Things slide or fade in as they're scrolled to. Without JavaScript they're just there. */
.js [data-in] { opacity: 0; transition: opacity .5s ease-out, transform .5s ease-out; transition-delay: var(--delay, 0s); }
.js [data-in=up] { transform: translateY(75px); }
.js [data-in].seen { opacity: 1; transform: none; }
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .banner { animation: none; }
  .js [data-in] { opacity: 1; transform: none; transition: none; }
}

@media (min-width: 640px) {
  .nav-bar { justify-content: flex-end; }
  .nav-links { display: flex; }
  .menu, .menu-button { display: none; }
  .hero { gap: 2rem; }
  .actions { display: flex; gap: 2rem; }
  .play { margin-bottom: 0; }
}
@media (min-width: 768px) {
  .home svg { width: 3.5rem; height: 3.5rem; }
  .hero { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  footer { display: flex; justify-content: space-between; }
}
@media (min-width: 1024px) {
  .display { font-size: 5rem; }
  main { padding-top: 8rem; }
  .hero h1 { margin-bottom: 2rem; }
  .cards { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
`
