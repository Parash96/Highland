// Single source for the six Highland Distillery brands.
// Facts carry a `source` tag from .firstmate/reports/brand-assets.md.
// Anything invented (myth, story, notes, serve) is `placeholder: true`: it renders as a
// data-placeholder attribute, never as visible text. Mirnov and the "AD" brands are excluded.

const ICTC = 'https://ictc.com.np/business/liquors';
const NEPAL_MINUTE = 'https://www.nepalminute.com/detail/679/eagerly-anticipated-yeti-vodka-hits-the-market';

export const brands = [
  {
    slug: 'bandipur',
    name: 'Bandipur',
    devanagari: 'बन्दीपुर',
    tint: '#D07030',
    tintName: 'amber',
    scene: 'video:bandipur',
    category: 'Blended Malt Scotch Whisky',
    abv: 42.8,
    hero: true,
    facts: [
      { text: 'Blended malt Scotch whisky, made in small batches.', source: 'company', url: ICTC },
      { text: 'Blended with Macduff International, Scotland.', source: 'retailer', url: 'https://www.giftmandu.com' },
      { text: '42.8% ABV, 750 ml.', source: 'retailer', url: 'https://www.giftmandu.com' },
    ],
    myth: { line: 'A hill town at first light, and a glass held to it.', placeholder: true },
    story: {
      text: 'Bandipur is a ridge town of lamplit bazaars and slate roofs, where evening arrives slowly and conversation lasts. This blended malt is made for that hour. Small batches, patiently married, then bottled with the amber of a sunrise still in it. Pour it neat in the quiet before dinner, or let it open with a single drop of water. It is a whisky for people who prefer to arrive unhurried.',
      placeholder: true,
    },
    notes: {
      nose: 'Warm honey, orchard fruit, a thread of cedar smoke.',
      palate: 'Soft malt, baked apple, dry spice at the edges.',
      finish: 'Long, gently sweet, with a trace of toasted oak.',
      placeholder: true,
    },
    serves: [{ name: 'The First Light', how: 'Neat, in a tulip glass, with a splash of still water.', placeholder: true }],
  },
  {
    slug: 'gurkhas-guns',
    name: 'Gurkhas & Guns',
    devanagari: 'गोर्खाज एण्ड गन्स',
    tint: '#C8782E',
    tintName: 'copper',
    scene: 'video:gurkhas-guns',
    category: 'Finest Blended Whiskey',
    abv: 42.8,
    hero: true,
    facts: [
      { text: 'Finest blended whiskey, double cask matured.', source: 'company', url: ICTC },
      { text: 'Highland malts with a ten-year-old single malt.', source: 'retailer', url: 'https://www.daraz.com.np' },
      { text: '42.8% ABV; 180 ml, 750 ml and 1 L bottles.', source: 'retailer', url: 'https://www.daraz.com.np' },
    ],
    myth: { line: 'Brass, bravery and a long walk home.', placeholder: true },
    story: {
      text: 'Gurkhas & Guns carries the weight of a name earned the hard way. It is a blend built for those who keep their word: matured twice in oak, copper-bright, firm in the middle and generous at the close. The medallion on the label is a salute, not a slogan. Serve it over a single large cube, at the end of a long day, to people you would trust with your life.',
      placeholder: true,
    },
    notes: {
      nose: 'Toffee, dried apricot, polished oak.',
      palate: 'Round and warming, dark fruit, a little black pepper.',
      finish: 'Steady and dry, with a glow of brown sugar.',
      placeholder: true,
    },
    serves: [{ name: 'The Long Walk', how: 'Over one large cube, with a twist of orange peel.', placeholder: true }],
  },
  {
    slug: 'yeti',
    name: 'Yeti',
    devanagari: 'येती',
    tint: '#233E8F',
    tintName: 'glacier blue',
    scene: 'video:yeti',
    category: 'Vodka',
    abv: 40,
    hero: true,
    facts: [
      { text: 'Quadruple distilled and triple platinum filtered.', source: 'press', url: NEPAL_MINUTE },
      { text: 'Launched in September 2022 by Highland, makers of Bandipur and Gurkhas & Guns.', source: 'press', url: NEPAL_MINUTE },
      { text: '40% ABV, 750 ml (as printed on the label).', source: 'company', url: ICTC },
    ],
    myth: { line: 'Some legends are real. This one is clear.', placeholder: true },
    story: {
      text: 'They say something old walks the high snow, unseen and unbothered. Yeti is a vodka drawn in that spirit: clean, cold and a little mischievous. The label teems with the animals of the Himalaya, while the glass inside stays perfectly still. Serve it ice cold, straight from the freezer, or stretch it into a long, bright drink. Either way, it leaves no footprints.',
      placeholder: true,
    },
    notes: {
      nose: 'Crisp and clean, a hint of cold grain.',
      palate: 'Silky, faintly sweet, with a mineral edge.',
      finish: 'Short, bright and quiet.',
      placeholder: true,
    },
    serves: [{ name: 'The Snowline', how: 'Freezer cold in a chilled glass, with a thin ribbon of lime.', placeholder: true }],
  },
  {
    slug: 'highlander',
    name: 'Highlander',
    devanagari: 'हाइल्यान्डर',
    tint: '#1090D0',
    tintName: 'ice',
    scene: 'video:highlander',
    category: 'Pure White Vodka',
    abv: 34.3,
    facts: [
      { text: 'Pure White: natural glacier water and pure grain spirit.', source: 'company', url: ICTC },
      { text: '34.3% ABV, 750 ml (as printed on the label).', source: 'company', url: ICTC },
    ],
    myth: { line: 'Where the snow ends, the climb begins.', placeholder: true },
    story: {
      text: 'Highlander is a white vodka for those who climb. The label shows a mountaineer on a slope of fresh snow, one axe swing from the next ledge. Inside is the same ambition: grain spirit and glacier water, light and clean, made to be mixed or sipped cold. Keep a bottle in the freezer for the night you finally reach the top, or simply the night you get home.',
      placeholder: true,
    },
    notes: {
      nose: 'Fresh snow, faint grain, nothing extra.',
      palate: 'Light, smooth and clean, with a soft sweetness.',
      finish: 'Cool and brief.',
      placeholder: true,
    },
    serves: [{ name: 'The Summit', how: 'Tall, over ice, topped with soda and a squeeze of lemon.', placeholder: true }],
  },
  {
    slug: 'virgin',
    name: 'Virgin',
    devanagari: 'भर्जिन',
    tint: '#D09030',
    tintName: 'honey',
    scene: 'video:virgin',
    category: 'Deluxe Blend Whisky',
    abv: null,
    facts: [
      { text: 'Deluxe blend whisky from Highland Distillery.', source: 'company', url: ICTC },
      { text: 'Described by ICTC as one of the largest selling whiskies in Nepal.', source: 'company', url: ICTC },
    ],
    myth: { line: 'Gold, in its first light.', placeholder: true },
    story: {
      text: 'Virgin is the honey-coloured everyday luxury. A deluxe blend with a gold V on the glass and a smooth, open character that welcomes the newcomer and satisfies the regular. It belongs on the table at celebrations, at long family dinners, at every gathering that runs late. Pour it with soda for a lighter evening, or neat for a slower one. There is nothing to prove here.',
      placeholder: true,
    },
    notes: {
      nose: 'Honey, vanilla, light caramel.',
      palate: 'Smooth and easy, with soft malt and a hint of spice.',
      finish: 'Mellow and warm.',
      placeholder: true,
    },
    serves: [{ name: 'The Gold Hour', how: 'Long, with soda and ice, and a slice of ginger.', placeholder: true }],
  },
  {
    slug: 'challenger',
    name: 'Challenger',
    devanagari: 'च्यालेन्जर',
    tint: '#1F5A3A',
    tintName: 'bottle green',
    scene: 'video:challenger',
    category: 'Blended Malts',
    abv: null,
    facts: [
      { text: 'Est. 1995 · The Original Blended Malts', source: 'company', url: null, note: 'Verified by the client brief; no public URL captured yet.' },
    ],
    myth: { line: 'Deep in the green, the first of its kind.', placeholder: true },
    story: {
      text: 'Challenger has been in the glass since 1995, and it has never needed to shout about it. The original blended malts were made for people who like their whisky direct and their company honest. Bottle-green and unfussy, it holds a steady line from first pour to last. Share it with friends who have known you for decades, and expect to be asked for another.',
      placeholder: true,
    },
    notes: {
      nose: 'Malted barley, dried fruit, a little woodsmoke.',
      palate: 'Full and direct, with grain sweetness and light spice.',
      finish: 'Dry and lasting.',
      placeholder: true,
    },
    serves: [{ name: 'The Old Friend', how: 'Neat or over ice, in a short glass, shared.', placeholder: true }],
  },
];

export const bySlug = Object.fromEntries(brands.map((b) => [b.slug, b]));
export const slugs = brands.map((b) => b.slug);
export const hasPlaceholder = (obj) => (obj && obj.placeholder ? { 'data-placeholder': '' } : {});
