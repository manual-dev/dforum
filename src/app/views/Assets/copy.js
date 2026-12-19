import { defineMessages } from '@formatjs/intl'

export default defineMessages({
  title: {
    id: 'assets.title',
    defaultMessage: 'colocated view assets'
  },
  description: {
    id: 'assets.description',
    defaultMessage:
      'this image is imported by the view, while the tiled illustration below is referenced from its stylesheet.'
  },
  imageAlt: {
    id: 'assets.imageAlt',
    defaultMessage: 'sunset over a striped mountain and a bright moon'
  },
  backgroundTitle: {
    id: 'assets.backgroundTitle',
    defaultMessage: 'a stylesheet background'
  },
  backgroundDescription: {
    id: 'assets.backgroundDescription',
    defaultMessage:
      'the pattern is a local SVG referenced with url() in style.css.'
  }
})
