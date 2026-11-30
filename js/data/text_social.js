/* HYPERCITY — writing, part 3b: 'Loop' social posts + phone message templates.
   HC.data.socialText[key] / HC.data.msgText[key] = [strings]  ->  HC.text.pick('social.brag', vars) / HC.text.pick('msg.landlord.rent_due', vars)
   Social vars: {player} {npc} {district} {street} {biz} {workplace} {job} {car} {brand} {city}
   Promo keys: 'promo.' + HC.text.slug(brandName)   e.g. promo.bunbaron, promo.driptheory, promo.vantierfils
   Message vars: {player} {npc} {rent} {amount} {workplace} {job} {shift} {biz} {bank} {balance} {property} {price}
                 {district} {car} {item} {crew} {address} {day} {hours} */
(function () {
  'use strict';
  const HC = window.HC, L = HC.text.L, S = HC.data.socialText, M = HC.data.msgText;
  HC.text.slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

  S.brag = L`
    new watch who dis #blessed #verity
    They said I'd never leave Rustwater. Posting this from the Strand.
    Paid off the card today. Entire thing. I'd like a parade.
    Promotion came through. Drinks on me. One drink. Each. Maybe.
    Just signed the lease. Two bedrooms. A WINDOW in the bathroom.
    Somebody at the club asked if I was 'the' {npc}. I said yes. I don't know who they meant.
    Bought the coat. You know the one. Worth every skipped lunch.
    First class on the ferry. It's the same ferry. But upstairs.
    My portfolio is green and so are my enemies.
    Table by the window at the good place. They knew my name.
    Not to brag but my credit score just hit a number banks flirt with.
    Got the keys. GOT THE KEYS.
    Hard work pays. Eventually. With interest. Mine.
    I own a plant, a couch and my choices. Doing great.`;
  S.complain_rent = L`
    Rent went up AGAIN. For what? The damp is the same damp.
    Landlord fixed the boiler by looking at it sternly.
    $40 'administration fee' for administering my own money to him.
    I pay this much to hear my neighbour sneeze in surround sound.
    Havenrow sent a 'valued tenant' email and a rent increase in the same hour.
    Monday again. Rent again. The cycle of life.
    Viewing a 'cosy studio' later. The photos are all of the street.
    My flat has 'character'. The character is a villain.
    Half my pay to live in a cupboard near other cupboards.
    Lift's been broken so long it has a memorial.
    If anyone needs a flatmate, I'm quiet and desperate.
    Deposit back minus 'wear'. I LIVED there. That's what wear is.
    They call it Old Saltgate because the plumbing is original.`;
  S.foodpic = L`
    This bowl. THIS BOWL. Tradewinds never misses.
    Bun Baron at 2am hits different. Hits wrong. I regret nothing.
    Found the taco cart. Not telling you where. It's mine.
    Brunch on the Strand. Thirty dollars. The egg was fine.
    Dumplings x12. For one. Don't look at me.
    Whoever makes the soup at the depot lunch counter, marry me.
    Homemade. From FreshWay. So, assembled. But lovingly.
    Drip Theory spelled my name 'Glorp'. Coffee's good though.
    Market haul. I blacked out and bought nine mangoes.
    The bakery line was 40 minutes and I'd do it again.
    Fine dining tonight. The plate was mostly plate.
    Hot pretzel, cold bench, perfect lunch.
    Noodle counter, six seats, I got one. Peak of my week.`;
  S.nightout = L`
    Lumen Street you beautiful disaster.
    If you find a left shoe near the Heron, it's a long story.
    In line for the club. Bouncer has looked at my trainers twice.
    Won $60 at the Heron. Spent $90 celebrating.
    The band at the Foghorn Room tonight??? Unreal.
    We said one drink. That was four venues ago.
    Arcade high score. My name's on the board. Legend status.
    Night bus crew, rise up. Slowly. Carefully.
    Karaoke happened. Mistakes were sung.
    3am noodles. The only honest meal.
    Who let me talk to the DJ.
    Sunrise from the boardwalk. Didn't plan it. Don't regret it.
    Never again. See you Friday.`;
  S.commute = L`
    Verity Metro: 'two minutes' is a state of mind.
    Someone is eating a full roast chicken on this train.
    Stuck in the tunnel. Tell my landlord I tried.
    Cycled to work. Three near-deaths. Saved $2.50.
    Bus driver waited for me. Faith in humanity: restored till lunch.
    Gridlock on the Exchange. I've aged a year at this light.
    Platform so packed I was carried onto a train I didn't want.
    Walked it in the rain. I'm a hero. A wet hero.
    Cab from the Glow cost more than my night out.
    The ferry is the only commute with dignity.
    Seat on the morning train. Buying a lottery ticket.
    A man played accordion the whole way. He was good. I was furious.`;
  S.weather = L`
    Fog so thick I walked past my own building.
    First sun in a week and everyone's forgotten how to act.
    That thunder just set off every car alarm in Saltgate.
    Rain on Lumen = free light show.
    Too hot. Moving into the FreshWay freezer aisle.
    Snow! In the city! I've fallen twice!
    Wind off the bay just stole my hat. It's the bay's hat now.
    Grey again. The sky's on a budget.
    Perfect evening. Somebody ruin it so I can go inside.
    Brightgrid outage. Reading by candle like it's 1871.
    The foghorn's been going since four. We get it.`;
  S.job_new = L`
    Started at {workplace} today. Nobody's shown me where the toilets are.
    I'm employed!!! {job} at {workplace}. Rent, you're mine.
    New job, new lanyard, same me.
    First shift done. Feet destroyed. Wallet hopeful.
    Day one as {job}. Day one of pretending I know things.
    They hired me. On purpose. At {workplace}.
    Official: I have a staff discount.
    New uniform is polyester and so is my soul now.
    Got the offer. Cried in the Drip Theory queue. Good cry.
    {workplace} gave me a desk. A DESK.
    Goodbye, job centre. I won't write.`;
  S.job_lost = L`
    Laid off by email. With a smiley face.
    Well. {workplace} and I have parted ways. Their idea.
    Anyone hiring? I'm punctual and recently humbled.
    Ten years. A box. A handshake. That's that.
    Fired on a Monday. At least they respect tradition.
    Updating the CV. 'Skills: resilience, apparently.'
    They called it 'restructuring'. I was the structure.
    Hours cut to nothing. Technically still employed. Technically.
    If you need a {job}, I'm free. Extremely free.
    Handing back the lanyard hurt more than I thought.
    The job fair can't come soon enough.`;
  S.breakup = L`
    Single. Don't ask. Do bring snacks.
    Turns out 'I need space' meant 'from you, specifically'.
    Deleted the photos. Kept the dog. Fair trade.
    Lumen Street tonight. I'm fine. I'm SO fine.
    Three years and I get a text. A TEXT.
    To whoever needs to hear it: he's not busy.
    Giving back the jacket. Keeping the playlist.
    It was mutual. (It was not mutual.)
    Sad on the ferry. Peak cinema.
    New hair, who's this.
    Love is fake and so is the gluten-free muffin.`;
  S.crush = L`
    The barista remembered my order. We're basically engaged.
    Someone held the metro door and smiled. Planning the wedding.
    Is it love or do they just work at my favourite noodle place?
    Saw them again on the 8:15. Still haven't said a word. Going great.
    They laughed at my joke. A real laugh. I've replayed it nine times.
    Accidentally liked a photo from two years ago. Moving cities.
    There's a person at {workplace} and I've forgotten how to be normal.
    Wrote a text. Deleted it. Wrote it. Deleted it. Sent 'hey'.
    The one from the bookshop said my name. Correctly!
    How do you tell someone you'd share your umbrella forever?
    First date tomorrow. Everybody stay calm.`;
  S.gym = L`
    5am club. It's me and one very intense old man.
    New personal best. Told no one. Telling everyone.
    Leg day. Send a lift. And a wheelchair.
    Ran the full boardwalk. Saw a seal. Seal was unimpressed.
    Protein shake tastes like chalk with ambition.
    Somebody's doing curls in the squat rack. Pray for me.
    Day 30. Trousers fit. Life is a miracle.
    Rest day. Guilt day. Same day.
    Gym's packed. New season, new resolutions.
    Did yoga. Fell over. Namaste on the floor.
    Sore in places I didn't know were places.`;
  S.car_new = L`
    Say hello to my new {car}. Don't touch.
    Finally off the metro. {car}, my beloved.
    Bought a used {car}. It makes a noise. It's a friendly noise.
    Insurance costs more than the car. But LOOK at it.
    New wheels. Parked across two spaces. Sue me.
    First scratch on the {car}. A moment of silence.
    Dealership gave me a free air freshener. $18,000 air freshener.
    The {car} and I are very happy together.
    Got a bike instead of a car. My thighs filed a complaint.
    Financed for 60 weeks. Worth it. Ask me again in week 40.
    My dad says I overpaid. My dad has never been happy.`;
  S.crime_seen = L`
    Just watched someone get arrested outside {biz} lol
    Police chase down {street}!! Guy ran straight into a hot dog cart.
    Someone's cleared out {biz}. Sirens everywhere in {district}.
    My neighbour's car is gone. Just gone. Third one this month.
    Heard shots near the docks. Staying in. Again.
    Got pickpocketed on Lumen. Joke's on them, I'm broke.
    There's a guy selling watches out of a coat in {district}. A COAT.
    Racers past the depot again last night. Sounded like a zoo on fire.
    Someone walked out of {biz} with a TV. Nobody stopped him. Confidence.
    Cops all over {street}. Nobody knows why. Everybody has a theory.
    Saw a break-in from my window. Called it in. Felt like a detective.
    {district} is getting sketchy and my rent is not going down.`;
  S['player_mention.good'] = L`
    Shoutout to {player}, paid for my coffee when my card bounced.
    Met {player} today. Actually nice? In this city?
    {player} is the only person in {district} who says thank you.
    Not {player} pulling up in THAT car. Okay!
    {player} came into {biz} and tipped like a legend.
    Whatever {player} is doing, it's working. Look at that fit.
    {player} helped me carry shopping up four flights. Saint.
    Remember when {player} lived at the motel? Look at them now.
    {player} bought {biz} and gave everyone a raise. Icon.
    Saw {player} on the Strand. Smelled like money and good decisions.
    {player} for mayor, honestly.`;
  S['player_mention.bad'] = L`
    Watch out for {player}. That's all I'm saying.
    {player} just walked out of {biz} without paying. I SAW.
    Someone tell {player} showers are free at the gym.
    {player} nearly ran me over on {street}. Learn to drive!!
    Heard {player} got arrested again. Shocked. (Not shocked.)
    {player} owes half of {district} money or an apology.
    That {player} character was lurking near the cars again.
    {player} thinks money buys class. It bought a loud jacket.
    If {player} comes into {biz} again I'm calling someone.
    {player} pulled a weapon on {street}. Stay away from that one.
    Reminder that {player} is on the news for the wrong reasons.`;
  S.city_account = L`
    @VerityMetro: Minor delays on all lines. Major delays on some. Thank you for your patience.
    @VerityMetro: The Bay Line is running. We're as surprised as you are.
    @VerityPD: Lock your vehicles. Hide valuables. Yes, even in the Heights.
    @VerityPD: Street racing is illegal, dangerous and extremely loud. Stop it.
    @VerityPD: Extra patrols on Lumen Street this weekend. Behave.
    @PortVerityCity: Bin collection in Old Saltgate moves to Thursday. Again. Sorry.
    @PortVerityCity: Street festival this weekend. Road closures apply. Fun is mandatory.
    @PortVerityCity: Reminder: property taxes are due. We know. We're sorry. Pay them.
    @PortVerityCity: The fountain in Crown Exchange is not a pool.
    @BrightgridHelp: We're aware of an outage in Rustwater. Crews are en route.
    @BrightgridHelp: Bills are going out this week. Please don't shout at the meter reader.
    @VNN6: Weather at ten past. It's weather. More at ten past.
    @VerityLedger: Tomorrow's front page will annoy at least one banker.
    @VerityGeneral: Flu season. Wash hands. Stay home if you're sick. We mean it.
    @VSEofficial: The Exchange opens 9:30, closes 4:00. Feelings are not a trading strategy.
    @HarbourMaster: Ferries suspended in fog. The bay will still be there tomorrow.`;

  const promo = (brand, lines) => { S['promo.' + HC.text.slug(brand)] = L(lines); };
  promo('Bun Baron', `
    Bun Baron: Eat Like Royalty. Pay Like a Peasant.
    The Baron Double is back. So is your appetite.
    Open late. Judging no one. Bun Baron.
    New: Crown Fries. They're fries. With a crown. You're welcome.
    Two Barons, one price, zero regrets. This week only.
    Breakfast at Bun Baron: because you're already here from last night.
    Hail the Baron. Extra pickles on request.
    The Baron Shake: thick enough to stand a straw in.
    Hungry in Rustwater? The crown's lit till 3.
    Bun Baron. A burger in every district, a napkin in every pocket.`);
  promo('Drip Theory', `
    Drip Theory: Coffee, Overthought.
    Our beans have a backstory. Ask your barista. They'd love that.
    Started in a Saltgate garage. Still smells like one, in a good way.
    Single origin. Double shot. Triple the morning.
    New seasonal: Fog Latte. It's a latte. It's foggy out. Come in.
    Your name spelled wrong, your coffee made right.
    Loyalty has its perks. Ten stamps, one free cup, endless smugness.
    Cold brew, steeped 18 hours. We watched it the whole time.
    Drip Theory Crown Exchange: now with more plugs.
    Hypothesis: you need a coffee. Let's test it.`);
  promo('FreshWay', `
    FreshWay Markets: The Green Awning Means Fresh.
    This week at FreshWay: eggs. They're still eggs. Slightly dearer.
    Fresh every morning. Reduced every evening.
    FreshWay Rewards: spend more, save a little.
    From the bay to your basket by 8 AM.
    A FreshWay in every district. A queue in most.
    Meal deal: sandwich, drink, tiny bag of something. $6.
    We baked it this morning so you don't have to.
    FreshWay: for the big shop, the little shop and the 'just milk' that becomes $40.
    Seasonal produce is in. It's the same as last season, but riper.`);
  promo('Pennywise', `
    Pennywise Stores: Why Pay More? Seriously, Why?
    Everything $5 or less. Yes, that. Yes, that too.
    Pennywise: same soap, less nonsense.
    Brand names are just names. Ours is Pennywise.
    Times are tight. So are our prices.
    New aisle: Things That Were Somewhere Else Last Week.
    Stock up. Stack high. Spend low.
    Pennywise Rustwater now open till 10.
    A penny saved is a penny. Come save several.
    If you can find it cheaper, tell us. We'll be impressed.`);
  promo('Zap! Energy', `
    ZAP! Energy. Sleep Is a Rumour.
    New flavour: Blue. It tastes like blue.
    ZAP! Because the night shift isn't going to work itself.
    Zero sugar. Zero rest. ZAP!
    One can and the metro seems fast.
    ZAP! Official energy drink of the Night Bus.
    Twice the buzz. Half the judgement.
    Crack one. Regret nothing until 4 AM.
    ZAP! Xtreme: for when regular ZAP! is just breakfast.
    Your heart called. We said you were busy. ZAP!`);
  promo('Saltgate Brewing', `
    Saltgate Brewing Co. Poured Where It's Made.
    Cannery Lager: crisp as a bay morning.
    Brewed in the old Number 4 cannery. Tastes better than the fish did.
    Foghorn Stout. Dark, slow and worth the wait.
    Local beer for local arguments.
    New: Harbour Haze IPA. Bring a friend. Bring an opinion.
    Since the taps were first tied on in Saltgate.
    Herons on the screen, Saltgate in the glass.
    Drink local. Complain local.
    Tide's out. Pints are in.`);
  promo('Pingo', `
    Pingo P-Series. The Whole City in Your Pocket.
    The new Pingo: thinner, faster, same charger. For now.
    Pingo. It just pings.
    Shot on Pingo. Cracked on pavement. Replaced on plan.
    PingoOS update: we moved the buttons. You'll love it.
    Your bank, your broker, your whole life. One Pingo.
    Trade in your old Pingo. Feel briefly new.
    Pingo Buds: hear less of the metro.
    Battery that lasts all day*. *A short day.
    Half the city scrolls on Pingo. The other half borrowed one.`);
  promo('Helixr', `
    Helixr. Compute Harder.
    The Helixr Strand laptop: light as a bad excuse.
    Cloud by Helixr. Somebody else's computer, beautifully.
    Built for work. Used for spreadsheets about lunch.
    Helixr Labs: tomorrow, slightly ahead of schedule.
    Sixteen cores. One deadline.
    Helixr Coil workstation. Your desk will apologise.
    We burn through limits. And, fine, some cash.
    Upgrade to Helixr. Your old machine saw this coming.
    Helixr: because 'it's loading' is not a personality.`);
  promo('Arcadia', `
    Arcadia Vex. Play Loud.
    The Vex is here. Tell your boss you're sick.
    New on Arcadia: Harbour Drift 3. The fog level is back.
    Arcadia Arcades, Lumen Street. Tokens still work. Skills optional.
    One more game. That's the whole slogan.
    Vex Pro: more frames than your eyes deserve.
    Arcadia Classics cabinet. Your childhood, now with a price tag.
    High score board resets Monday. Legends don't.
    Couch co-op is back. So are arguments.
    Arcadia Interactive. We made the thing you're ignoring your texts for.`);
  promo('Boomr', `
    Boomr. Neighbours Love It.
    Boomr Brick speaker: small box, large apology.
    Bass you can feel in your landlord's flat.
    Boomr Halo headphones. The metro disappears.
    Waterproof. Dropproof. Tasteproof. Play anything.
    Turn it up. Then up. That's it. That's Boomr.
    Boomr Tower: for people with detached houses.
    Twenty hours of battery. One hour of patience from next door.
    Sound so clear you'll hear the drummer's regrets.
    Boomr. Be heard. From the street.`);
  promo('Kestrel', `
    Kestrel. Gets You There.
    The Kestrel Finch: 4 doors, 5 seats, 0 drama.
    Built in Rustwater since 1948. Still starts.
    Kestrel Merlin. A sensible car with one unsensible colour.
    0% excitement. 100% arriving.
    Your father drove a Kestrel. He's fine. So's the car.
    Kestrel Sparrow: parks where others circle.
    Low payments. Lower expectations. High mileage.
    Kestrel Certified Used: someone else's good decision.
    Kestrel Motor Works. Reliable is a feature.`);
  promo('Valenti', `
    Valenti. If You Have to Ask.
    Nine hundred a year. One of them could be yours. Probably not.
    The Valenti Furia. Loud in every language.
    Hand-built. Hand-polished. Hand over the keys to no one.
    Valenti Notte: the night, with a number plate.
    We don't do test drives. We do auditions.
    Zero to regret-free in 2.9 seconds.
    There are faster cars. They are not Valentis.
    Valenti Automobili. Arrive already.
    By appointment, Aurelia Heights.`);
  promo('Brusk', `
    Brusk. Built Like a Grudge.
    The Brusk Hauler. Tows your boat, your trailer, your brother-in-law.
    Brusk Boulder SUV: seats seven, intimidates dozens.
    Real steel. Real payload. Real hard to park.
    Brusk trucks: Rustwater's company car.
    Mud is a paint option.
    If it has a tow hitch, we make it.
    Brusk Work Van. Your whole business in the back.
    Tough enough for the docks. Clean enough for the school run.
    Brusk Truck & Utility. Get in. Get it done.`);
  promo('Volta', `
    Volta. Quietly Quick.
    The Volta Arc: all charge, no fumes.
    Plug in at night. Smug by morning.
    Zero emissions. Zero engine note. Hum a tune.
    Volta Arc S: the future, with cupholders.
    Skip Solvane. Wave as you pass.
    Range for the whole bay and back.
    Volta chargers now on the Strand and Crown Exchange.
    Electric is not a compromise. Floor it.
    Volta Dynamics. The sound of nothing, fast.`);
  promo('Stride', `
    Stride. One Foot, Then the Other.
    Stride Aero: lighter than your excuses.
    New colourway drops Friday. Queue responsibly.
    Run the boardwalk. Own the boardwalk.
    Stride Court Classics: back in white, back in stock, briefly.
    Made for running. Worn for brunch.
    Limited pairs. Unlimited opinions.
    Stride Aero 2. We changed the foam. You'll have feelings.
    The city's a track. Lace up.
    Keep the box.`);
  promo('KRSH', `
    KRSH. No Vowels. No Rules.
    Drop 07. Twelve minutes. Good luck.
    KRSH hoodies: heavy cotton, heavier attitude.
    If you know, you queue.
    Lumen Street flagship. Line starts at the bin.
    KRSH x Nightshift Supply. Don't sleep. Literally.
    Sold out. Again. You were told.
    Worn by people who 'don't care about clothes'.
    Restocks are for other brands.
    KRSH. Loud clothes for quiet people.`);
  promo('Maison Aurelle', `
    Maison Aurelle. Quietly, Expensively.
    The Aurelle coat. It costs more than a used car and lasts longer.
    Couture, by appointment. Patience, by necessity.
    Nothing shouts. Everything is noticed.
    The new season has arrived. It would rather you didn't touch.
    Twelve coats. One city. Invitation only.
    Maison Aurelle, Crown Exchange. The door is heavy on purpose.
    Stitched by hand. Signed inside. Seen everywhere that matters.
    An Aurelle is not bought. It is acquired.
    For those who have stopped checking the price.`);
  promo('Vantier & Fils', `
    Vantier & Fils. Time, Properly Made. Since 1889.
    You never own a Vantier. You merely insure it.
    Four hundred parts. One purpose.
    The Vantier Marée: tides on your wrist.
    Seconds matter. Ours cost more.
    Passed down. Never handed over.
    Vantier & Fils, watchmakers and jewellers. Ring the bell.
    A waiting list worth the wait.
    Gold, steel or platinum. Never plastic.
    When you arrive, be on time.`);
  promo('Flatpak', `
    Flatpak. Some Assembly. Some Swearing.
    A whole living room for $299. Screws included. Mostly.
    The Bjorg shelf: holds books, dreams and up to 9 kg.
    Flatpak: furniture for your first flat and your second thoughts.
    Allen key inside. Do not lose the Allen key.
    Three pieces left over is normal.
    New: the Klomp sofa. Sits two, sleeps one, judges none.
    Furnish the lot. Keep the deposit.
    Flatpak Rustwater. Bring a van. Bring a friend with a van.
    It's not wonky. It's yours.`);
  promo('Halcyon Hotels', `
    Halcyon Hotels & Resorts. Rest Assured.
    A room on the Strand. A view of the whole bay. A minibar of consequences.
    Halcyon Crown Exchange: for business that runs late.
    The towels are swans. The swans are complimentary.
    Check in. Switch off. Order the club sandwich.
    Halcyon Rewards: every night gets you closer to another night.
    Sunset from the Halcyon terrace. Jackets provided.
    Your home away from your landlord.
    Weekend on the Strand from $189. The sea is included.
    Halcyon. Sleep like the bill is someone else's.`);
  promo('Tidewater CU', `
    Tidewater Credit Union. Owned by Members. Run by Neighbours.
    No monthly fee on checking. That's not a typo.
    Thin credit file? Come in anyway.
    We know your name. And your mum's.
    First loan? We'll walk you through it.
    Savings that grow. Slowly. Honestly.
    Tidewater: banking without the marble.
    Coffee's free on Sundays. So is the advice.
    Your money stays in Port Verity.
    Join for $5. Stay for life.`);
  promo('PingPay', `
    PingPay. Bank at the Speed of Thumb.
    No branches. No queues. No small talk.
    Open an account in 90 seconds. Faster than the metro.
    High-yield savings. Low-effort everything.
    Split the bill. Keep the friends.
    Paid in a ping.
    Zero fees. We checked twice.
    Your bank closes at five. PingPay doesn't know what five is.
    Card frozen? Unfreeze it in the app. Lost it? Same.
    PingPay. Money, minus the building.`);
  promo('First Verity', `
    First Verity National. Since Before You.
    A branch in every district. A vault under most.
    First Verity Platinum: for those who've arrived.
    Mortgages from the bank that financed the skyline.
    Trust takes a century. We've had one and a half.
    Come in and see the marble.
    First Verity Checking. Fees apply. So does prestige.
    Your grandfather banked here. He's still on file.
    Business loans for businesses that mean it.
    First Verity National. Steady as the bay.`);

  /* ================= phone messages ================= */
  M['landlord.rent_due'] = L`
    Reminder: rent of {rent} is due Monday. Please have funds available.
    Rent ({rent}) due Monday. Autopay will run in the morning.
    Hi {player}. {rent} for the week is due Monday. Don't make me chase.
    Friendly reminder. Monday. {rent}. You know the drill.
    Weekly rent of {rent} falls due tomorrow. Thanks in advance.
    {player}, rent Monday. {rent}. Thank you for being a tenant who reads texts.
    Rent day approaches: {rent}. The boiler and I are counting on you.`;
  M['landlord.late'] = L`
    Your rent is LATE. {rent} plus late fee now owed. Sort it today.
    {player}, payment bounced. I need {amount} by tomorrow.
    Second notice: rent overdue. Late fee has been added.
    I've been patient. {amount} outstanding. Pay it.
    Rent was due Monday. It's not Monday. Fix this.
    Missed payment recorded. This goes on your file, {player}.
    Still waiting on {amount}. Next message is from a lawyer.`;
  M['landlord.evict'] = L`
    FINAL NOTICE. Pay {amount} in full or vacate. Locks change in 48 hours.
    {player}, you've left me no choice. Eviction proceeds this week.
    Notice to quit served. Collect your belongings.
    We're done. Deposit is forfeit against arrears. Leave the keys.
    Eviction filed. This will appear on your credit record.
    The locks are changed. Your things are in storage. Fees apply.`;
  M['boss.shift_reminder'] = L`
    Shift tomorrow, {shift}. Don't be late.
    Reminder: you're on at {shift} at {workplace}.
    You're rostered for {shift}. Clean uniform, please.
    See you at {shift}. We're short, so I need you sharp.
    {player}: {shift} start. Clock in at the back.
    Rota's up. You've got {shift} this week. Confirm?
    Tomorrow, {shift}. Bring your own lunch, the microwave's dead.`;
  M['boss.late'] = L`
    Where are you? Your shift started.
    {player}. Clock says you're late. Explain.
    You missed your shift at {workplace}. That's a strike.
    I've got customers and no {job}. Call me.
    That's twice now. Third time we talk about your future.
    No show, no call. Not acceptable.
    If you're not here in ten, don't bother.`;
  M['boss.praise'] = L`
    Great shift today. Keep it up.
    Customers mentioned you by name. Good ones, for once.
    Nice work this week. There's a bonus in your pay.
    You saved us on the rush. I owe you one.
    Head office saw your numbers. They were impressed.
    Solid work, {player}. You're on the list for promotion.
    That's how the job is done. Thanks.`;
  M['hr.offer'] = L`
    Good news! {workplace} would like to offer you the {job} position. Reply to accept.
    Congratulations, {player}. You got the job: {job} at {workplace}. Start {day}.
    We're pleased to offer you {job}. Come in to sign your paperwork.
    Offer: {job}, {workplace}. First shift {shift}. Welcome aboard.
    You impressed us. The {job} role is yours if you want it.
    {workplace} HR: your application was successful. Uniform provided.
    It's a yes from us, {player}. {job}. See you {day}.`;
  M['hr.reject'] = L`
    Thank you for applying to {workplace}. We've gone with another candidate.
    Unfortunately you don't meet the requirements for {job} at this time.
    We regret to inform you that your application was unsuccessful.
    {workplace}: the {job} role requires a qualification you don't hold yet.
    After a background check, we're unable to proceed with your application.
    We'll keep your details on file. (We say that to everyone.)
    Not this time, {player}. We encourage you to apply again.`;
  M['hr.interview'] = L`
    {workplace} would like to interview you for {job}. Come in and ask for the manager.
    Your application stood out. Interview at {workplace}, any time during opening hours.
    Hi {player}. Can you come by {workplace} for a chat about the {job} role?
    Interview invitation: {job} at {workplace}. Dress smart.
    We'd like to meet you. Stop by {workplace} this week.
    {workplace} HR: please attend in person to discuss your application.
    Manager wants to see you about the {job} job. First impressions count.`;
  M['bank.lowbalance'] = L`
    {bank} alert: your balance is {balance}. Rent is due Monday.
    Low balance: {balance} in checking. Avoid overdraft fees. Top up now.
    {bank}: you have {balance} available. A scheduled payment may fail.
    Heads up from {bank}: funds are running low ({balance}).
    Balance alert: {balance}. We thought you'd want to know. You didn't, but still.
    {bank}: checking below your alert threshold. Current balance {balance}.
    Your account is nearly empty ({balance}). This is not financial advice. It's just sad.`;
  M['friend.checkin'] = L`
    Hey, you alive? Haven't seen you in days.
    How's the new place? Still got hot water?
    Thinking of you. Eat something green.
    You good? You went quiet.
    Saw something on Lumen that made me think of you. It was a raccoon in a bin.
    How's work? Scale of 1 to quitting?
    Checking in. No reason. Okay, I'm bored.
    Tell me you're not still living on Bun Baron.`;
  M['friend.invite'] = L`
    Tavern tonight? First round's mine.
    Noodles in Tradewinds, 7. Don't flake.
    Herons game at mine. Bring snacks. Good snacks.
    Boardwalk walk? I need air and gossip.
    Band at the Foghorn Room Friday. I've got a spare ticket.
    Arcade rematch. You owe me one.
    Market on Saturday? I need someone to stop me buying a rug.
    Coming out to Lumen tonight? Say yes.`;
  M['friend.thanks'] = L`
    Thanks for today. I needed that.
    You're a good one, {player}. Don't change.
    Got home safe. Thanks for walking me.
    Still laughing about earlier.
    That gift. You remembered. Thank you.
    I owe you dinner. Proper dinner.
    Thanks for listening. Sorry I went on.`;
  M['partner.sweet'] = L`
    Thinking about you. That's it. That's the text.
    Come home soon. I made too much pasta on purpose.
    You left your jumper here. I'm keeping it.
    Saw the ferry lights and missed you.
    Good luck today. You've got this.
    Dinner Friday? I'm buying. Don't argue.
    I like my life better with you in it.
    Sleep well. Dream of me or else.`;
  M['partner.upset'] = L`
    We need to talk.
    You forgot. Again.
    I waited an hour, {player}.
    Don't bother coming over tonight.
    I'm not angry. I'm tired. That's worse.
    Is it work, or is it me? Be honest.
    You can't keep disappearing on me.
    Call me when you've got time for this.`;
  M['dealer.offer'] = L`
    Got something fresh in. Usual corner, after dark.
    Prices are low in {district} this week. Buy now, sell later.
    New shipment. Don't text back. Just come.
    Market's dry in the Glow. If you're holding, sell there.
    I've got {item}. {price} a unit. Tonight only.
    Heat's off for now. Good time to do business.
    You were asking about {item}. I found some. Bring cash.`;
  M['fence.buying'] = L`
    I'm buying watches this week. Top rates. No questions.
    Got a client who wants {item}. Find one, I'll pay {price}.
    Jewellery's moving fast. Bring what you've got to the back door.
    Electronics, boxed or unboxed. I'm not fussy.
    Paying extra for anything from the Heights.
    Slow week. I'll take anything with a plug.
    If it fell off a truck, I know a floor it can land on.`;
  M['crew.job_offer'] = L`
    The Velvet Room has a seat open. One night, clean work, {amount} your end. In or out?
    Velvet Room. We need steady hands for a job in {district}. Come to {address}. Alone.
    Dockside Local 0 has a container that needs to be lighter by morning. {amount}. Reply if you've got a van.
    Local 0: night shift at the port. Off the books. {amount}. Bring gloves.
    Night Herons race tonight past the depot. Buy-in {amount}. Winner takes the pot. Fog's in.
    Herons need a driver. Fast, quiet, no questions. {amount} for an hour's work.
    {crew} heard good things about you. There's work, if you can keep your mouth shut.
    A friend of a friend says you're reliable. {crew} is hiring for one evening. {amount}.
    The Velvet Room requests the pleasure of your discretion. {address}, midnight.
    Local 0. A truck leaves Rustwater at 2. It shouldn't arrive. {amount}.`;
  M.spam = L`
    CONGRATULATIONS! You have won a FREE Valenti Furia! Reply with your bank PIN to claim!
    Dear Sir/Madam, I am Prince of a Distant Bay and require $500 to unlock my $9,000,000.
    Your Pingo has 37 VIRUSES. Tap here to make it 38.
    HOT SINGLES in Rustwater want to discuss FORKLIFT CERTIFICATION.
    FINAL NOTICE: your car's extended warranty expired. You don't own a car? Even more urgent.
    Earn {amount}/day from home! (Home must be a warehouse. You must be a forklift.)
    This is your bank. Not saying which. Please confirm all your numbers.
    You've been selected for an EXCLUSIVE timeshare in scenic Rustwater.
    Lose 10 kg with this one weird noodle. Tradewinds doctors hate it.
    Hi Mum, new phone, need {amount} urgently. Yes I am definitely your child.
    Make money fast with crypto-clams. The bay's own currency!
    We tried to deliver your parcel. We didn't. Pay $2.99 to hear why.`;
  M['realtor.listing'] = L`
    New listing in {district}: {property}, {price}. Shall I book a viewing?
    Just came on the market: {property}. It won't last. {price}.
    {player}, thought of you. {property} in {district}. Price just dropped to {price}.
    Motivated seller! {property}, {district}. Offers around {price}.
    Off-market opportunity in {district}. {property}. Call me before Monday.
    Your budget just met its match: {property}, {price}.
    Rare one in {district}. {property}. Bring your chequebook and your nerve.`;
  M['dealer_car.offer'] = L`
    Fresh on the lot: {car}, low miles, {price}. Come take a look.
    {player}! Still thinking about that {car}? I can do {price} today.
    Trade-in special this week. Your old car plus {price} gets you a {car}.
    We just got a {car} in. One owner. Barely smoked in.
    Financing from 0 down on the {car}. Your credit score permitting.
    End of season clearance. {car} for {price}. I'm losing money. Tell no one.
    A {car} with your name on it. Not literally. We can arrange that too.`;
  M['delivery.arrived'] = L`
    Your order from {biz} has arrived. Enjoy!
    Delivery left at your door. It's the bag that smells amazing.
    {biz}: your order's outside. Rider says your stairs are 'a lot'.
    Package delivered to {address}. Signed for by 'door'.
    Your {item} is here. Unbox responsibly.
    Food's at the door, hot. Mostly hot. Warm.
    Delivered! Rate your courier. They cycled through {district} for this.`;
})();
