// Every prop in the game. Props are drawn with the device's own emoji font, so
// there is nothing to download and hundreds of things to play with.
//   g     glyph            s      size in world px (default 68)
//   eat   bites to finish  drink  sips to finish
//   wear  'head' | 'face'  cook   what it turns into inside a hot oven
//   react how a character feels after tasting it
//   tap   what happens when it is tapped
//   f     a CSS filter that tints the glyph

const F = (g, o = {}) => ({ g, eat: 3, ...o });      // food
const D = (g, o = {}) => ({ g, drink: 2, ...o });    // drink
const T = (g, o = {}) => ({ g, ...o });              // toy / thing

export const ITEMS = {
  // fruit & veg
  apple: F('🍎'), greenapple: F('🍏'), banana: F('🍌'), grapes: F('🍇'), strawberry: F('🍓', { s: 58 }),
  watermelon: F('🍉'), orange: F('🍊'), pear: F('🍐'), cherries: F('🍒'), pineapple: F('🍍', { s: 78 }),
  peach: F('🍑'), kiwi: F('🥝'), lemon: F('🍋', { react: 'sour' }), coconut: F('🥥'), avocado: F('🥑'),
  carrot: F('🥕'), broccoli: F('🥦'), corn: F('🌽', { cook: 'popcorn' }), tomato: F('🍅'), cucumber: F('🥒'),
  pepper: F('🌶️', { react: 'hot', eat: 1 }), potato: F('🥔', { cook: 'fries' }), mushroom: F('🍄'),
  // fridge & pantry
  cheese: F('🧀'), bread: F('🍞', { cook: 'sandwich' }), egg: F('🥚', { s: 54, cook: 'friedegg' }), meat: F('🥩', { cook: 'roast' }),
  fish: F('🐟', { cook: 'shrimp' }), honey: F('🍯'), can: T('🥫', { cook: 'spaghetti' }), peanuts: F('🥜', { s: 56 }),
  salt: T('🧂', { s: 54 }), butter: F('🧈', { s: 56, cook: 'pancakes' }), ice: F('🧊', { s: 54, react: 'cold', eat: 1 }),
  // cooked & meals
  friedegg: F('🍳'), roast: F('🍖'), chicken: F('🍗'), shrimp: F('🍤'), fries: F('🍟'), popcorn: F('🍿'),
  sandwich: F('🥪'), pancakes: F('🥞'), waffle: F('🧇'), spaghetti: F('🍝'), pizza: F('🍕'), burger: F('🍔'),
  hotdog: F('🌭'), taco: F('🌮'), sushi: F('🍣'), riceball: F('🍙'), dumpling: F('🥟'), salad: F('🥗'),
  pretzel: F('🥨'), croissant: F('🥐'), bagel: F('🥯'), baguette: F('🥖'),
  // sweets
  cookie: F('🍪', { s: 58 }), donut: F('🍩'), cupcake: F('🧁'), cake: F('🍰'), bigcake: F('🎂', { s: 84, eat: 5 }),
  pie: F('🥧'), chocolate: F('🍫'), candy: F('🍬', { s: 54, eat: 1 }), lollipop: F('🍭', { eat: 4 }), dango: F('🍡'),
  icecream: F('🍦', { react: 'cold' }), sundae: F('🍨', { react: 'cold' }), shavedice: F('🍧', { react: 'cold' }),
  custard: F('🍮'), gumred: F('🔴', { s: 40, eat: 1 }), gumblue: F('🔵', { s: 40, eat: 1 }), gumyellow: F('🟡', { s: 40, eat: 1 }),
  gumgreen: F('🟢', { s: 40, eat: 1 }), gumpurple: F('🟣', { s: 40, eat: 1 }),
  // drinks
  milk: D('🥛'), juice: D('🧃'), soda: D('🥤'), tea: D('☕', { react: 'hot' }), bubbletea: D('🧋'), bottle: D('🍼'),
  // wearables
  tophat: T('🎩', { wear: 'head', s: 84 }), crown: T('👑', { wear: 'head', s: 76 }), cap: T('🧢', { wear: 'head', s: 84 }),
  gradcap: T('🎓', { wear: 'head', s: 88 }), sunhat: T('👒', { wear: 'head', s: 90 }), helmet: T('⛑️', { wear: 'head', s: 88 }),
  bow: T('🎀', { wear: 'head', s: 58 }), shades: T('🕶️', { wear: 'face', s: 84 }), specs: T('👓', { wear: 'face', s: 84 }),
  goggles: T('🥽', { wear: 'face', s: 86 }),
  // toys
  ball: T('⚽', { tap: 'kick', bounce: 0.72 }), basketball: T('🏀', { tap: 'kick', bounce: 0.8 }),
  beachball: T('🏐', { tap: 'kick', bounce: 0.78, s: 76 }), tennis: T('🎾', { tap: 'kick', bounce: 0.82, s: 46 }),
  teddy: T('🧸', { tap: 'squeak', s: 78 }), robot: T('🤖', { tap: 'beep' }), rocket: T('🚀', { tap: 'launch' }),
  car: T('🚗', { tap: 'honk' }), train: T('🚂', { tap: 'toot', s: 76 }), plane: T('✈️', { tap: 'launch' }),
  dino: T('🦖', { tap: 'roar', s: 80 }), bronto: T('🦕', { tap: 'roar', s: 80 }), unicorn: T('🦄', { tap: 'sparkle', s: 76 }),
  duck: T('🦆', { tap: 'squeak' }), balloon: T('🎈', { rise: true, tap: 'pop', s: 76 }), kite: T('🪁', { s: 80 }),
  yoyo: T('🪀', { s: 54, tap: 'spin' }), puzzle: T('🧩', { s: 56 }), dice: T('🎲', { s: 52, tap: 'spin' }),
  guitar: T('🎸', { tap: 'strum', s: 86 }), drum: T('🥁', { tap: 'drum', s: 76 }), trumpet: T('🎺', { tap: 'toot', s: 76 }),
  bell: T('🔔', { tap: 'ding', s: 58 }), wand: T('🪄', { tap: 'sparkle' }), gift: T('🎁', { tap: 'gift', s: 72 }),
  bookred: T('📕', { s: 58 }), bookgreen: T('📗', { s: 58 }), bookblue: T('📘', { s: 58 }), crayon: T('🖍️', { s: 56 }),
  camera: T('📷', { tap: 'flash', s: 60 }), phone: T('📱', { tap: 'beep', s: 54 }), umbrella: T('☂️', { s: 84 }),
  torch: T('🔦', { s: 58 }), key: T('🔑', { s: 50 }), gem: T('💎', { tap: 'sparkle', s: 54 }), coin: T('🪙', { tap: 'ding', s: 48 }),
  star: T('⭐', { tap: 'sparkle', s: 56 }), shell: T('🐚', { s: 56 }), flower: T('🌸', { s: 54 }), sunflower: T('🌻', { s: 66 }),
  tulip: T('🌷', { s: 60 }), bucket: T('🪣', { s: 62 }), bone: T('🦴', { s: 56 }), tropfish: T('🐠', { s: 58 }),
  soap: T('🧼', { s: 52, tap: 'bubbles' }), toothbrush: T('🪥', { s: 58 }), sponge: T('🧽', { s: 54, tap: 'squeak' }),
  lotion: T('🧴', { s: 60 }), broom: T('🧹', { s: 86 }), basket: T('🧺', { s: 72 }), backpack: T('🎒', { s: 70 }),
  medal: T('🏅', { s: 56 }), trophy: T('🏆', { s: 70, tap: 'sparkle' }), skateboard: T('🛹', { s: 80 }), scooter: T('🛴', { s: 96 }),
  crab: T('🦀', { tap: 'squeak', s: 60 }), turtle: T('🐢', { s: 64, tap: 'squeak' }), butterfly: T('🦋', { s: 52 }),
  ladybug: T('🐞', { s: 44 }), snail: T('🐌', { s: 52 }), frog: T('🐸', { tap: 'ribbit', s: 58 }), chick: T('🐥', { tap: 'squeak', s: 54 }),
  octopus: T('🐙', { s: 68, tap: 'squeak' }), whale: T('🐳', { s: 84, tap: 'bubbles' }), dolphin: T('🐬', { s: 84, tap: 'squeak' }),
  flamingo: T('🦩', { s: 88 }), plate: T('🍽️', { s: 66 }), cup: T('🥤', { s: 56 }), teapot: T('🫖', { s: 66 }),
  paint: T('🎨', { s: 62 }), blocks: T('🧱', { s: 56 }), magnet: T('🧲', { s: 52 }), globe: T('🌍', { s: 66, tap: 'spin' }),
  anchor: T('⚓', { s: 62 }), ring: T('🛟', { s: 76 }), snowman: T('⛄', { s: 76 }), ghost: T('👻', { s: 66, tap: 'boo' }),
  alien: T('👾', { s: 60, tap: 'beep' }), bag: T('🛍️', { s: 72 }), cart: T('🛒', { s: 84 }), starfish: T('⭐', { s: 50 }), moon: T('🌙', { s: 56 }), rainbow: T('🌈', { s: 80 }),
};

