/* HYPERCITY — writing, part 2 of 4: dialogue pools (HC.data.dialogue, flat dotted keys).
   Vars usable in any line: {player} {npc} {district} {city} {job} {workplace} {time} {weather}
   Extra: {biz} (ask.job, bark.*), {place} {street} (ask.directions), {gift} (react.gift.*), {price} (bark.vendor/dealer/fence). */
(function () {
  'use strict';
  const HC = window.HC, L = HC.text.L, P = HC.data.dialogue;

  /* ================= greetings ================= */
  P['greet.stranger'] = L`
    Yeah? Do I know you?
    Help you with something?
    Morning, or whatever this is.
    You lost? You've got the look.
    If you're selling something, I'm broke.
    Hi. Sorry, I'm terrible with faces.
    New around {district}, aren't you?
    Can I help you, or are we just standing here?
    Hey. You need directions or a favour?
    I've got about a minute. Go.
    Oh. Hello. I thought you were someone else.
    You're not from the landlord, are you?
    Hey there. Watch the puddle.
    If this is a survey, the answer is 'no opinion'.
    Evening. Or is it? I've lost track.
    Hm? Sorry, miles away.
    You've got a face I haven't seen. That's rare round here.
    Yes? I'm listening. Mostly.`;
  P['greet.acquaint'] = L`
    Oh, hey. {player}, right?
    You again. {city} is smaller than it looks.
    Hey, I remember you. How's it going?
    {player}. Still standing, I see.
    Look who it is. Surviving?
    Hey. You find that place you were looking for?
    We keep running into each other. Suspicious.
    Oh, hi. Give me a second, my brain's still at {workplace}.
    {player}, hey. You settling in?
    There's a familiar face. Sort of familiar. Familiar-adjacent.
    Hey. How's the city treating you?
    Back in {district}? Can't stay away.
    Oh good, someone I don't have to pretend not to see.
    Hey, you. Keeping out of trouble?
    {player}! I was just thinking I never see you anywhere.
    Afternoon. Well. Whatever it is. Hi.`;
  P['greet.friend'] = L`
    {player}! There you are.
    Hey, hey. I was hoping I'd run into you.
    Finally, someone worth talking to.
    {player}, you eat yet? You look like you haven't.
    There's my favourite bad influence.
    Hey, you. Got a minute for me?
    Look at you, out in daylight and everything.
    {player}! Tell me something good.
    I was just telling someone about you. Mostly nice things.
    Perfect timing. I need a second opinion.
    Hey friend. Walk with me a bit?
    {player}. You owe me a coffee, by my count.
    Oh thank god, a normal person.
    You! I've got gossip and nobody to give it to.
    Hey. You good? Actually good, not 'fine' good?
    Thought that was your walk. Nobody else stomps like that.`;
  P['greet.close'] = L`
    {player}. Come here, you look tired.
    My person. What's the damage today?
    Don't say anything, I can tell by your face. Sit.
    There you are. I saved you a story.
    You didn't answer my text. I've decided to forgive you.
    Hey, trouble. Miss me?
    {player}! I was about to file a missing person report.
    Tell me everything. Start with who annoyed you.
    I'd know that slouch anywhere.
    Hey. You don't have to be 'on' with me. What's up?
    If you're here to borrow money, at least say hi first.
    Good, you're alive. I worry, you know.
    You, me, something fried, no arguments.
    I was going to call you. Great minds, slow phones.
    You always turn up right when I need a laugh.`;
  P['greet.partner'] = L`
    Hey, you. I was just thinking about you.
    There's that face. Come here.
    You look good today. Annoyingly good.
    Hi, love. Long day?
    I saved you the last dumpling. That's romance.
    Missed you. Don't let it go to your head.
    {player}. You're late, and I'm choosing not to mind.
    Hey, handsome stranger. Oh wait, it's just you.
    Tell me you're free tonight.
    I saw something that made me think of you. It was a pigeon being brave.
    Hi. Hold my hand, it's cold.
    You. Me. Somewhere with candles. Soon.
    I told my mother about you. No pressure.
    There you are. The day just got better.
    Kiss first, news second.`;
  P['greet.rival'] = L`
    Oh. It's you.
    {player}. Still pretending you belong here?
    Well, well. Didn't think you'd show your face.
    Keep walking, {player}.
    You've got some nerve coming round {district}.
    I heard you've been talking about me. Don't.
    Enjoy it while it lasts. It won't.
    Look what the tide dragged in.
    Every time I see you, my day gets a little longer.
    I'm being civil. Notice it.
    You and me aren't done. Just so we're clear.
    Still wearing that? Bold.
    I'd say good to see you, but I was raised not to lie.
    Say what you came to say and go.
    Oh good. The competition. I use the word loosely.`;
  P['greet.hostile'] = L`
    Get away from me.
    Not you. Absolutely not you.
    I've got nothing to say to you.
    Take one more step and I start yelling.
    You've got a lot of nerve, {player}.
    I remember what you did. Everyone does.
    Walk. Now.
    I'm not scared of you. I'm tired of you.
    Don't. Just don't.
    I should call the cops just for the look on your face.
    Stay on your side of the street.
    You're bad news with shoes on.
    I told people about you. Thought you should know.
    Whatever you're about to say, save it.
    Keep your hands where I can see them.`;
  P['greet.rich'] = L`
    Well, somebody got dressed on purpose.
    Is that real? Don't tell me. It's real.
    Good {time}. Can I... help you with anything at all?
    You must be from the Heights. Or you rob them.
    That jacket costs more than my rent, doesn't it.
    Look at you. Crown Exchange is that way, by the way.
    Wow. Okay. Who died and left you a wardrobe?
    I like the watch. I'd like it more on me.
    You smell like money. That's not a complaint.
    Sorry, I didn't realise we had royalty in {district}.
    Whatever you do for work, are they hiring?
    You're overdressed for this block. I respect it.
    Somebody's doing well. Don't tell me how, I'll get jealous.
    Did the Heights spring a leak?
    Careful round here in those. People notice.`;
  P['greet.shabby'] = L`
    Rough night? Rough week?
    Friend, there's a laundromat on the corner. No judgment.
    You okay? You look like the last bus left without you.
    I don't have any change, sorry.
    Whoa. Did you sleep in those?
    No offence, but have you met a shower recently?
    You look how my bank account feels.
    Hey, uh. You need a sandwich or something?
    Keep a little distance, yeah? It's nothing personal. It's the smell.
    Hard times, huh. I've been there. Twice.
    The Tidewater people do free coffee on Sundays, you know.
    That shirt has seen things.
    You look like you lost a fight with a week.
    There's a shelter kitchen two streets over. Good soup. No questions.
    Whatever happened, I hope the other guy looks worse.`;

  /* ================= small talk by trait ================= */
  P['small.frugal'] = L`
    FreshWay put eggs up again. I keep a list. It's a long list.
    I walk everywhere. The metro's two-fifty I'd rather keep.
    You know the bakery marks everything down after six?
    My landlord raised the rent and called it an 'adjustment'.
    I've had this coat nine years. It's got two more in it.
    Never buy coffee out. That's a mortgage in ten years.
    Pennywise has the same soap for half. Same soap!
    I split the bill to the cent. People stop inviting you. Worth it.
    Interest on savings is basically a tip from the bank. I'll take it.
    I don't have a budget. I have a regime.
    Somebody paid four hundred for sneakers on Lumen. I had to sit down.`;
  P['small.flashy'] = L`
    Like the chain? It's new. Everything's new.
    If you're not turning heads, why leave the house?
    I don't check price tags. Price tags check me.
    Saw a Valenti outside the Heron last night. That'll be me. Soon.
    I'd rather be broke in Castellane than rich in Basix.
    People say money can't buy style. People are wrong.
    I got the limited drop. All three colourways. Obviously.
    My watch tells the time and tells people things.
    You've got to dress for the life you're about to steal.
    Nobody remembers the quiet guy at the party.`;
  P['small.bookish'] = L`
    The bookshop on Saltgate got a first edition in. I just go visit it.
    I'm three chapters from the end and I refuse to finish.
    The library's the last free warm room in {city}.
    People say they have no time to read. They have a phone, don't they.
    I judge apartments by the shelves. Yours had better have shelves.
    Have you read anything lately that ruined your week? In a good way?
    This city's history is all in the cannery ledgers. Nobody looks.
    I annotate menus. It's a problem.
    A wet {time} and a paperback. That's the whole plan.
    The film was fine. The book would never.`;
  P['small.gossip'] = L`
    You did not hear this from me, but the baker's seeing the locksmith.
    Somebody on my floor got a new car and no new job. Draw your own map.
    I know who's behind on rent in my building. All of them.
    The couple above the laundromat? Not a couple anymore.
    I heard the pawn shop does more business after it closes.
    Guess who I saw leaving the Gilded Heron at 9 AM. Go on, guess.
    People tell me things. I've got one of those faces.
    There's a reason that restaurant changes names every year.
    Half of what I hear is nonsense. The other half is worse.
    If you want news, skip VNN. Stand in line at the bakery.
    I shouldn't say. I'm going to, but I shouldn't.`;
  P['small.hustler'] = L`
    I've got four income streams. Two are even legal.
    You're not broke, you're pre-revenue.
    I flip sneakers, I drive weekends, I sleep Tuesdays.
    Know anyone who needs a pallet of phone cases? Asking for me.
    Rent's due every Monday. So am I.
    The market opens at 9:30. I'm up at six, pretending I matter.
    Everybody here is one good idea from the Heights. Or one bad one from the motel.
    I don't network. I collect people.
    You want a tip? Buy what bored rich people want next.
    I'll rest when I've got passive income. Or a pulse issue.`;
  P['small.homebody'] = L`
    I left the house today. That's my event for the week.
    My couch misses me. I can feel it.
    I got a new lamp and honestly it changed my life.
    Why go out? I have snacks and nobody talks to me there.
    The best restaurant in {city} delivers. I checked.
    I've been rearranging my living room for a month. It's nearly right.
    My plants are thriving. That's my social circle.
    Friday night: blanket, soup, door locked. Perfect.
    People keep inviting me to rooftops. I have a floor at home.
    I saw the sunset from my window. Same sunset. No crowds.`;
  P['small.romantic'] = L`
    The lights on the Strand come on one by one. I always stop for it.
    Someone left flowers on a bench in the park. No note. I think about it daily.
    I still write letters. Stamps and everything.
    There's a couple in my building who've been married fifty years. Fifty!
    Rain on Lumen Street, all that neon in the puddles. Come on. That's a movie.
    I believe everyone's got one great love. Possibly two if they move.
    The ferry at dusk is the best cheap date in {city}.
    I keep the ticket stubs. All of them.
    You ever catch someone's eye on the metro and plan a whole life?
    Somebody played violin under my window last night. Probably not for me. Probably.`;
  P['small.cynic'] = L`
    They're building 'affordable' towers downtown. Affordable to whom, they don't say.
    Every 'grand opening' is a 'going out of business' with better balloons.
    The bank sent me a birthday email. And a fee.
    VNN says the economy's strong. My fridge disagrees.
    Nobody in this city is on your side. A few are on your block, though.
    They cleaned up the waterfront. For the yachts.
    I vote. I just don't expect it to stick.
    'Luxury studio.' It's a cupboard with a view of another cupboard.
    Sure, hard work pays off. Ask anyone in Rustwater.
    Hope's fine. Just keep a receipt.
    The metro's late, the rent's early. Same as ever.`;
  P['small.gearhead'] = L`
    Heard a Duquesne idle past this morning. You don't forget that sound.
    Kestrel makes a fine car if you like arriving unnoticed.
    Half the Brusks in Rustwater are held together by me and prayer.
    The salvage yard's a library if you know how to read it.
    People buy horsepower and forget brakes. Then they meet me.
    A Valenti is a terrible car and I'd sell a kidney for one.
    You hear that knock? That's two hundred dollars getting closer.
    Never trust a used car that's just been washed.
    Hoshi engines run forever. It's the owners that give up.
    Electric's fine. I just miss the smell.`;
  P['small.foodie'] = L`
    There's a noodle counter in Tradewinds with six seats. I'd fight for one.
    Bun Baron's fine at 2 AM. At 2 PM it's a cry for help.
    The dumpling place changed its chilli oil. I'm in mourning.
    Never trust a restaurant with a view. You're eating the view.
    The best thing I ate this month came off a cart on Saltgate.
    I keep a ranking of every taco in {city}. It's laminated.
    Drip Theory burns the beans. I said what I said.
    You can tell a kitchen by its soup. Always order the soup.
    Somebody's grandmother is cooking in that market and she's better than the Heights.
    I plan holidays around lunch. Then dinner.
    The fish at the Strand was in the bay this morning. You can taste the commute.`;
  P['small.gymrat'] = L`
    Leg day. If I sit down I'm not getting back up.
    You lift? You should lift. Everyone should lift.
    I ran the whole boardwalk before work. Twice.
    The gym at 5 AM is the only quiet place left in {city}.
    Sleep, water, protein. People overcomplicate it.
    I don't take the metro stairs. I take them two at a time.
    Somebody curled in the squat rack today. I needed a moment.
    Zap! Energy isn't breakfast. I keep telling people.
    My rest day is a light ten kilometres.
    You'd be amazed what a month of showing up does.`;
  P['small.nightowl'] = L`
    Ugh. Daylight. Who authorised this?
    The city's better after midnight. Fewer people, better people.
    I know every 24-hour counter between here and the docks.
    Lumen Street at 3 AM, when the signs buzz and nobody's selling anything. That's the real one.
    I've seen more sunrises from the wrong side than the right.
    The night bus is a social club for the unwell. I love it.
    Mornings are a rumour as far as I'm concerned.
    You ever hear the bay at 4 AM? It sounds like it's thinking.
    I'm at my best when the bouncers are going home.
    Sleep's for people with nothing on.`;
  P['small.status'] = L`
    Is that Basix? It's... brave of you.
    They've got a waiting list at the country club. I'm on the list for the list.
    You can tell everything about a person by their shoes. Everything.
    I only bank with Aurum. Well. I will.
    The Heights isn't a postcode, it's a filter.
    Somebody wore a fake Vantier to the gala. The room knew.
    I don't do the metro. The metro does other people.
    Which building are you in? No, which floor?
    I had the tasting menu. You wouldn't have heard of it.
    One doesn't simply 'go' to the Strand in August. One is seen there.`;
  P['small.softhearted'] = L`
    There's a three-legged cat behind the bakery. I named him Ferry.
    I gave my umbrella to a kid at the bus stop. Then it really rained.
    Mr. Okafor on my floor can't do stairs anymore. We take turns with his shopping.
    I cry at the adverts. The one with the dog and the bus? Forget it.
    Everyone's carrying something. I try to remember that on the metro.
    I tip in cash. It goes further.
    You eating properly? You'd tell me, right?
    The Tidewater folks run a food shelf on Sundays. I help stack.
    I can't walk past the lost-pet posters without checking every alley.
    Be kind to the night-shift people. They hold the city up.`;
  P['small.hothead'] = L`
    Some clown in a Brusk nearly took my mirror off. I followed him two blocks.
    Don't tell me to calm down. Nobody in history has calmed down from that.
    The landlord 'forgot' the heating. I reminded him. Loudly.
    I got banned from the Bun Baron on Lumen. Long story. Short fuse.
    If one more person stops dead at the top of the metro stairs.
    I'm not angry, this is just my face. And my voice. And my week.
    Ref robbed the Herons last night. I've written a letter. Several.
    You looking at me or past me? Fine. Past me. Fine.
    I count to ten. I just count fast.
    They put my rent up and smiled about it. Smiled!`;
  P['small.schemer'] = L`
    Everybody's got a price. Most don't even know theirs. That's the opening.
    I never lie. I arrange facts.
    You'd be surprised what people leave unlocked when they feel important.
    I know a guy who knows a guy. I'm usually the second guy.
    Information's the only thing in {city} that isn't taxed.
    Favour now, favour later. That's the real currency.
    The trick is to let them think it was their idea.
    I don't gamble. I own the table, in spirit.
    Never be the smartest person in the room. Be the one near the door.
    Interesting. Very interesting. No, nothing. Carry on.`;
  P['small.artist'] = L`
    The light on the cannery brick around five. I've painted it forty times and missed.
    Somebody tagged over my favourite mural. With a better one. I'm furious.
    Rustwater's got the cheapest studios and the best rust.
    I sold a piece! To my aunt. It counts.
    The gallery on the Strand wants 'coastal'. I gave them a drowned shopping cart.
    Neon's just paint that's plugged in.
    This whole city's a sketch somebody keeps erasing.
    I can't afford canvas this month, so the series is on cardboard. It's a statement now.
    You've got an interesting face. Don't take that the wrong way.
    Every wall here is either an advert or an argument.`;
  P['small.techie'] = L`
    My Pingo updated overnight and moved every button. Thrilling.
    Helixr's burning money again. I bought more. Don't ask.
    I automated my rent reminder. Now a robot disappoints me weekly.
    The metro app says two minutes. It's been saying that since Tuesday.
    I built a script to track FreshWay prices. The graph is a crime scene.
    Have you seen the new Arcadia Vex? I haven't slept.
    PingPay's fine until you need a human. There are no humans.
    I don't have a favourite keyboard. I have a rotation.
    Everything's a subscription now. I rent my own doorbell.
    Back up your stuff. Nobody listens. Back it up.`;
  P['small.gambler'] = L`
    I'm up overall. If you don't count last month. Or the one before.
    The Heron's third table from the bar runs warm on Thursdays.
    I had the Herons by six. They won by five. By five!
    It's not luck, it's maths with feelings.
    Never chase a loss. I say that a lot. I say it while chasing.
    One good night and I'm square with everybody.
    The slots by the door pay more. That's why they're by the door. Think about it.
    I can quit anytime. I've quit loads of times.
    You feel that? Something's due. I can always tell.
    The house always wins. But the house has never met me on a streak.`;
  P['small.oldtimer'] = L`
    When the canneries ran, you could smell payday from the hills.
    This was all rail yard once. Now it's a place that sells nine-dollar toast.
    I bought my flat for what you'd pay for a sofa now.
    The Exchange bell used to mean something. Now it means lunch.
    I knew old Kessler's father. Hard man. Fair scales.
    Kids call it 'The Glow'. We called it Lumen Street and we were scared of it.
    The ferry used to be a nickel and the captain knew your mother.
    They don't build brick like Saltgate brick anymore. They don't build.
    I've outlasted four mayors and nine landlords.
    Slow down. The city'll still be here. I checked.
    You want to know {city}? Ask who owned the corner before the bank did.`;
  P['small.workaholic'] = L`
    I've got twelve minutes. Eleven. Go.
    I ate lunch standing up over a bin. Efficient.
    Weekends are just Mondays with worse lighting.
    My manager told me to take a holiday. I took a long walk to a meeting.
    Sleep is a negotiation and I'm winning.
    I answer emails on the metro, in the lift and, yes, there too.
    If I stop, I'll notice how tired I am. So.
    Promotion's in spring. I can rest in summer. Of some year.
    {workplace} would fold without me. I need that to be true.
    I'm fine. I'm great. What day is it?`;
  P['small.dreamer'] = L`
    One day I'm going to open a little place on the Strand. Twelve tables. No menu.
    I've got an idea that could change everything. I just need a van.
    I look up at the Heights and think: somebody up there was down here once.
    I've been writing a screenplay since the second mayor.
    Some {time}s the whole city feels like it's about to say yes.
    I keep a jar for the boat. The jar is mostly IOUs to myself.
    What would you do with a million? I've got mine planned to the dollar.
    Everybody here came from somewhere for something. I love that.
    I'm between big breaks.
    You ever stand on the ferry and just pick a window and imagine the life in it?`;
  P['small.joker'] = L`
    My landlord and I have an understanding. I understand he wants money.
    I'm on a seafood diet. I see food, I check my balance, I go home.
    The metro's so slow, I got on single and got off with grandkids.
    I told my bank a joke. They charged me for it.
    They call it Crown Exchange because you exchange your crown for a sandwich.
    I'm not saying it's damp in my flat, but the fish pay rent.
    My car's got two speeds: broken and nearly.
    You hear about the Rustwater restaurant on the moon? No atmosphere. Unlike Rustwater. Which has too much.
    I'd tell you a rent joke but it goes up every time.
    Dress for the job you want. I'm dressed as a man who's lost his job.`;
  P['small.outdoorsy'] = L`
    Tide's turning. You can smell it if you know how.
    I swam off the south pier this morning. Don't tell the harbour patrol.
    There's a heron that fishes by the boardwalk steps at dawn. Regular as a clock.
    The park's the only place in {city} that doesn't want my card.
    I cycle to work. The cars hate me. I'm faster.
    You can see the whole bay from the Heights trail, and nobody charges you. Yet.
    Rain's just weather. People act like it's personal.
    I keep a tomato plant on my fire escape. His name's Gerald.
    One clear {time} and this whole place forgives itself.
    Indoors is where they keep the bills.`;

  /* ================= small talk by job family ================= */
  P['small.job.service'] = L`
    Eight hours on my feet at {workplace}. My shoes filed a complaint.
    Somebody asked me if 'medium' was bigger than 'small'. I said it depends on the day.
    The lunch rush is forty minutes of war and then silence.
    I smile for a living. My face needs a union.
    Tips were good today. Somebody's bonus must've landed.
    I close tonight and open tomorrow. They call it a 'clopen'. I call it a crime.
    You can tell who's worked a counter. They say thank you like they mean it.
    My manager said 'we're a family' and then cut my hours.
    I've made that same order nine hundred times. I dream in it.
    People are nicer when it rains. No idea why.
    If the fryer beeps in my sleep one more time.`;
  P['small.job.retail'] = L`
    Someone tried to return a shirt they were wearing.
    I fold the same table forty times a day. It's a meditation. A bad one.
    Sale starts Monday. Pray for me.
    The till was off by a dollar and we all had to stay and stare at it.
    People put things back on the wrong shelf like they're hiding evidence.
    'Do you work here?' No, I just love the lanyard.
    We had a shoplifter. He came back the next day to complain about the quality.
    Staff discount's the only reason I look this good.
    They play the same eleven songs at {workplace}. I know them better than my family.
    Stock day. My back's already writing its resignation.`;
  P['small.job.trade'] = L`
    I've been in a crawl space since seven. Ask me about wiring. Don't, actually.
    Three cranes on the skyline means I eat this year.
    Foreman says the job's on schedule. Foreman says a lot of things.
    My hands don't wash clean anymore. That's how you know it's a real job.
    Shift horn goes at six and Rustwater empties like a sink.
    The new tower downtown? I put the steel in floor nine. I wave at it.
    Somebody 'fixed' it themselves first. They always do. It's always worse.
    Hard hat, steel toes, bad knees. The full uniform.
    Pay's decent. You earn every cent in your spine.
    You want it cheap, fast or right? Pick two. Nobody picks right.
    Overtime's back at {workplace}. So's my chiropractor.`;
  P['small.job.office'] = L`
    I had a meeting about the number of meetings. We've scheduled a follow-up.
    Somebody microwaved fish on floor twelve. There's been an email.
    I've been 'circling back' since March.
    My whole job is moving numbers from one box to a nicer box.
    The lift at {workplace} has a screen that tells you the weather you can't go out in.
    I get in at eight so I can leave at six and feel bad about it.
    They gave us beanbags instead of raises.
    I don't know what my boss does. I suspect he doesn't either.
    Quarter-end. If I go quiet, I'm under a spreadsheet.
    I replied-all once. Once.
    The view from my desk is another desk.`;
  P['small.job.finance'] = L`
    Market's twitchy. Everyone's pretending to know why.
    I told a client 'long term' and he asked about Thursday.
    When the bell rings at 9:30 you can feel the whole Exchange inhale.
    Rates move a quarter point and my phone melts.
    Half this street is leverage wearing a nice suit.
    I manage other people's money. Mine's mostly a rumour.
    Bonus season. Everyone's suddenly very fond of the boss.
    Never buy the stock the cab driver's excited about. Unless he's right. He was right once.
    I can read a balance sheet like a face. Most of them are lying too.
    There's fear and there's greed and there's lunch. That's the whole job.
    People think it's maths. It's nerves.`;
  P['small.job.medical'] = L`
    Twelve hours at Verity General. I've forgotten what chairs are for.
    Please, I'm begging everyone: stop putting it off until Friday night.
    We had a full board and one working vending machine.
    You learn fast which coffee is medicine and which is just hot.
    I can sleep standing up. It's a clinical skill.
    Somebody thanked me today. Proper thank you. Kept me going six hours.
    Flu's going round Saltgate again. Wash your hands. I mean it.
    The night shift is where you find out who you are.
    Insurance paperwork takes longer than the stitches.
    If you feel off, come in. Brave is not a treatment.`;
  P['small.job.legal'] = L`
    Everyone's innocent until they start talking. So I tell them: stop talking.
    I bill in six-minute blocks. This chat is nearly one.
    Half my work is landlords. The other half is people with landlords.
    Read the lease. Nobody reads the lease. Read it.
    Court was adjourned because the heating broke. Justice is seasonal.
    I've seen what a clean record is worth. Keep yours.
    Never sign anything on a car bonnet.
    A fine today beats a hearing next month. Usually.
    My client swore he was home all night. His car disagreed, on camera.
    If the police want 'a quick chat', it's not quick and it's not a chat.`;
  P['small.job.police'] = L`
    Quiet shift. I don't trust it.
    Lumen Street after two is paperwork with legs.
    Most of the job is knowing which noise matters.
    People think we don't see them jaywalk. We see. We're tired.
    Had three car break-ins in Saltgate this week. Lock your doors.
    I walk this beat every day. I know who's new. Hi.
    Stay out of the yards by the docks after dark. Friendly advice.
    You'd be amazed how many people run when they've done nothing.
    We're short-staffed again. Don't tell the criminals.
    Do me a favour. If you see something, say something. To me, not to the internet.`;
  P['small.job.criminal'] = L`
    I'm in logistics. Let's leave it there.
    Lot of cameras on this block lately. I'm just noticing.
    I do favours for people who don't like paperwork.
    You ask a lot of questions for someone I just met.
    Business is fine. The less it looks like business, the finer.
    I had a regular job once. Terrible hours, no respect, same as now but taxed.
    Certain doors in {district} open if you know the knock.
    I don't know anything about anything. That's my whole CV.
    Somebody's been talking down at the docks. Somebody'll stop.
    You've got steady hands. Just an observation.
    Cops were round Rustwater again. Looking busy.`;
  P['small.job.driver'] = L`
    Took me forty minutes to cross the Exchange. I could've walked it on my hands.
    People tell cab drivers everything. I should charge for the therapy.
    The lights through the Exchange are timed by someone who hates us.
    I know every pothole in Rustwater by name.
    Fuel's up again. Solvane's got us by the tank.
    Bus was full by the second stop. Sardines have it roomier.
    You learn a city by its loading bays.
    Someone left a wedding cake in my back seat once. Whole cake.
    Friday night on Lumen: nobody knows where they live.
    Deliveries to the Heights mean a gate, a camera and no tip.
    I've done two hundred kilometres today and never left {city}.`;
  P['small.job.hospitality'] = L`
    I can tell what you drink by how you sit down.
    We had a table of twelve split the bill twelve ways. With coupons.
    Front desk hears everything. Front desk says nothing.
    A full bar on a Tuesday means somebody got fired or promoted.
    The chef's shouting again. That means it's going well.
    Hotel guests steal the strangest things. Somebody took a lamp.
    Last call is my favourite sentence in the language.
    I've memorised forty cocktails and one way out.
    We're booked solid through the festival. I'll sleep in autumn.
    Good regulars are worth more than good reviews.
    The Halcyon makes us fold the towels into swans. Swans.`;
  P['small.job.creative'] = L`
    I've got a gig Friday at a bar that pays in drinks and exposure.
    The client wants it 'more fun' and also 'more serious'.
    I do tattoos. People bring me the worst ideas with total confidence.
    We played to nine people last night. Eight, the barman left.
    My day job funds my night job, which funds nothing.
    Somebody asked me to work for 'portfolio'. I showed them my landlord's number.
    The venue on Lumen has the best sound and the worst toilets in {city}.
    I designed that billboard on Saltgate. They changed the font. I don't look at it.
    Every film shot here pretends it's somewhere else.
    Art school debt and a good eye. That's my inheritance.`;
  P['small.job.unemployed'] = L`
    I've sent forty applications. I got one reply. It was a survey.
    Between jobs. It's a long 'between'.
    They said I was overqualified, then underqualified, same week.
    The job fair's coming up. I'll be the one with the ironed shirt.
    You'd be amazed how expensive it is to have no money.
    I've got an interview at {biz}. Don't jinx it.
    I know the motel rates by heart. That's not a skill I wanted.
    I walk a lot. It's free and it looks like purpose.
    Savings ran out around the same time as the sympathy.
    If you hear of anything, anything at all, I'm around.
    They laid off half of us by email. With a smiley.`;

  /* ================= small talk by district ================= */
  P['small.district.downtown'] = L`
    Everyone down here walks like they're late for money.
    You can set your watch by the Exchange bell. And your blood pressure.
    Nine dollars for a sandwich, and they call it 'artisan' so you can't complain.
    The towers eat the sun by three o'clock.
    Half these people own the buildings. The other half clean them. They take the same lift.
    Spire puts up another tower every time I blink.
    You can't find a bench in Crown Exchange. Sitting isn't productive.
    I love the lobby at First Verity. Never banked there. Just the marble.
    At six the whole district pours into the metro like a drain.
    Somebody cried in the Drip Theory queue today. Nobody looked up. Markets.
    The suits on this street cost more than the cars on mine.
    At night it's so empty you can hear the traffic lights change.`;
  P['small.district.oldtown'] = L`
    Saltgate's the only place the baker asks about your mother.
    These bricks were here before the banks and they'll be here after.
    You pay less rent and more attention down here.
    There's an alley for every secret in Old Saltgate.
    Kessler's will buy anything. He'll tell you what it's worth, too. Wrongly.
    The tavern's had the same stool for my family for three generations.
    Developers keep sniffing around. We keep the stairs broken on purpose.
    You can still smell the canneries on a damp day. Or it's the drains.
    Everybody knows whose grandfather owned what. And who cheated whom.
    The barber knows more than the newspaper and charges less.
    Fire escapes, laundry lines, somebody's radio. That's the anthem.
    Careful after dark. Not dangerous, exactly. Just... opportunistic.`;
  P['small.district.ent'] = L`
    Come back after sunset. It's a different street. Different species.
    By day Lumen looks like a hangover with shopfronts.
    The bouncers at the big club can smell cheap shoes.
    Nobody on this street is using their real name after ten.
    The Gilded Heron never closes. People go in on Friday and come out in debt.
    Best arcade in {city}'s right there. The claw machine's rigged, the rest is honest.
    You hear the bass before you see the sign.
    Watch your pockets when the clubs let out.
    Late-night noodles on Lumen have saved more lives than Verity General.
    Every band that ever mattered here played the small room first.
    The tattoo place does walk-ins. That's how I got this. Don't ask.
    Neon Mile owns half the strip. The other half owes them.`;
  P['small.district.industrial'] = L`
    Shift horn's the only clock that matters in Rustwater.
    Don't lean on anything down here. It's either wet paint or evidence.
    Best breakfast in the city's a lunch counter by the truck depot. Opens at five.
    The trucks own these streets. You're a guest.
    Longhaul pays on time. That's the nicest thing I can say about them.
    Rent's cheap because your window faces a smokestack.
    The salvage yard's got a dog and a reputation.
    You'll find honest work here, and the other kind next door.
    After dark the yards get busy in a way they don't put on the invoice.
    Everything's rusted but it all still runs. That's the district motto, unofficially.
    Ironworks laid off a line last year. You can still feel it.
    Nobody dresses up for Rustwater. Rustwater doesn't dress up for you.`;
  P['small.district.intl'] = L`
    Forty kitchens in nine blocks. I've eaten at thirty-one. I'm pacing myself.
    You can get any spice on earth here and three that aren't.
    The market's loudest at seven. Bring cash and an opinion.
    My building has nine languages and one working lift.
    The families here came in on the trade ships. Some still have the trunks.
    That bakery sells out by nine. The queue is a community.
    Haggling's a conversation, not a fight. People forget that.
    You haven't been to Tradewinds until someone's aunt has fed you against your will.
    The electronics stall can fix anything Pingo says is unfixable.
    New Year happens about six times a year down here. I go to all of them.
    Every shop sign's hand-painted. You notice once someone tells you.
    The lanterns go up for festivals and somehow never fully come down.`;
  P['small.district.waterfront'] = L`
    The Strand smells like salt, sunscreen and money.
    The boardwalk's free. Everything attached to it isn't.
    You can tell the boat owners. They squint at everything.
    Off season it's all gulls and regret. I prefer it.
    A flat with a bay view costs extra. The bay doesn't see a cent.
    The seafood place by the pier's the real one. The others have napkin swans.
    Sunrise joggers, sunset drinkers. Same people, mostly.
    Halcyon's putting in another resort wing. Where, in the water?
    Bring a jacket. The wind off the bay doesn't care what month it is.
    Kids fish off the south pier for crabs. Best entertainment in {city}.
    At night the lights double in the water. Two cities for the price of one.
    Somebody's yacht is called 'Liquidity'. I think about that a lot.`;
  P['small.district.yards'] = L`
    The Yards was the mill, then it was nothing for twenty years, then it was The Anvil.
    Millbrook's named for the mill. The mill's the arena now. Nobody out there remembers which came first.
    Five nights a week this place is the loudest in the city. The other two you could hear a coin drop.
    I live in Foundry Lofts. On fight night the windows hum.
    Tuesday, Friday, Sunday the Tide play. Thursday's a band. Saturday somebody gets hit.
    Longshot will take your money on anything that happens in that building. Politely.
    Coyle's is where the real boxing is. The arena's just where it gets paid for.
    You want a cheap seat, go to the box office before noon. After that it's the tout or the sofa.
    The Final Bell fills up at ten past ten. Everybody's an expert by half past.
    Ironside patches up the players. They'll look at your knee too, for a price.
    I sell pretzels outside the arena. Game nights pay my rent. Mondays I do my laundry.
    There's a cage court behind the lofts. Kids play there till the lamps come on.`;
  P['small.district.suburb'] = L`
    Millbrook's quiet. People say that like it's an insult.
    We came out here for a garden. Now the garden owns our weekends.
    Everybody waves in Millbrook. Nobody knows anybody's surname.
    It's twenty minutes from everything. That's the pitch and the catch.
    The plaza's got a grocer, a pizza place and a barber. That's a whole life, really.
    You can hear crickets out here. First week, it kept me up.
    Prices on Maple Court went up again. We're rich until we try to move.
    The Griddle knows my order. I find that comforting and slightly worrying.
    Out here a strange car parked for an hour is news.
    Kids ride bikes in the road like it's nineteen-seventy. I like it.
    Tern Point's the dream. Sea out the back door. I walk past it on purpose.
    I used to live over a bar in the Glow. I sleep now. I miss it sometimes.`;
  P['small.district.hills'] = L`
    Up here the hedges have gardeners and the gardeners have assistants.
    Every gate's got a camera. Wave. They like that.
    You don't see people in Aurelia Heights. You see their cars.
    The quiet up here costs about four million.
    The country club has a dress code for the car park.
    Deliveries go round the back. So do most of us.
    They've got a view of the whole city and not one of them looks.
    I counted six pools on one street. One house had two.
    Security drives past every eleven minutes. I've timed it. Idly.
    The exotic car place doesn't put prices up. If you ask, you can't.
    Somebody's dog up here has its own bedroom.
    Walk these streets and tell me you don't start doing the maths.`;

  /* ================= weather / time / economy ================= */
  P['small.weather.clear'] = L`
    Clear sky over the bay. The city almost looks innocent.
    Proper sun for once. Everyone's pretending they've got a personality.
    Good drying day. My whole building's laundry is out.
    You can see the Heights from here today. And they can see us, unfortunately.
    Day like this, even the metro runs on time. Nearly.
    Blue sky, flat water. The gulls are insufferable.
    Weather's too nice. Something's going to cost money.
    Perfect day for a walk and a bad decision.`;
  P['small.weather.cloudy'] = L`
    Grey over the bay again. It suits the brick.
    Can't tell if it's going to rain or just threaten all day.
    Cloud's sitting on the towers like a lid.
    Good thinking weather. Bad everything-else weather.
    The sky's the colour of a bank statement.
    It's not gloomy, it's atmospheric. That's what I tell myself.
    Overcast. The whole city's in soft focus.
    Bring a jacket. That cloud's got plans.`;
  P['small.weather.rain'] = L`
    This rain's got opinions.
    Lumen Street looks its best wet. All that neon on the road.
    My shoes gave up two blocks ago.
    Every awning in {district} has a little community under it right now.
    The gutters on Saltgate can't take it. They never could.
    Rain keeps the tourists in and the rest of us honest.
    I own four umbrellas. They're all at home, together.
    The cabs triple their prices the second it spits.
    Smells like wet pavement and fried onions. That's {city}.
    At least it washes the boardwalk.`;
  P['small.weather.storm'] = L`
    That last one was right over the harbour. Felt it in my teeth.
    Ferry's cancelled. So's my evening.
    Get indoors, would you? This isn't weather, it's a tantrum.
    The cranes in Rustwater are lit up like something out of a film.
    Brightgrid'll be 'investigating an outage' within the hour.
    My windows are doing an impression of a drum kit.
    Whole bay's gone white. You can't see the pier.
    Nobody's out but cops, cabs and idiots. Which are you?
    I love a storm from indoors. I'm not indoors. So.`;
  P['small.weather.fog'] = L`
    Can't see the end of the block. Kind of an improvement.
    Fog off the bay. The foghorn's been at it since four.
    The towers have just... gone. Somebody stole downtown.
    Every streetlight's got a halo. Very holy, for this city.
    Good night for minding your own business.
    You hear footsteps before you see anyone. I don't love it.
    Drive slow. Half of Rustwater's invisible.
    The Strand's all ghosts and joggers in this.`;
  P['small.weather.snow'] = L`
    Snow in {city}. Everybody's forgotten how to walk.
    It's pretty for one hour, then it's a grey argument.
    The Heights look like a postcard. Saltgate looks like a slip hazard.
    Metro's on a 'winter timetable'. That means no timetable.
    Kids are sledging down the hill behind the depot on bin lids.
    My landlord discovers the boiler exists about now.
    First snow, the whole city goes quiet. I'll give it that.
    Boots, scarf, regret. Winter uniform.`;
  P['small.weather.heat'] = L`
    It's too hot to have a personality today.
    The tarmac on Lumen's gone soft. I left a footprint.
    Everyone in my building's on the fire escape. It's a village.
    Brightgrid's begging people to turn the air off. Brightgrid can come and make me.
    The fountain downtown's full of bankers' feet.
    Ice cream cart on the Strand's got a queue to the pier.
    Rustwater in this heat smells like hot pennies.
    Even the gulls are walking.`;
  P['small.time.morning'] = L`
    First coffee hasn't landed yet. Speak slowly.
    Morning rush. Elbows out on the metro.
    The bakery queue's the only line I don't mind.
    Up before the sun. Not by choice.
    Street sweepers and shift workers. The honest hour.
    The whole city smells like toast and exhaust till nine.
    I've been awake twenty minutes and I already owe money.
    Market bell in an hour. You can feel downtown stretching.`;
  P['small.time.afternoon'] = L`
    That dead bit after lunch. The whole city's digesting.
    Three o'clock. Too late to start, too early to stop.
    School's out. Hide your snacks.
    Afternoon sun hits the cannery brick just right about now.
    I'm on my second lunch. Don't judge.
    Deliveries everywhere. Every van double-parked.
    Clock's moving like it's being paid by the hour.
    Market closes at four. Then everybody downtown gets honest.`;
  P['small.time.evening'] = L`
    Signs are coming on down Lumen. Here we go.
    Off shift. Finally. I can feel my own feet again.
    Everybody's walking home with a bag of something.
    Best light of the day, right about now.
    Dinner smells out of every window in Tradewinds. Torture.
    The Exchange empties and the bars fill. Conservation of people.
    This is the hour the city changes its shirt.
    I've got plans tonight. The plans are a sofa.`;
  P['small.time.night'] = L`
    Bit late to be out wandering, isn't it? Says me.
    City's got a different voice this time of night.
    Night bus is in twenty minutes. Or never. One of those.
    The only things open are noodles, casinos and mistakes.
    Keep to the lit side of the street.
    I like it now. You can hear the bay from here.
    Nothing good happens after two. Plenty interesting, though.
    Half the windows are still lit. Who are all these people?`;
  P['small.econ.boom'] = L`
    Everybody's hiring. I got two offers and a compliment.
    My cousin got a raise and a bonus. Nobody's seen him since.
    Shops on the Strand can't keep the expensive stuff in.
    Three new restaurants on my street. In a month!
    Property's going mad. My landlord's grinning. Bad sign.
    People are buying watches like bread.
    Good times. I'm saving, because I remember the other times.
    Even Rustwater's got 'help wanted' signs up.`;
  P['small.econ.recession'] = L`
    Another shop on Saltgate boarded up. That's four this season.
    They cut my hours. Then they cut the person who cut my hours.
    Pennywise is packed. That tells you everything.
    Nobody's buying anything they can't eat.
    Half the Exchange is updating their CV on company time.
    My landlord offered a discount. A discount! It's that bad.
    The 'for lease' signs are the only thing growing.
    If you've got cash, it's a buyer's market. If you've got cash.
    Folks at the job centre are queuing round the block.`;
  P['small.econ.inflation'] = L`
    I paid six dollars for a coffee and nobody was arrested.
    Same bag of shopping, twenty more than last season.
    My pay went up three percent. Rent went up nine. Do the maths. I did. I cried.
    FreshWay's changing price tags faster than I can read them.
    Fuel's up, fares are up, everything's up but me.
    They shrank the Bun Baron burger and kept the price. I measured.
    Money's not what it used to be. Last month, I mean.
    Savings account's losing a race with a loaf of bread.`;
  P['small.econ.normal'] = L`
    Things are ticking along. Rent's due, wages land, repeat.
    Not booming, not bust. Just Tuesday.
    Prices are holding. I don't trust it, but I'll take it.
    Steady work, steady bills. Can't complain. I do, but I can't.
    Market's flat. The Exchange lot look bored.
    Nobody's panicking and nobody's bragging. Healthy, I suppose.
    My landlord hasn't texted in a week. I'm calling that prosperity.
    Shops are open, buses are late. All normal.`;
})();
