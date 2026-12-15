// Registry of every location and every kind of furniture.
import * as home from './home.js';
import * as sweets from './sweets.js';
import * as park from './park.js';
import * as market from './market.js';
import * as beach from './beach.js';
import * as school from './school.js';
import * as pizza from './pizza.js';
import * as hospital from './hospital.js';
import * as therapy from './therapy.js';
import * as grandma from './grandma.js';
import * as zoo from './zoo.js';
import * as waterpark from './waterpark.js';
import * as playground from './playground.js';
import * as bakery from './bakery.js';
import * as donuts from './donuts.js';
import * as museum from './museum.js';
import * as arcade from './arcade.js';

const mods = [home, sweets, park, market, beach, school, pizza, hospital, therapy, grandma, zoo, waterpark, playground, bakery, donuts, museum, arcade];

export const FIX = Object.assign({}, ...mods.map((m) => m.fixtures));
export const SCENES = Object.assign({}, ...mods.map((m) => m.scenes));
