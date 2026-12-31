# ~~Regulation~~ Unregulated Website
[![Regulation Website](./.github/github-image.png)](https://www.regulationwebsite.com/)

<p align="center">
  Made with ❤️ by the community
</p>

## Support the Regulation Podcast

While this site is currently a passion project, the Regulation Podcast is a real thing that needs your support. 

If you enjoy the content, please consider supporting the podcast on [Patreon](https://www.patreon.com/RegulationPod).


## About

This little passion project was made as a potential starting point for the Regulation Crew and community. As a community effort all feedback is welcome and collaboration is encouraged.

Live site: [regulationwebsite.com](https://www.regulationwebsite.com/)

## Community

For fresh ideas, feature requests, feedback, or

[Discuss this project on GitHub](https://github.com/CTOverton/regulation-website/discussions)

For chatting with other fans of the podcast 

[Join the Regulation Discord](https://discord.gg/theregulationpod)

## How it runs

The site is a [Saturday](https://enjoysaturday.com) app: plain HTML from `src/index.ts`, with no build step.

- `src/content.ts` has the links, cards and schedule. Most edits happen there.
- `src/page.ts` is the page, and `src/styles.ts` its styles.
- `files/` has the images and the font. They're served from the app's file storage, so after changing one, upload it with `saturday files put files --public`.

Once this repo is linked to the app, a push to `main` publishes the site and other branches get their own preview.

To run it on your computer you need Node.js 22: `npm install`, then `npm run dev`. The images and font only show up in previews and on the live site, because they come from file storage. Run `npm run check` before you push.

## Contributing

If you're interested in contributing to this project, please read the [contributing docs](./.github/CONTRIBUTING.md) before submitting a pull request.
