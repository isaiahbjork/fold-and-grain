// Editorial content shared by the static pages (and mirrored as section defaults in the Shopify theme).

export const ROOMS = [
  {
    id: 'living', name: 'Living room', icon: 'living', caption: 'Natural oak, 3 × 4 shelf', px: 45,
    alt: 'Living room in late light: a natural oak Module Shelf with books, ceramics and a trailing plant, a natural oak Low Bench as a coffee table on a wool rug, and a boucle armchair with rust and fern cushions beside a natural oak Side Table',
    spots: [{ h: 'module-shelf', x: 51, y: 50 }, { h: 'low-bench', x: 57, y: 69 }, { h: 'side-table', x: 8, y: 69 }, { h: 'textile-cushion', x: 24, y: 56 }],
  },
  {
    id: 'bedroom', name: 'Guest room', icon: 'bedroom', caption: 'Daybed in oat, 2 × 3 shelf',
    alt: 'Bedroom: an oat Daybed with rust and fern cushions, a natural oak Side Table, and a low Module Shelf by the window',
    spots: [{ h: 'daybed', x: 50, y: 63 }, { h: 'textile-cushion', x: 38, y: 47 }, { h: 'side-table', x: 79, y: 62 }, { h: 'module-shelf', x: 12, y: 56 }],
  },
  {
    id: 'study', name: 'Study', icon: 'study', caption: 'Smoked oak, 3 × 3 credenza', px: 30,
    alt: 'Study on an overcast morning: a three-bay smoked oak Module Shelf used as a credenza with doors and a drawer, an oak desk by the window, and a smoked oak Low Bench with a fern cushion under the sill',
    spots: [{ h: 'module-shelf', x: 62, y: 68, img: 'shelf-smoked' }, { h: 'low-bench', x: 25, y: 75, img: 'bench-smoked' }, { h: 'textile-cushion', x: 13, y: 65, img: 'cushion-fern' }],
  },
];

// Reviews carry the product handle so each page shows its own. Counts per product live in REVIEW_STATS and
// add up to the 2,416 quoted sitewide. Rating spreads are per product.
export const REVIEW_STATS = {
  'module-shelf': { count: 1302, avg: 4.8, dist: [83, 12, 3, 1, 1] },
  daybed: { count: 384, avg: 4.7, dist: [78, 15, 4, 2, 1] },
  'low-bench': { count: 297, avg: 4.8, dist: [84, 11, 3, 1, 1] },
  'side-table': { count: 251, avg: 4.7, dist: [76, 18, 4, 1, 1] },
  'textile-cushion': { count: 182, avg: 4.8, dist: [82, 13, 3, 1, 1] },
};
export const REVIEW_TOTAL = { count: 2416, avg: 4.8, dist: [82, 13, 3, 1, 1] };

