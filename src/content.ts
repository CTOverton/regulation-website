// Everything the site says: change links, cards and the schedule here.
export const links = {
  patreon: 'https://www.patreon.com/TheRegulationPod',
  shop: 'https://www.patreon.com/theregulationpod/shop',
  spotify: 'https://open.spotify.com/show/3Qex6Bq9HsQ15T4BFWVaeV',
  youtube: 'https://www.youtube.com/@theregulationpod',
  instagram: 'https://www.instagram.com/fuckfacepod',
  twitch: 'https://twitch.tv/theregulationpod',
  x: 'https://twitter.com/RegulationPod',
  tiktok: 'https://tiktok.com/@theregulationpod',
  subreddit: 'https://www.reddit.com/r/theregulationpod/',
  github: 'https://github.com/CTOverton/regulation-website',
}

export const spotifyShowId = '3Qex6Bq9HsQ15T4BFWVaeV'

export const description =
  'The Regulation Podcast is a show about friendship and embracing absurdity.'

export const nav = [
  { name: 'podcast', href: links.patreon },
  { name: 'let\'s plays', href: links.youtube },
  { name: 'streams', href: links.twitch },
  { name: 'shop', href: links.shop },
]

export const socials = [
  { name: 'Spotify', href: links.spotify, icon: 'spotify' },
  { name: 'YouTube', href: links.youtube, icon: 'youtube' },
  { name: 'Instagram', href: links.instagram, icon: 'instagram' },
  { name: 'Twitch', href: links.twitch, icon: 'twitch' },
  { name: 'Twitter', href: links.x, icon: 'x' },
  { name: 'TikTok', href: links.tiktok, icon: 'tiktok' },
] as const

// Images are in files/ in the repo, and served from the app's file storage (README).
export const cards = [
  {
    name: 'podcasts',
    image: { file: 'img/podcast.webp', width: 1080, height: 608 },
    description:
      'Join Andrew, Nick, Eric, Geoff and Gavin in a never-ending pursuit to make each other laugh at almost any cost.',
    href: links.patreon,
    linkText: 'Listen to Podcasts',
  },
  {
    name: 'let\'s plays',
    image: { file: 'img/letsplay.webp', width: 1080, height: 608 },
    description:
      'A weekly let\'s play will be going up every Saturday on our gaming channel. Expect primarily let\'s watch or single-cam games around our launch with the plan to do more multi-cam once we get our feet under us.',
    href: links.youtube,
    linkText: 'Watch Lets Play',
  },
  {
    name: 'streams',
    image: { file: 'img/bingo.webp', width: 1080, height: 611 },
    description:
      'Every Friday at 2 pm central some combination of the regulation crew will get together to stream whatever they want. The VOD of these streams will be posted every Tuesday on our gaming channel.',
    href: links.twitch,
    linkText: 'Play Bingo',
  },
]

/** Each label and the class that colors it (src/styles.ts). */
export const labels = {
  'Bog Standard Tier': 'neutral',
  'Extra Medium Tier': 'orange',
  'The Last Great Tier': 'yellow',
  Clip: 'green',
  Gameplay: 'purple',
  Public: 'blue',
  Live: 'red',
} as const

type Label = keyof typeof labels

export const schedule: {
  day: string
  items: { title: string; description?: string; labels: Label[] }[]
}[] = [
  {
    day: 'Sunday',
    items: [
      {
        title: 'Patreon Content',
        description: 'Premium content once per month',
        labels: ['Bog Standard Tier'],
      },
      {
        title: 'Patreon Content',
        description: 'Premium content twice per month',
        labels: ['Extra Medium Tier', 'The Last Great Tier'],
      },
      {
        title: 'Bonus Clips',
        description: 'Bi-weekly, twice per month',
        labels: ['Clip'],
      },
    ],
  },
  { day: 'Tuesday', items: [{ title: 'Twitch VOD', labels: ['Gameplay'] }] },
  {
    day: 'Wednesday',
    items: [
      {
        title: 'Regulation Podcast',
        description: 'The main event',
        labels: ['Public'],
      },
    ],
  },
  {
    day: 'Friday',
    items: [
      {
        title: 'Twitch Stream',
        description: 'Live stream at 2 pm central',
        labels: ['Live'],
      },
    ],
  },
  {
    day: 'Saturday',
    items: [
      { title: 'Gameplay', labels: ['Gameplay'] },
      { title: 'Supplemental', labels: ['Public'] },
    ],
  },
]
