/* HYPERCITY — writing, part 2b: reactions, questions, relationships, barks, overheard street lines.
   Same vars as text_dialogue.js. Extra: {biz} {place} {street} {gift} {price} {item}. */
(function () {
  'use strict';
  const HC = window.HC, L = HC.text.L, P = HC.data.dialogue;

  /* ================= reactions ================= */
  P['react.compliment.good'] = L`
    Oh. Well. That's the nicest thing anyone's said to me since Tuesday.
    Stop it. No, keep going.
    You're alright, {player}. Don't tell anyone I said so.
    Ha! I needed that today, actually.
    I'm writing that down. Framing it, maybe.
    Flattery works on me. Consider it noted.
    You've got a good eye. And manners. Rare combination.
    That's kind. Genuinely. Thanks.
    Careful, I'll start expecting it.
    See, this is why I like running into you.`;
  P['react.compliment.bad'] = L`
    Uh huh. What do you want?
    Was that a compliment or a sales pitch?
    You practised that in a mirror, didn't you.
    Okay. Thanks, I guess. Weird.
    I've heard smoother from the metro announcements.
    Save it for someone who's buying.
    That's a strange thing to say to a person.
    Right. I'm going to stand slightly further away now.
    Nice try.
    I don't know you well enough for that.`;
  P['react.joke.good'] = L`
    Ha! Okay, that's good. That's actually good.
    Stop, I've got a cracked rib from the metro.
    I'm stealing that. It's mine now.
    Oh no. That's terrible. Tell it again.
    You should be on at the Foghorn Room. Tuesdays. Open mic.
    I snorted. In public. I hope you're happy.
    Okay, you got me. One point to you.
    That's the first time I've laughed since my rent went up.
    You're funnier than you look. That's a compliment.
    Ha. My dad would've loved that one.`;
  P['react.joke.bad'] = L`
    ...Was that it?
    I've heard better from a parking meter.
    Give me a second. No. Still nothing.
    You should apologise to that joke.
    Hm. Was the funny part coming, or?
    My landlord's funnier and he's trying to evict me.
    I'm laughing on the inside. Deep, deep inside.
    Right. Anyway.
    Did you make that up yourself? I can tell.
    Don't quit the day job. If you have one.`;
  P['react.flirt.good'] = L`
    Oh, you're trouble. I like trouble.
    Is that a line? It's working, but is it a line?
    Careful. I might take you seriously.
    You're making it very hard to be aloof.
    Well, now I'm blushing in {district}. Thanks for that.
    Keep talking like that and I'll let you buy me a drink.
    Smooth. Dangerously smooth.
    I was having a boring day until about ten seconds ago.
    Say that again, slower.
    You've got my attention, {player}. Don't waste it.`;
  P['react.flirt.bad'] = L`
    Oof. No. But points for nerve.
    I'm going to pretend that didn't happen. For both of us.
    Does that usually work?
    Ha. No.
    We're not there. We may never be there.
    I'm flattered. That's all I am.
    Try that on someone who doesn't know you.
    You're sweet. Wrong, but sweet.
    Let's rewind to when you were just saying hello.
    I've got a bus to catch. Any bus.`;
  P['react.flirt.taken'] = L`
    I'm spoken for. Nice effort, though.
    My partner's bigger than you and less patient than me.
    Flattered, but there's someone waiting at home.
    Ah. No. Happily taken. Annoyingly happily.
    You're a few years late with that one.
    I'm with someone. Tell me that line, though, I'll use it on them.
    Wrong tree, friend. Lovely barking.
    Ring's at the jeweller's, but it exists.
    I'm married. Happily, most Tuesdays.
    Save it for someone single. They exist, I'm told.`;
  P['react.gift.love'] = L`
    {gift}? For me? How did you know?
    Oh, this is perfect. This is actually perfect.
    Stop. You remembered. Nobody remembers.
    I'm not crying. It's the wind off the bay.
    This is the best thing anyone's given me all year.
    {player}, you didn't have to. I'm so glad you did.
    I've wanted one of these for ages!
    You have ruined all future gifts from everyone else.
    I love it. I'm going to be unbearable about it.
    Come here. This deserves a hug.`;
  P['react.gift.like'] = L`
    Oh, nice. Thank you, that's thoughtful.
    {gift}! That'll come in handy.
    Hey, I like this. Good pick.
    For me? Thanks, {player}.
    You're alright, you know that?
    That's sweet of you. Really.
    Not bad at all. You've got taste.
    I'll put it somewhere I can see it.
    Aw. Okay. You get one free favour.
    Thanks. I wasn't expecting anything.`;
  P['react.gift.meh'] = L`
    Oh. {gift}. Thanks.
    Huh. Okay. It's the thought, right?
    I'm sure I'll find a use for it.
    That's... a thing. Thank you for the thing.
    You kept the receipt? No reason.
    Sure. Thanks. Yeah.
    I'll add it to the pile.
    Interesting choice.
    Oh, you shouldn't have. Really.`;
  P['react.gift.hate'] = L`
    Is this a joke? Am I the joke?
    {gift}. Wow. You really don't know me.
    Why would you give a person this?
    I'm going to hand this back and we'll say nothing.
    Do I look like someone who wants {gift}?
    No. No, thank you. No.
    That's almost insulting. Scratch 'almost'.
    Did you find this, or pay for it? Either answer's bad.
    I'd rather have had nothing. Nothing's tidy.`;
  P['react.insult'] = L`
    Excuse me?
    Say that again. Slowly. So I can remember it.
    Wow. Okay. Big talk for {district}.
    You kiss your landlord with that mouth?
    I've been insulted by better people in worse weather.
    Rude. I'll remember that, {player}.
    And here I thought we were having a nice {time}.
    Walk away while it's still just words.
    I don't know what your problem is, but I bet it's hard to pronounce.
    That's one for the list. I keep a list.
    Lovely. Tell your friends. If any.`;
  P['react.threat.scared'] = L`
    Okay, okay! Easy. I don't want trouble.
    Please. I've got kids. Well, a cat. Please.
    Take it easy. Whatever it is, we can sort it out.
    I didn't see anything. I don't see things. I'm known for it.
    Don't hurt me. I'm not worth the paperwork.
    Alright! Alright. You win. What do you want?
    I'm going. See? This is me going.
    Somebody help!
    Just... keep your hands down. Please.
    I've got forty dollars and a metro card. That's the whole kingdom.`;
  P['react.threat.defiant'] = L`
    Or what? Go on. I'm curious.
    I grew up in Rustwater. You're not even the scariest thing today.
    Try it. Half this street knows my name.
    You don't frighten me. My landlord frightens me.
    Big words. Let's see the rest.
    I've got one phone call and it's faster than you.
    Kid, I've been threatened by professionals.
    You picked the wrong person on the wrong {time}.
    Touch me and you'll be explaining it to people with clipboards.
    That's it? That's the threat?`;
  P['react.robbed'] = L`
    Take it! Just take it and go!
    That's my rent! That's my whole rent!
    You'll get yours. This city's small.
    Help! I've been robbed! Somebody!
    I know your face now. Remember that.
    Fine. Here. I hope it chokes you.
    My wallet, my phone... leave me the photos, at least.
    Police! POLICE!
    You people make me sick.
    I worked a double for that money.`;
  P['react.pickpocket.caught'] = L`
    Hey! That's my pocket!
    Hands off! I felt that!
    Thief! This one's a thief!
    You think I was born yesterday? Get off!
    Try that again and you'll lose the hand.
    Oh, you've picked the wrong coat, pal.
    I'm calling the cops. Don't you move.
    Unbelievable. In broad {time}!
    Get your fingers out of my jacket!
    Everybody look at this one. Remember the face.`;
  P['react.crime.witness'] = L`
    Did you see that? Did everyone see that?
    I'm calling it in. Right now.
    Oh no. No, no. Not on my street.
    Somebody get the police!
    I saw the whole thing. I wish I hadn't.
    That's it, I'm moving to the Strand.
    Hey! HEY! You can't just do that!
    Don't look at me. I'm not here. I was never here.
    Every week it's something in {district}.
    I got a good look at them, officer. Well. A look.`;
  P['react.gun.drawn'] = L`
    Gun! They've got a gun!
    Everybody down!
    Whoa, whoa, whoa. Put that away!
    Run! Go, go, go!
    Oh my god. Oh my god.
    Don't shoot! I'm nobody!
    Get inside! Lock the door!
    Someone call the police, now!
    I'm not dying on {district} pavement. Move!
    Is that real? I'm not staying to find out.`;
  P['react.bump'] = L`
    Oi! Watch it.
    Pavement's wide enough for two, you know.
    Excuse you.
    Hey, easy!
    Walk much?
    That was my coffee arm.
    Sorry. No, wait, that was you.
    Do you mind?
    Eyes up, friend.
    Careful! These shoes are nearly paid off.
    In a hurry, are we?`;
  P['react.car.near_miss'] = L`
    Are you blind?! It's a crossing!
    Watch the road, you maniac!
    Who gave you a licence?!
    I've got your plate! I've got it!
    Slow down! This isn't the docks!
    You nearly killed me!
    Hey! People walk here!
    Unbelievable. Did you see that?
    Learn to drive!
    My heart. Oh, my heart.
    Go on, hit me. I could use the settlement.`;
  P['react.player.famous'] = L`
    Wait. You're {player}. THE {player}.
    I read about you in the Ledger. You're shorter in person.
    Can I get a photo? My sister won't believe it.
    You own half of {district} now, don't you?
    Big fan. Of the money, mainly. But also you.
    Is it true about the mansion? Don't answer. It's true.
    People talk about you down at the tavern. Mostly envy.
    I knew you'd make it. I said so. Ask anyone.
    Mr. Big Shot, walking around like a regular person.
    If you're ever hiring. I'm just saying.`;
  P['react.player.wanted'] = L`
    That's the one off the news. Don't make eye contact.
    I don't want any trouble. Police are looking for you, you know.
    You've got some nerve walking about in the open.
    I saw your face on VNN. Not a flattering photo.
    Keep moving. I never saw you.
    There's a patrol two blocks over. Just telling you. Or warning them.
    Stay away from me. I mean it.
    You're that {player}. Oh no.
    I'm not a snitch, but I'm not a saint. Go.
    If you're running, run somewhere else.`;

  /* ================= asking things ================= */
  P['ask.job'] = L`
    I heard {biz} is short-handed. Go in and ask for the manager.
    {biz} had a sign in the window this morning. Might still be there.
    Try {biz}. They burn through staff like napkins.
    My cousin just quit {biz}. Their loss is your opening.
    If you can stand on your feet for eight hours, {biz} will have you.
    {biz} is always hiring. Make of that what you will.
    Check the Jobs app, but honestly? Walk into {biz} and smile.
    The depot in Rustwater takes anyone with a pulse and boots.
    Downtown firms want paper. Certificates. The college on the hill sells them.
    Clean record? Then try the security desk jobs. They check.
    {biz} pays weekly and on time. Ask anyone who's worked there.
    Word is {biz} lost two people on Friday. Timing's everything.`;
  P['ask.rumor'] = L`
    They say the back room at Kessler's Pawn opens for the right knock.
    The salvage yard after midnight isn't doing salvage, if you follow me.
    There's a card game under the Gilded Heron. The lift goes one floor lower than the buttons.
    Down the docks, a container with a green door. Nobody loads it. People go in, though.
    The Night Herons race out past the depot when the fog's in. You'll hear them first.
    Somebody's buying up buildings on Saltgate through three different companies.
    The Velvet Room isn't a room. It's a group of people who like other people's money.
    Dockside Local 0 isn't a union. It's got dues, though.
    A banker on the Exchange lost a fortune last week and still bought a boat.
    That 'antique' dealer in Tradewinds can get anything. Anything.
    The country club's got a second members' list. You don't apply for it.
    A guy at the tavern fences watches. Don't ask which guy. He'll ask you.
    They found a safe in the old cannery wall. Empty. Allegedly.
    Half the parking fines in Crown Exchange vanish if you know a clerk.
    Kestrel's about to recall something. My neighbour works the line.
    The motel manager rents a room by the hour to people who don't sleep.
    There's a mansion in the Heights nobody's lived in for years. Lights still come on.
    Helixr's burning cash so fast the janitors are updating their CVs.
    The pawn shop pays more for jewellery on Mondays. Weekend regrets.
    A Valenti went missing from the dealership lot. They didn't report it. Think about that.
    The arcade's back office has a better-stocked shelf than the gun shop.
    Somebody's been cracking cars along the Strand. Always the same make.
    Maison Aurelle's doing a secret drop. Twelve coats. Invite only.
    The night manager at the Halcyon will sell you a key card for the right guest.
    A cop on the Lumen beat takes his coffee free and his envelopes fat.
    There's a tunnel from the old cannery to the water. Kids swear on it.
    The bouncer at the big club lets anyone in who's wearing a real Vantier.
    Brightgrid's cutting corners on the Rustwater substation. Lights flicker for a reason.
    That new restaurant on the Strand? Nobody eats there and it's always 'fully booked'.
    The auction house is getting a Duquesne Marauder. One owner. Dead owner.
    They're going to knock the depot down for flats. The drivers don't know yet.
    Someone won eighty grand at the Heron and was walked to their car. They needed it.
    If you want a car with no questions, ask the tow driver who never tows anything.
    The fortune teller in the market is never wrong about rent.
    Tidewater's the only bank that'll look at you with a thin file. Worth knowing.
    FreshWay marks down meat at eight. The line starts at ten to.`;
  P['ask.directions'] = L`
    {place}? Down {street}, you can't miss it. People do, but you can't.
    Easy. {place} is over in {district}. Follow the noise.
    Take the metro to {district}, then ask someone who looks less lost than you.
    {place}? Two blocks that way, then one more than you'd think.
    Head for {street}. If you hit water, you've gone too far.
    It's on {street}. Look for the sign. It's the one that's lit.
    Oh, {place}. Walk towards the towers and stop when it gets expensive.
    Check your Maps app. That's what it's for. But: {street}.
    {district}. Mind yourself over there after dark.
    I think it's on {street}? Don't quote me. I've lived here twenty years.
    {place}? Wrong side of town. Metro to {district}, then walk toward the smell of food.
    {street}. Past the bus shelter, before the building with the scaffolding. There's always scaffolding.`;

  /* ================= relationships ================= */
  P['date.accept'] = L`
    Yes. Finally. I thought you'd never ask.
    A date? With you? ...Alright. Don't be late.
    I'd like that. Somewhere with food.
    Sure. But I'm picking dessert.
    Okay, but if it's Bun Baron, I walk.
    You know what? Yes. Surprise me.
    I'm free. I'm suspiciously free. Let's go.
    It's a date. I'm calling it that. You can't take it back.
    I was hoping you'd say something. Yes.
    Fine. One date. Impress me.`;
  P['date.decline'] = L`
    Not tonight. I've got an early shift.
    I like you, but not like that. Not yet, anyway.
    Ask me again when I know you better.
    I can't. Rent week. I'm eating toast until Monday.
    Bit soon, isn't it?
    I'm flattered. I'm also busy. Mostly busy.
    Maybe another time, {player}.
    I don't date people I just met on a pavement.
    Rain check? Proper one. I'll hold you to it.
    I'm not in the right place for that. No offence.`;
  P['date.great'] = L`
    That was the best night I've had in ages.
    I didn't check my phone once. That's never happened.
    You're good company, {player}. Really good.
    Same again next week? I'm not asking. I'm booking.
    I'm going to be thinking about that dessert. And you. In that order.
    My cheeks hurt from smiling. It's embarrassing.
    Walk me to the corner? I'm not ready for it to end.
    I told myself I'd play it cool. I'm not going to.
    You listen. Do you know how rare that is?
    Tonight was... yeah. Tonight was something.`;
  P['date.flat'] = L`
    Well. That was an evening.
    I've got an early start, so.
    It was fine. It was totally fine.
    You checked the time a lot. I counted.
    Let's call that a practice run.
    I think we wanted different restaurants. And evenings.
    Thanks for... coming.
    Maybe we're better at bumping into each other.
    I've had worse. I've also had better. Recently.
    I'll text you. At some point. Probably.`;
  P['friend.hangout.invite'] = L`
    You busy? Come get noodles with me.
    I'm heading to the tavern. First one's on me. Only the first.
    Herons are on tonight. Watch it at mine?
    Let's walk the boardwalk and complain about things.
    There's a band on at the Foghorn Room. Come. I need a witness.
    Arcade? I owe you a beating at the racing one.
    I'm going to the market Saturday. Come carry things and be fed.
    New place opened on the Strand. Let's go judge it.
    Come to the gym with me. I'll go easy. That's a lie.
    Ferry at sunset? Bring a jacket and nothing else to do.`;
  P['breakup'] = L`
    I can't keep doing this, {player}. I'm sorry.
    You're never here. Even when you're here.
    I think we want different lives. I've thought it for a while.
    I heard what you did. Don't call me.
    It's not one thing. It's all the small things in a pile.
    I deserve someone who shows up.
    Keep the jacket. I can't look at it.
    We were good for a while. Let's leave it at that.
    I'm done waiting for you to notice.
    Goodbye, {player}. I mean it kindly. Mostly.`;
  P['proposal.yes'] = L`
    Yes! Yes. Get up, people are staring. Yes!
    I was going to ask YOU. You've ruined my plan. Yes.
    Of course it's yes, you idiot. Come here.
    Is that real? Is this real? Yes!
    I'm going to cry on {district} pavement and I don't care. Yes.
    Took you long enough. Yes.
    Yes. A thousand times. Well. Once. But loudly.
    My mother's going to faint. Yes!
    Yes. Obviously yes. Now feed me, I'm shaking.
    Yes! Put it on, put it on. Wrong hand. Other one. Yes!`;
  P['proposal.no'] = L`
    Oh, {player}. No. Not yet. I'm sorry.
    I love you. I'm just not there. Please get up.
    We've barely figured out Sundays. No.
    I can't say yes to that. Not today.
    Ask me again when things are steadier. Really.
    That's a beautiful ring and a terrible moment.
    No. And I hate that it's no.
    I need more time than a pavement gives me.
    Oh no. Oh, {player}. I can't. Not like this.
    I love that you asked. I can't say what you want me to.`;

  /* ================= vendor barks ================= */
  P['bark.vendor.hotdog'] = L`
    Hot dogs! Hot and suspicious! {price}!
    Get your dog here! Onions are free, regrets are extra.
    Verity dogs! Best on the block, only on the block!
    Mustard, onions, the works. You look like a works person.
    Two for one if you stop looking at me like that.
    Dogs! Lunch for people with eight minutes!
    Fresh off the grill. Fresh-ish. Hot, anyway.
    Dog and a drink, {price}! Cheaper than a sit-down and twice as honest.`;
  P['bark.vendor.pretzel'] = L`
    Pretzels! Warm, salty, bigger than your problems!
    Pretzel? Fresh twisted this morning. By hand. This hand.
    Hot pretzels, {price}! Mustard's on the house!
    Salt or cinnamon. Choose with your heart.
    Get a pretzel, feed a pigeon, feel like a mayor.
    Warm your hands on one. Then eat the evidence.
    Pretzels! The only honest knot in {city}!
    Big as your head, soft as your heart! Pretzels!`;
  P['bark.vendor.kebab'] = L`
    Kebab! Cut fresh, wrapped tight, {price}!
    You want chilli? Real chilli or polite chilli?
    Best wrap in Tradewinds. Ask my mother. She's biased but correct.
    Lamb, chicken, falafel. All good. Don't make me choose for you.
    Late night? I'm your man. I'm everybody's man at 2 AM.
    Extra sauce, no charge. Extra napkins, you'll need.
    Come, come. You look hungry and I look talented.
    Fresh bread, hot meat, cold garlic sauce. That's the whole secret.`;
  P['bark.vendor.taco'] = L`
    Tacos! Three for {price}! Four if you say something nice.
    Al pastor's fresh off the spit. Pineapple's not optional.
    Green salsa is friendly. Red salsa has a history.
    Tacos, tacos! The line moves fast, don't be shy.
    My abuela's recipe. She'd hate what I charge.
    Corn tortillas, made this morning. Taste the difference.
    Lime's on the side. Use it. Trust me.
    Last tray of carnitas! When it's gone, I go home!`;
  P['bark.vendor.boba'] = L`
    Boba! Brown sugar, taro, mango. Pick your personality.
    Fresh pearls every hour! Chewy, not rubbery. There's a difference.
    Milk tea, {price}! Ice level's your business.
    Fifty percent sugar's the grown-up choice. Hundred's the fun one.
    Try the salted cream top. You'll be back tomorrow.
    Big straw, big day. What can I get you?
    Stamp card? Ten cups and the eleventh loves you back.
    Lychee's back! Don't ask where it went. It's back.`;
  P['bark.vendor.icecream'] = L`
    Ice cream! Before it melts or I eat it!
    Two scoops, {price}! Sea-salt caramel's the local.
    Cone or cup? Cone. You're a cone person.
    Cold treats for hot heads! Step up!
    Pistachio's real pistachio. I shell them. I suffer.
    Sprinkles are free. Joy's included.
    Boardwalk special: one scoop, one napkin, one gull to fight.
    Double scoop for a single price if the gulls don't get it first!`;
  P['bark.vendor.news'] = L`
    Ledger! Get your Ledger! Markets, murders and the crossword!
    Read all about it! Somebody rich did something stupid!
    Morning edition! Rents up, Herons down!
    Paper, friend? It's like your phone but it doesn't watch you back.
    Scratch cards, gum, the Ledger. Three food groups.
    Late edition's in. Front page is a scandal. Page two's worse.
    Take a paper. Know what your landlord knows.
    Ledger! Find out what your rent's doing before your landlord tells you!`;
  P['bark.vendor.flowers'] = L`
    Flowers! Apologies in every colour!
    Fresh cut this morning. Somebody's waiting for these.
    Roses for romance, lilies for 'I'm sorry', tulips for no reason.
    A bunch for {price}. Cheaper than whatever you did.
    Take some home. A flat with flowers is a home with hope.
    Peonies are in! One week only, like everything good.
    You look like someone with someone to surprise.
    Sunflowers! Cheer up a kitchen for {price}!`;
  P['bark.vendor.market'] = L`
    Good price, good price! For you, even better!
    Fresh today! Tomorrow, less fresh. Buy today!
    Come, look, touch, no charge for looking!
    Spices, tea, dried fruit! Smell this. Go on.
    Mangoes sweet as lies! Two for {price}!
    Handmade. By hands. Mine and my brother's.
    You won't find this at FreshWay. FreshWay wouldn't know what it was.
    Last of the season! I say that every week because it's always some season.`;

  /* ================= shop / venue / work barks ================= */
  P['bark.shop.welcome'] = L`
    Welcome in. Shout if you need anything.
    Hi there. Have a look round, no pressure.
    Morning! Or whatever it is. Come in.
    Welcome to {biz}. New stock's by the window.
    Hey. Wipe your feet, it's a clean-ish floor.
    Come in, come in. Browsing's free.
    Hello! If it's got a tag, it's for sale.
    Welcome. Mind the display, it's load-bearing.
    Hi. We've got a sale on. We've always got a sale on.
    Let me know if you want anything from the back.`;
  P['bark.shop.thanks'] = L`
    Thanks! Come again.
    Cheers. Mind how you go.
    Enjoy it. You chose well.
    Receipt's in the bag. Have a good one.
    Thanks, {player}. See you next time.
    Pleasure. Tell your friends, if they have money.
    There you go. Wear it in good health.
    Thank you! That's my rent sorted. Joking. Mostly.
    Much obliged. Door sticks, give it a shove.
    Appreciate it. Stay dry out there.`;
  P['bark.shop.thief'] = L`
    Hey! You haven't paid for that!
    Stop! Thief! Somebody stop them!
    I saw that! Put it back!
    Oi! That's coming out of my wages!
    I'm calling the police! Don't you move!
    You're on camera, genius!
    Not in my shop. Not today.
    Drop it! Drop it and get out!
    You're barred! You hear me? Barred!
    Security! Front of store!`;
  P['bark.bouncer.deny'] = L`
    Not tonight.
    Not in those shoes, pal.
    Private event. Every night's a private event for you.
    List only. You're not on it. I don't need to check.
    Come back when you've met a mirror.
    Dress code. That isn't it.
    Step out of the line, please.
    We're at capacity. For you, we're always at capacity.
    Try the place down the street. They take anyone.
    I don't make the rules. I just enjoy them.`;
  P['bark.bouncer.allow'] = L`
    Go on in.
    You're good. Have a night.
    Evening. Straight through.
    Nice watch. In you go.
    Welcome back, {player}.
    Alright. No trouble in there.
    Right this way. Mind the step.
    VIP's upstairs. They're expecting you.
    Looking sharp. Go ahead.
    You, yes. Your attitude, leave it out here.`;
  P['bark.bartender'] = L`
    What'll it be?
    Rough day or good day? I pour for both.
    Same again?
    We've got Saltgate Brewing on tap. Local. Tastes like it.
    Cash or tab? I prefer cash. Tabs have feelings.
    You look like a whiskey and a long story.
    Last orders in ten.
    Careful with that one. It's stronger than it's dressed.
    Sit anywhere that's not sticky. Good luck.
    Happy hour ended. It's just hour now.
    I've heard worse problems at this bar. Tonight, even.`;
  P['bark.barista'] = L`
    Name for the cup?
    Oat, soy or the real thing?
    One flat white for... I can't read my own writing.
    We're out of the pastry you want. Whichever it is.
    Careful, it's hot. Legally I have to say that.
    Regular or 'I have a deadline'?
    Loyalty card? Nine stamps and you've spent sixty dollars.
    Morning! The machine's in a mood, bear with me.
    Double shot. You look like a double shot.
    That'll be ready at the end. The other end.
    Single origin today's from somewhere misty. It's good.`;
  P['bark.server'] = L`
    Table for one? Follow me.
    Can I get you started with something to drink?
    Specials are on the board. The soup's the one.
    How is everything? Blink twice if it's bad.
    Kitchen's a bit backed up. Bread's on me.
    Careful, the plate's hot.
    Any room for dessert? There's always room.
    I'll be right with you!
    Cash or card? Take your time. I mean that less than it sounds.
    Good choice. That's what I'd have.
    Chef says no substitutions. Chef says a lot.`;
  P['bark.guard'] = L`
    Keep it moving, please.
    Bags open at the door.
    I'm watching you. It's nothing personal. It's the job.
    Staff only past this point.
    Evening. ID if you're going upstairs.
    Don't lean on the glass.
    We close in ten. Start wrapping it up.
    Hands where I can see them near the cases.
    Cameras everywhere, friend. Smile.
    You need something, or are you just touring?`;
  P['bark.police.stop'] = L`
    Hold it right there.
    Police! Don't move!
    You. Yes, you. Stay where you are.
    Hands where I can see them!
    Stop! I want a word with you.
    Step away and face me. Slowly.
    Verity PD! Stand still!
    Don't make this harder than it is.
    Stay put. I'm not asking twice.
    Easy now. Nobody needs to get hurt.`;
  P['bark.police.chase'] = L`
    Suspect's running! In pursuit!
    Stop! Police!
    Don't make me chase you. I hate the chase!
    Dispatch, I need units in {district}!
    You're only making it worse!
    Cut them off at the corner!
    There's nowhere to go! It's a small city!
    Stop running! I've had a long shift!
    Suspect heading down {street}!
    I've got your face! Running won't change it!`;
  P['bark.police.arrest'] = L`
    You're under arrest. You know how this goes.
    Hands behind your back.
    That's it. Party's over.
    You have the right to stay quiet. I'd use it.
    Smart choice. Nobody had to bleed.
    Watch your head getting in.
    We'll sort this out downtown.
    Anything in your pockets going to surprise me?
    Got them. Suspect in custody.
    Hope it was worth the paperwork. Mine and yours.`;
  P['bark.dealer'] = L`
    Looking or buying? Looking costs time.
    Good stuff tonight. Not cheap. Good.
    Keep your voice down and your money ready.
    {price}. Price is the price.
    You didn't get it from me. You've never seen me.
    Quick, quick. I don't like this corner long.
    First timer? Don't be nervous. Be discreet.
    Cops did a sweep an hour back. So it's quiet. For now.
    I've got what you want and three things you don't know you want.
    Cash only. What did you expect, a loyalty card?`;
  P['bark.fence'] = L`
    What've you brought me? And where's it not from?
    I'll give you {price}. It's hot, I can feel it from here.
    No names, no receipts, no stories. Just the goods.
    That's nice. That's very nice. That's also very recognisable.
    I pay less for anything with a serial number.
    Jewellery's easy. Cars are a conversation.
    Don't tell me how you got it. I'll only have to forget.
    Come round the back next time. Front's for honest people.
    {item}? I can move that. Slowly, but I can move it.
    Half what it's worth. That's the going rate for no questions.`;
  P['bark.racer'] = L`
    Buy-in's cash. Winner takes the pot. Losers take the long way home.
    Nice ride. Shame about what's going to happen to it.
    Depot to the docks and back. First one alive wins.
    You're on my line, you're in my mirrors. Stay there.
    Fog's in. Cops can't see us. We can barely see us.
    Night Herons don't brake for red. Or at all.
    You drive like you've got something to lose.
    Engines on. No lights till the second corner.
    Pink slips next time, if you've got the nerve.
    Keep it off the Strand. Rich people call faster.`;
  P['bark.landlord'] = L`
    Rent's due Monday. Monday's the day with the M.
    I'm not a charity. I'm barely a landlord.
    The boiler's 'characterful'. That's in the lease.
    You'll get the deposit back when the flat's as I left it. Ugly but clean.
    Three days late is late. Don't make it four.
    I've got six people who'd take that place tomorrow.
    No pets, no parties, no surprises.
    That's not damp. That's the building breathing.
    Pay on time and you'll never hear from me. That's the service.
    Rent's going up. Everything's going up. I don't make the weather.`;
  P['bark.boss.praise'] = L`
    Good work today, {player}. I noticed.
    That's how it's done. Keep that up.
    Customers asked for you by name. That's rare.
    You made me look good. I'll remember it at review time.
    Solid shift. Go home, you've earned it.
    Whatever you're doing, do it again tomorrow.
    I've had people here ten years who can't do that.
    Best numbers on the floor. Don't let it go to your head.
    You're turning into someone I can rely on.
    Nice job. There's a little extra in this week's pay.`;
  P['bark.boss.warn'] = L`
    That wasn't your best, {player}. You know it wasn't.
    I need more from you. Consider this the friendly version.
    You missed a shift. I don't love that.
    One more day like today and we're having a different chat.
    Sharpen up. People are watching, and one of them is me.
    I can't keep covering for you.
    You're on thin ice. I'm telling you because I'd rather not fire you.
    Late again? The clock doesn't take excuses.
    I've got a stack of applications on my desk. Think about that.
    This is a warning. Written, next time.`;
  P['bark.boss.fire'] = L`
    This isn't working out. Hand in your badge.
    You're done here, {player}. Collect your things.
    I gave you chances. You spent them.
    We're letting you go. Effective now.
    Don't come in tomorrow. Or after.
    I'm sorry. Actually, no, I'm not. You're fired.
    Final pay's in the post. Good luck out there.
    I can't have this at {workplace}. You're out.
    It's not personal. It's just entirely about you.
    Clear your locker. Leave the uniform.`;
  P['bark.boss.promote'] = L`
    Congratulations, {player}. You're moving up.
    I'm giving you more responsibility. And, yes, more money.
    New title, new pay grade. You earned it.
    The job's yours if you want it. Say yes.
    Head office approved it. You're promoted.
    I told them you were ready. Don't make me a liar.
    Step up, {player}. Bigger desk. Bigger problems.
    You've outgrown the role. Here's a larger one.
    Raise starts this week. Try to act surprised.
    Welcome to management. I'm sorry and well done.`;
  P['bark.coworker'] = L`
    Cover for me at four? I'll owe you.
    Did you see the rota? Somebody up there hates us.
    Boss is in a mood. Stay low.
    Break room coffee's off again. It's always off.
    You get used to it. That's the sad part.
    Payday tomorrow. I've already spent it in my head.
    New one, are you? Don't volunteer for anything.
    If anyone asks, I was here the whole time.
    Whose turn is it to deal with that customer? Not mine.
    Clock's broken. Or it's just this slow.
    Good job earlier. Made the rest of us look bad, but good job.
    Friday drinks at the tavern. You in?`;

  /* ================= overheard on the street ================= */
  P['ambient.downtown'] = L`
    ...no, sell at open. At OPEN.
    If he says 'synergy' once more I'm walking into the bay.
    Nine dollars. For toast.
    Tell them the numbers are 'directional'.
    I've got a one o'clock, a two o'clock and a nervous breakdown at three.
    Did you see Helixr this morning? Ouch.
    The lift was out. Twenty-two floors. In these shoes.
    Rent or bonus, which comes first? Rent. Always rent.
    Spire's buying the block. The whole block.
    I'll expense it. I'll expense all of it.
    She made partner. She's twenty-nine. I need to lie down.
    Markets are closed. I'm allowed to feel things now.
    Can't talk, bell's in five.
    He wears a Vantier and takes the metro. Respect.
    Loop me in. No, don't. Actually do.
    That's not a salary, that's a phone number.
    Who schedules a meeting for Friday at five? A monster.
    I'm not lost, I'm early.`;
  P['ambient.oldtown'] = L`
    ...and he still owes me for the ladder.
    Kessler offered me forty for it. Forty!
    My mother lived in that building. So did hers.
    The baker's raised the rolls by ten cents. Revolution.
    Stairs again. Lift's 'awaiting a part' since spring.
    Who's parked across the alley? Every week!
    They want to put a juice bar where the cobbler was.
    Tell your brother the tavern's holding his tab hostage.
    Smells like rain. Get the washing in.
    I'm not gossiping, I'm reporting.
    Rent Monday. Then I can think about shoes.
    That cat's been fed by six families. Look at the size of him.
    It was a nickel when I was a boy. A nickel.
    The barber's nephew got in at the bank. Imagine.
    Somebody's tagged the church wall again. Spelled it wrong, too.
    Watch that step, it's been loose since the old mayor.
    I'll fix it Saturday. I said Saturday.
    Three flights with shopping. Who needs a gym?`;
  P['ambient.ent'] = L`
    What time does the Heron stop serving? Trick question.
    I'm never drinking again. What are we having?
    He said he's on the list. He's never on the list.
    Twenty to get in? I'm already in debt.
    I put ten on red. It was my bus fare.
    Where's the noodle place? No, the GOOD noodle place.
    My ears are still ringing from Friday.
    Do I look thirty? I need to look thirty.
    One game at the arcade. One. Okay, four.
    She got a tattoo of the ferry. On purpose.
    The band's on at eleven. So, one.
    Hold my jacket. No, hold my phone. No, hold me.
    Lumen looks so sad in daylight.
    I lost my friends. And my shoe. Mainly the shoe.
    Bouncer looked at my trainers like they'd insulted him.
    Is the cinema still doing the midnight thing?
    Don't text him. Give me your phone.
    We'll get a cab. There are no cabs. We'll walk. It's raining. Cab.`;
  P['ambient.industrial'] = L`
    Horn's in ten. Finish your tea.
    Forklift three's making that noise again.
    Overtime's posted. Who wants Saturday? Nobody? Me, then.
    Longhaul's short two drivers and it's my problem.
    Don't park there, the trucks swing wide.
    My knees say rain. My knees are never wrong.
    That's not smoke, that's steam. Probably.
    Whose boots are these? Whose FEET were these?
    Lunch counter's got the stew today. Move.
    Line four's down. Everybody look busy elsewhere.
    Union meeting Thursday. Bring a chair and a grievance.
    They're talking about flats where the depot is. Flats!
    Mind the yard after dark. I don't ask and neither should you.
    Twelve hours. Twelve. My spine's filing for divorce.
    New kid dropped a pallet of paint. Whole bay's 'Seafoam' now.
    Pay's Friday. I'm living on Zap! and spite till then.
    Stay off the scale, it reads heavy.
    Rust never sleeps and neither do I, apparently.`;
  P['ambient.intl'] = L`
    Auntie says come eat. It's not a question.
    Two for five! No, three for five. Fine. Four.
    The good chilli's sold out. It's only nine o'clock!
    Smell that? Somebody's doing lamb.
    Tell him his mother called. Again.
    Which stall has the long beans? The lady with the radio.
    I came for rice and I'm leaving with a teapot.
    Lanterns go up Friday. Bring the ladder.
    He fixes phones, watches and marriages. Good rates.
    That's not the price. That's the opening price.
    Six languages on this corner and everyone's arguing about parking.
    Try this. Just try it. See? Now buy it.
    The bakery line's round the corner. It's Tuesday!
    My grandmother carried that recipe over in her head.
    New Year's when? Which one?
    Cash, cash. The card thing is 'resting'.
    Save me a seat at the noodle counter. With your life.
    Somebody's uncle is selling fireworks again.`;
  P['ambient.waterfront'] = L`
    Is that a seal or a very relaxed dog?
    Thirty-two dollars for a lobster roll. It had better sing.
    Wind's up. Hold your hat.
    Look at that boat. Look at the SIZE of that boat.
    I do this run every morning. I hate it every morning.
    The gull took my chips. It looked me in the eye.
    Sunset's at seven. Let's get a bench.
    How much is a flat up there? ...Never mind.
    Smell that air. That's fifty dollars a month extra.
    Don't feed them, they organise.
    We should get a boat. We can't afford a boat. We should get a boat.
    The pier lights are on. I love when the pier lights are on.
    He proposed right there. She said 'let me think'. On the boardwalk!
    Sand in my shoes till Thursday now.
    Off season's when it's really ours.
    Halcyon's bar charges for the view. I looked twice.
    Tide's coming in. Move the towel.
    I could live here. I can't. But I could.`;
  P['ambient.yards'] = L`
    Doors at six. If we leave now we get the good pretzel.
    Upper bowl's fine. You can see everything. You can't tell who anybody is, but you can see it.
    Tide by ten. I said that last week. I'll say it next week.
    Don't buy off the tout. Buy off the tout if it's sold out. Don't tell anyone I said that.
    My grandad poured steel in that building. Now it's forty dollars for a foam finger.
    Parking's free on a Monday. Nothing's on, on a Monday.
    Is it a game tonight or the fight? I can never keep the days straight.
    Longshot had the Tide at two-to-one. Two-to-one! At home!
    You can hear the crowd from Foundry Lofts. Saves on the ticket.
    Coyle's has been on that corner longer than the arena's had a roof.
    Meet at the Final Bell after. Win or lose. Especially lose.
    Quiet all week, then you can't cross the road.
    They kept the mill's name on the roof. That was the right call.
    Slag Heap do a stout that tastes like the old furnace. In a good way.
    Somebody's kid got a trial with the Tide. Whole street knows.`;
  P['ambient.suburb'] = L`
    Bins go out Thursday. Not Wednesday. Thursday.
    Whose turn is it to host the barbecue?
    They painted the door yellow. There's been talk.
    Mow it Saturday. Not before nine, we're not animals.
    FreshWay's out of the good bread again.
    Twenty minutes to downtown. Twenty-five with the lights.
    The kids have chalked the whole pavement. It's an improvement.
    Someone on Wren Close got a pool. A POOL.
    I moved out here for the quiet. Now I can hear myself think. Mixed blessing.
    Is that a new car at number five? Leased. Definitely leased.
    The Griddle does a breakfast that fixes most things.
    That lost cat poster's been up three weeks. The cat's fine. I see it daily.
    The hardware man talked me out of the wrong screws. Twice.
    We wave. We don't know their names, but we wave.
    You can park outside your own house here. Imagine.
    The metro's a ten minute walk, which everyone drives.
    Sprinklers come on at six. You learn which side to walk on.
    One day I'm going to finish that fence.`;
  P['ambient.hills'] = L`
    The gardener's gardener is late.
    No, the OTHER car. The quiet one.
    They've put a wine cellar under the tennis court.
    Deliveries round the back, please.
    Is that the new Valenti? It's a bit much. I want it.
    The club's raising dues. Good. Keeps it tidy.
    Camera's following me. Hello, camera.
    Fourteen bedrooms. For two people and a dog.
    I'm only here to drop off dry cleaning. I feel underdressed.
    The hedge needs to be exactly nine feet. He measures.
    Someone's alarm's been going an hour. Nobody's home. Nobody's ever home.
    You can see my whole neighbourhood from here. It's that smudge.
    Pool man, lawn man, tree man. It's a village of men with vans.
    She bought the house next door to knock it down for a view.
    Don't touch the gate. It knows.
    Security asked where I was going. I said 'up'.
    Imagine the heating bill. They don't have to.
    One day. One day I'm going to have a gate.`;
  P['ambient.night'] = L`
    Text me when you're home. I mean it.
    Night bus says four minutes. It's lying.
    Keep walking. Don't look.
    Is anything still open? Noodles. Noodles are always open.
    I can hear the bay from here. Never noticed that in daytime.
    Whose car alarm is that?
    One more and then home. I said that two ago.
    Street's too quiet. I don't like it.
    Was that a firework or the other thing?
    My feet know the way. My head's just along for it.
    You see that guy by the alley? Me neither. Come on.
    Lights are still on in the Exchange. Somebody's losing money.
    Sirens over by Rustwater again.
    It's tomorrow already. Great.
    Cab? In this city? At this hour?
    I love it like this. Nobody selling me anything.
    Lock clicked behind me. Keys are inside. Wonderful.
    Who's playing saxophone at two in the morning? Don't stop, though.`;
  P['ambient.rain'] = L`
    Of course. The one day I wear suede.
    Share the umbrella or I riot.
    My socks are soup.
    Under the awning! Go, go!
    Look at Lumen in the wet. Like spilled paint.
    Every cab's taken. Every single one.
    It's coming in sideways now.
    Gutter's a river. Mind the kerb.
    I like it. Washes the week off.
    Newspaper hat. Classic. Useless.
    Is it easing? It's not easing.
    Smells like the bay's come to visit.
    Phone's wet, shoes are wet, spirit's damp.
    Run for it on three. One, two... you go first.`;
})();
