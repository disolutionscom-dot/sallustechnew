// What can be bought along the road, and who sells it. Prices in rupees.
// hp: how much better it makes you feel · hold: what is seen in the hand · arm: useful in a fight · wear: put on · gift: somebody may like it
export const GOODS = {
  tea: { ml: 'ചായ', en: 'Tea', p: 12, hp: 12, hold: 'tea', gift: 1 },
  kattan: { ml: 'കട്ടൻചായ', en: 'Black tea', p: 8, hp: 9, hold: 'tea', gift: 1 },
  pori: { ml: 'പഴംപൊരി', en: 'Banana fritter', p: 15, hp: 14, gift: 1 },
  unna: { ml: 'ഉന്നക്കായ', en: 'Unnakkaya', p: 20, hp: 16, gift: 1 },
  vada: { ml: 'പരിപ്പുവട', en: 'Parippu vada', p: 12, hp: 11, gift: 1 },
  cake: { ml: 'കേക്ക്', en: 'Slice of cake', p: 40, hp: 18, gift: 1 },
  chips: { ml: 'കായ വറുത്തത്', en: 'Banana chips', p: 30, hp: 12, gift: 1 },
  sarbath: { ml: 'നന്നാറി സർബത്ത്', en: 'Nannari sarbath', p: 25, hp: 18, hold: 'tea' },
  soda: { ml: 'സോഡ നാരങ്ങ', en: 'Lime soda', p: 20, hp: 14, hold: 'tea' },
  water: { ml: 'വെള്ളം', en: 'Bottle of water', p: 20, hp: 10, gift: 1 },
  banana: { ml: 'നേന്ത്രപ്പഴം', en: 'Banana', p: 10, hp: 8, gift: 1 },
  tender: { ml: 'ഇളനീർ', en: 'Tender coconut', p: 45, hp: 22, hold: 'coconut' },
  biriyani: { ml: 'തലശ്ശേരി ബിരിയാണി', en: 'Thalassery biriyani', p: 150, hp: 60, gift: 1 },
  meals: { ml: 'ഊണ്', en: 'Rice and curries', p: 70, hp: 40 },
  porotta: { ml: 'പൊറോട്ടയും കറിയും', en: 'Porotta and curry', p: 60, hp: 32, gift: 1 },
  fish: { ml: 'മത്തി, ഒര് കിലോ', en: 'Sardines, one kilo', p: 120, hold: 'fish', gift: 1 },
  stick: { ml: 'വടി', en: 'Stick', p: 120, arm: 'stick' },
  hammer: { ml: 'ചുറ്റിക', en: 'Hammer', p: 180, arm: 'hammer' },
  knife: { ml: 'കത്തി', en: 'Kitchen knife', p: 140, arm: 'knife' },
  gun: { ml: 'പൊട്ടാസ് തോക്ക്', en: 'Pop gun', p: 0, arm: 'gun' },
  umbrella: { ml: 'കുട', en: 'Umbrella', p: 250, hold: 'umbrella', wear: 'umbrella' },
  helmet: { ml: 'ഹെൽമറ്റ്', en: 'Helmet', p: 900, wear: 'helmet' },
  firstaid: { ml: 'ഫസ്റ്റ് എയ്ഡ്', en: 'First-aid kit', p: 220, hp: 100 },
  book: { ml: 'നോട്ടുബുക്ക്', en: 'Notebook', p: 40, gift: 1 },
  pen: { ml: 'പേന', en: 'Pen', p: 10, gift: 1 },
  mundu: { ml: 'പുതിയ മുണ്ട്', en: 'New mundu', p: 450, wear: 'mundu' },
  shirt: { ml: 'പുതിയ ഷർട്ട്', en: 'New shirt', p: 550, wear: 'shirt' },
};
export const TRADES = {
  tea: ['tea', 'kattan', 'pori', 'unna', 'vada'], bakery: ['cake', 'unna', 'chips', 'vada', 'soda', 'water'], cool: ['sarbath', 'soda', 'water', 'tender', 'chips'],
  general: ['water', 'banana', 'chips', 'umbrella', 'stick', 'firstaid'], hardware: ['hammer', 'stick', 'knife', 'helmet'], books: ['book', 'pen', 'umbrella', 'water'],
  medical: ['firstaid', 'water'], textile: ['shirt', 'mundu', 'umbrella'], hotel: ['biriyani', 'porotta', 'meals', 'tea', 'water'], fish: ['fish'],
  mart: ['water', 'chips', 'banana', 'cake', 'umbrella', 'helmet', 'firstaid', 'shirt'], veg: ['banana', 'tender', 'water'],
};
export const TRADE = { tea: ['ചായക്കട', 'Tea stall'], bakery: ['ബേക്കറി', 'Bakery'], cool: ['കൂൾബാർ', 'Cool bar'], general: ['പീട്യ', 'Small shop'], hardware: ['ഹാർഡ്‌വെയർ', 'Hardware'], books: ['സ്റ്റേഷനറി', 'Stationery'], medical: ['മെഡിക്കൽസ്', 'Chemist'], textile: ['തുണിക്കട', 'Clothes'], hotel: ['ഹോട്ടൽ', 'Restaurant'], fish: ['മീൻ', 'Fish'], mart: ['സൂപ്പർ മാർക്കറ്റ്', 'Supermarket'], veg: ['പച്ചക്കറി', 'Fruit and vegetables'] };
// which trade goes with which painted board (the numbers follow js/data/signs.js)
const N = { bakery: [0, 23], hotel: [1, 4, 13, 19, 20, 31, 33, 40], cool: [2, 42, 53], textile: [3, 12, 25, 26, 30], medical: [6, 7, 52], general: [8, 14, 16], hardware: [15, 22], mart: [17, 44, 49], tea: [18, 41, 47], books: [29, 50], fish: [11], veg: [36] }, S = { bakery: 'bakery', bake2: 'bakery', sweets: 'bakery', juice: 'cool', scoop: 'cool', mandi: 'hotel', mart: 'mart', rahmath: 'mart', medical: 'medical', builders: 'hardware', fish: 'fish', tea: 'tea', thattu: 'hotel' }, BY = {};
for (const k in N) for (const i of N[k]) BY[i] = k; Object.assign(BY, S);
export const tradeOf = id => BY[id] || null;
