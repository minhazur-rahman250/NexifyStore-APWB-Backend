import type { Picture } from '../products/product.entity.js';

export const categories = [
  { name: 'Kitchen', description: 'For cooking, storing and eating' },
  { name: 'Bath and body', description: 'For washing and care' },
  { name: 'Carry', description: 'Bags and baskets' },
  { name: 'Home and desk', description: 'For the room and the table' },
];

interface Sample {
  name: string;
  price: number;
  stock: number;
  picture: Picture;
  category: string;
  /** 0 or 1: which of the two sample sellers. */
  seller: 0 | 1;
  madeOf: string;
  afterUse: string;
  description: string;
}
export const products: Sample[] = [
  {
    name: 'Jute market bag',
    price: 350,
    stock: 42,
    picture: 'bag',
    category: 'Carry',
    seller: 0,
    madeOf: 'Woven jute, cotton handles',
    afterUse: 'Cut it up and compost it',
    description: 'A wide bag that stands open while you fill it. It holds a week of vegetables.',
  },
  {
    name: 'Steel water bottle, 750 ml',
    price: 890,
    stock: 18,
    picture: 'bottle',
    category: 'Kitchen',
    seller: 0,
    madeOf: 'Stainless steel, one silicone ring',
    afterUse: 'Steel recycling. Replace only the ring',
    description:
      'One bottle in place of the plastic ones you buy on the road. The mouth is wide enough for ice.',
  },
  {
    name: 'Bamboo toothbrush, pack of 4',
    price: 240,
    stock: 120,
    picture: 'brush',
    category: 'Bath and body',
    seller: 1,
    madeOf: 'Bamboo handle, nylon bristles',
    afterUse: 'Pull out the bristles, compost the handle',
    description: 'Four soft brushes, each with its own mark so a family can tell them apart.',
  },
  {
    name: 'Neem bar soap',
    price: 95,
    stock: 200,
    picture: 'soap',
    category: 'Bath and body',
    seller: 1,
    madeOf: 'Coconut oil, neem leaf, lye',
    afterUse: 'Nothing is left. The wrapper is paper',
    description: 'A hard bar that lasts about a month if you keep it dry between washes.',
  },
  {
    name: 'Cane storage basket',
    price: 780,
    stock: 9,
    picture: 'basket',
    category: 'Carry',
    seller: 0,
    madeOf: 'Split cane, no varnish',
    afterUse: 'Compost it, or use it as kindling',
    description: 'For onions, laundry or toys. Air passes through, so nothing gets damp at the bottom.',
  },
  {
    name: 'Clay tea cup, set of 6',
    price: 420,
    stock: 30,
    picture: 'cup',
    category: 'Kitchen',
    seller: 1,
    madeOf: 'Fired river clay, no glaze',
    afterUse: 'Break it into the soil of a pot plant',
    description: 'The cup from the roadside stall, fired longer so that you can wash it and use it again.',
  },
  {
    name: 'Areca leaf plate, pack of 25',
    price: 375,
    stock: 64,
    picture: 'plate',
    category: 'Kitchen',
    seller: 0,
    madeOf: 'Fallen areca palm leaf, pressed with heat',
    afterUse: 'Compost it with the food still on it',
    description: 'For a gathering where nobody wants to wash up. Holds hot rice and curry without bending.',
  },
  {
    name: 'Recycled paper notebook',
    price: 180,
    stock: 85,
    picture: 'notebook',
    category: 'Home and desk',
    seller: 1,
    madeOf: 'Recycled cotton and office paper',
    afterUse: 'Paper recycling. The thread is cotton',
    description: 'Eighty plain pages, sewn so that it lies flat. The paper takes fountain pen ink.',
  },
  {
    name: 'Coconut shell lamp',
    price: 1250,
    stock: 5,
    picture: 'lamp',
    category: 'Home and desk',
    seller: 1,
    madeOf: 'Coconut shell, jute cord, LED bulb',
    afterUse: 'Bring the bulb to e-waste, compost the shell',
    description: 'Small holes in the shell throw a pattern on the wall. The LED bulb can be changed.',
  },
  {
    name: 'Money plant in a clay pot',
    price: 320,
    stock: 14,
    picture: 'plant',
    category: 'Home and desk',
    seller: 0,
    madeOf: 'A rooted cutting, soil, unglazed clay',
    afterUse: 'Take a cutting and give it away',
    description: 'It grows in weak light and forgives a missed week of water.',
  },
  {
    name: 'Gamcha kitchen cloth, pack of 3',
    price: 290,
    stock: 55,
    picture: 'cloth',
    category: 'Kitchen',
    seller: 0,
    madeOf: 'Handloom cotton',
    afterUse: 'Use it as a rag, then compost it',
    description: 'Thin cotton dries fast, so it does not smell. It gets softer with every wash.',
  },
  {
    name: 'Glass storage jar, 1 litre',
    price: 260,
    stock: 0,
    picture: 'jar',
    category: 'Kitchen',
    seller: 1,
    madeOf: 'Glass, tin lid',
    afterUse: 'Glass and metal recycling',
    description: 'Keeps lentils and spices dry. You can see how much is left without opening it.',
  },
];
