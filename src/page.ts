import { cards, description, labels, links, nav, schedule, socials, spotifyShowId } from './content'
import { icon, logo } from './icons'
import { styles } from './styles'

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

const file = (key: string) => `/_saturday/files/${key}`

const navLinks = nav.map((l) => `<a href="${esc(l.href)}">${esc(l.name)}</a>`).join('')

const header = `
<a class="banner" href="${links.patreon}" data-in="down" style="--delay:.8s">
  <span>Support us directly on Patreon</span>${icon('patreon', 'small')}
</a>
<nav data-in="fade" aria-label="Main">
  <div class="nav-bar wide">
    <a class="home" href="/" aria-label="Home">${logo}</a>
    <div class="nav-links">${navLinks}</div>
    <a class="icon-link" href="${links.patreon}" aria-label="Patreon">${icon('patreon')}</a>
    <button class="menu-button" type="button" aria-expanded="false" aria-controls="menu" aria-label="Main menu">
      <span class="open">${icon('bars')}</span><span class="close">${icon('xmark')}</span>
    </button>
  </div>
  <div class="menu" id="menu" hidden>${navLinks}</div>
</nav>`

const hero = `
<section class="hero wide" data-in="up">
  <div>
    <h1 class="display">regulation <br> awaits</h1>
    <p>${esc(description)}</p>
    <div class="actions">
      <a class="play" href="${links.patreon}">${icon('play')}Latest Episode</a>
      <div class="socials">
        ${socials
          .map(
            (s) =>
              `<a class="icon-link" href="${esc(s.href)}" target="_blank" rel="noopener" aria-label="${s.name}">${icon(s.icon)}</a>`
          )
          .join('')}
      </div>
    </div>
  </div>
  <iframe title="The Regulation Podcast on Spotify" src="https://open.spotify.com/embed/show/${spotifyShowId}?utm_source=generator&amp;theme=0" width="100%" height="352" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>
</section>`

const content = `
<section class="cards wide" id="content">
  ${cards
    .map(
      (c, i) => `<a class="card" href="${esc(c.href)}" data-in="up" style="--delay:${i * 0.2}s">
    <div class="card-image">
      <img src="${file(c.image.file)}" alt="" width="${c.image.width}" height="${c.image.height}">
      <h2>${esc(c.name)}</h2>
    </div>
    <p>${esc(c.description)}</p>
    <div class="card-link">${esc(c.linkText)}${icon('arrow', 'small')}</div>
  </a>`
    )
    .join('')}
</section>`

const week = `
<section class="schedule" id="schedule" data-in="up">
  <h2 class="display">content schedule</h2>
  <div class="days" tabindex="0" role="group" aria-label="Content schedule by day">
    ${schedule
      .map(
        (d) => `<div class="day">
      <h3>${esc(d.day)}</h3>
      ${d.items
        .map(
          (s) => `<div class="slot">
        <h4>${esc(s.title)}</h4>${s.description ? `<p>${esc(s.description)}</p>` : ''}
        <div>${s.labels.map((l) => `<span class="label ${labels[l]}">${esc(l)}</span>`).join('')}</div>
      </div>`
        )
        .join('')}
    </div>`
      )
      .join('')}
  </div>
</section>`

const footer = `
<footer>
  <div>Made with ❤️ by the community</div>
  <div>Regulation Company LLC · All rights reserved</div>
  <div><a class="edit" href="${links.github}" target="_blank" rel="noopener"><span>Edit on GitHub</span>${icon('github', 'small')}</a></div>
</footer>`

const script = `
const button = document.querySelector('.menu-button')
const menu = document.getElementById('menu')
const toggle = (open) => {
  menu.hidden = !open
  button.setAttribute('aria-expanded', String(open))
}
button.addEventListener('click', () => toggle(menu.hidden))
menu.addEventListener('click', (e) => e.target.closest('a') && toggle(false))
addEventListener('keydown', (e) => e.key === 'Escape' && toggle(false))
const seen = new IntersectionObserver((entries) => {
  for (const e of entries)
    if (e.isIntersecting) {
      e.target.classList.add('seen')
      seen.unobserve(e.target)
    }
})
document.querySelectorAll('[data-in]').forEach((el) => seen.observe(el))
`

export const page = (origin: string) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Regulation Website</title>
  <meta name="description" content="${esc(description)}">
  <meta name="theme-color" content="#000000">
  <meta property="og:image" content="${esc(origin)}${file('img/share.png')}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/svg+xml" href="/icon.svg">
  <link rel="preload" href="${file('fonts/inter-latin.woff2')}" as="font" type="font/woff2" crossorigin>
  <style>${styles}</style>
  <script>document.documentElement.classList.add('js')</script>
</head>
<body>${header}
<main>${hero}${content}${week}
</main>${footer}
<script>${script}</script>
</body>
</html>`
