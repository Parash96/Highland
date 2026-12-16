// All home-page copy. Voice: short, confident, nocturnal-poetic.
// No health or benefit claims. index.html is generated from this file and brands.js at scaffold
// time (so the page reads fine with JS off); modules that need copy at runtime import it from here.

export const site = {
  name: 'Highland Distillery',
  title: 'Highland Distillery | Distilled where the air runs thin',
  description: 'Highland Distillery, Nepal. Six labels, one altitude. A concept preview.',
};

export const nav = {
  home: 'Highland Distillery, home',
  links: [
    { label: 'Range', href: '/#range' },
    { label: 'House', href: '/#house' },
    { label: 'Rituals', href: '/#rituals' },
    { label: 'Contact', href: '/#contact' },
  ],
};

export const gate = {
  title: 'Highland Distillery',
  question: 'Are you 18 or over?',
  note: 'You must be of legal drinking age to enter.',
  nepali: 'के तपाईं १८ वर्ष वा सोभन्दा माथिको हुनुहुन्छ?',
  yes: 'Yes, I am 18 or over',
  no: 'No',
  denied: 'Please come back when you are of age. Enjoy responsibly.',
  remember: 'Your answer is remembered on this device for 30 days.',
};

export const hero = {
  kicker: 'Highland Distillery · Nepal',
  title: 'Highland',
  devanagari: 'हाइल्याण्ड',
  line: 'Distilled where the air runs thin.',
  scroll: 'Scroll',
};

export const house = {
  label: 'The House',
  heading: 'A house built above the cloud line.',
  // one idea per line: these are the scroll-lit words
  lit: 'Night comes early to the high country. The stills are warm, the mist is low, and somewhere a cask is quietly becoming something finer. We keep the hours the mountains keep.',
  body: [
    'Highland Distillery was founded in 1993 as the first modern manufacturing, blending and bottling unit of the ICTC group. Since then it has given Nepal a cabinet of labels worth coming home to.',
    'Patience is the only ingredient we never rush.',
  ],
  source: { text: 'Founded 1993: company (ictc.com.np).', url: 'https://ictc.com.np/business/liquors' },
};

export const range = {
  label: 'The Range',
  heading: 'Six labels. One altitude.',
  intro: 'From small-batch malts to glacier-white vodka. Choose a bottle to step inside its story.',
  cta: 'Enter',
};

export const rituals = {
  label: 'Rituals',
  heading: 'Every bottle has its hour.',
  intro: 'One serve for each label. Simple, unhurried, done properly.',
  flipHint: 'Turn the card for the method.',
};

export const since = {
  label: 'Since 1993',
  heading: 'Thirty-three years of nights.',
  intro: 'A steady flame, kept lit.',
  stats: [
    { value: '1993', label: 'Highland Distillery founded' },
    { value: '1995', label: 'Challenger, the original blended malts' },
    { value: '6', label: 'Labels in the range' },
  ],
};

export const contact = {
  label: 'Contact',
  heading: 'Raise an enquiry.',
  intro: 'Distribution, export, press or simply a good conversation. Tell us a little and we will find you.',
  partners: 'For distributors, importers and duty-free partners: tell us your market and the labels you have in mind. We will return with the range, the terms and the logistics.',
  topics: ['Distribution', 'Export', 'Press', 'Other'],
  fields: { name: 'Your name', email: 'Email', company: 'Company (optional)', topic: 'Topic', message: 'Message' },
  submit: 'Send enquiry',
  pitchNote: 'Concept preview: this form sends nothing.',
  success: 'Thank you. In the live site your enquiry would be on its way.',
  buy: { heading: 'Where to buy', text: 'Retail partners will be listed here.', placeholder: true },
  social: { heading: 'Follow', items: ['Instagram', 'Facebook'], placeholder: true },
};

export const footer = {
  responsible: 'Enjoy responsibly. Never drink and drive. Not for sale to persons under 18.',
  age: 'This site is intended for adults aged 18 and over.',
  note: 'Concept preview for Highland Distillery Pvt. Ltd. Unlisted and not indexed by search engines.',
  marks: 'Brand names and marks belong to their owners.',
};

export const notFound = {
  heading: 'Off the map.',
  text: 'This page is lost in the mist. Head back to the house.',
  cta: 'Return home',
};

export const brandPage = {
  story: 'The story',
  notes: 'Tasting notes',
  nose: 'Nose',
  palate: 'Palate',
  finish: 'Finish',
  serves: 'The serve',
  next: 'Next label',
  prev: 'Previous label',
  all: 'All labels',
  facts: 'Facts',
};
