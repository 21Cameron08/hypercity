/* HYPERCITY — writing, part 3 of 4: news templates (The Verity Ledger / VNN 6).
   HC.data.newsText[eventType] = [{head, body}]   ->  HC.text.pick('news.biz_open', vars) returns {head, body} filled.

   Vars (all optional; HC.text.fill supplies a neutral default for any that are missing):
     everywhere        {city} {district} {street} {day} {paper} {tv}
     econ_* / rates_* / inflation_up / housing_report / market_open   {pct} {amount} {corp} {tk}
     biz_open / biz_close / restaurant_review / npc_business           {biz} {owner} {street} {district}
     product_drop      {brand} {product} {price} {biz} {count}
     festival / parade / charity_gala / art_show / auction             {event} {venue} {amount} {npc} {product}
     job_fair          {venue} {count} {corp}
     scandal           {corp} {tk} {npc} {amount} {pct}
     police_raid / crime_wave / heist / street_race / npc_arrest       {district} {street} {biz} {npc} {amount} {count}
     celebrity         {celeb} {biz} {venue} {movie} {band}
     sports_win/loss   {team} {rival} {score} {npc}
     construction_*    {property} {street} {corp} {amount}
     luxury_listing    {property} {price} {district}
     storm / heatwave / fog / snow / metro_delay / traffic_jam         {line} {street} {hours} {count}
     npc_wedding / npc_promotion                                       {npc} {npc2} {job} {workplace} {venue}
     player_*          {player} {amount} {biz} {property} {district}  */