export const REVIEWS = [
  {
    h: 'module-shelf', room: 'living', roomLabel: 'Living room', stars: 5, mins: 11, product: 'Module Shelf 3 × 4', title: 'Built it before the kettle boiled. Nearly.',
    text: 'Eleven minutes by my phone timer, and that included reading the one-page sheet. The wedges really do click. It stands dead straight on an old wonky floor.',
    name: 'Hannah K.', city: 'Pittsburgh, PA', date: 'Nov 2026', iso: '2026-11-18', photo: 'rev-1', photoAlt: 'Customer photo: natural oak Module Shelf in a sunny living room',
  },
  {
    h: 'daybed', room: 'bedroom', roomLabel: 'Guest room', stars: 5, mins: 14, product: 'Daybed, oat', title: 'Guest room that doesn\'t look like one',
    text: 'It\'s a sofa 360 days a year and a proper bed when my sister visits. The mattress is firmer than I expected, in a good way. Covers survived a red wine incident.',
    name: 'Marcus T.', city: 'Durham, NC', date: 'Oct 2026', iso: '2026-10-22', photo: 'rev-2', photoAlt: 'Customer photo: oat Daybed with rust and fern cushions in a bedroom',
  },
  {
    h: 'module-shelf', room: 'study', roomLabel: 'Study', stars: 5, mins: 22, product: 'Module Shelf 4 × 3, smoked', title: 'Moved it across two apartments already',
    text: 'Took it apart in 6 minutes, carried it down four flights in two trips, rebuilt it as a credenza in the new place. Two drawers stacked in one bay for files. The smoked oak is darker in person, which I prefer.',
    name: 'Inés R.', city: 'Chicago, IL', date: 'Sep 2026', iso: '2026-09-14', photo: 'rev-3', photoAlt: 'Customer photo: smoked oak four-bay credenza in a study',
  },
  {
    h: 'module-shelf', room: 'living', roomLabel: 'Living room', stars: 3, mins: 35, product: 'Module Shelf 4 × 5', title: 'Lovely wood, one wedge was too tight',
    text: 'Gorgeous shelf, but one wedge would not go in by hand and I ended up tapping it with a shoe. Took 35 minutes in the end. Customer service were quick.',
    name: 'Daniel O.', city: 'Austin, TX', date: 'Aug 2026', iso: '2026-08-09',
    reply: { by: 'Rosa, workshop lead', text: 'Sorry Daniel, that wedge was cut from a board that hadn\'t finished drying. We sent a spare set and changed our process: every batch is now test-fitted at 45% humidity before it ships.' },
  },
  {
    h: 'low-bench', room: 'entry', roomLabel: 'Entryway', stars: 5, mins: 4, product: 'Low Bench, natural', title: 'Shoes underneath, keys on top',
    text: 'Four minutes. The stretcher underneath is exactly the right height for boots. It has taken a toddler using it as a stage without a wobble.',
    name: 'Priya S.', city: 'Minneapolis, MN', date: 'Nov 2026', iso: '2026-11-06',
  },
  {
    h: 'side-table', room: 'bedroom', roomLabel: 'Bedroom', stars: 4, mins: 1, product: 'Side Table, black ash', title: 'Simple and solid, drawer would be nice',
    text: 'It\'s just two slabs and a top, and it\'s heavier than it looks. I\'d buy a version with a small drawer for a bedside. The black still shows grain.',
    name: 'Tom W.', city: 'Portland, OR', date: 'Oct 2026', iso: '2026-10-03',
    reply: { by: 'Fold & Grain', text: 'Noted, Tom. A one-drawer bedside version is on the bench now; trade members get the first ones in spring.' },
  },
  {
    h: 'module-shelf', room: 'study', roomLabel: 'Study', stars: 5, mins: 9, product: 'Module Shelf 2 × 5', title: 'Alcove, exactly',
    text: 'Two bays fit my alcove with 2 cm to spare. The elevation drawing on the product page is what convinced me to measure first. Arrived on the date it said.',
    name: 'Grace L.', city: 'Boston, MA', date: 'Sep 2026', iso: '2026-09-02',
  },
  {
    h: 'textile-cushion', room: 'living', roomLabel: 'Living room', stars: 5, mins: null, product: 'Textile Cushion ×3', title: 'Rust is the color of the year in our house',
    text: 'Heavy weave, not see-through, and it washed without shrinking. The fern one is darker than the swatch on my screen; the free sample was spot on.',
    name: 'Sam A.', city: 'Denver, CO', date: 'Nov 2026', iso: '2026-11-21',
  },
  {
    h: 'module-shelf', room: 'living', roomLabel: 'Living room', stars: 5, mins: 13, product: 'Module Shelf 3 × 4, natural', title: 'Added a bay when we moved',
    text: 'Bought three bays for a rental, added a fourth when we bought a place. The new side panel matched the old ones after a week in the light.',
    name: 'Leah M.', city: 'Columbus, OH', date: 'Nov 2026', iso: '2026-11-12',
  },
  {
    h: 'module-shelf', room: 'bedroom', roomLabel: 'Bedroom', stars: 4, mins: 16, product: 'Module Shelf 2 × 3, black ash', title: 'Black, but you can still see it\'s wood',
    text: 'I was worried the black would look painted. It doesn\'t; the grain comes through. Ten business days felt long, but the date never moved.',
    name: 'Andre B.', city: 'Atlanta, GA', date: 'Oct 2026', iso: '2026-10-28',
  },
  {
    h: 'module-shelf', room: 'study', roomLabel: 'Study', stars: 5, mins: 12, product: 'Module Shelf 3 × 3, smoked', title: 'Doors where I wanted them',
    text: 'I put the doors on the top row so the printer and cables hide at eye level and the books sit low for the kids. Being able to tap each cubby on the page sold me.',
    name: 'Kenji H.', city: 'Seattle, WA', date: 'Nov 2026', iso: '2026-11-25',
  },
  {
    h: 'module-shelf', room: 'living', roomLabel: 'Living room', stars: 5, mins: 10, product: 'Module Shelf 4 × 4, natural', title: 'The white-glove crew were lovely',
    text: 'Two people, up three floors, built it in our living room in less time than it took me to make them coffee, and took every bit of cardboard away.',
    name: 'Ruth P.', city: 'Philadelphia, PA', date: 'Sep 2026', iso: '2026-09-25',
  },
  {
    h: 'daybed', room: 'living', roomLabel: 'Living room', stars: 4, mins: 12, product: 'Daybed, fern', title: 'Firm, which we wanted',
    text: 'Great as a reading spot in the living room. If you want to sink into it, this isn\'t it; add cushions along the wall. The fern color is beautiful in daylight.',
    name: 'Olivia N.', city: 'Raleigh, NC', date: 'Nov 2026', iso: '2026-11-09',
  },
  {
    h: 'daybed', room: 'bedroom', roomLabel: 'Guest room', stars: 5, mins: 9, product: 'Daybed, rust, smoked', title: 'Our office is also the guest room now',
    text: 'Fits under the window where a sofa bed never would. Guests sleep well on it. The bolsters stay put, which surprised me.',
    name: 'Ben C.', city: 'Madison, WI', date: 'Oct 2026', iso: '2026-10-14',
  },
  {
    h: 'low-bench', room: 'living', roomLabel: 'Living room', stars: 5, mins: 3, product: 'Low Bench, smoked', title: 'Coffee table, plant stand, extra seat',
    text: 'We use it as a coffee table most days and pull it to the table when friends come. Three minutes to build, and it hasn\'t loosened.',
    name: 'Maya D.', city: 'Providence, RI', date: 'Oct 2026', iso: '2026-10-19',
  },
  {
    h: 'low-bench', room: 'entry', roomLabel: 'Entryway', stars: 4, mins: 5, product: 'Low Bench, natural', title: 'Mark the floor under the legs',
    text: 'Solid and good looking. Wet boots left a mark on the oil the first week; a coat of the care kit fixed it. Use a tray in winter.',
    name: 'Chris V.', city: 'Burlington, VT', date: 'Nov 2026', iso: '2026-11-15',
    reply: { by: 'Rosa, workshop lead', text: 'Good advice, Chris. Oiled oak wants a re-coat after a wet first month; we now put a note about that in the bench box.' },
  },
  {
    h: 'side-table', room: 'living', roomLabel: 'Living room', stars: 5, mins: 1, product: 'Side Table, natural', title: 'No assembly at all, really',
    text: 'You slot the two pieces into each other and drop the top on. It\'s the steadiest side table I\'ve had and it went to college with my son in a tote bag.',
    name: 'Nadia F.', city: 'Ann Arbor, MI', date: 'Sep 2026', iso: '2026-09-08',
  },
  {
    h: 'side-table', room: 'bedroom', roomLabel: 'Bedroom', stars: 5, mins: 1, product: 'Side Table, smoked', title: 'Bedside, lamp, books, done',
    text: 'Height is right next to a normal bed. Smoked oak looks great next to gray linen. Takes a hot mug without a ring.',
    name: 'Joel R.', city: 'Pittsburgh, PA', date: 'Nov 2026', iso: '2026-11-02',
  },
  {
    h: 'textile-cushion', room: 'bedroom', roomLabel: 'Guest room', stars: 5, mins: null, product: 'Textile Cushion, oat', title: 'Matches the daybed exactly',
    text: 'Bought two oat cushions for the daybed and they are the same cloth, not "close enough". The cover zip is hidden, which looks tidy.',
    name: 'Erin S.', city: 'Asheville, NC', date: 'Oct 2026', iso: '2026-10-11',
  },
  {
    h: 'textile-cushion', room: 'living', roomLabel: 'Living room', stars: 4, mins: null, product: 'Textile Cushion, fern', title: 'Lovely, a bit firm when new',
    text: 'Firmer than I like out of the box, softened after a week of use. Color is a deep green, closer to the sample than to my phone screen.',
    name: 'Paul G.', city: 'Kansas City, MO', date: 'Sep 2026', iso: '2026-09-19',
  },
  { h: "daybed", room: "bedroom", roomLabel: "Guest room", stars: 5, mins: 11, product: "Daybed, oat, smoked", title: "The smoked frame is the star", text: "Darker and richer than the photos. Oat covers against smoked oak look expensive. Ten minutes to build, mattress unrolled overnight.", name: "Hana Y.", city: "San Jose, CA", date: "Nov 2026", iso: "2026-11-27" },
  { h: "daybed", room: "living", roomLabel: "Living room", stars: 4, mins: 15, product: "Daybed, rust", title: "Rust is bolder than I expected", text: "Love it now, but the rust is more terracotta than brick. Order the free samples first. The frame is rock solid.", name: "Luis M.", city: "Phoenix, AZ", date: "Nov 2026", iso: "2026-11-03" },
  { h: "daybed", room: "bedroom", roomLabel: "Guest room", stars: 5, mins: 10, product: "Daybed, fern", title: "A year of guests, still flat", text: "Bought one for the spare room. Every guest asks where it is from. The covers have been washed a dozen times and still fit.", name: "Anna K.", city: "Milwaukee, WI", date: "Sep 2026", iso: "2026-09-30" },
  { h: "daybed", room: "study", roomLabel: "Study", stars: 5, mins: 13, product: "Daybed, oat", title: "Nap spot in the office", text: "It turned my home office into a room I actually like. Firm enough to sit up and work on a laptop.", name: "Derek J.", city: "Nashville, TN", date: "Aug 2026", iso: "2026-08-21" },
  { h: "module-shelf", room: "bedroom", roomLabel: "Bedroom", stars: 5, mins: 7, product: "Module Shelf 2 × 3, natural", title: "Bedside unit and a bookshelf in one", text: "Two bays by three levels next to the bed, drawer at the top for chargers. Seven minutes to build.", name: "Sofia R.", city: "Miami, FL", date: "Nov 2026", iso: "2026-11-29" },
  { h: "module-shelf", room: "living", roomLabel: "Living room", stars: 4, mins: 18, product: "Module Shelf 4 × 4, smoked", title: "Took a while, worth it", text: "Eighteen minutes for four bays on my own. One shelf needed a wiggle. It now holds the record player and everything else.", name: "Mike T.", city: "Detroit, MI", date: "Oct 2026", iso: "2026-10-07" },
  { h: "low-bench", room: "entry", roomLabel: "Entryway", stars: 5, mins: 3, product: "Low Bench, smoked", title: "Took longer to unbox than build", text: "Three minutes. It is the first thing you see when you come in and it looks like it cost twice the price.", name: "Claire B.", city: "Richmond, VA", date: "Sep 2026", iso: "2026-09-12" },
  { h: "low-bench", room: "bedroom", roomLabel: "Bedroom", stars: 5, mins: 4, product: "Low Bench, natural", title: "End of the bed", text: "Right height at the foot of a queen bed. We throw a blanket and the next day's clothes on it.", name: "Noah P.", city: "Louisville, KY", date: "Aug 2026", iso: "2026-08-30" },
  { h: "side-table", room: "living", roomLabel: "Living room", stars: 4, mins: 1, product: "Side Table, black ash", title: "Wish it came in a taller size", text: "Beautiful and very stable. At 50 cm (19¾ in) it is a touch low next to our high-armed sofa, so check your arm height.", name: "Rachel S.", city: "Baltimore, MD", date: "Oct 2026", iso: "2026-10-25" },
  { h: "side-table", room: "bedroom", roomLabel: "Bedroom", stars: 5, mins: 1, product: "Side Table, natural ×2", title: "Bought a pair for the bedroom", text: "Two of them either side of the bed. Unpacked, slotted together and in use within five minutes.", name: "Omar H.", city: "Dallas, TX", date: "Sep 2026", iso: "2026-09-16" },
  { h: "textile-cushion", room: "bedroom", roomLabel: "Bedroom", stars: 5, mins: null, product: "Textile Cushion, rust", title: "Proper heavy linen", text: "Not the thin stuff. It creases a little, which I like. Arrived in two days in a mailer.", name: "Jade W.", city: "Portland, ME", date: "Nov 2026", iso: "2026-11-19" },
  { h: "textile-cushion", room: "living", roomLabel: "Living room", stars: 5, mins: null, product: "Textile Cushion ×2, oat", title: "Washed fine", text: "Coffee spill on day three, cover came off, washed warm, back on. No shrinking.", name: "Eli N.", city: "Tucson, AZ", date: "Oct 2026", iso: "2026-10-30" },
];