// zoo & farm animals (drop food on them to feed them)
const A = (g, tap, s = 96) => ({ g, s, tap, pet: true });
Object.assign(ITEMS, {
  lion: A('🦁', 'roar'), tiger: A('🐯', 'roar'), elephant: A('🐘', 'trumpet', 124), giraffe: A('🦒', 'squeak', 136), zebra: A('🦓', 'baa', 104),
  monkey: A('🐒', 'monkey', 84), gorilla: A('🦍', 'roar', 104), panda: A('🐼', 'squeak', 88), koala: A('🐨', 'squeak', 76), kangaroo: A('🦘', 'boing', 100),
  penguin: A('🐧', 'quack', 76), hippo: A('🦛', 'roar', 110), croc: A('🐊', 'hiss', 104), parrot: A('🦜', 'chirp', 72), peacock: A('🦚', 'chirp', 90),
  snake: A('🐍', 'hiss', 76), goat: A('🐐', 'baa', 84), sheep: A('🐑', 'baa', 84), rabbit: A('🐇', 'squeak', 68), camel: A('🐫', 'baa', 112), seal: A('🦭', 'woof', 84),
});
Object.assign(ITEMS.chick, { pet: true }); Object.assign(ITEMS.flamingo, { pet: true, tap: 'quack' }); Object.assign(ITEMS.duck, { pet: true, tap: 'quack' });
Object.assign(ITEMS.turtle, { pet: true }); Object.assign(ITEMS.frog, { pet: true });