(function () {
  'use strict';
  const HC = window.HC, N = HC.text.N, T = HC.data.newsText;

  T.econ_boom = N`
    Port Verity Economy Hits Its Stride | Hiring is up across every district and shop tills are ringing. Economists at First Verity call it 'the best quarter in years'; landlords call it an opportunity.
    'Help Wanted' Signs Outnumber Applicants | From Rustwater depots to Crown Exchange towers, employers say they cannot fill jobs fast enough. Wages are creeping up to match.
    Boom Times on the Bay | Consumer confidence is at a high, luxury sales on the Strand are up {pct}, and the Exchange closed at a record. Enjoy it while it lasts, analysts add helpfully.
    City Growth Beats Forecasts | Output grew {pct} this season. Restaurants are full, order books are fuller, and Pennywise reports its slowest month in memory.
    Champagne Problems: Too Much Demand | Retailers warn of empty shelves as shoppers spend freely. 'A nice problem,' said one Strand boutique owner, counting.
    Good Times Roll Into Old Saltgate | Even the corner shops report record weeks as paychecks swell. The tavern has added a second barman.`;
  T.econ_recession = N`
    It's Official: Port Verity Is in Recession | Output shrank for a second straight period. Layoffs are spreading from the Exchange outward, and 'For Lease' signs are multiplying on Saltgate.
    Layoffs Hit Crown Exchange | Three firms announced cuts this week. The Drip Theory queue was notably shorter this morning; the queue at the job centre was not.
    Shoppers Vanish as Wallets Snap Shut | Luxury sales are down {pct}. Pennywise Stores, by contrast, has opened its doors an hour early to cope with demand.
    Hard Season Ahead, Warns City Hall | With unemployment rising, the council urged landlords to 'show flexibility'. Landlords could not be reached for comment.
    Downturn Deepens | Property prices slipped {pct} and business closures doubled. Analysts note that those with cash will find bargains; those without will find Mondays difficult.
    Rustwater Feels the Chill | Ironworks Consolidated idled a line and Longhaul froze hiring. 'We have seen this before,' said one foreman. 'It ends. Eventually.'`;
  T.econ_recovery = N`
    Green Shoots on the Bay | After a hard stretch, hiring ticked up and shop takings rose {pct}. Economists are 'cautiously optimistic', which is as cheerful as they get.
    The Worst May Be Over | Closures have slowed and two shuttered Saltgate storefronts have new tenants. The mood on the Exchange has upgraded from grim to tense.
    Recovery Takes Hold | Unemployment fell for the first time in months. Bargain hunters who bought property in the slump are looking rather pleased with themselves.
    Port Verity Gets Back to Work | Employers are rehiring, starting in Rustwater. 'I got called back Monday,' said one line worker. 'I'd framed the layoff letter. Might keep it up.'
    Confidence Returns, Slowly | Shoppers are spending again, a little. Restaurants report full Fridays and thoughtful Tuesdays.`;
  T.inflation_up = N`
    Prices Jump {pct}; Wallets Don't | The cost of living rose again this season, led by food, fuel and rent. Your paycheck, the Ledger notes, did not get the memo.
    The Nine-Dollar Sandwich Arrives | FreshWay and Bun Baron both raised prices this week. A Bun Baron spokesman insisted the burger had not shrunk. The Ledger measured. It has.
    Rent, Fuel, Bread: Everything Is Up | Inflation hit {pct}. Savers are losing ground and borrowers are oddly cheerful.
    Sticker Shock at the Checkout | Shoppers in Tradewinds report the same basket costing a fifth more than last season. Stallholders blame suppliers; suppliers blame everyone.
    Cost of Living Climbs Again | Economists expect the central rate to rise in response. Anyone with a variable-rate loan may wish to sit down.`;
  T.rates_up = N`
    Interest Rates Rise | The base rate climbed to cool prices. Savers at Tidewater cheered quietly; anyone with a mortgage did not cheer at all.
    Borrowing Just Got Pricier | Banks lifted loan and card rates within hours of the decision. First Verity raised its savings rate too, by a fraction, eventually.
    Rate Hike Rattles the Exchange | Stocks slid at the open as traders digested costlier money. Property agents on the Strand were seen staring at the middle distance.
    Mortgage Holders Brace | With rates up, weekly repayments on variable loans will rise. 'Fix it or feel it,' advised one Crown Exchange broker.
    Savers Finally Get a Raise | Higher rates mean better returns on deposits. Check your bank's rate; they will not ring to tell you.`;
  T.rates_down = N`
    Rates Cut to Spur Spending | Cheaper borrowing is on the way. Car dealers and estate agents were reportedly seen hugging.
    Cheaper Loans Ahead | Banks trimmed mortgage and auto rates after the cut. Savers, as usual, take one for the team.
    Rate Cut Lifts the Exchange | Stocks rallied as money got cheaper. Property watchers expect buyers to return to the Strand within weeks.
    A Good Week to Borrow | With rates lower, loan offers have improved across all four banks. Your credit score still has the final word.
    Central Rate Falls | The move aims to revive a sluggish economy. Aurum Private Bank called it 'prudent'; Tidewater called it 'about time'.`;
  T.biz_open = N`
    {biz} Opens on {street} | {owner} cut the ribbon this morning on {district}'s newest business. 'I put everything into this place,' {owner} said. 'Please come in. Please.'
    New on the Block: {biz} | The shutters are up at {biz} on {street}. Early visitors report good prices and an owner who remembers your name.
    {owner} Bets on {district} | The long-empty unit on {street} is now {biz}. Neighbours brought flowers; the landlord brought the lease.
    Doors Open at {biz} | A queue formed before nine for the opening of {biz}. Whether it lasts depends, as ever, on the second month.
    {district} Welcomes {biz} | 'The street needed this,' said one resident outside {biz}. Opening-week discounts run until Sunday.
    Fresh Paint, Fresh Hope on {street} | {biz} opened its doors today. {owner} is hiring, the sign in the window adds.`;
  T.biz_close = N`
    {biz} Closes Its Doors | After a difficult stretch, {owner} has shut {biz} on {street}. A handwritten note in the window thanks customers 'for all of it'.
    Lights Out at {biz} | Another {district} fixture is gone. The unit on {street} is listed for lease; the neighbours are listed as heartbroken.
    End of the Road for {biz} | Rising rent and falling takings finished {biz}, {owner} told the Ledger. Stock is being cleared at half price until Friday.
    'For Lease' Sign Goes Up at {biz} | {owner} locked up for the last time yesterday. Somebody with capital and nerve could have the premises cheaply.
    {street} Loses {biz} | Regulars gathered outside as the shutters came down. 'Where am I supposed to go now?' asked one. Nobody had an answer.`;
  T.product_drop = N`
    {brand} Drops {product}; Queue Forms Overnight | Only {count} units of the {product} will be sold at {biz}, priced at {price}. Resellers are already circling.
    Limited Release: {product} | {brand} confirmed a strictly limited run available at {biz}. When they are gone, they are on the secondhand market at triple.
    Campers Outside {biz} for {brand} Launch | Folding chairs appeared on the pavement last night ahead of the {product} release. Retail is {price}; patience is extra.
    {product} Sells Out in Minutes | {brand}'s latest vanished from {biz} before lunch. Those who got one are advised to keep the box.
    Hype Builds for {brand}'s {product} | Doors open at {biz} with {count} units on the shelf. The Ledger's advice: go early or go without.
    Collectors Eye {brand} Release | The {product} arrives at {biz} this week at {price}. Analysts of such things expect resale values to climb.`;
  T.festival = N`
    {event} Takes Over {district} | Stalls, music and far too much fried food fill {street} today. Organisers expect thousands; the metro expects delays.
    It's {event} Weekend | {district} is strung with lights for {event}. Vendors report a roaring trade and at least one lost child reunited with at least one sticky parent.
    Crowds Pack {street} for {event} | Street food, live bands and a man on stilts whom nobody booked. The festival runs until late.
    {event} Returns | The annual {district} celebration is back, bigger and louder. Local shops stay open late and most are discounting.
    Thousands Turn Out for {event} | Police closed {street} to traffic as crowds swelled. 'Best one yet,' said a stallholder who has said so every year.`;
  T.parade = N`
    Parade Shuts {street} | Floats, brass bands and the mayor in an open-top Aldermoor roll through {district} today. Drivers should avoid the area or join in.
    {city} Marches for {event} | The parade steps off at noon from {street}. Bring a flag, a jacket and somewhere to stand.
    Confetti Forecast: Heavy | {district} hosts the {event} parade this afternoon. Street sweepers have been offered overtime.
    {event} Parade Draws Record Crowd | Spectators lined {street} six deep. The Herons mascot fell off a float and waved throughout.
    Road Closures for {event} | Traffic through {district} is diverted until evening. Verity Metro is running extra trains and normal delays.`;
  T.job_fair = N`
    Job Fair at {venue}: {count} Positions Open | Employers from every district are hiring on the spot today. Bring a clean shirt and, if you have one, a certificate.
    Hiring Day in {city} | {corp} leads a list of firms recruiting at {venue}. Organisers say walk-ins are welcome and interviews are immediate.
    Need Work? {venue}, Today | More than {count} roles are on offer, from warehouse shifts to trainee analysts. Doors open at nine.
    Employers Court Workers at {venue} | With firms short of staff, the fair promises signing bonuses for some skilled roles. Electricians were seen being followed.
    Job Seekers Queue at {venue} | The line stretched round the block before opening. 'I've got my good shoes on,' said one hopeful. 'It's now or Monday.'`;
  T.scandal = N`
    {corp} Rocked by Accounts Scandal | Shares in {corp} ({tk}) fell {pct} after auditors questioned {amount} in 'creative' bookkeeping. The chief executive is 'spending time with lawyers'.
    Executive Out at {corp} | {npc} resigned this morning amid questions over expenses that included a boat. {tk} opened sharply lower.
    {corp} Under Investigation | Regulators raided the firm's Crown Exchange offices at dawn. Staff were seen carrying boxes; nobody was seen carrying confidence.
    Leaked Memo Embarrasses {corp} | Internal emails published by the Ledger show bosses knew of the problem for months. Shares in {tk} are down {pct}.
    'Mistakes Were Made,' Says {corp} | The company admitted to misstating results by {amount}. Investors made their feelings known at the open.
    Whistleblower Sinks {corp} Stock | A former employee's testimony wiped {pct} off {tk}. The company denies everything, in a statement written very carefully.`;
  T.police_raid = N`
    Dawn Raid in {district} | Verity PD stormed a property on {street} this morning, seizing contraband worth an estimated {amount}. {count} people are in custody.
    Police Swoop on {street} | Officers recovered stolen goods and unregistered firearms in a raid on a {district} address. Neighbours say they 'always wondered about the vans'.
    Back-Room Operation Busted | A raid behind a {district} shopfront uncovered an illegal gambling den. Players left through a window; the cash did not.
    Verity PD Hits Smuggling Ring | A dockside warehouse yielded crates of untaxed goods. Police say the investigation is 'ongoing', which means nobody talked.
    {count} Arrested in {district} Sweep | Extra patrols remain on {street} following the operation. Residents are advised that now is a poor time for mischief.`;
  T.crime_wave = N`
    Break-Ins Surge in {district} | Police logged {count} burglaries this week. Residents are urged to lock windows and to stop hiding keys under the mat everyone checks.
    Car Thefts Spike | Vehicles are vanishing from {district} streets at twice the usual rate. Insurers have noticed; premiums will too.
    Pickpockets Work the Crowds on {street} | Verity PD warns of thieves operating around closing time. Keep wallets in front pockets and wits about you.
    Shoplifting Hits Record | Retailers in {district} report losses of {amount} this season. Several have hired guards; one has hired a very large dog.
    'It's Getting Worse,' Say {district} Residents | A run of muggings has neighbours walking in pairs. Police promise more patrols after dark.
    Crime Up {pct} in {district} | The Ledger's analysis of police figures shows theft leading the rise. Rents in the area have, for once, stopped climbing.`;
  T.heist = N`
    Daring Heist at {biz} | Thieves escaped with an estimated {amount} last night. Police describe the job as 'professional'; the owner describes it less politely.
    Vault Hit in {district} | A crew bypassed alarms at {biz} and vanished before patrols arrived. Detectives are reviewing camera footage, which shows mostly hats.
    {amount} Gone in Minutes | The robbery at {biz} took less time than a coffee order. Verity PD has appealed for witnesses and received mainly theories.
    Police Hunt Heist Crew | Roadblocks went up across {district} after a raid on {biz}. A getaway car was found abandoned near the docks, still warm.
    Inside Job? Questions After {biz} Raid | Investigators believe the thieves knew the building. Staff are being interviewed; one has taken sudden leave.`;
  T.celebrity = N`
    {celeb} Spotted at {biz} | The star caused a small stampede in the afternoon rush. Witnesses confirm {celeb} tips well and is shorter than expected.
    Star Power at {venue} | {celeb} arrived for the premiere of {movie} to a wall of phones. Lumen Street was closed for an hour and nobody minded.
    {celeb} in Town | The entertainer is in {city} this week. Sightings so far: the Strand, a Tradewinds noodle counter and the wrong metro platform.
    Crowds Mob {celeb} Signing | Fans queued from dawn outside {biz}. Security was tight; the smile was professional.
    {celeb} Joins {band} on Stage | A surprise appearance at {venue} sent the crowd wild. Tickets for tomorrow have tripled on the secondhand market.
    Is {celeb} House-Hunting in the Heights? | An estate agent's car was seen at three Aurelia Heights gates with a famous passenger. The agent says nothing, glowingly.`;
  T.sports_win = N`
    {team} Win {score} | {team} beat {rival} last night in front of a roaring home crowd. Bars across The Glow report a very good evening.
    Victory! {team} Down {rival} | A late score sealed it, {score}. {npc} was named player of the match and will not be buying drinks for a month.
    {team} Roll On | That's another win, {score} over {rival}. The city is starting to believe, which historically is when things go wrong.
    Last-Gasp Winner Sinks {rival} | {team} left it late but took it {score}. Car horns were heard on Lumen until two.
    {city} Celebrates as {team} Triumph | The {score} result over {rival} sends {team} up the table. Merchandise is selling out in every district.`;
  T.sports_loss = N`
    {team} Fall {score} to {rival} | A flat performance sent fans home early. The post-match phone-in ran an hour over.
    Heartbreak: {rival} Edge {team} | It finished {score}. The coach blamed the referee; the fans blamed the coach.
    {team} Stumble Again | The {score} defeat by {rival} leaves the season in the balance. The tavern on Saltgate observed a minute's silence, then several loud ones.
    Rivals Run Riot | {rival} won {score} and enjoyed it. {team} train again Monday, weather and morale permitting.
    Long Walk Home for {team} Fans | Another loss, {score}. 'I've supported them forty years,' said one. 'I'm used to it. I'm not, though.'`;
  T.construction_start = N`
    Ground Broken on {property} | {corp} began work on {street} today. The project, costing {amount}, will take several months and all of the neighbours' patience.
    Cranes Rise Over {street} | Construction of {property} is under way. Expect lane closures, dust and a great many men pointing.
    {corp} Starts Work on {property} | Hoardings went up overnight on {street}. Rustwater's building trades report full order books.
    New Development for {district} | {property} will replace the vacant lot on {street}. Residents are divided between 'progress' and 'my view'.
    Hard Hats on {street} | Work has begun on {property}. Construction firms are hiring labourers; no experience needed, strong back preferred.`;
  T.construction_done = N`
    {property} Opens on {street} | After months of scaffolding, the hoardings are down. First tenants move in this week; first complaints are expected shortly after.
    Ribbon Cut at {property} | {corp} unveiled the finished development today. Units are on the market now, priced with confidence.
    Scaffolding Comes Down at Last | {property} is complete. Neighbours on {street} report an unfamiliar sensation: quiet.
    {district}'s Skyline Gets a New Addition | {property} was declared finished this morning. Property values nearby have already twitched upward.
    Finished: {property} | The {amount} project on {street} is open. The Ledger's architecture critic calls it 'tall'.`;
  T.auction = N`
    Rare Lots Go Under the Hammer at {venue} | Tonight's auction includes {product}, expected to fetch upward of {amount}. Bidding paddles at the door.
    Auction Fever at {venue} | Collectors are gathering for a sale headlined by {product}. Bring nerve and a healthy balance.
    {product} Sells for {amount} | Gasps filled {venue} as the hammer fell. The buyer, bidding by phone, was identified only as 'local'.
    Estate Sale Draws Collectors | The contents of an Aurelia Heights mansion go on the block at {venue}: watches, art and a car nobody has driven in decades.
    Going, Going: {venue} Hosts Season Sale | Rare cards, coins and timepieces feature in tonight's catalogue. Past sales suggest the bargains go early.
    Bidding War Expected for {product} | Two private collectors are said to be circling the star lot at {venue}. The auctioneer is practising looking calm.`;
  T.luxury_listing = N`
    Heights Estate Lists for {price} | {property} has come to market for the first time in decades. It has a pool, a gatehouse and a view of everyone else.
    For Sale: {property} | The {district} landmark is listed at {price}. Viewings by appointment and proof of funds.
    Dream Home Hits the Market | {property} can be yours for {price}. The agent describes it as 'a statement'. The statement is 'I have {price}'.
    Rare Opening in {district} | {property} is available at {price}. Properties like it change hands once a generation, or after a scandal.
    {property} Seeks New Owner | The asking price is {price}. The Ledger toured it and got lost twice.
    Penthouse With a View of Everything | {property} is on the market at {price}. Private lift, wraparound terrace, neighbours you will never meet.`;
  T.storm = N`
    Storm Lashes the Bay | High winds and heavy rain are battering {city}. Ferries are cancelled and Brightgrid reports outages in Rustwater.
    Thunderstorm Warning | Forecasters expect lightning over the harbour through the night. Stay off the piers and away from metaphors.
    Streets Flood on {street} | Drains gave up within the hour. Shopkeepers are sandbagging; children are delighted.
    Storm Knocks Out Power | {count} homes lost electricity as lines came down. Brightgrid says crews are 'working around the clock', loosely defined.
    Batten Down: Big One Coming In | The harbour master has closed the port. Umbrellas are not recommended; indoors is.`;
  T.heatwave = N`
    Heatwave Bakes {city} | Temperatures are the highest in years. Brightgrid has asked residents to go easy on the air conditioning. Residents have declined.
    Hottest Day of the Year | The Strand is packed, the fountains are full of feet and ice cream vendors are making their year.
    City Sizzles | Tarmac softened on {street} this afternoon. Verity General advises water, shade and not arguing.
    Heat Emergency Declared | Cooling centres have opened in every district. Check on elderly neighbours and anyone who lives above a bakery.
    No Relief Until the Weekend | The heat holds for several more days. Fan sales have tripled; tempers have doubled.`;
  T.fog = N`
    Fog Swallows the Bay | Visibility is down to a few metres. Ferries are suspended and the foghorn has been busy since four.
    Thick Fog Slows the City | Drivers are urged to use headlights and patience. The Crown Exchange towers have, for the moment, disappeared.
    Harbour Closed by Fog | No ships are moving. Longhaul warns of delivery delays across {city}.
    Pea-Souper Blankets {district} | Police report a rise in minor collisions and a suspicious lull in everything else.
    Fog Advisory Through Morning | The bank rolled in off the bay overnight. It should lift by noon, forecasters say, without conviction.`;
  T.snow = N`
    Snow Blankets Port Verity | The city woke to white rooftops and a silent harbour. Schools are closed; hills are open.
    First Snow of the Season | Flurries began before dawn. Verity Metro is running a 'winter timetable', meaning good luck.
    Snow Snarls the Commute | Buses are crawling and the Heights roads are closed to anything without chains or a butler.
    City Grinds to a Slippery Halt | Gritters are out across {district}. Verity General reports a brisk trade in wrists.
    Winter Arrives | Several centimetres fell overnight. Boot sales are up, heating bills will follow.`;
  T.metro_delay = N`
    Delays on {line} | A signal fault has trains running {hours} behind. Verity Metro apologises 'for any inconvenience', a phrase it keeps on a rubber stamp.
    Metro Meltdown | {line} is suspended between two stations. Replacement buses are promised; walking is quicker.
    Commuters Stranded on {line} | A stalled train blocked the tunnel during the morning rush. Passengers were freed after {hours} and a singalong.
    {line} Running Late Again | Verity Metro blames 'operational issues'. Riders blame Verity Metro.
    Signal Failure Hits {line} | Expect long waits all day. Cabs have noticed and adjusted their sense of humour.`;
  T.traffic_jam = N`
    Gridlock on {street} | A broken-down truck has traffic backed up through {district}. Avoid the area or bring a book.
    Crash Snarls {district} | Two vehicles collided on {street}. Nobody was badly hurt; several were badly late.
    Rush Hour From Hell | Roadworks and a stalled bus combined to freeze {street} for {hours}. Horns were used. They did not help.
    Tailbacks Across {district} | Drivers are advised to use alternative routes, of which there are none.
    {street} at a Standstill | A water main burst under the junction this morning. Engineers are on site; kayakers have been warned off.`;
  T.npc_wedding = N`
    Wedding Bells: {npc} and {npc2} | The couple married at {venue} on {day}. Friends say it was 'about time'; the bar tab says it was a success.
    {npc} Weds {npc2} | A small ceremony in {district} was followed by a large party. The Ledger wishes them joy and a reasonable landlord.
    Just Married | {npc} and {npc2} tied the knot this week. Guests threw rice; pigeons called it the event of the season.
    Congratulations to {npc} and {npc2} | The pair, who met at {workplace}, were married on {day}. They honeymoon on the Strand, budget permitting.
    Local Couple Says 'I Do' | {npc} married {npc2} at {venue}. The first dance was brave.`;
  T.npc_promotion = N`
    {npc} Named {job} at {workplace} | Colleagues describe the promotion as overdue. {npc} describes the pay rise as 'a start'.
    On the Up: {npc} | {workplace} has promoted {npc} to {job}. Drinks were had.
    {workplace} Promotes From Within | {npc} steps up to {job} this week after years on the floor. 'I know where everything is,' {npc} said. 'That's most of it.'
    New {job} at {workplace} | {npc} takes over the role from Monday. The first meeting is already scheduled, the first regret pending.
    Hard Work Pays for {npc} | The {district} local has been made {job} at {workplace}.`;
  T.npc_arrest = N`
    {npc} Arrested in {district} | Police detained the {district} resident on {street} last night. Charges are expected; neighbours are not surprised.
    Local Charged After {street} Incident | {npc} appeared before a magistrate this morning and was fined {amount}.
    {npc} in Custody | Verity PD confirmed the arrest following a tip-off. A lawyer for {npc} called it 'a misunderstanding with handcuffs'.
    Arrest Made in {district} Thefts | {npc} was picked up near {biz}. Stolen goods were recovered from a nearby flat.
    Familiar Face in the Dock | {npc}, known around {district}, faces charges after an altercation on {street}.`;
  T.npc_business = N`
    {owner} Expands {biz} | The {district} business is taking on staff and a second unit. 'People kept coming,' {owner} said. 'So.'
    {biz} Marks an Anniversary | {owner} has kept the doors open on {street} through good years and bad. Regulars get a discount today.
    Local Favourite {biz} Gets a Refit | {owner} closed for two days and reopened with new shelving and the same jokes.
    {owner} Wins Small Business Award | {biz} was named {district}'s best. The trophy is in the window, slightly crooked.
    Trouble at {biz}? | Suppliers say {owner} is behind on payments. {owner} says business is 'fine, thank you for asking'.
    {biz} Hiring Again | {owner} put a sign in the window this morning. Experience helps; turning up helps more.`;
  T.player_arrest = N`
    {player} Arrested in {district} | Police detained {player} after an incident on {street}. Fines totalling {amount} were issued.
    Verity PD Books {player} | The arrest follows what officers called 'a short and pointless chase'. {player} was released after paying {amount}.
    {player} Back in Court | A familiar name on the docket this week. The magistrate was heard to sigh.
    {district} Suspect Named as {player} | Witnesses identified {player} at the scene. A criminal record, employers note, is a long shadow.
    Caught: {player} | Officers recovered stolen property during the arrest. {player} had no comment, on advice.`;
  T.player_rich = N`
    Who Is {player}? | A newcomer to the city's wealthy list is turning heads. Net worth, by the Ledger's estimate: {amount}.
    From Motel to Money: The Rise of {player} | Not long ago {player} arrived with a single bag. Today the bankers at Aurum return the calls.
    New Money: {player} Joins the City's Rich | With assets of {amount}, {player} is the name being whispered at the country club.
    {player} Worth {amount}, Sources Say | Shares, property and nerve built the fortune. Old money in the Heights is said to be 'curious'.
    The Ledger Rich List Adds {player} | A new entry this season at {amount}. The secret, {player} says, is 'paying rent on time, then never again'.`;
  T.player_business = N`
    {player} Opens {biz} | The entrepreneur's latest venture is trading on {street} from today. Staff have been hired locally.
    {biz} Changes Hands | {player} has taken over the {district} business. Regulars are watching the prices closely.
    {player} Adds {biz} to Growing Portfolio | It is the investor's latest acquisition in {district}. Competitors on {street} have noticed.
    New Owner at {biz} | {player} promises 'better stock and fair wages'. The Ledger will check back.
    {biz}, Under {player}, Posts Strong Week | Takings were up, staff say. The owner was seen in the shop, actually working.`;
  T.player_mansion = N`
    {player} Buys {property} | The {district} estate sold this week for a reported {amount}. Moving vans were seen; so were the neighbours, peering.
    Sold: {property}, to {player} | One of the city's great houses has a new owner. The gates closed behind a very nice car.
    {player} Moves to the Heights | The purchase of {property} for {amount} completes a remarkable climb. The housewarming list is the talk of the club.
    New Master at {property} | {player} took the keys on {day}. Staff describe the new owner as 'still learning where the rooms are'.
    The House That {player} Bought | {property} went for {amount}. The seller is said to have wept, possibly from joy.`;
  T.street_race = N`
    Illegal Racers Tear Through {district} | Residents were woken by engines on {street} after midnight. Police arrived in time to admire the tyre marks.
    Night Herons Blamed for {street} Race | The street-racing crew is suspected after cars were clocked at twice the limit. No arrests were made; they were too quick.
    Street Race Ends in Crash | One vehicle hit a lamp post on {street}. The driver fled on foot; the car is now evidence and scrap.
    Police Vow Crackdown on Racing | After another night of noise near the depot, Verity PD promises patrols. Racers promise nothing.
    Fog, Engines and {amount} on the Line | Sources say the purse for last night's race out of Rustwater was the biggest yet.`;
  T.charity_gala = N`
    Gala Raises {amount} | The city's wealthiest gathered at {venue} for {event}. The auction of a Vantier watch alone fetched a fortune.
    Black Tie at {venue} | {event} drew bankers, developers and at least one person nobody could place. Donations hit {amount}.
    Heights Society Turns Out for {event} | Tickets cost more than a month's rent in Saltgate. The cause, organisers stress, is a good one.
    {npc} Hosts {event} | The evening at {venue} raised {amount} for Verity General's children's ward. Speeches were short; the bar was not.
    Champagne and Cheque Books | {event} filled {venue} last night. The dress code was strict, the generosity conspicuous.`;
  T.art_show = N`
    New Show Opens at {venue} | The exhibition features work by {npc}, whose paintings of Rustwater at dusk sold out on opening night.
    {npc}'s Work Stuns at {venue} | Critics are calling it the show of the season. Prices start at {amount} and climb with the wine.
    Gallery Night on the Strand | {venue} unveiled {event} to a packed room. Half came for the art, half for the canapes, all stayed.
    Local Artist Makes Good | {npc} from {district} has a first solo show at {venue}. One piece is already rumoured sold to a Heights collector.
    {event} at {venue} | The new exhibition runs all month. The Ledger's critic was 'moved, then confused, then moved again'.`;
  T.restaurant_review = N`
    Review: {biz} Is Worth the Queue | {owner}'s kitchen on {street} is turning out the best plates in {district}. Order the special. Order two.
    Review: {biz} Disappoints | Slow service, lukewarm soup, a bill with ambitions. The Ledger's critic left hungry and poorer.
    Table for One: {biz} | Honest food at honest prices on {street}. No tablecloths, no nonsense, no leftovers.
    Is {biz} the City's Best Kept Secret? | Not anymore, sorry. {owner} has been quietly excellent for years.
    Review: {biz} | Three stars. The room is loud, the portions heroic, the dessert a mistake you should make.
    Critic's Pick: {biz} | The Ledger returns for a third visit in a month, which is the review.`;
  T.market_open = N`
    Exchange Opens Higher | Stocks rose at the bell, led by {corp}. Traders cite 'optimism', the cheapest commodity on the floor.
    Rough Open on the VSE | The market fell {pct} in the first hour. {corp} led the decliners.
    Markets Flat as Traders Wait | The Exchange opened without conviction ahead of earnings from {corp} ({tk}).
    Bell Rings on a Jittery Exchange | Volume is heavy and tempers short. Watch {tk} today, brokers say.
    {corp} in Focus at the Open | Shares in {tk} moved {pct} in early trade. The rest of the board followed at a polite distance.
    VSE Opens Mixed | Banks up, retail down, luxury doing whatever it likes.`;
  T.housing_report = N`
    Rents Rise {pct} Across the City | The Ledger's weekly survey shows {district} leading the climb. Tenants are advised to breathe slowly.
    Property Prices Slip | Values fell {pct} this season, with {district} hit hardest. Buyers with deposits are suddenly popular.
    {district} Is the City's Hottest Postcode | Prices there are up {pct}. Agents describe every flat as 'rarely available'.
    Housing Report: A Tale of Two Cities | The Heights rose {pct}; Rustwater barely moved. The gap, like the hedges, keeps growing.
    Havenrow Raises Rents | The city's largest landlord is lifting weekly rents by {pct}. Havenrow calls it 'alignment with the market'.
    First-Time Buyers Return | Lower prices and friendlier lenders drew buyers back. Tidewater reports a rush of mortgage applications.`;
})();
