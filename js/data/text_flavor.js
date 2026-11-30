/* HYPERCITY — writing, part 4 of 4: street flavour (HC.data.flavor).
   tags[]            graffiti tags, ALL CAPS, <= 10 chars (3x5 pixel font charset)
   slogans[]         longer wall slogans, ALL CAPS
   billboards{slug:[lines]}   2-3 lines per brand, <= 28 chars, ALL CAPS. slug = HC.text.slug(brandName)
   saleSigns[]       shop-window signs, <= 14 chars
   bands[]  gigs[]   band names; gig blurbs with {band} {venue}
   movies[{title, genre, blurb}]   movieTitles[]
   festivals[]       street festival names
   teams{football, basketball}     {name, short, sport, venue, colors, rivals[], chants[]}
   menuSpecials{type:[lines]}      diner, noodle, taco, seafood, fine, cafe, bar, bakery, pizza, curry, fastfood
   fortunes[]  lostPets[]  tips[]  history[{year, text}]
   Pick with HC.text.pick('flavor.tips') / HC.text.pick('flavor.billboards.kestrel') / HC.text.pick('flavor.menuSpecials.diner'). */
(function () {
  'use strict';
  const HC = window.HC, L = HC.text.L, F = HC.data.flavor;

  F.tags = ('VEX SALT NOPE RENT? HERON 2LATE BRINE FOG GLOW RUST TIDE EAT_RICH NO_GODS WHY? OK LOCAL_0 HUSH VOID ZAP! DOCKS 1871 LUMEN WAKE_UP DEBT PAY_ME ' +
    'LOOK_UP GULL SINK SWIM MOTH EELS JINX HEX RATKING STILL_HERE NO_SLEEP CASHLESS BAY_RATS HI_MOM SOON LIES TOLL KING QUEEN NULL ECHO DRIP BORED FERAL GHOST ' +
    'OYSTER NINES WICK KEEL MUD AMEN LATER HOLLOW SLOW RIOT YES ASK BLOOM OWED KELP').split(' ').map((s) => s.replace(/_/g, ' '));
  F.slogans = L`
    THE RENT IS TOO DAMN MONDAY
    WHO OWNS THE CORNER?
    SALTGATE IS NOT FOR SALE
    YOUR LANDLORD HAS A LANDLORD
    THE BAY REMEMBERS
    EAT LOCAL. ARGUE LOCAL.
    CANNERIES CLOSED. WE DIDN'T.
    MONEY TOWN, HONEY
    THIS WALL WAS HERE FIRST
    NOBODY LEAVES RUSTWATER CLEAN
    TRUTH IN TRADE? PROVE IT
    THE EXCHANGE NEVER SLEEPS. NEITHER DO WE.
    LOOK UP. THEY ARE LOOKING DOWN.
    LOVE IS FREE. PARKING IS $4.
    HERONS TILL I DIE
    FOG HIDES EVERYTHING BUT DEBT
    BE KIND TO THE NIGHT SHIFT
    MORE BENCHES, FEWER BANKS
    WE WERE HERE BEFORE THE GLASS
    DON'T FEED THE DEVELOPERS
    LUMEN STREET FOREVER
    TIDE COMES IN FOR EVERYONE
    ASK ME ABOUT MY OVERDRAFT
    LOCAL 0 WAS HERE. PROVE IT.
    SOMEBODY LOVES YOU IN TRADEWINDS`;

  const B = (F.billboards = {});
  const bb = (brand, lines) => { B[HC.text.slug(brand)] = lines.split('|').map((s) => s.trim()); };
  bb('Bun Baron', 'EAT LIKE ROYALTY|HAIL THE BARON|OPEN LATE. JUDGING NO ONE.');
  bb('Drip Theory', 'COFFEE, OVERTHOUGHT|HYPOTHESIS: YOU NEED COFFEE|FOG LATTE IS BACK');
  bb('FreshWay', 'THE GREEN AWNING MEANS FRESH|FRESH BY 8 AM|MEAL DEAL $6');
  bb('Pennywise', 'WHY PAY MORE? SERIOUSLY.|SAME SOAP. LESS NONSENSE.|EVERYTHING $5 OR LESS');
  bb('Zap! Energy', 'SLEEP IS A RUMOUR|ZAP! ZERO REST|NEW FLAVOUR: BLUE');
  bb('Saltgate Brewing', 'POURED WHERE IT\'S MADE|DRINK LOCAL. COMPLAIN LOCAL.|FOGHORN STOUT');
  bb('Pingo', 'THE CITY IN YOUR POCKET|PINGO. IT JUST PINGS.|NEW PINGO P-SERIES');
  bb('Helixr', 'COMPUTE HARDER|SIXTEEN CORES. ONE DEADLINE.|CLOUD BY HELIXR');
  bb('Arcadia', 'ARCADIA VEX. PLAY LOUD.|ONE MORE GAME|HARBOUR DRIFT 3 OUT NOW');
  bb('Boomr', 'NEIGHBOURS LOVE IT|BE HEARD. FROM THE STREET.|BOOMR BRICK');
  bb('Lumenix', 'SEE EVERYTHING|BLACKER BLACKS. BIG BILLS.|LUMENIX 8K. BLINK LESS.');
  bb('Okto', 'EIGHT LENSES. NO EXCUSES.|SHOOT THE CITY|OKTO. KEEP THE MOMENT.');
  bb('Kestrel', 'KESTREL. GETS YOU THERE.|BUILT IN RUSTWATER 1948|RELIABLE IS A FEATURE');
  bb('Valenti', 'IF YOU HAVE TO ASK|VALENTI. ARRIVE ALREADY.|LOUD IN EVERY LANGUAGE');
  bb('Brusk', 'BUILT LIKE A GRUDGE|MUD IS A PAINT OPTION|GET IN. GET IT DONE.');
  bb('Hoshi', 'HOSHI. STARTS EVERY TIME.|300,000 KM AND COUNTING|SMALL CAR. LONG LIFE.');
  bb('Aldermoor', 'ALDERMOOR. BY APPOINTMENT.|ONE DOES NOT HURRY|QUIET MILES');
  bb('Volta', 'QUIETLY QUICK|ALL CHARGE. NO FUMES.|SKIP THE PUMP');
  bb('Duquesne', 'THEY DON\'T MAKE THEM NOW|DUQUESNE. LEGENDS IDLE.');
  bb('Rocino', 'TWO WHEELS. ONE EXCUSE.|ROCINO. LEAN IN.');
  bb('Zipp', 'ZIPP PAST IT|PARK ANYWHERE. NEARLY.|SCOOT THE COMMUTE');
  bb('Pedalwerk', 'YOU ARE THE ENGINE|PEDALWERK. NO FUEL. NO FARE.');
  bb('Stride', 'ONE FOOT, THEN THE OTHER|STRIDE AERO. KEEP THE BOX.|RUN THE BOARDWALK');
  bb('KRSH', 'NO VOWELS. NO RULES.|DROP 07. GOOD LUCK.|SOLD OUT. AGAIN.');
  bb('Basix', 'BASIX. IT\'S CLOTHES.|THREE TEES $12|DRESSED IS DRESSED');
  bb('Halfpipe', 'FALL BETTER|SCUFFED ON PURPOSE');
  bb('Nightshift Supply', 'MADE FOR 3 AM|NIGHTSHIFT. CLOCK IN.');
  bb('Harbor & Thread', 'WELL MADE. WORN OFTEN.|HARBOR & THREAD. SINCE SALT.');
  bb('Castellane', 'CASTELLANE. NOTICED.|TAILORED TO BE SEEN');
  bb('Orsini', 'ORSINI. CUT IN MILAN.|THE SUIT DOES THE TALKING');
  bb('Maison Aurelle', 'QUIETLY, EXPENSIVELY|AURELLE. BY INVITATION.|ACQUIRED, NOT BOUGHT');
  bb('Sable & Crown', 'SABLE & CROWN|FOR THE ALREADY ARRIVED');
  bb('Tikr', 'TIKR. IT TELLS THE TIME.|$29. STILL TICKING.');
  bb('Marlowe', 'MARLOWE. ON TIME, IN STYLE.|A WATCH FOR THE FIRST RAISE');
  bb('Vantier & Fils', 'TIME, PROPERLY MADE|VANTIER & FILS. SINCE 1889|WORTH THE WAIT');
  bb('Flatpak', 'SOME ASSEMBLY. SOME SWEARS.|A WHOLE ROOM FOR $299|KEEP THE ALLEN KEY');
  bb('Nordhaus', 'NORDHAUS. CALM ROOMS.|BUY IT ONCE|OAK, WOOL, QUIET');
  bb('Atelier Brume', 'ATELIER BRUME|ROOMS WORTH INHERITING');
  bb('First Verity', 'SINCE BEFORE YOU|STEADY AS THE BAY|COME SEE THE MARBLE');
  bb('Tidewater CU', 'OWNED BY MEMBERS|BANKING WITHOUT THE MARBLE|JOIN FOR $5');
  bb('PingPay', 'BANK AT THE SPEED OF THUMB|PAID IN A PING|ZERO FEES. WE CHECKED.');
  bb('Aurum', 'AURUM. BY INTRODUCTION.|DISCRETION COMPOUNDS');
  bb('Halcyon Hotels', 'REST ASSURED|THE SEA IS INCLUDED|HALCYON. CHECK IN.');
  bb('Solvane', 'SOLVANE. FILL UP. GO.|FUEL FOR THE WHOLE BAY');
  bb('Brightgrid', 'WE KEEP THE LIGHTS ON|BRIGHTGRID. POWER TO YOU.');
  bb('Verity Metro', 'MIND THE GAP. AND THE DELAY.|EVERY DISTRICT. EVENTUALLY.|RIDE THE BAY LINE');
  bb('VNN 6', 'VNN 6. NEWS AT TEN PAST.|WE SAW IT FIRST');
  bb('Gilded Heron', 'THE GILDED HERON|FORTUNE FAVOURS THE HERE|NEVER CLOSED');
  bb('Starlight Pictures', 'NOW SHOWING AT STARLIGHT|MIDNIGHT SCREENINGS FRI');
  bb('Meridia Health', 'MERIDIA. BE WELL.|COVERED IS BETTER');
  bb('Longhaul', 'LONGHAUL. IT GETS THERE.|NOW HIRING DRIVERS');
  bb('Spire', 'SPIRE. LIVE ABOVE IT ALL.|NEW TOWER. NOW LEASING.');
  bb('Havenrow', 'HAVENROW. COME HOME.|STUDIOS FROM $280/WK');

  F.saleSigns = L`
    SALE
    50% OFF
    2 FOR 1
    ALL MUST GO
    NEW STOCK
    LAST DAYS
    OPEN LATE
    CASH ONLY
    WE BUY GOLD
    BACK IN 5 MIN
    HELP WANTED
    FRESH TODAY
    NO REFUNDS
    CLEARANCE
    NEW SEASON
    LIMITED DROP
    SOLD OUT
    HALF PRICE
    MEMBERS ONLY
    BUY SELL TRADE
    HAPPY HOUR
    TODAY ONLY
    NOW HIRING
    FOR LEASE`;

  F.bands = L`
    Low Tide Choir
    The Foghorns
    Saltgate Static
    Neon Widow
    Cannery Row Six
    Paper Herons
    The Overdrafts
    Lumen & the Sleepless
    Rustwater Revival
    Bay Window
    The Night Buses
    Velvet Receipt
    Glass Harbour
    Second Shift
    The Metro Delays
    Brine
    Tradewinds Brass Union
    Static Gulls
    Kid Ferry
    The Landlords
    Quarter Tank
    Marée Noire
    Loud Neighbours
    The Soft Launch
    Dock 9
    Auntie's Radio
    Halogen Saints
    The Exchange Rate
    Wet Pavement
    Sodium Lamp
    Heron Heights
    The Clopens
    Midnight Noodle
    Greenlight Girls
    Tin Roof Tuesday
    The Compound Interest
    Pier Pressure
    Last Ferry Home
    Bad Credit Brass
    DJ Low Balance`;
  F.gigs = L`
    {band} play {venue} tonight. Doors at 9. Earplugs at your discretion.
    Tonight at {venue}: {band}. Three chords and a grievance.
    {band} return to {venue} for one night. Last time the ceiling sweated.
    Live at {venue}: {band}, with support from whoever turns up.
    {band} launch their new record at {venue}. It is loud and about rent.
    Sold out: {band} at {venue}. Try the door anyway; someone always flakes.
    {venue} presents {band}. All ages till 10, all problems after.
    {band}, {venue}, Friday. The Ledger called them 'promisingly unhinged'.
    Free entry before 10 for {band} at {venue}. After 10, it costs your dignity.
    {band} headline {venue}. The drummer is new. Be kind.
    Late show: {band} at {venue}. The bar takes cash and requests.
    {band} at {venue}. Bring a friend who thinks they hate live music.`;
  const mv = (rows) => L(rows).map((r) => { const p = r.split(' | '); return { title: p[0], genre: p[1], blurb: p[2] }; });
  F.movies = mv(`
    Salt on the Glass | noir | A night clerk at a harbour motel finds a suitcase and a reason to run.
    The Last Ferry | drama | Two strangers miss the boat and spend one night walking a city that isn't asleep.
    Compound Interest | thriller | A junior analyst notices a number that shouldn't exist. Then her badge stops working.
    Neon Widow | noir | She inherited the club, the debts and the men who came to collect them.
    Forklift | comedy | A warehouse temp accidentally becomes regional manager. Nobody notices for a year.
    Heron Season | sports | A washed-up coach, a team of nobodies and one very long bus.
    Tidewater | drama | Three generations, one cannery, and the summer it closed.
    Double Parked | comedy | A traffic warden and a getaway driver fall in love at a red light.
    The Exchange | thriller | The bell rings at 9:30. By 9:31, someone is ruined.
    Midnight on Lumen | romance | A bartender, a bassist and every bad decision between 12 and 6.
    Rust | drama | A welder's last week before the yard shuts for good.
    Harbour Drift | action | He drives. He doesn't ask. Tonight, he should have.
    The Accountant's Daughter | mystery | Her father kept two sets of books. One of them was about her.
    Fog Advisory | horror | When the bank rolls in off the bay, count your friends. Then count again.
    Nine Hundred a Year | documentary | Inside the workshop where every Valenti is built by hand and envy.
    Small Change | comedy | A pawn shop, a fake watch and a real problem.
    The Night Bus | anthology | Six passengers. Six stops. One driver who has seen it all.
    Crown & Anchor | period | 1871. A salt merchant bets everything on a harbour nobody wants.
    Low Balance | comedy | She has $12.40 and a wedding to attend by Saturday.
    The Heights | drama | The view is perfect. The family is not.
    Green Door | thriller | A dockworker opens the wrong container.
    Dumpling | family | A girl, her grandmother and a recipe with one missing step.
    Paper Tiger | crime | The city's best forger wants out. The city disagrees.
    Second Shift | romance | They work the same job at different hours. They've never met. They leave notes.
    The Long Lunch | comedy | Four bankers go out at noon. The market closes without them.
    Boardwalk | romance | One summer, one bench, two people who keep almost speaking.
    Signal Failure | thriller | A train stops in a tunnel. Someone on board planned it.
    Marée | arthouse | The tide comes in. For two hours. The critics wept.
    Velvet Room | crime | Five strangers, one casino, and a plan with too many pockets.
    Kid Ferry | family | A stowaway dog becomes the harbour's most decorated crew member.
    Brine | horror | Something in the old cannery is still packing tins.
    The Landlord | horror | He has a key. He has always had a key.
    Overtime | action | The building is locked down. He just wanted to clock out.
    Sodium | noir | A detective, a streetlight and a body that keeps moving.
    Tradewinds | drama | A market family fights to keep their stall, their street and each other.
    Deposit | comedy | Two flatmates will do anything to get it back.
    Gull | animation | A seagull with big dreams and bigger appetites takes on the boardwalk.
    Quiet Miles | drama | A chauffeur, a dying magnate and one last drive around the bay.
    The Clerk | mystery | Every parking fine in the city passes one desk. Some don't come out.
    Still Here | documentary | Old Saltgate, in the words of the people who refused to sell.`);
  F.movieTitles = F.movies.map((m) => m.title);
  F.festivals = L`
    Saltgate Cannery Days
    Lantern Night
    The Tradewinds Table
    Lumen After Dark
    Harbour Lights
    Rustwater Steel & Smoke Cookout
    Strand Regatta Weekend
    Founders' Day
    The Big Tide Street Fair
    Night Market on the Mile
    Heron Homecoming
    Fog Fest
    Midsummer on the Boardwalk
    Winter Lights on Crown Square
    The Feast of Small Plates
    Old Saltgate Stoop Sale
    Bay Blessing of the Boats
    First Snow Fair`;
  F.teams = {
    football: { name: 'Port Verity Herons', short: 'Herons', sport: 'football', venue: 'Heron Field', colors: ['#2f9c95', '#f4efe6'],
      rivals: ['Ashford Ironclads', 'Calloway Stags', 'North Reach Admirals', 'Dunmore Foxes', 'St. Brannoc Saints', 'Eastmere Rovers'],
      chants: ['Herons till the tide goes out!', 'Stand up for the long legs!', 'You can\'t out-wade us!', 'Who ate all the fish? WE DID.'] },
    basketball: { name: 'Verity Tide', short: 'Tide', sport: 'basketball', venue: 'Brightgrid Arena', colors: ['#3f74c9', '#ffb52e'],
      rivals: ['Ashford Furnace', 'Calloway Comets', 'North Reach Gales', 'Dunmore Dynamo', 'Eastmere Pilots', 'Hollin Bay Sharks'],
      chants: ['Tide comes in!', 'High Tide! High Tide!', 'Wash \'em out!', 'Defence like a sea wall!'] }
  };
  F.menuSpecials = {
    diner: L`
      The Shift-Ender: three eggs, hash, toast, silence
      Bottomless coffee. We mean it. We've tested people.
      Meatloaf like somebody's mother made. Not yours. Somebody's.
      Pie of the day: yes
      Trucker's Plate. You will need the nap.`,
    noodle: L`
      Bay broth, slow pork, soft egg. Six seats. Hurry.
      Dry chilli noodles, three levels: polite, honest, regret
      Night-shift bowl: extra everything, half price after 1 AM
      Cold sesame noodles for hot tempers
      Dumplings, twelve. Sharing is your decision.`,
    taco: L`
      Al pastor off the spit, pineapple compulsory
      Fish taco, this morning's catch, this afternoon's lime
      Three for five. Four if the line is short.
      Green salsa: friendly. Red salsa: has a history.
      Breakfast taco until we run out. We run out.`,
    seafood: L`
      Catch of the day, landed at the south pier before you woke
      Oysters, half dozen, straight off the Strand beds
      Chowder in a bread bowl. Eat the bowl. That's the deal.
      Whole grilled bream, lemon, nothing else needed
      Fried clam basket and a view you're paying for`,
    fine: L`
      Seared scallop, brown butter, three leaves arranged with intent
      Dry-aged ribeye for two. Or one, privately.
      Tasting menu: nine courses, four hours, one bill to remember
      Duck breast, cherry, a smear the chef is proud of
      Dessert trolley. It comes to you. You are powerless.`,
    cafe: L`
      Fog Latte: earl grey, steamed milk, moody
      Toast, but nine dollars
      The Deadline: quadruple shot, no questions
      Cardamom bun, baked at five, gone by nine
      Soup and half a sandwich for people with half an hour`,
    bar: L`
      Cannery Lager and a shot. The Saltgate handshake.
      Happy hour 5 to 7. Regular hour thereafter.
      The Overdraft: rum, bitters, consequences
      Pickled eggs. Ask no questions.
      Pint and a pie, Herons nights only`,
    bakery: L`
      Sourdough, proved overnight, sold by nine
      Cinnamon knots, still warm, limit four, we've seen things
      Day-old bread half price after six
      Custard tarts by the box. Hide them from yourself.
      Birthday cakes to order. Spelling checked twice.`,
    pizza: L`
      The Saltgate: anchovy, olive, attitude
      Slice and a soda, $4, until the tray is empty
      White pie with clams. Trust us.
      Half and half for couples who can't agree
      The Landlord: takes everything, gives nothing back. Extra cheese.`,
    curry: L`
      Slow lamb, twelve spices, one family argument about the thirteenth
      Lunch thali: six small bowls, one big decision avoided
      Butter chicken for the cautious. Vindaloo for the brave.
      Fresh naan off the wall of the oven
      Chai, properly boiled, properly sweet`,
    fastfood: L`
      Baron Double meal, crown-size it for a dollar
      Crown Fries, salted like the bay
      Two Barons for the price of one, after midnight
      Breakfast Bun until 10:30. 10:31 is too late. We're sorry.
      Baron Shake: vanilla, chocolate, or 'pink'`
  };
  F.fortunes = L`
    A steady job is a small boat. A small boat still floats.
    You will soon cross water. Probably the ferry.
    The one who pays rent on time sleeps without a phone in hand.
    Your credit score knows what you did last Monday.
    Good news will arrive by text. So will spam.
    Buy the coat. Winter does not negotiate.
    A stranger in a nice watch will overcharge you.
    Do not count your dividends before the bell.
    He who steals a little is watched a lot.
    The door you are afraid to knock on is hiring.
    Patience compounds. So does interest.
    Your lucky numbers are your account balance. Sorry.
    A full fridge is the beginning of wisdom.
    Someone is thinking of you. It may be your landlord.
    The fog lifts for those who keep walking.
    Never gamble what you cannot afford to explain.
    Today's overtime is tomorrow's deposit.
    A friend made slowly is a friend kept long.
    The cheapest car is the one that starts.
    Sleep on it. Then buy it anyway.
    Your next meal will be better than this one.
    You will find money in an old jacket. Check the pawn shop for the jacket.
    The tide returns everything except hats.
    An honest mechanic is worth a second opinion. Get one anyway.
    Fortune favours the well-rested.
    What you own should not own you. Except the house. The house owns you.
    A clean record opens doors a crowbar cannot.
    The market is not angry at you. It does not know you exist.
    Kindness to the night shift is repaid at 3 AM.
    You are closer to the Heights than you were yesterday. Slightly.
    Lucky day to ask for a raise. Unlucky day to be late.
    The noodle you seek is in Tradewinds.`;
  F.lostPets = L`
    LOST: grey cat, 'Ferry', three legs, bad attitude. Answers to tuna. Old Saltgate.
    MISSING: small brown dog, 'Biscuit'. Last seen chasing a gull down the boardwalk. Reward: eternal gratitude + $50.
    FOUND: parrot. Says 'sell at open'. Probably from Crown Exchange. Please collect, he is judging us.
    LOST: orange cat, 'Overdraft'. Very large. Has been fed by at least six families.
    MISSING: tortoise, 'Express'. Left the garden Tuesday. Could be anywhere within nine metres.
    LOST: white rabbit near Lumen Street. Yes, we know. Please just call.
    FOUND: one very polite pug outside the Gilded Heron. Wearing a bow tie. Up $40.
    MISSING: black cat, 'Sodium'. Only visible under streetlights. Tradewinds.
    LOST: ferret, 'Mr. Receipt'. Steals keys. If your keys are gone, you've met him.
    FOUND: goldfish in a bag on the Bay Line. Alive. Named him 'Delay'.
    MISSING: budgie, green, 'Brightgrid'. Flew toward Rustwater. Sings the VNN jingle.
    LOST: elderly beagle, 'Kessler'. Deaf, stubborn, loved. Will follow anyone with a sandwich.
    MISSING: hen, 'Dame Clucksworth'. Escaped a fire-escape coop on Saltgate. Do not chase. She wins.`;
  F.tips = L`
    Rent and bills are collected every Monday. Keep enough in checking the night before.
    Open a bank account early. Wages arrive by direct deposit; without an account they land as cash you can lose.
    Your credit score rises when you pay on time and falls fast when you don't. It decides your loan rates.
    Tidewater Credit Union is the friendliest bank for a thin credit file. Aurum will not look at you until you are rich.
    A savings account pays interest weekly. Cash in your pocket pays nothing and can be confiscated or stolen.
    Credit cards are convenient and expensive. Clear the balance before interest is charged.
    Miss a mandatory bill and the unpaid part becomes arrears, with a penalty and a credit hit.
    Hunger, energy, hygiene, fun and stress all shape your mood and performance. Eat before a shift, not during.
    Sleep in a real bed when you can. Better beds restore more energy in less time.
    A shower before an interview matters. So do your clothes: people react to how expensive you look.
    Showing up on time and performing well earns promotions. Missed shifts earn warnings, then the door.
    Skilled and professional jobs need qualifications. The college sells them; some take weeks of classes.
    A criminal record locks you out of banks, security work and most professional careers.
    Crimes need witnesses to count. Fewer eyes, less heat. But cameras and clerks are watching too.
    If the police want you, break line of sight and lie low. Running past patrols makes it worse.
    Getting arrested costs fines, jail time, and anything stolen or illegal you were carrying.
    Leaving a shop with unpaid goods in your basket is shoplifting. Pay at the register.
    Stolen goods sell for less and only to people who don't ask. A fence pays more for jewellery than electronics.
    The stock exchange only trades during market hours on weekdays. Orders placed after the bell wait for the open.
    Use limit orders to buy dips while you are busy working. Market orders fill at whatever the price is now.
    Dividends are paid on shares you hold. Boring companies often pay the best ones.
    Recessions make property and shares cheap. If you kept cash in the good times, that is when to spend it.
    Buying a home needs a deposit, but a mortgage payment can be lower than rent, and the equity is yours.
    Owned property costs tax and upkeep every week. A second property can be rented out to cover it.
    Cheap used cars save the deposit and cost you in repairs and fuel. Check the condition before you buy.
    Insure a car you can't afford to lose. Uninsured wrecks and thefts are your problem alone.
    The metro links every district. It is the cheapest way across the city until you own wheels.
    Collectibles and limited drops can gain value. Keep them in good condition and watch the secondhand prices.
    Talk to people. Friends pass on job leads, rumours and, eventually, doors that don't open for strangers.
    A business needs stock, staff and fair prices. Check on it; unattended shops drift.
    Fine food, good furniture and nights out are not waste. Lower stress and higher happiness make everything else easier.
    The game autosaves, but save manually before you do anything you might regret.`;
  F.history = [
    { year: 1871, text: 'Salt merchant Josiah Verity charters a harbour on the bay. Motto: Truth in Trade. The first warehouse burns down within the year.' },
    { year: 1889, text: 'Watchmakers Vantier & Fils open on what will become Crown Square, timing the tides for the harbour master.' },
    { year: 1894, text: 'The first cannery opens on Saltgate. Within a decade there are eleven, and the district smells of fish and wages.' },
    { year: 1907, text: 'Trade ships bring families from four continents to the eastern quays. The neighbourhood is named Tradewinds for them.' },
    { year: 1923, text: 'First Verity National builds its marble hall. The vault door arrives by barge and takes forty men to hang.' },
    { year: 1931, text: 'Lumen Street is wired for electric signs. Clergy protest; ticket sales triple.' },
    { year: 1948, text: 'Kestrel Motor Works rolls its first car out of a converted Rustwater munitions shed.' },
    { year: 1962, text: 'The last Saltgate cannery closes. The same year, the Crown Exchange opens its trading floor. The city never settles which mattered more.' },
    { year: 1974, text: 'The Verity Metro opens its first line under the bay, eleven years late and famously still on a temporary timetable.' },
    { year: 1988, text: 'The Gilded Heron casino opens in The Glow. It has not closed its doors since, including during two floods.' },
    { year: 2006, text: 'Spire Property Trust completes its first glass tower. Old Saltgate residents hang a banner: WE WERE HERE BEFORE THE GLASS.' },
    { year: 2019, text: 'The Strand boardwalk is rebuilt after the great storm. Rents on it double before the paint dries.' }
  ];
})();