export const SHOWROOMS = [
  { city: 'Grand Rapids, MI', street: 'Heartside, by the old furniture warehouses', hours: ['Tue–Sat 10 am–6 pm', 'Sun 11 am–4 pm'], parking: 'Free lot behind the workshop', tel: '(616) 555-0137', note: 'The workshop is through the back door. Ask and someone will show you the drying room.' },
  { city: 'Brooklyn, NY', street: 'Red Hook, two blocks from the water', hours: ['Wed–Sun 11 am–7 pm'], parking: 'Street parking; B61 bus to Van Brunt St', tel: '(718) 555-0164', note: 'A small room with every finish and fabric, and a daybed you are allowed to nap on.' },
];

export const SAMPLES = [
  { name: 'Natural oak', css: 'url(textures/oak-natural.jpg) center / 420% auto' },
  { name: 'Smoked oak', css: 'url(textures/oak-smoked.jpg) center / 420% auto' },
  { name: 'Black ash', css: 'url(textures/oak-black.jpg) center / 420% auto' },
  { name: 'Oat weave', css: 'url(textures/swatch-oat.jpg) center / cover' },
  { name: 'Rust weave', css: 'url(textures/swatch-rust.jpg) center / cover' },
  { name: 'Fern weave', css: 'url(textures/swatch-fern.jpg) center / cover' },
];