// school, hospital, therapy, pizza, garden and pool things
Object.assign(ITEMS, {
  pencil: T('✏️', { s: 56 }), ruler: T('📏', { s: 60 }), scissors: T('✂️', { s: 56, tap: 'snip' }), notebook: T('📓', { s: 58 }), abacus: T('🧮', { s: 66, tap: 'tick' }),
  magnifier: T('🔍', { s: 58 }), clipboard: T('📋', { s: 60 }), mic: T('🎤', { s: 62, tap: 'tune' }), headphones: T('🎧', { s: 84, wear: 'head', wearDy: 0.62 }),
  stethoscope: T('🩺', { s: 64, tap: 'beep' }), syringe: T('💉', { s: 58, tap: 'squeak' }), pill: T('💊', { s: 46 }), bandage: T('🩹', { s: 52 }), thermometer: T('🌡️', { s: 60, tap: 'beep' }), tooth: T('🦷', { s: 50 }),
  ticket: T('🎟️', { s: 56 }), yarn: T('🧶', { s: 58 }), radio: T('📻', { s: 66, tap: 'tune' }), seedling: T('🌱', { s: 50 }), pumpkin: F('🎃', { s: 76 }), lettuce: F('🥬'),
  dough: F('🫓', { cook: 'pizza' }), bellpepper: F('🫑'), onion: F('🧅', { react: 'sour' }), garlic: F('🧄', { s: 54, react: 'sour' }), pizzabox: T('📦', { s: 70, tap: 'gift' }),
  squirt: T('🔫', { s: 62, tap: 'bubbles' }), flipflop: T('🩴', { s: 56 }), snorkel: T('🤿', { s: 84, wear: 'face' }), whistle: T('📯', { s: 60, tap: 'toot' }),
  sticker: T('🌟', { s: 52, tap: 'sparkle' }), cards: T('🃏', { s: 56 }), brick: T('🧱', { s: 56 }), hay: T('🌾', { s: 60 }),
});

// bakery, donut shop, museum and arcade things (`f` tints a glyph: one donut emoji, four flavours)
Object.assign(ITEMS, {
  donutpink: F('🍩', { f: 'hue-rotate(300deg) saturate(1.5)' }), donutblue: F('🍩', { f: 'hue-rotate(175deg) saturate(1.6)' }), donutmint: F('🍩', { f: 'hue-rotate(95deg) saturate(1.3)' }),
  amphora: T('🏺', { s: 72 }), moai: T('🗿', { s: 78 }), telescope: T('🔭', { s: 74 }), microscope: T('🔬', { s: 66 }), scroll: T('📜', { s: 58 }),
  planet: T('🪐', { s: 72, tap: 'spin' }), compass: T('🧭', { s: 54 }), hourglass: T('⏳', { s: 56 }), masks: T('🎭', { s: 66 }), ufo: T('🛸', { s: 72, tap: 'launch' }),
  joystick: T('🕹️', { s: 62, tap: 'beep' }), gamepad: T('🎮', { s: 64, tap: 'beep' }), bowling: T('🎳', { s: 70 }), dart: T('🎯', { s: 66 }), eightball: T('🎱', { s: 52, tap: 'kick', bounce: 0.6 }),
});

export const TOYBOX = ['ball', 'teddy', 'robot', 'rocket', 'car', 'train', 'dino', 'bronto', 'unicorn', 'duck', 'balloon', 'yoyo', 'puzzle', 'dice', 'guitar', 'drum', 'trumpet', 'bell', 'wand', 'basketball', 'plane', 'ghost', 'alien', 'kite', 'blocks'];
export const GIFTS = ['teddy', 'robot', 'crown', 'unicorn', 'gem', 'trophy', 'wand', 'dino', 'rocket', 'bigcake', 'star', 'balloon', 'shades', 'tophat'];

export const itemSize = (def) => def.s || 68;
