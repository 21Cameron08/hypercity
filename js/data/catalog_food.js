/* HYPERCITY — catalog: restaurant menus, street food, groceries, drinks, alcohol.
   Effects array = [hunger, energy, fun, health, stress, hygiene] deltas on 0..100 needs (stress negative = relief).
   HC.data.menus[type] = [productId...] ; HC.catalog.menu(type) reads it. Grocery items with cook:{needs, mins} must be prepared at home. */
(function () {
  'use strict';
  const HC = window.HC, { E, add } = HC.catalogBuild;
  const MENU = (HC.data.menus = {});
  const M = (types, p) => { types.split(',').forEach((t) => (MENU[t] || (MENU[t] = [])).push(p.id)); return p; };
  /* dish: d('diner,delivery', 'Name', price, icon, colour, [fx], mins, extra) — brand Local Kitchen unless extra.brand */
  const d = (types, name, price, k, c, fx, mins, x) => { x = Object.assign({ shelf: 'menu' }, x || {}); const b = x.brand || 'local'; delete x.brand; return M(types, E(b, name, x.cat || 'food', x.sub || types.split(',')[0], price, k, c, fx, mins == null ? 25 : mins, x)); };
  const q = (types, name, price, k, c, fx, mins, x) => d(types, name, price, k, c, fx, mins == null ? 5 : mins, Object.assign({ cat: 'drink' }, x || {}));

  /* ---------- Bun Baron (fast food) ---------- */
  const bb = (n, p, k, c, fx, x) => d('fastfood', n, p, k, c, fx, 10, Object.assign({ brand: 'bunbaron' }, x || {}));
  M('delivery', bb('Baron Burger', 5.49, 'burger', 'camel/red', [38, 4, 3, -1, -1], { desc: 'The one on the billboard. Looks nothing like the billboard.' }));
  M('delivery', bb('Double Baron', 7.99, 'burger', 'camel/brown', [52, 4, 4, -2, -1]));
  bb('Crown Royale', 10.49, 'burger', 'camel/gold', [66, 3, 6, -3, -2], { desc: 'Three patties, bacon, a fried egg and a liability waiver.' });
  bb('Crispy Chicken Sandwich', 6.49, 'burger', 'tan/amber', [42, 4, 3, -1, -1]);
  bb('Garden Baron', 6.29, 'burger', 'camel/green', [34, 4, 2, 1, 0]);
  bb('Nugget Six', 4.29, 'fries', 'amber/red', [22, 2, 3, -1, 0]);
  M('delivery', bb('Nugget Twenty', 9.99, 'fries', 'amber/gold', [56, 3, 5, -2, -1]));
  bb('Crown Fries', 2.79, 'fries', 'yellow/red', [16, 2, 3, -1, 0]);
  bb('Loaded Fries', 4.99, 'fries', 'yellow/orange', [28, 2, 4, -2, -1]);
  bb('Baron Jr. Box', 4.99, 'burger', 'camel/sky', [30, 3, 7, -1, -2], { desc: 'Comes with a paper crown. Yes, you can keep it.' });
  bb('Breakfast Bun', 3.99, 'burger', 'tan/yellow', [30, 6, 2, -1, 0]);
  bb('Apple Pie Pocket', 1.49, 'croissant', 'amber/red', [10, 3, 3, -1, -1]);
  bb('Baron Feast Bucket', 24.99, 'fries', 'red/gold', [95, 4, 9, -4, -3]);
  ['Vanilla=cream', 'Chocolate=brown', 'Strawberry=pink'].forEach((v) => { const [n, c] = v.split('='); d('fastfood', 'Baron Shake (' + n + ')', 3.99, 'cup', c + '/red', [14, 6, 5, -1, -2], 5, { brand: 'bunbaron', cat: 'drink' }); });
  d('fastfood', 'Fountain Fizzl', 1.99, 'cup', 'red/white', [3, 5, 2, -1, 0], 4, { brand: 'bunbaron', cat: 'drink' });

  /* ---------- Drip Theory (cafe) ---------- */
  const dt = (n, p, k, c, fx, x) => d('cafe', n, p, k, c, fx, 6, Object.assign({ brand: 'drip', cat: 'drink' }, x || {}));
  dt('Drip Coffee', 2.75, 'coffee', 'white/brown', [1, 14, 2, 0, -2]);
  dt('Espresso', 3, 'coffee', 'white/espresso', [0, 18, 2, 0, -1]);
  dt('Flat White', 4.5, 'coffee', 'white/tan', [3, 16, 4, 0, -3]);
  dt('Oat Latte', 5.25, 'coffee', 'cream/tan', [4, 15, 4, 0, -3]);
  dt('Cold Brew', 4.75, 'cup', 'espresso/white', [1, 20, 3, 0, -1]);
  dt('Nitro Cold Brew', 5.5, 'cup', 'ebony/cream', [1, 24, 4, 0, 0]);
  dt('Cannery Caramel Latte', 5.75, 'coffee', 'cream/amber', [6, 15, 6, -1, -4], { desc: 'Salted caramel, named for the building the first shop was in.' });
  dt('Harbor Fog', 5.25, 'tea', 'cream/lilac', [3, 8, 5, 1, -6], { desc: 'Earl grey, steamed milk, vanilla. For grey mornings on the pier.' });
  dt('Matcha Latte', 5.5, 'coffee', 'cream/green', [3, 12, 4, 2, -4]);
  dt('Masala Chai', 4.75, 'tea', 'cream/rust', [3, 10, 4, 1, -5]);
  dt('Hot Chocolate', 4.25, 'coffee', 'white/brown', [6, 4, 6, 0, -5]);
  const dtf = (n, p, k, c, fx) => d('cafe', n, p, k, c, fx, 8, { brand: 'drip' });
  dtf('Butter Croissant', 3.75, 'croissant', 'amber', [14, 2, 3, 0, -1]);
  dtf('Almond Croissant', 4.5, 'croissant', 'tan/cream', [17, 2, 4, 0, -2]);
  dtf('Blueberry Muffin', 3.5, 'cake', 'tan/indigo', [16, 2, 3, 0, -1]);
  dtf('Banana Bread', 3.25, 'bread', 'brown/tan', [14, 2, 3, 0, -1]);
  dtf('Oatmeal Cookie', 2.5, 'cookie', 'tan/brown', [9, 2, 3, 0, -1]);
  dtf('Avocado Toast', 9.5, 'sandwich', 'tan/green', [32, 4, 4, 3, -1]);
  dtf('Breakfast Sandwich', 7.25, 'sandwich', 'tan/yellow', [36, 5, 3, 0, -1]);

  /* ---------- diner ---------- */
  d('diner', 'Two-Egg Breakfast', 8.5, 'plate', 'white/yellow', [45, 6, 3, 1, -2]);
  d('diner', 'Pancake Stack', 9, 'plate', 'white/amber', [50, 5, 6, -1, -3]);
  d('diner', "Dockworker's Skillet", 12.5, 'plate', 'charcoal/amber', [70, 6, 5, -1, -3], 30, { desc: 'Potatoes, sausage, peppers, three eggs. Built for a twelve-hour shift.' });
  d('diner,delivery', 'Club Sandwich', 11, 'sandwich', 'tan/green', [48, 4, 4, 0, -2]);
  d('diner', 'Patty Melt', 11.5, 'sandwich', 'brown/amber', [52, 4, 5, -1, -2]);
  d('diner', 'Meatloaf Plate', 13.5, 'plate', 'white/brown', [62, 4, 5, 0, -4]);
  d('diner', 'Chicken Fried Steak', 14.5, 'plate', 'white/tan', [68, 3, 6, -2, -4]);
  d('diner', 'Tomato Soup & Grilled Cheese', 9.5, 'soup', 'white/red', [40, 4, 6, 1, -6]);
  d('diner', 'Chili Bowl', 7.5, 'bowl', 'white/rust', [38, 4, 4, 0, -2]);
  d('diner', 'Cobb Salad', 11, 'salad', 'white/green', [34, 4, 2, 4, -1]);
  d('diner', 'Slice of Pie', 4.5, 'cake', 'tan/red', [14, 2, 7, 0, -4]);
  q('diner', 'Bottomless Coffee', 2.25, 'coffee', 'white/brown', [0, 12, 1, 0, -1], 5, { desc: 'Burnt, endless, and somehow exactly right at 3 a.m.' });
  q('diner', 'Malted Milkshake', 5.5, 'cup', 'cream/pink', [14, 5, 6, -1, -3]);

  /* ---------- pizzeria ---------- */
  d('pizzeria', 'Cheese Slice', 3.5, 'pizza', 'amber/red', [22, 2, 3, -1, -1], 6);
  d('pizzeria', 'Pepperoni Slice', 4, 'pizza', 'amber/crimson', [24, 2, 4, -1, -1], 6);
  d('pizzeria,delivery', 'Whole Margherita', 16, 'pizza', 'cream/red', [72, 4, 7, 0, -3], 30);
  d('pizzeria,delivery', 'Whole Pepperoni', 18, 'pizza', 'amber/crimson', [76, 4, 8, -2, -3], 30);
  d('pizzeria', 'Saltgate Special', 21, 'pizza', 'amber/olive', [78, 4, 8, 0, -4], 30, { desc: 'Anchovy, olive, chili. The neighbourhood has been arguing about it since 1958.' });
  d('pizzeria', 'White Clam Pie', 23, 'pizza', 'cream/sage', [76, 4, 10, 0, -4], 30);
  d('pizzeria', 'Garlic Knots', 5, 'bread', 'tan/green', [18, 2, 3, 0, -1], 8);
  d('pizzeria', 'Calzone', 11, 'croissant', 'tan/red', [50, 3, 5, -1, -2]);
  d('pizzeria', 'Caesar Salad', 9, 'salad', 'white/green', [26, 3, 2, 3, -1]);
  d('pizzeria', 'Cannoli', 4.5, 'croissant', 'tan/cream', [12, 2, 6, 0, -3], 6);
  q('pizzeria,bar,seafood', 'House Red (glass)', 8, 'wine', 'wine', [0, -2, 5, -1, -8]);

  /* ---------- noodle bar ---------- */
  d('noodle,delivery', 'Tonkotsu Ramen', 14, 'noodles', 'red/cream', [60, 5, 6, 1, -3]);
  d('noodle', 'Spicy Miso Ramen', 14.5, 'noodles', 'black/orange', [60, 6, 7, 1, -3]);
  d('noodle', 'Shoyu Ramen', 13, 'noodles', 'navy/tan', [56, 5, 5, 1, -3]);
  d('noodle,delivery', 'Beef Pho', 13.5, 'noodles', 'white/brown', [58, 5, 6, 3, -4]);
  d('noodle', 'Dan Dan Noodles', 12, 'noodles', 'white/rust', [52, 5, 6, 0, -2]);
  d('noodle', 'Pad See Ew', 13, 'noodles', 'teal/brown', [56, 4, 6, 0, -2]);
  d('noodle', 'Veggie Udon', 12, 'noodles', 'cream/green', [50, 5, 4, 3, -3]);
  d('noodle', 'Gyoza (6)', 7, 'dumpling', 'cream/brown', [24, 2, 4, 0, -1], 10);
  d('noodle', 'Pork Bun', 4.5, 'dumpling', 'white/rust', [18, 2, 4, 0, -1], 6);
  q('noodle', 'Iced Barley Tea', 2.5, 'cup', 'amber/white', [0, 3, 1, 1, -2]);

  /* ---------- taqueria ---------- */
  d('taqueria', 'Al Pastor Taco', 3.75, 'taco', 'yellow/orange', [18, 2, 4, 0, -1], 5);
  d('taqueria', 'Carnitas Taco', 3.75, 'taco', 'yellow/brown', [18, 2, 4, 0, -1], 5);
  d('taqueria', 'Baja Fish Taco', 4.5, 'taco', 'yellow/sky', [18, 2, 5, 1, -1], 5);
  d('taqueria', 'Nopal Taco', 3.5, 'taco', 'yellow/green', [15, 2, 3, 2, -1], 5);
  d('taqueria,delivery', 'Burrito Grande', 11, 'burrito', 'tan/red', [64, 4, 5, 0, -2], 15);
  d('taqueria', 'Quesadilla', 8.5, 'taco', 'tan/amber', [40, 3, 4, -1, -1], 12);
  d('taqueria', 'Nachos Supreme', 10, 'plate', 'white/amber', [46, 3, 7, -2, -2], 15);
  d('taqueria', 'Elote', 4.5, 'corn', 'yellow/white', [16, 2, 5, 1, -1], 6);
  d('taqueria', 'Churros', 5, 'croissant', 'amber/brown', [14, 3, 6, -1, -3], 6);
  q('taqueria', 'Horchata', 3.5, 'cup', 'cream/tan', [4, 4, 4, 0, -3]);
  q('taqueria', 'Agua Fresca', 3.25, 'cup', 'pink/green', [2, 4, 3, 2, -2]);

  /* ---------- sushi ---------- */
  d('sushi', 'Salmon Nigiri (2)', 7, 'sushi', 'white/coral', [14, 2, 5, 2, -2], 8);
  d('sushi', 'Tuna Roll', 8, 'sushi', 'black/crimson', [18, 2, 5, 2, -2], 10);
  d('sushi,delivery', 'Verity Bay Roll', 14, 'sushi', 'black/orange', [30, 3, 7, 2, -3], 15, { desc: 'Bay crab, cucumber, a smear of something the chef will not name.' });
  d('sushi', 'Dragon Roll', 16, 'sushi', 'black/green', [32, 3, 8, 2, -3], 15);
  d('sushi', 'Chirashi Bowl', 24, 'bowl', 'black/coral', [55, 4, 9, 4, -5], 25);
  d('sushi', 'Omakase (12 pieces)', 95, 'sushi', 'ebony/gold', [70, 8, 18, 4, -12], 70, { tier: 4, desc: 'Chef\'s choice. You sit, he decides, nobody speaks.' });
  d('sushi', 'Miso Soup', 3.5, 'soup', 'black/tan', [8, 2, 2, 2, -2], 5);
  d('sushi', 'Edamame', 5, 'bowl', 'white/green', [10, 2, 2, 3, -1], 6);
  d('sushi', 'Mochi Ice Cream', 6, 'icecream', 'pink/mint', [8, 2, 6, 0, -3], 5);
  q('sushi', 'Sake Flask', 12, 'bottle', 'white/sky', [0, -3, 7, -1, -10], 15);

  /* ---------- curry house ---------- */
  d('curry,delivery', 'Butter Chicken', 15, 'bowl', 'copper/orange', [62, 4, 7, 1, -4]);
  d('curry', 'Lamb Vindaloo', 16.5, 'bowl', 'copper/crimson', [64, 5, 7, 0, -3], 25, { desc: 'Ordered "extra hot" exactly once per customer.' });
  d('curry', 'Chana Masala', 12.5, 'bowl', 'copper/mustard', [55, 4, 5, 3, -3]);
  d('curry', 'Saag Paneer', 13.5, 'bowl', 'copper/forest', [54, 4, 5, 4, -3]);
  d('curry,delivery', 'Chicken Biryani', 15.5, 'plate', 'copper/yellow', [66, 4, 7, 1, -4]);
  d('curry', 'Thali Platter', 22, 'plate', 'silver/orange', [86, 5, 10, 3, -6], 40);
  d('curry', 'Garlic Naan', 3.5, 'bread', 'tan/green', [14, 1, 3, 0, -1], 5);
  d('curry', 'Samosa (2)', 5, 'dumpling', 'amber/green', [18, 2, 4, 0, -1], 6);
  q('curry', 'Mango Lassi', 4.5, 'cup', 'amber/white', [8, 4, 5, 2, -3]);
  q('curry', 'Cutting Chai', 3, 'tea', 'white/rust', [2, 9, 3, 1, -4]);

  /* ---------- dumpling house ---------- */
  d('dumpling,delivery', 'Soup Dumplings (6)', 9.5, 'dumpling', 'cream/tan', [34, 3, 7, 0, -3], 15, { desc: 'Bite the corner first. Everyone learns this the hard way.' });
  d('dumpling', 'Pork & Chive Dumplings (10)', 9, 'dumpling', 'cream/green', [42, 3, 5, 0, -2], 15);
  d('dumpling', 'Pan-Fried Potstickers', 9.5, 'dumpling', 'amber/brown', [40, 3, 6, -1, -2], 15);
  d('dumpling', 'Shrimp Har Gow', 8, 'dumpling', 'white/coral', [26, 2, 6, 1, -2], 12);
  d('dumpling', 'Char Siu Bao', 4.5, 'dumpling', 'white/crimson', [20, 2, 4, 0, -1], 6);
  d('dumpling', 'Scallion Pancake', 6, 'bread', 'amber/green', [22, 2, 4, 0, -1], 8);
  d('dumpling', 'Wonton Soup', 8.5, 'soup', 'white/tan', [36, 3, 5, 2, -4], 15);
  d('dumpling', 'Congee', 7.5, 'bowl', 'white/cream', [34, 3, 3, 3, -5], 15);
  d('dumpling,bakery', 'Egg Tart', 3, 'cookie', 'yellow/tan', [10, 2, 5, 0, -2], 4);
  q('dumpling', 'Jasmine Tea (pot)', 4, 'tea', 'white/sage', [0, 6, 3, 2, -6], 10);

  /* ---------- barbecue ---------- */
  d('bbq', 'Brisket Plate', 19, 'steak', 'brown/espresso', [76, 3, 8, -1, -5], 30);
  d('bbq,delivery', 'Pulled Pork Sandwich', 12, 'burger', 'tan/rust', [54, 3, 6, -1, -3], 15);
  d('bbq', 'Half Rack Ribs', 18, 'steak', 'rust/espresso', [70, 3, 8, -1, -4], 30);
  d('bbq', 'Full Rack Ribs', 29, 'steak', 'crimson/espresso', [96, 3, 11, -3, -6], 45);
  d('bbq', 'Burnt Ends', 14, 'steak', 'espresso/rust', [50, 3, 8, -1, -3], 20);
  d('bbq', 'Mac & Cheese', 5, 'bowl', 'white/amber', [22, 2, 4, -1, -2], 8);
  d('bbq', 'Cornbread', 3, 'bread', 'yellow/amber', [14, 2, 3, 0, -1], 5);
  d('bbq', 'Coleslaw', 3, 'salad', 'white/sage', [10, 1, 1, 2, 0], 5);
  d('bbq', 'Banana Pudding', 5, 'bowl', 'white/yellow', [14, 2, 6, 0, -3], 6);
  q('bbq,countryclub', 'Sweet Tea', 2.75, 'cup', 'amber/white', [2, 5, 3, -1, -2]);

  /* ---------- seafood shack ---------- */
  d('seafood,delivery', 'Fish & Chips', 15, 'fish', 'amber/yellow', [62, 3, 6, -1, -3]);
  d('seafood', 'Clam Chowder Bread Bowl', 12, 'soup', 'tan/cream', [54, 3, 7, 0, -5], 25, { desc: 'The Strand in a bowl. You eat the bowl.' });
  d('seafood', 'Lobster Roll', 26, 'hotdog', 'tan/coral', [48, 3, 12, 1, -5], 20);
  d('seafood', 'Oysters (half dozen)', 19, 'plate', 'ice/stone', [16, 3, 10, 2, -4], 20);
  d('seafood', 'Grilled Bay Snapper', 28, 'fish', 'coral/green', [60, 4, 9, 5, -5], 35);
  d('seafood', 'Crab Boil for Two', 58, 'plate', 'crimson/yellow', [92, 4, 15, 1, -8], 50);
  d('seafood', 'Shrimp Basket', 14, 'fries', 'amber/coral', [50, 3, 6, -1, -2], 15);
  d('seafood', 'Seaweed Salad', 7, 'salad', 'white/emerald', [14, 2, 2, 4, -1], 8);
  d('seafood', 'Key Lime Tart', 7, 'cake', 'tan/lime', [12, 2, 7, 0, -3], 8);
  q('seafood,bar', 'Saltgate Lager (pint)', 6.5, 'beer', 'amber/white', [3, -3, 6, -1, -9], 15, { brand: 'saltbrew' });

  /* ---------- steakhouse ---------- */
  const sh = { tier: 4 };
  d('steakhouse', 'Filet Mignon 8oz', 54, 'steak', 'brown/crimson', [70, 6, 14, 2, -8], 50, sh);
  d('steakhouse', 'Dry-Aged Ribeye', 72, 'steak', 'espresso/crimson', [82, 6, 16, 1, -9], 55, sh);
  d('steakhouse', 'Porterhouse for Two', 135, 'steak', 'espresso/rust', [100, 6, 18, 1, -10], 70, sh);
  d('steakhouse', 'Tomahawk "Exchange Cut"', 180, 'steak', 'espresso/gold', [100, 6, 22, 0, -12], 75, Object.assign({ desc: 'Forty ounces on a bone the length of your forearm. Closes deals.' }, sh));
  d('steakhouse', 'Wedge Salad', 14, 'salad', 'white/green', [20, 2, 4, 2, -2], 15, sh);
  d('steakhouse', 'Shrimp Cocktail', 22, 'plate', 'ice/coral', [18, 2, 8, 2, -3], 15, sh);
  d('steakhouse', 'Creamed Spinach', 11, 'bowl', 'white/forest', [16, 2, 4, 2, -2], 10, sh);
  d('steakhouse', 'Lobster Mac', 24, 'bowl', 'white/coral', [36, 2, 9, -1, -4], 15, sh);
  d('steakhouse', 'Chocolate Lava Cake', 14, 'cake', 'espresso/crimson', [16, 3, 10, -1, -6], 12, sh);
  q('steakhouse,bar', 'Old Fashioned', 16, 'cocktail', 'amber/orange', [0, -3, 8, -1, -12], 15, sh);
  q('steakhouse', 'Cabernet (glass)', 18, 'wine', 'wine', [0, -2, 8, -1, -11], 15, sh);

  /* ---------- fine dining ---------- */
  const fd = (n, p, k, c, fx, m, x) => d('finedining', n, p, k, c, fx, m, Object.assign({ brand: 'chefstable' }, x || {}));
  fd('Seven-Course Tasting Menu', 185, 'plate', 'pearl/gold', [70, 10, 28, 5, -18], 120, { desc: 'Seven plates, each explained at length by someone who cares very much.' });
  fd('Twelve-Course Grand Tasting', 340, 'plate', 'pearl/violet', [82, 10, 36, 6, -24], 170);
  fd("Chef's Counter Experience", 650, 'plate', 'onyx/gold', [85, 12, 45, 6, -30], 180, { rarity: 'epic', desc: 'Eight seats, one chef, booked four months out. People propose here.' });
  fd('Bay Scallop Crudo', 34, 'plate', 'pearl/coral', [14, 3, 12, 3, -6], 20);
  fd('Truffle Tagliolini', 68, 'noodles', 'pearl/espresso', [44, 4, 18, 1, -9], 35);
  fd('Roast Duck, Bitter Orange', 62, 'plate', 'pearl/orange', [56, 5, 17, 2, -9], 45);
  fd('Wagyu A5 Supplement', 160, 'steak', 'rose/crimson', [40, 5, 24, 0, -12], 30);
  fd('Caviar Service', 220, 'tin', 'onyx/gold', [15, 2, 22, 2, -10], 30, { desc: 'Thirty grams, mother-of-pearl spoon, blini still warm.' });
  fd('Grand Marnier Souffle', 24, 'cake', 'amber/cream', [12, 3, 12, 0, -7], 20);
  fd('Wine Pairing', 140, 'wine', 'wine/gold', [0, -4, 16, -2, -16], 60, { cat: 'drink' });
  fd('Reserve Wine Pairing', 420, 'wine', 'plum/gold', [0, -4, 24, -2, -20], 60, { cat: 'drink' });
  fd('Champagne (glass)', 32, 'wine', 'cream/gold', [0, -1, 10, 0, -10], 15, { cat: 'drink' });

  /* ---------- bar ---------- */
  const brw = (types, n, p, c, x) => q(types, n, p, 'beer', c, [3, -3, 7, -1, -9], 15, Object.assign({ brand: 'saltbrew' }, x || {}));
  brw('bar', 'No. 4 Pale Ale (pint)', 7, 'orange/white'); brw('bar', 'Cannery Stout (pint)', 7.5, 'espresso/cream'); brw('bar', 'Harbor Haze IPA (pint)', 8, 'yellow/white');
  q('bar', 'Well Whiskey', 6, 'cocktail', 'amber', [0, -3, 5, -2, -9], 8);
  q('bar,countryclub', 'Harrow & Pike 12 (neat)', 14, 'cocktail', 'copper', [0, -3, 8, -1, -12], 15, { brand: 'harrow' });
  q('bar', 'Harrow & Pike 25 (neat)', 55, 'cocktail', 'mahogany/gold', [0, -3, 14, -1, -16], 20, { brand: 'harrow' });
  q('bar,club', 'Gin & Tonic', 9, 'cocktail', 'ice/lime', [0, -2, 6, -1, -9], 10);
  q('bar', 'Soda Water & Lime', 2, 'cocktail', 'ice/green', [0, 2, 1, 1, -1], 5);
  d('bar', 'Bar Pretzels', 4, 'pretzel', 'brown/tan', [12, 1, 2, 0, -1], 6);
  d('bar', 'Wings (10)', 12, 'fries', 'orange/crimson', [44, 3, 7, -2, -3], 15);
  d('bar', 'Pub Burger', 13, 'burger', 'camel/brown', [56, 3, 6, -1, -3], 20);
  d('bar', 'Pickled Egg', 1.5, 'egg', 'cream/lilac', [6, 0, 1, 0, 0], 2, { desc: 'From the jar that has been on the bar since the canneries closed.' });

  /* ---------- nightclub ---------- */
  q('club', 'Vodka Soda', 12, 'cocktail', 'ice/white', [0, -2, 7, -1, -9], 8);
  q('club', 'Neon Mule', 15, 'cocktail', 'neonlime/copper', [0, 0, 10, -1, -11], 8);
  q('club', 'Lumen Spritz', 16, 'cocktail', 'neonpink/orange', [0, 0, 11, -1, -11], 8);
  q('club', 'Zap! & Vodka', 13, 'cocktail', 'neonlime/ice', [0, 12, 9, -3, -6], 8);
  q('club', 'Glow Flight (6 shots)', 22, 'cocktail', 'neoncyan/neonpink', [0, -6, 14, -4, -14], 10);
  q('club', 'Club Water', 5, 'bottle', 'ice/sky', [0, 2, 0, 1, 0], 3, { desc: 'Five dollars. It is the same water.' });
  q('club', 'Champagne Bottle Service', 450, 'wine', 'gold/black', [0, -5, 35, -3, -22], 60, { tier: 4, prestige: 55, desc: 'Arrives with sparklers and a procession. That is what you are paying for.' });
  q('club', 'Magnum Parade', 1800, 'wine', 'gold/neonpink', [0, -6, 50, -4, -30], 90, { tier: 5, prestige: 80, rarity: 'rare', desc: 'Six magnums, twelve sparklers, the DJ says your name.' });

  /* ---------- bakery ---------- */
  const bk = (n, p, k, c, fx, x) => d('bakery', n, p, k, c, fx, 5, x);
  bk('Sourdough Loaf', 6.5, 'bread', 'tan/brown', [40, 3, 3, 1, -1]); bk('Baguette', 3.5, 'bread', 'amber/tan', [28, 2, 3, 0, -1]);
  bk('Cinnamon Roll', 4.25, 'cake', 'tan/cream', [18, 3, 6, -1, -3]); bk('Pain au Chocolat', 4, 'croissant', 'amber/espresso', [16, 3, 5, 0, -2]);
  bk('Sesame Bagel', 2, 'donut', 'tan/cream', [16, 2, 2, 0, 0]); bk('Bagel & Schmear', 4.5, 'donut', 'tan/white', [24, 2, 3, 0, -1]);
  bk('Fruit Danish', 3.75, 'cookie', 'amber/crimson', [14, 2, 4, 0, -2]); bk('Custard Bun', 2.5, 'dumpling', 'amber/yellow', [14, 2, 4, 0, -1]);
  bk('Pineapple Bun', 2.5, 'dumpling', 'yellow/amber', [14, 2, 4, 0, -1]); bk('Concha', 2.25, 'cookie', 'pink/tan', [13, 2, 4, 0, -1]);
  bk('Baklava (3)', 5.5, 'cake', 'amber/green', [14, 3, 6, 0, -2]); bk('Focaccia Slab', 5, 'bread', 'tan/green', [26, 2, 3, 0, -1]);
  bk('Glazed Donut', 1.75, 'donut', 'tan/pink', [12, 3, 4, -1, -2]); bk('Cupcake', 3.5, 'cake', 'pink/cream', [10, 3, 5, -1, -2]);
  bk('Macaron Box (6)', 15, 'cookie', 'pink/mint', [12, 2, 9, 0, -4], { tags: ['giftable'] });
  bk('Celebration Cake', 38, 'cake', 'white/pink', [60, 4, 15, -1, -6], { tags: ['giftable'], desc: 'Writes anything on top for free. Spelling not guaranteed.' });

  /* ---------- street carts ---------- */
  d('hotdog_cart', 'Dirty Water Dog', 3, 'hotdog', 'tan/red', [20, 2, 3, -1, 0], 4, { desc: 'A Port Verity tradition nobody will explain the name of.' });
  d('hotdog_cart', 'Chili Dog', 4.5, 'hotdog', 'tan/rust', [28, 2, 4, -2, -1], 5);
  d('hotdog_cart', 'Sausage & Peppers', 6, 'hotdog', 'tan/green', [34, 2, 5, -1, -1], 6);
  d('hotdog_cart,pretzel_cart', 'Soft Pretzel', 3.5, 'pretzel', 'brown/cream', [16, 2, 3, 0, -1], 5);
  d('pretzel_cart', 'Cheese-Stuffed Pretzel', 5, 'pretzel', 'brown/amber', [22, 2, 4, -1, -1], 5);
  d('pretzel_cart', 'Roasted Chestnuts', 4.5, 'bag', 'tan/brown', [12, 2, 5, 1, -3], 6, { season: 'winter', k: 'chips' });
  q('pretzel_cart,hotdog_cart', 'Fresh Lemonade', 3, 'cup', 'yellow/white', [1, 4, 3, 1, -2]);
  d('kebab_cart', 'Lamb Kebab Wrap', 8, 'burrito', 'tan/brown', [46, 3, 5, 0, -2], 8);
  d('kebab_cart,delivery', 'Chicken Over Rice', 9, 'plate', 'silver/yellow', [58, 3, 6, 0, -2], 10, { desc: 'White sauce, hot sauce, foil tray. The line at 2 a.m. is the review.' });
  d('kebab_cart', 'Falafel Pita', 7, 'burrito', 'tan/green', [40, 3, 4, 2, -2], 8);
  d('kebab_cart', 'Shawarma Plate', 10, 'plate', 'silver/rust', [60, 3, 6, 0, -2], 10);
  q('kebab_cart', 'Mint Tea', 2, 'tea', 'white/green', [0, 5, 2, 1, -4]);
  q('boba_cart', 'Classic Milk Tea', 5.5, 'boba', 'tan/espresso', [6, 8, 6, 0, -3]);
  q('boba_cart', 'Brown Sugar Boba', 6.25, 'boba', 'cream/brown', [8, 8, 7, -1, -4]);
  q('boba_cart', 'Taro Slush', 6, 'boba', 'lilac/plum', [6, 5, 7, 0, -4]);
  q('boba_cart', 'Mango Green Tea', 5.5, 'boba', 'amber/green', [4, 8, 5, 1, -3]);
  q('boba_cart', 'Strawberry Matcha', 6.5, 'boba', 'pink/green', [5, 8, 7, 1, -4]);
  d('icecream', 'Soft Serve Cone', 3.5, 'icecream', 'cream/tan', [8, 2, 7, 0, -4], 4);
  d('icecream', 'Double Scoop', 5.5, 'icecream', 'pink/mint', [12, 2, 9, -1, -5], 5);
  d('icecream', 'Boardwalk Sundae', 7, 'icecream', 'cream/crimson', [18, 3, 11, -1, -6], 8);
  d('icecream', 'Ice Pop', 2, 'icecream', 'neoncyan/red', [3, 1, 4, 0, -2], 3, { season: 'summer' });
  q('icecream', 'Affogato', 6, 'coffee', 'cream/espresso', [6, 12, 8, 0, -4]);

  /* ---------- country club ---------- */
  const cc = (n, p, k, c, fx, m, x) => d('countryclub', n, p, k, c, fx, m, Object.assign({ tier: 4 }, x || {}));
  cc('Fairway Club Sandwich', 24, 'sandwich', 'tan/green', [50, 4, 8, 1, -4], 25);
  cc('Lobster Cobb', 38, 'salad', 'white/coral', [44, 4, 12, 4, -5], 25);
  cc('Oysters Rockefeller', 32, 'plate', 'ice/forest', [22, 3, 12, 1, -5], 20);
  cc('Saturday Prime Rib', 64, 'steak', 'rose/espresso', [80, 5, 16, 0, -9], 50);
  cc('Sunday Brunch Buffet', 85, 'plate', 'pearl/amber', [92, 8, 20, 3, -14], 90, { desc: 'Carving station, omelette station, a man playing the harp.' });
  cc('Creme Brulee', 16, 'bowl', 'white/amber', [12, 2, 10, 0, -6], 12);
  cc('Mint Julep', 18, 'cocktail', 'silver/green', [0, -2, 9, -1, -12], 15, { cat: 'drink' });
  cc('Mimosa Carafe', 48, 'wine', 'amber/orange', [0, -3, 14, -1, -14], 40, { cat: 'drink' });
  cc("Members' Reserve Scotch", 45, 'cocktail', 'mahogany/gold', [0, -3, 14, -1, -15], 20, { cat: 'drink' });

  /* ================= GROCERY (take home) ================= */
  const g = (brand, name, sub, price, k, c, fx, x) => E(brand, name, 'grocery', sub, price, k, c, fx, 5, Object.assign({ shelf: sub }, x || {}));
  const cook = (needs, mins) => ({ cook: { needs, mins } });
  /* produce */
  g('verityfarms', 'Apple', 'produce', 0.79, 'apple', 'red/green', [8, 2, 1, 2, 0]);
  g('verityfarms', 'Banana', 'produce', 0.49, 'banana', 'yellow', [9, 3, 1, 2, 0]);
  g('verityfarms', 'Orange', 'produce', 0.89, 'apple', 'orange/green', [8, 2, 1, 3, 0]);
  g('verityfarms', 'Avocado', 'produce', 1.99, 'apple', 'forest/lime', [12, 2, 1, 3, 0]);
  g('verityfarms', 'Vine Tomatoes', 'produce', 2.99, 'apple', 'crimson/green', [8, 1, 0, 3, 0]);
  g('verityfarms', 'Carrots', 'produce', 1.79, 'veg', 'orange/green', [8, 1, 0, 3, 0]);
  g('verityfarms', 'Salad Kit', 'produce', 4.49, 'salad', 'white/green', [22, 2, 1, 5, 0]);
  g('verityfarms', 'Potatoes (bag)', 'produce', 3.49, 'veg', 'tan/brown', [34, 2, 1, 1, 0], cook('stove', 25));
  g('verityfarms', 'Sweet Corn', 'produce', 0.99, 'corn', 'yellow/green', [12, 2, 2, 2, 0], cook('stove', 10));
  g('verityfarms', 'Ginger Kombucha', 'drinks', 4.29, 'bottle', 'amber/green', [1, 5, 2, 3, -2], { cat: 'drink' });
  /* dairy + protein */
  g('freshway', 'Eggs (dozen)', 'dairy', 3.99, 'egg', 'cream/tan', [40, 4, 2, 2, 0], cook('stove', 10));
  g('freshway', 'Whole Milk', 'dairy', 3.29, 'milk', 'white/blue', [10, 2, 0, 2, 0]);
  g('freshway', 'Oat Milk', 'dairy', 4.49, 'milk', 'cream/tan', [8, 2, 0, 2, 0]);
  g('freshway', 'Cheddar Block', 'dairy', 5.49, 'cheese', 'amber', [18, 2, 2, 0, 0]);
  g('freshway', 'Greek Yogurt', 'dairy', 1.49, 'jar', 'white/blue', [12, 2, 1, 3, 0]);
  g('freshway', 'Chicken Thighs', 'meat', 7.99, 'meat', 'blush/cream', [60, 4, 4, 2, -1], cook('stove', 30));
  g('freshway', 'Ground Beef', 'meat', 6.99, 'meat', 'crimson/blush', [58, 4, 4, 0, -1], cook('stove', 20));
  g('freshway', 'Bacon', 'meat', 6.49, 'meat', 'crimson/cream', [30, 3, 6, -2, -2], cook('stove', 10));
  g('freshway', 'Bay Salmon Fillet', 'meat', 11.99, 'fish', 'coral/silver', [58, 4, 6, 6, -2], cook('stove', 20));
  g('freshway', 'Ribeye Steak', 'meat', 18.99, 'steak', 'crimson/cream', [72, 5, 9, 1, -4], cook('stove', 20));
  g('freshway', 'Firm Tofu', 'meat', 2.99, 'cheese', 'cream', [30, 3, 1, 4, 0], cook('stove', 15));
  /* pantry */
  g('crumbworks', 'Sliced Bread', 'pantry', 2.99, 'bread', 'tan/cream', [12, 1, 0, 0, 0]);
  g('crumbworks', 'Bagels (6)', 'pantry', 4.49, 'donut', 'tan/cream', [16, 2, 1, 0, 0]);
  g('crumbworks', 'Snack Cakes', 'snacks', 1.49, 'cake', 'cream/brown', [10, 3, 4, -2, -1], { cat: 'food' });
  g('crumbworks', 'Mini Donuts', 'snacks', 1.99, 'donut', 'white/tan', [11, 3, 4, -2, -1], { cat: 'food' });
  g('crumbworks', 'Day-Old Donut', 'snacks', 0.79, 'donut', 'tan/brown', [9, 2, 1, -1, 0], { cat: 'food', desc: 'Yesterday\'s glory at a third of the price.' });
  g('freshway', 'Flour Tortillas', 'pantry', 3.29, 'bread', 'cream/tan', [12, 1, 0, 0, 0]);
  g('freshway', 'Long-Grain Rice (2kg)', 'pantry', 5.99, 'boxfood', 'white/green', [45, 3, 1, 1, 0], cook('stove', 20));
  g('freshway', 'Peanut Butter', 'pantry', 3.79, 'jar', 'camel/red', [18, 3, 2, 1, 0]);
  g('freshway', 'Strawberry Jam', 'pantry', 3.49, 'jar', 'crimson/white', [8, 3, 2, 0, 0]);
  g('freshway', 'Granola', 'pantry', 4.99, 'boxfood', 'tan/green', [20, 4, 1, 3, 0]);
  g('freshway', 'Ground Coffee', 'pantry', 6.99, 'tin', 'brown/green', [0, 14, 1, 0, -1], Object.assign({ cat: 'drink' }, cook('coffee', 5)));
  g('drip', 'Garage Blend Beans (340g)', 'pantry', 16, 'bagfood', 'espresso/tan', [0, 20, 4, 0, -3], Object.assign({ cat: 'drink', desc: 'The original roast. Notes of cocoa, cherry and rent money.' }, cook('coffee', 5)));
  g('freshway', 'Black Tea (40 bags)', 'pantry', 4.29, 'boxfood', 'crimson/cream', [0, 7, 1, 1, -3], Object.assign({ cat: 'drink' }, cook('stove', 4)));
  g('freshway', 'Trail Mix', 'snacks', 3.99, 'chips', 'tan/green', [16, 4, 2, 2, 0], { cat: 'food' });
  g('freshway', 'Beef Jerky', 'snacks', 5.99, 'chips', 'espresso/crimson', [18, 3, 2, 0, 0], { cat: 'food' });
  g('nonnavera', 'Spaghetti', 'pantry', 1.99, 'boxfood', 'navy/yellow', [50, 3, 3, 0, -1], cook('stove', 15));
  g('nonnavera', 'Marinara Sauce', 'pantry', 3.99, 'jar', 'crimson/green', [14, 1, 3, 2, 0], cook('stove', 8));
  g('nonnavera', 'Frozen Lasagna', 'frozen', 8.99, 'boxfood', 'crimson/cream', [68, 3, 6, -1, -3], cook('stove', 45));
  g('oldcannery', 'Sardines', 'pantry', 2.49, 'tin', 'crimson/silver', [18, 2, 0, 3, 0], { desc: 'The label has not changed since 1924. Neither, some say, has the fish.' });
  g('oldcannery', 'Baked Beans', 'pantry', 1.29, 'tin', 'navy/rust', [24, 2, 1, 1, 0]);
  g('oldcannery', 'Clam Chowder', 'pantry', 2.99, 'tin', 'sky/cream', [30, 2, 3, 0, -2], cook('microwave', 4));
  g('pennywise', 'Instant Noodles', 'pantry', 0.59, 'noodles', 'orange/yellow', [22, 1, 1, -1, 0], Object.assign({ desc: 'Fifty-nine cents of survival. Flavour: orange.' }, cook('microwave', 4)));
  g('pennywise', 'Mac & Cheese Box', 'pantry', 1.19, 'boxfood', 'orange/navy', [30, 2, 2, -1, 0], cook('stove', 12));
  g('pennywise', 'Mystery Meat Tin', 'pantry', 1.49, 'tin', 'orange/blush', [26, 0, -2, -2, 1], { desc: 'Ingredients: "meat".' });
  g('pennywise', 'White Bread', 'pantry', 1.29, 'bread', 'white/orange', [10, 1, 0, -1, 0]);
  g('pennywise', 'Sugar Blasts Cereal', 'pantry', 2.49, 'boxfood', 'orange/pink', [20, 4, 3, -1, 0]);
  /* ready meals + frozen */
  g('freshway', 'Rotisserie Chicken', 'deli', 7.99, 'meat', 'amber/brown', [66, 4, 5, 1, -2], { cat: 'food' });
  g('freshway', 'Deli Sandwich', 'deli', 5.49, 'sandwich', 'tan/green', [36, 3, 2, 0, 0], { cat: 'food' });
  g('freshway', 'Sushi Tray', 'deli', 8.99, 'sushi', 'black/coral', [28, 2, 3, 1, -1], { cat: 'food' });
  g('freshway', 'Soup Cup', 'deli', 3.49, 'soup', 'white/orange', [22, 2, 2, 2, -2], Object.assign({ cat: 'food' }, cook('microwave', 3)));
  g('freshway', 'Frozen Pizza', 'frozen', 5.99, 'pizza', 'amber/red', [48, 3, 4, -1, -2], cook('stove', 18));
  g('freshway', 'Frozen Burrito', 'frozen', 2.29, 'burrito', 'tan/rust', [30, 2, 1, -1, 0], cook('microwave', 3));
  g('freshway', 'Ice Cream Tub', 'frozen', 5.49, 'icecream', 'cream/sky', [14, 2, 8, -1, -5], { cat: 'food' });
  g('local', 'Roller-Grill Hot Dog', 'deli', 2.29, 'hotdog', 'tan/red', [20, 2, 1, -2, 0], { cat: 'food', desc: 'Has been rotating since the morning shift. Which morning is unclear.' });
  g('local', 'Gas Station Sushi', 'deli', 4.99, 'sushi', 'black/orange', [20, 0, -2, -4, 2], { cat: 'food', desc: 'A decision you make once.' });
  /* snacks + candy */
  const sn = (b, n, p, k, c, fx, x) => g(b, n, 'snacks', p, k, c, fx, Object.assign({ cat: 'food' }, x || {}));
  sn('krinkles', 'Krinkles Original', 1.99, 'chips', 'yellow/red', [10, 1, 3, -1, 0]); sn('krinkles', 'Krinkles Inferno', 1.99, 'chips', 'crimson/black', [10, 2, 4, -1, 0]);
  sn('krinkles', 'Cheez Puffs', 1.79, 'chips', 'orange/sky', [9, 1, 3, -1, 0], { desc: 'The dust never fully leaves your fingers.' }); sn('krinkles', 'Krinkles Party Size', 4.49, 'chips', 'yellow/cobalt', [24, 2, 5, -2, -1]);
  sn('krinkles', 'Choco Krunch Bar', 1.29, 'candy', 'brown/red', [8, 4, 4, -1, -1]); sn('krinkles', 'Gummy Gulls', 1.79, 'candy', 'cobalt/white', [6, 4, 4, -1, -1], { desc: 'Seagull-shaped gummies. Official snack of the bleachers.' });
  sn('krinkles', 'Sour Ropes', 1.49, 'candy', 'neonpink/neonlime', [5, 4, 4, -1, 0]); sn('stride', 'Fuel Bar', 2.79, 'candy', 'red/white', [16, 6, 0, 2, 0]);
  sn('dulcet', 'Sea Salt Dark Bar', 4.5, 'candy', 'mahogany/gold', [8, 4, 7, 0, -3]); sn('dulcet', 'Hazelnut Milk Bar', 4.5, 'candy', 'brown/gold', [9, 4, 7, 0, -3]);
  /* soft drinks */
  const dr = (b, n, p, k, c, fx, x) => g(b, n, 'drinks', p, k, c, fx, Object.assign({ cat: 'drink' }, x || {}));
  dr('fizzl', 'Fizzl Cola', 1.49, 'can', 'red/white', [2, 5, 2, -1, 0]); dr('fizzl', 'Fizzl Orange', 1.49, 'can', 'orange/white', [2, 5, 2, -1, 0]); dr('fizzl', 'Fizzl Grape', 1.49, 'can', 'purple/white', [2, 5, 2, -1, 0]);
  dr('fizzl', 'Fizzl Zero', 1.49, 'can', 'black/red', [0, 4, 1, 0, 0]); dr('fizzl', 'Fizzl Cola (2L)', 2.79, 'bottle', 'red/espresso', [5, 9, 3, -2, 0]);
  dr('baywater', 'Baywater Still', 1.29, 'bottle', 'sky/white', [0, 2, 0, 1, 0]); dr('baywater', 'Baywater Sparkling', 1.79, 'bottle', 'mint/white', [0, 2, 1, 1, 0]); dr('baywater', 'Baywater 12-Pack', 5.99, 'boxfood', 'sky/navy', [0, 6, 0, 3, 0]);
  dr('zap', 'Zap! Original', 2.99, 'can', 'neonlime/black', [0, 25, 2, -2, 3], { desc: 'Tastes like a battery tastes like a lime.' }); dr('zap', 'Zap! Sugar-Free', 2.99, 'can', 'white/neonlime', [0, 23, 1, -1, 3]);
  dr('zap', 'Zap! Blue Voltage', 3.29, 'can', 'cobalt/neoncyan', [0, 27, 3, -2, 3]); dr('zap', 'Zap! Nitro XL', 4.49, 'can', 'black/neonpink', [0, 40, 3, -4, 6], { desc: 'The can has a warning label. The warning label has a warning label.' });
  dr('zap', 'Zap! Night Shift 4-Pack', 9.99, 'boxfood', 'black/neonlime', [0, 60, 4, -6, 8]);
  dr('freshway', 'Orange Juice', 3.99, 'milk', 'orange/white', [4, 5, 1, 3, 0]); dr('freshway', 'Apple Juice Box', 0.99, 'milk', 'green/yellow', [2, 3, 1, 1, 0]);
  dr('freshway', 'Harbor Sweet Tea', 1.99, 'bottle', 'amber/navy', [1, 5, 2, -1, -1]); dr('drip', 'Canned Cold Brew', 3.49, 'can', 'espresso/tan', [0, 18, 2, 0, -1]);
  dr('stride', 'Hydro (Blue)', 2.29, 'bottle', 'cobalt/white', [0, 8, 0, 2, 0]); dr('stride', 'Hydro (Orange)', 2.29, 'bottle', 'orange/white', [0, 8, 0, 2, 0]);

  /* ---------- Tradewinds Pantry (international grocery) ---------- */
  const tw = (n, sub, p, k, c, fx, x) => g('twpantry', n, sub, p, k, c, fx, Object.assign({ tags: ['import'] }, x || {}));
  tw('Jasmine Rice (5kg)', 'pantry', 12.99, 'bagfood', 'white/emerald', [48, 3, 2, 1, 0], cook('stove', 20));
  tw('Kimchi Jar', 'pantry', 6.99, 'jar', 'crimson/white', [14, 1, 2, 4, 0]); tw('Gochujang', 'pantry', 5.49, 'jar', 'crimson/black', [4, 1, 2, 1, 0]);
  tw('Frozen Dumplings (30)', 'frozen', 8.99, 'dumpling', 'cream/navy', [46, 3, 5, 0, -1], cook('stove', 10));
  tw('Tiger Bowl Instant Ramen', 'pantry', 1.79, 'noodles', 'black/orange', [26, 2, 3, -1, 0], cook('microwave', 4));
  tw('Green Curry Paste', 'pantry', 3.99, 'jar', 'green/gold', [6, 1, 2, 1, 0], cook('stove', 15)); tw('Coconut Milk', 'pantry', 1.99, 'tin', 'white/brown', [8, 1, 1, 1, 0]);
  tw('Plantains', 'produce', 2.49, 'banana', 'lime/espresso', [22, 2, 2, 2, 0], cook('stove', 10)); tw('Masa Harina', 'pantry', 4.49, 'bagfood', 'yellow/green', [40, 2, 1, 1, 0], cook('stove', 20));
  tw('Dried Chilies', 'pantry', 3.29, 'bagfood', 'crimson/espresso', [2, 1, 1, 1, 0]); tw('Halloumi', 'dairy', 6.99, 'cheese', 'cream', [24, 2, 3, 1, 0], cook('stove', 6));
  tw('Feta & Olives', 'dairy', 7.49, 'jar', 'white/olive', [18, 2, 3, 2, 0]); tw('Pita (6)', 'pantry', 2.99, 'bread', 'cream/tan', [14, 1, 0, 0, 0]); tw('Hummus', 'dairy', 4.29, 'jar', 'tan/olive', [16, 2, 2, 3, 0]);
  tw('Miso Paste', 'pantry', 5.99, 'jar', 'camel/red', [6, 1, 1, 2, 0], cook('stove', 5)); tw('Nori Sheets', 'pantry', 3.99, 'bagfood', 'forest/black', [4, 1, 1, 2, 0]); tw('Fish Sauce', 'pantry', 3.49, 'bottle', 'amber/crimson', [1, 0, 0, 0, 0]);
  tw('Injera (pack)', 'pantry', 5.49, 'bread', 'stone/tan', [24, 2, 1, 2, 0]); tw('Paneer', 'dairy', 5.99, 'cheese', 'white', [26, 2, 2, 1, 0], cook('stove', 10));
  tw('Mango', 'produce', 1.49, 'apple', 'amber/crimson', [9, 3, 3, 3, -1]); tw('Dragon Fruit', 'produce', 4.99, 'apple', 'magenta/lime', [8, 3, 4, 3, -1]); tw('Lychee Can', 'pantry', 2.49, 'tin', 'rose/white', [8, 3, 3, 1, 0]);
  tw('Mochi Box', 'snacks', 5.99, 'cookie', 'pink/mint', [12, 2, 6, 0, -2], { cat: 'food' }); tw('Choco Stix', 'snacks', 2.29, 'candy', 'crimson/brown', [7, 3, 4, -1, -1], { cat: 'food' });
  tw('Shrimp Chips', 'snacks', 1.99, 'chips', 'coral/white', [9, 1, 4, -1, 0], { cat: 'food' }); tw('Durian Candy', 'snacks', 2.99, 'candy', 'yellow/green', [5, 2, 2, 0, 0], { cat: 'food', desc: 'The cashier will ask if you are sure.' });
  tw('Marble Soda', 'drinks', 2.49, 'bottle', 'aqua/white', [2, 5, 5, -1, -1], { cat: 'drink', desc: 'Opening it is half the entertainment.' }); tw('Kohi Black Canned Coffee', 'drinks', 1.99, 'can', 'black/gold', [0, 16, 1, 0, 0], { cat: 'drink' });
  tw('Guava Nectar', 'drinks', 1.79, 'can', 'coral/green', [3, 4, 3, 1, 0], { cat: 'drink' }); tw('Yerba Mate', 'drinks', 2.99, 'can', 'forest/yellow', [0, 18, 1, 1, -1], { cat: 'drink' });
  tw('Thai Tea Mix', 'pantry', 4.49, 'bagfood', 'orange/black', [2, 9, 3, 0, -2], Object.assign({ cat: 'drink' }, cook('stove', 5)));

  /* ================= ALCOHOL (liquor stores) ================= */
  const al = (b, n, sub, p, k, c, fx, x) => E(b, n, 'drink', sub, p, k, c, fx, 20, Object.assign({ shelf: 'alcohol', tags: ['alcohol'] }, x || {}));
  al('saltbrew', 'Saltgate Lager 6-Pack', 'beer', 9.99, 'beer', 'amber/navy', [6, -6, 12, -3, -16]); al('saltbrew', 'No. 4 Pale Ale 6-Pack', 'beer', 11.99, 'beer', 'orange/forest', [6, -6, 13, -3, -16]);
  al('saltbrew', 'Cannery Stout 4-Pack', 'beer', 12.99, 'beer', 'espresso/cream', [8, -6, 13, -3, -15]); al('saltbrew', 'Harbor Haze IPA 4-Pack', 'beer', 13.99, 'beer', 'yellow/teal', [5, -6, 14, -3, -16]);
  al('saltbrew', 'Saltgate Tall Boy', 'beer', 2.49, 'can', 'amber/navy', [2, -2, 4, -1, -6]); al('saltbrew', 'Captain Saltgate Spiced Rum', 'spirits', 17.99, 'bottle', 'copper/navy', [0, -8, 14, -5, -20]);
  al('pennywise', 'Brewski 12-Pack', 'beer', 8.99, 'boxfood', 'orange/white', [8, -8, 10, -5, -16], { desc: 'It is beer in the sense that it is not legally anything else.' }); al('pennywise', 'Rail Vodka', 'spirits', 9.99, 'bottle', 'ice/orange', [0, -10, 10, -7, -18]);
  al('freshway', 'House Red', 'wine', 7.99, 'wine', 'wine/green', [0, -5, 9, -2, -14]); al('freshway', 'House White', 'wine', 7.99, 'wine', 'cream/green', [0, -5, 9, -2, -14]); al('freshway', 'Box Wine (3L)', 'wine', 14.99, 'boxfood', 'wine/cream', [0, -8, 12, -4, -20]);
  al('twpantry', 'Soju', 'spirits', 6.99, 'bottle', 'green/white', [0, -5, 9, -3, -13], { tags: ['alcohol', 'import'] }); al('twpantry', 'Junmai Sake (720ml)', 'spirits', 22, 'bottle', 'white/navy', [0, -5, 12, -2, -16], { tags: ['alcohol', 'import'] });
  al('twpantry', 'Mezcal Artesanal', 'spirits', 54, 'bottle', 'cream/olive', [0, -6, 15, -3, -18], { tags: ['alcohol', 'import'], tier: 3 });
  al('miravel', 'Petit Rouge', 'wine', 24, 'wine', 'wine/cream', [0, -4, 12, -1, -16], { tier: 3 }); al('miravel', 'Brut', 'wine', 65, 'wine', 'cream/gold', [0, -3, 16, -1, -18], { tier: 4, tags: ['alcohol', 'giftable'] });
  al('miravel', 'Estate Cabernet', 'wine', 85, 'wine', 'wine/gold', [0, -4, 17, -1, -19], { tier: 4, tags: ['alcohol', 'giftable'] }); al('miravel', 'Cuvee Aurelia', 'wine', 380, 'wine', 'gold/black', [0, -3, 24, -1, -22], { tags: ['alcohol', 'giftable'] });
  al('miravel', 'Grand Cru 2019', 'wine', 420, 'wine', 'plum/gold', [0, -4, 25, -1, -24], { tags: ['alcohol', 'giftable'] });
  al('miravel', 'Reserve du Fondateur 1998', 'wine', 3800, 'wine', 'wine/gold', [0, -4, 34, -1, -28], { rarity: 'epic', stack: false, collect: { set: 'wine' }, tags: ['alcohol'], year: 1998, desc: 'Decant for two hours. Or never open it, like everyone else.' });
  al('miravel', 'Imperial 1961', 'wine', 28000, 'wine', 'mahogany/gold', [0, -4, 45, -1, -35], { rarity: 'legendary', stack: false, collect: { set: 'wine' }, tags: ['alcohol'], year: 1961, desc: 'Six litres from the vintage of the century. Eleven bottles known.' });
  al('harrow', 'Harrow & Pike 8 Year', 'spirits', 38, 'bottle', 'amber/navy', [0, -7, 14, -4, -20], { tier: 3 }); al('harrow', 'Harrow & Pike 12 Year', 'spirits', 72, 'bottle', 'copper/navy', [0, -7, 17, -3, -22], { tags: ['alcohol', 'giftable'] });
  al('harrow', 'Harrow & Pike 18 Year', 'spirits', 190, 'bottle', 'rust/gold', [0, -7, 22, -3, -24], { tags: ['alcohol', 'giftable'] }); al('harrow', 'Harrow & Pike 25 Year', 'spirits', 780, 'bottle', 'mahogany/gold', [0, -7, 28, -3, -26], { rarity: 'rare', tags: ['alcohol', 'giftable'] });
  al('harrow', 'Pier 9 Cask Strength', 'spirits', 1450, 'bottle', 'espresso/gold', [0, -9, 32, -4, -28], { limited: true, rarity: 'epic', stack: false, collect: { set: 'wine' } });
  al('harrow', "1964 Founders' Cask", 'spirits', 42000, 'bottle', 'ebony/gold', [0, -8, 45, -3, -35], { rarity: 'legendary', stack: false, collect: { set: 'wine' }, year: 1964, desc: 'Barrelled the week the Exchange opened. One hundred and nine bottles.' });

  HC.catalog.menu = (type) => (MENU[type] || []).slice();
})();