export const FAQ = [
  ['Do I really need no tools?', 'Really. Shelves drop into slots, and oak wedges lock them. A palm push sets each wedge; a rubber mallet is only for very dry winter air, and we put a small one in the box anyway.'],
  ['How long does assembly take?', 'Ten minutes for a 3 × 4 shelf, alone. 96% of reviewers who timed it finished in under 15 minutes. Two people are only needed to stand a 5-level shelf upright.'],
  ['Can I add bays or levels later?', 'Yes. An extra bay ships with one side panel and its shelves, because it shares the side next door. Extra levels come as a pair of taller sides plus shelves; keep or return the old sides.'],
  ['When will it arrive?', 'We show a real date before you pay. Orders in before 2 pm ET start that day; natural oak ships in 3 business days, smoked in 5, black-stained ash in 10. White-glove delivery adds 4 business days.'],
  ['How does the 100-night trial work?', 'Live with it for up to 100 nights. If it isn\'t right, we collect it free, flat-packed, and refund you in full. You don\'t need the original box.'],
  ['Is it safe to anchor to a wall?', 'Every shelf comes with a wall strap and fixings for plaster, drywall and brick. We recommend anchoring anything with 4 or 5 levels.'],
];

// Per-product questions for the product pages (the shelf keeps the full FAQ above).
export const PRODUCT_FAQ = {
  'low-bench': [
    ['How much weight does it take?', '180 kg spread along the seat, so two adults, or a stack of shoe boxes and a toddler. The stretcher keeps it square even on an old floor.'],
    ['How long does it take to put together?', 'About three minutes. The stretcher passes through both legs and two oak wedges lock it. No tools.'],
    ['Can it go outside?', 'Not out in the weather. A covered porch is fine; rain will lift the grain and gray the oil.'],
  ],
  daybed: [
    ['Can I use my own mattress?', 'Yes. The frame takes any standard single mattress, 90 × 190 or 90 × 200 cm, up to 20 cm thick.'],
    ['Are the covers washable?', 'The mattress and bolster covers zip off and go in at 40°C (104°F). Spare covers in oat, rust and fern are sold separately, so you can change color later.'],
    ['Is it comfortable as a sofa?', 'The 15 cm pocket-sprung mattress is firm on purpose, so it sits like a sofa and sleeps like a guest bed. Most people add two cushions along the wall.'],
  ],
  'side-table': [
    ['Does it wobble?', 'No. The two slabs half-lap at the center, so the base is a solid cross and the top sits on all four ends. It stands flat on uneven floors.'],
    ['What can go on it?', 'A lamp, a stack of books and a coffee, up to 25 kg. The oil finish takes a hot mug; use a coaster for a wet glass.'],
    ['How flat does it pack?', 'Seven centimeters. It fits in a large tote, which is why it is the piece people buy for a first apartment.'],
  ],
  'textile-cushion': [
    ['Can I wash it?', 'The cover zips off and goes in at 40°C (104°F). Line dry it and it keeps its shape; a tumble dryer will shrink the linen a little.'],
    ['What is the inner made of?', 'A recycled polyester fiber inner, feather-free, so it suits people with allergies. It plumps back after a shake.'],
    ['Do the colors match the daybed?', 'Yes. Oat, rust and fern are woven from the same yarn as the daybed covers, so they match exactly.'],
  ],
};
