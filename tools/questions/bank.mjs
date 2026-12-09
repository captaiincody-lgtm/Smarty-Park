// Question bank for Smarty Park (first-grade level). Edit here, then run: node tools/questions/build.mjs
const PI=Math.PI;
let rnd=Math.random;
export function setRandom(f){rnd=f}
const R=n=>Math.floor(rnd()*n);
const rint=(a,b)=>a+R(b-a+1);
const pick=a=>a[R(a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=R(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
/* ================= visual helpers for questions ================= */
const sw=c=>`<span class="sw" style="background:${c}"></span>`;
const blocks=(t,o)=>`<div class="bt">${'<i class="ten"></i>'.repeat(t)}<span class="ones">${'<i class="one"></i>'.repeat(o)}</span></div>`;
function fives(e,n){let s='';for(let i=0;i<n;i+=5)s+=`<span class="five">${e.repeat(Math.min(5,n-i))}</span>`;return s}
function tally(n){let s='',x=14;for(let g=0;g<Math.ceil(n/5);g++){const k=Math.min(5,n-g*5),x0=x;for(let i=0;i<Math.min(k,4);i++){s+=`<line x1="${x}" y1="10" x2="${x}" y2="70"/>`;x+=14}if(k===5)s+=`<line x1="${x0-8}" y1="58" x2="${x0+50}" y2="20"/>`;x+=24}return `<svg viewBox="0 0 ${x} 80" width="${x*1.4}" height="112" stroke="#2b2350" stroke-width="6" stroke-linecap="round">${s}</svg>`}
function clock(h,m){let n='';for(let i=1;i<=12;i++){const a=i*PI/6;n+=`<text x="${(60+Math.sin(a)*41).toFixed(1)}" y="${(66-Math.cos(a)*41).toFixed(1)}" text-anchor="middle" font-size="15" font-weight="700" fill="#2b2350" font-family="Fredoka,sans-serif">${i}</text>`}const ha=((h%12)+m/60)*30,ma=m*6;return `<svg viewBox="0 0 120 120" width="200" height="200"><circle cx="60" cy="60" r="56" fill="#fff" stroke="#ff8a3d" stroke-width="7"/>${n}<line x1="60" y1="60" x2="60" y2="34" stroke="#2b2350" stroke-width="8" stroke-linecap="round" transform="rotate(${ha} 60 60)"/><line x1="60" y1="60" x2="60" y2="15" stroke="#e11d48" stroke-width="4" stroke-linecap="round" transform="rotate(${ma} 60 60)"/><circle cx="60" cy="60" r="5" fill="#2b2350"/></svg>`}
const ZIG=`<svg viewBox="0 0 220 60" width="260" height="72"><polyline points="10,50 40,10 70,50 100,10 130,50 160,10 190,50 210,22" fill="none" stroke="#8b5cf6" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
const WAVE=`<svg viewBox="0 0 220 60" width="260" height="72"><path d="M10 30 Q35 0 60 30 T110 30 T160 30 T210 30" fill="none" stroke="#22b8a6" stroke-width="8" stroke-linecap="round"/></svg>`;
const EM=['🍎','🐸','🍪','⭐','🐟','🧁','🦆','🍓','🎈','🐞'];
const EMN={'🍎':'apples','🐸':'frogs','🍪':'cookies','⭐':'stars','🐟':'fish','🧁':'cupcakes','🦆':'ducks','🍓':'strawberries','🎈':'balloons','🐞':'ladybugs'};

/* ================= question bank ================= */
function mk(q,ans,wr,w,s,say){return {q,c:[String(ans),...wr.map(String)],w,s:s||'',say}}
const nearby=(n,lo)=>shuffle([-2,-1,1,2,3]).map(d=>n+d).filter(v=>v>=(lo||0)&&v!==n).slice(0,3);
const seq=(a,b)=>{const o=[];if(a<b)for(let i=a+1;i<=b;i++)o.push(i);else for(let i=a-1;i>=b;i--)o.push(i);return o.join(', ')};
const NAMES=[['Mia','She'],['Leo','He'],['Zoe','She'],['Max','He'],['Ava','She'],['Sam','He']];
const MATHGEN=[
function add(){const a=rint(2,10),b=rint(1,10),s=a+b,big=Math.max(a,b),sm=Math.min(a,b),e=pick(EM);return mk(`What is ${a} + ${b}?`,s,nearby(s,1),`Start with the bigger number, ${big}, and count up ${sm} more: ${seq(big,s)}. So ${a} + ${b} = ${s}!`,`<span class="grp">${e.repeat(a)}</span><span class="op">+</span><span class="grp">${e.repeat(b)}</span>`)},
function sub(){const a=rint(6,18),b=rint(1,Math.min(9,a-2)),d=a-b,e=pick(EM);return mk(`What is ${a} − ${b}?`,d,nearby(d,0),`Start at ${a} and count back ${b}: ${seq(a,d)}. So ${a} − ${b} = ${d}!`,`<span class="grp">${e.repeat(d)}${`<span class="gone">${e}</span>`.repeat(b)}</span>`)},
function missing(){const a=rint(2,9),b=rint(1,9),s=a+b;return mk(`${a} + ? = ${s}`,b,nearby(b,1),`Count up from ${a} to ${s}: ${seq(a,s)}. That is ${b} jumps! So ${a} + ${b} = ${s}.`,'',`${a} plus what number equals ${s}?`)},
function tens(){const n=rint(11,99),t=Math.floor(n/10),o=n%10,askT=rnd()<.6;return askT?mk(`How many TENS are in ${n}?`,t,nearby(t,0).concat(o!==t?[o]:[]).slice(0,3),`${n} is ${t} tens and ${o} ones. The first number, ${t}, tells us the tens. Look at the ${t} tall blue sticks!`,blocks(t,o)):mk(`How many ONES are in ${n}?`,o,nearby(o,0).concat(o!==t?[t]:[]).slice(0,3),`${n} is ${t} tens and ${o} ones. The last number, ${o}, tells us the ones. Look at the little orange cubes!`,blocks(t,o))},
function compare(){let a=rint(10,99),b=rint(10,99);if(rnd()<.12)b=a;const sign=a>b?'>':a<b?'<':'=';const why=a===b?`${a} and ${b} are exactly the same, so we use the equals sign: ${a} = ${b}.`:`The hungry alligator mouth always opens toward the BIGGER number, because it wants to eat more! ${Math.max(a,b)} is bigger than ${Math.min(a,b)}, so ${a} ${sign} ${b}.`;return mk(`Which sign goes in the box?`,sign,['>','<','='].filter(x=>x!==sign),why,`<span class="big">${a} ⬜ ${b}</span>`,`Which sign goes in the box? ${a}, box, ${b}.`)},
function count(){const n=rint(6,15),e=pick(EM);return mk(`How many ${e} are there?`,n,nearby(n,1),`Let's count them together: ${seq(0,n)}. There are ${n}! Tip: counting in groups of 5 is super fast.`,fives(e,n),`How many ${EMN[e]} are there?`)},
function tenmore(){const n=rint(11,88),more=rnd()<.6,ans=more?n+10:n-10;return mk(`What is 10 ${more?'more':'less'} than ${n}?`,ans,[...new Set([n,more?n+1:n-1,more?n+20:n-20,more?n-10:n+10,n+11,n-11])].filter(v=>v!==ans&&v>=0).slice(0,3),`When you ${more?'add':'take away'} 10, only the TENS number changes — it goes ${more?'up':'down'} by 1. The ones stay the same! ${n} → ${ans}.`)},
function word(){const [nm,pr]=pick(NAMES),T=[
()=>{const a=rint(3,9),b=rint(2,8);return mk(`${nm} has ${a} cookies. ${pr} gets ${b} more. How many cookies now?`,a+b,nearby(a+b,1),`"Gets more" means we ADD. ${a} + ${b} = ${a+b}. Start at ${a} and count up ${b}: ${seq(a,a+b)}. Yum, ${a+b} cookies!`)},
()=>{const a=rint(6,12),b=rint(2,5);return mk(`${a} frogs sat on a log. ${b} frogs jumped into the pond. SPLASH! How many frogs are still on the log?`,a-b,nearby(a-b,0),`Frogs jumped AWAY, so we SUBTRACT. ${a} − ${b} = ${a-b}. Count back from ${a}: ${seq(a,a-b)}.`)},
()=>{const a=rint(5,10),b=rint(1,4);return mk(`A silly puppy stole ${b} of your ${a} socks! How many socks do you have left?`,a-b,nearby(a-b,0),`The puppy took some away, so we SUBTRACT: ${a} − ${b} = ${a-b}. Bad puppy! (But cute.)`)},
()=>{const a=rint(2,8),b=rint(2,8),c=rint(1,4);return mk(`There are ${a} red balloons, ${b} blue balloons, and ${c} yellow balloons. How many balloons in all?`,a+b+c,nearby(a+b+c,1),`Add them all up! ${a} + ${b} = ${a+b}, then ${a+b} + ${c} = ${a+b+c}. That's a lot of balloons!`)}];return pick(T)()},
function time(){const h=rint(1,12),half=rnd()<.5,nx=h%12+1;const ans=half?`${h}:30`:`${h}:00`;const wr=half?[`${h}:00`,`${nx}:30`,`6:${String(h*5%60).padStart(2,'0')}`]:[`${h}:30`,`${nx}:00`,`12:${String(h*5%60).padStart(2,'0')}`];return mk(`What time is it?`,ans,[...new Set(wr)].filter(x=>x!==ans).slice(0,3),half?`The long red hand points down at 6. That means thirty, or "half past." The short hand is halfway past ${h}. So it is ${h}:30!`:`The long red hand points straight up at 12. That means "o'clock." The short hand points at ${h}. So it is ${h} o'clock!`,clock(h,half?30:0))}
];
const MATHSTATIC=[
[`How many sides does a triangle have?`,['3','4','5'],`"Tri" means three! A triangle has 3 sides and 3 corners. Trace one in the air: 1, 2, 3!`,'<span class="big">🔺</span>'],
[`Which shape has NO corners at all?`,['circle','square','triangle'],`A circle is round all the way around. No pointy corners anywhere — smooth like a donut!`],
[`Which one is shaped like a cube?`,['dice 🎲','ball ⚽','ice cream cone 🍦'],`A cube is like a box with 6 flat square sides, just like a dice!`],
[`Which one is shaped like a cylinder?`,['soup can 🥫','dice 🎲','pizza slice 🍕'],`A cylinder has a flat circle on each end and a round side, like a soup can.`],
[`A pizza is cut into 4 equal pieces. What is each piece called?`,['a fourth','a half','a whole'],`When something is cut into 4 equal parts, each part is a fourth. People also call it a quarter. 2 equal parts would be halves.`,'<span class="big">🍕</span>'],
[`You share a cookie equally with 1 friend. You each get...`,['one half','one fourth','the whole cookie'],`Cutting something into 2 equal parts makes halves. You get one half and your friend gets one half. Fair and yummy!`,'<span class="big">🍪</span>'],
[`Sam is taller than Ana. Ana is taller than Bo. Who is the tallest?`,['Sam','Ana','Bo'],`Sam is taller than Ana, and Ana is taller than Bo. So Sam is taller than both of them — Sam is the tallest!`],
[`Count by tens: 10, 20, 30, ___`,['40','31','50'],`Counting by tens means jumping 10 each time: 10, 20, 30, 40! Like counting fingers on lots of hands.`],
[`What number comes right after 109?`,['110','100','200'],`After 109 comes 110! The ones go back to 0 and the tens go up by one: 108, 109, 110.`],
[`Count the tally marks. How many?`,['7','5','6'],`A bundle of 4 lines with a line across means 5. Then 2 more lines: 5, 6, 7!`,tally(7)],
[`Is this true? 5 + 2 = 2 + 5`,['Yes, it is true!','No, it is false!'],`You can add in any order and get the same answer. 5 + 2 = 7 and 2 + 5 = 7. True!`]
];
const READ=[
[`Which word starts with the "sh" sound?`,['ship','chip','tip'],`S and H team up to say "shhh," like when you need to be quiet. Ship starts with sh!`,'',`Which word starts with the shhh sound, like when you say be quiet?`,`The letters S and H team up to make the shhh sound. Shhh, ship! Ship starts with shhh.`],
[`Which word starts like "cheese" 🧀?`,['chair','shoe','tree'],`C and H together say "ch" like a choo-choo train! Cheese and chair both start with ch.`,'',`Which word starts with the same sound as cheese?`,`The letters C and H team up to make the sound at the start of choo choo train. Cheese and chair start with that same sound!`],
[`Which word starts with the "th" sound?`,['thumb','gum','plum'],`To say "th," stick your tongue out just a tiny bit: thhh. Thumb starts with th! 👍`,'',`Which word starts with the same sound as think?`,`The letters T and H make the sound at the start of think. Stick your tongue out just a tiny bit to say it. Thumb starts with that sound too!`],
[`Which word rhymes with CAT?`,['hat','dog','cup'],`Rhyming words end with the same sound. C-AT and H-AT both end with "at"!`,'','',`Rhyming words end with the same sound. Cat and hat both end the same way, like bat and sat!`],
[`Which word rhymes with FROG?`,['log','fish','cake'],`Fr-OG and l-OG both end with "og." Hey, a frog can sit on a log!`,'','',`Frog and log rhyme, because they end with the same sound, just like dog! Hey, a frog can sit on a log!`],
[`What is the middle sound in "bug"?`,['u','a','o'],`Say it slowly: b — u — g. The middle sound is short u, like "uh." Bug!`,'',`What is the middle sound in the word bug?`,`Say it slowly. buh. uh. guh. The middle sound is uh, the short u sound. Bug!`],
[`Add a magic E to "kit." What new word do you get?`,['kite','kitty','kitten'],`The magic E at the end makes the i say its name: "eye." Kit becomes kite! Let's go fly it!`,'','',`The magic E at the end makes the letter I say its name, eye. Kit becomes kite! Let's go fly it!`],
[`Add a magic E to "tap." What new word do you get?`,['tape','tip','tapping'],`The magic E makes the a say its name: "ay." Tap becomes tape!`,'','',`The magic E makes the letter A say its name, ay. Tap becomes tape!`],
[`Find the word "said."`,['said','sand','sad'],`"Said" is a tricky word — it sounds like "sed" but it is spelled s-a-i-d. Tricky!`,'',`Find the word said. Look carefully at the letters!`,`Said is a tricky word. It rhymes with bed, but it is spelled S. A. I. D. Tricky!`,true],
[`Pick the word that fits: "We ___ to the park."`,['went','want','when'],`"We went to the park" makes sense. Went means we already did it. Wheee!`],
[`What goes at the end of a question?`,['a question mark ?','a period .','a comma ,'],`Questions end with a question mark. It looks like a curly ear listening for an answer!`],
[`Which sentence is written correctly?`,['Tom ran fast.','tom ran fast.','Tom ran fast'],`A sentence starts with a capital letter and ends with a mark like a period. "Tom ran fast." has both!`,'','Which sentence is written correctly? Look for the capital letter and the period!','',true],
[`Read: "Pip the pig likes mud. He jumps in the mud every day. Then he takes a bath." What does Pip like?`,['mud','cake','snow'],`The story says "Pip the pig likes mud." Oink! He is a muddy little pig.`],
[`Read: "Max has a red kite. The wind takes it up, up, up! Max smiles." How does Max feel?`,['happy','sad','mad'],`Max smiles, and people smile when they are happy! Clues in the story help us know how characters feel.`],
[`Put "sun" + "flower" together. What word do you get?`,['sunflower','flowersun','sunny'],`Two small words can stick together to make one big word called a compound word. Sun + flower = sunflower! 🌻`],
[`One dog, two ___`,['dogs','doges','dog'],`To make more than one, we often just add an s. One dog, two dogs! Woof woof!`],
[`What is the opposite of HOT?`,['cold','warm','big'],`Opposites are as different as can be. Hot like fire, cold like ice! 🔥🧊`],
[`Clap the word "banana." How many claps?`,['3','2','4'],`Ba — na — na. Three claps! Each clap is called a syllable. 🍌`],
[`Which word starts with the "st" sound?`,['stop','top','sock'],`S and T blend together: sss-t, "st." Stop starts with st! 🛑`,'',`Which word starts with the same sound as star?`,`The letters S and T blend together, like at the start of star. Stop starts with that sound too!`]
];
const SCI=[
[`What makes sound?`,['things that vibrate (wiggle fast)','things that are cold','things that are red'],`Sound happens when something vibrates — wiggles back and forth super fast! Put your hand on your throat and hum. Feel the buzz? That's vibration!`],
[`In a totally dark room with NO light, can you see your toys?`,['No','Yes','Only the red ones'],`We need light to see! Light bounces off things and into our eyes. No light means nothing to see.`],
[`What makes a shadow?`,['something blocking the light','wind blowing','rain falling'],`When something blocks the light, a dark shape appears behind it. That's a shadow! Your body blocks sunlight and makes your shadow.`],
[`Light goes through a clear window. Which one BLOCKS light?`,['a wooden door','clear glass','clear plastic wrap'],`Light can't pass through wood, so a wooden door blocks light. Clear things like glass let light pass through.`],
[`What does a mirror do to light?`,['bounces it back','eats it','makes it cold'],`A mirror is so smooth and shiny that light bounces right back off it. That's how you see yourself!`],
[`What do plants need to grow?`,['water and sunlight','candy and soda','toys and TV'],`Plants need water, sunlight, and air to grow big and strong. No candy needed — plants don't have teeth!`],
[`Which part of a plant drinks water from the soil?`,['roots','flower','leaves'],`Roots grow under the ground and slurp up water like a straw!`],
[`Why does a cactus have pointy spines?`,['to protect it from animals','to tickle people','to brush its hair'],`The spines keep hungry animals from eating the cactus. Ouch! Nature's armor!`],
[`What helps a fish breathe underwater?`,['gills','feathers','fur'],`Fish have gills that take air out of the water. People have lungs, and fish have gills!`],
[`What does a turtle's hard shell do?`,['protects the turtle','plays music','helps it fly'],`A turtle can hide inside its hard shell to stay safe. It's like carrying a house on its back!`],
[`A baby duck grows up to look like...`,['a duck','a cow','a fish'],`Babies grow up to look like their parents. A duckling becomes a duck! Quack!`],
[`Why does a mama bird bring worms to her chicks?`,['to feed them so they grow','to play tag','to make a hat'],`Parents help their babies survive. Mama birds feed their chicks so they can grow big and strong.`],
[`When does the Sun come up in the sky?`,['in the morning','at midnight','never'],`Every day the Sun rises in the morning, moves across the sky, and sets in the evening. It's a pattern!`],
[`When can we see stars?`,['at night','at lunchtime','only on Tuesdays'],`Stars are always in the sky, but the Sun is so bright in the daytime that we can't see them. At night, they twinkle!`],
[`Does the Moon always look the same shape?`,['No, it seems to change','Yes, always a circle','It is always a banana'],`During the month, the Moon looks like a full circle, a half, and a thin smile shape. It's the same Moon — we just see different amounts of its sunny side!`],
[`Which season has the LONGEST days?`,['summer','winter','every season is the same'],`In summer, the Sun stays up for more hours, so there's more daylight to play! In winter, it gets dark earlier.`],
[`What could you use to send a signal to a friend far away?`,['a drum or a flashlight','a pillow','a sandwich'],`A drum makes loud sound and a flashlight makes bright light. Both can send a signal far away! A sandwich just makes you less hungry.`]
];
const SOC=[
[`What is a map?`,['a drawing of a place','a kind of sandwich','a song'],`A map is a drawing that shows what a place looks like from way up high, like a bird looking down!`],
[`On a map, what color usually means water?`,['blue','red','yellow'],`Water like oceans, lakes, and rivers is usually blue on maps. 🌊`],
[`What does a map key tell you?`,['what the pictures on the map mean','how to open a door','what time it is'],`A map key (also called a legend) explains the little pictures. A tiny tree might mean a park!`],
[`A globe is a model of...`,['Earth','the Moon','a soccer ball'],`A globe is a round model of our planet Earth. It shows land and water. 🌍`],
[`Which direction is the opposite of NORTH?`,['south','east','west'],`North and south are opposites. A trick to remember the directions: Never Eat Soggy Waffles — North, East, South, West!`],
[`Why do we have rules?`,['to keep us safe and be fair','to make us bored','to make us sad'],`Rules help everyone stay safe and get a fair turn. Like walking in the hallway so nobody bonks heads!`],
[`Who helps put out fires?`,['a firefighter','a baker','a mail carrier'],`Firefighters are community helpers who put out fires and keep people safe. 🚒`],
[`Who brings letters and packages to your house?`,['a mail carrier','a dentist','a chef'],`Mail carriers deliver letters and packages to homes in the community. 📬`],
[`Which one is a NEED (something you must have to live)?`,['water','a video game','candy'],`Needs are things we must have to live, like water, food, and a home. Wants are fun extras, like games and candy.`],
[`Which one is a GOOD (something you can buy and hold)?`,['an apple','a haircut','a check-up at the doctor'],`Goods are things you can hold, like an apple. Services are jobs people do for you, like cutting your hair.`],
[`What do the 50 stars on the United States flag stand for?`,['the 50 states','50 birthdays','50 cookies'],`The United States has 50 states, and each star stands for one state. 🇺🇸`],
[`Who is the leader of the whole United States?`,['the President','the mayor','the principal'],`The President leads the whole country. A mayor leads a town, and a principal leads a school!`],
[`Long ago, before cars, how did many people travel?`,['by horse and wagon','by airplane','by rocket ship'],`Long ago there were no cars. Many people rode horses or traveled in wagons pulled by horses. 🐴`],
[`What is a community?`,['a group of people who live, work, and play near each other','a kind of bug','a big shoe'],`A community is the people in a place — your neighbors, school, and town all working and playing together.`],
[`You want a turn on the swing. What should you do?`,['wait your turn and ask nicely','push someone off','cry really loudly'],`Good citizens take turns and use kind words. Then everyone gets to have fun!`],
[`How many continents are there on Earth?`,['7','3','100'],`Earth has 7 continents — big pieces of land. We live in North America!`],
[`Putting money in a piggy bank to use later is called...`,['saving','spending','sneezing'],`Saving means keeping money to use later. Oink oink, piggy bank! 🐷`]
];
const ART=[
[`Which are the three PRIMARY colors?`,['red, yellow, blue','green, orange, purple','pink, black, white'],`Red, yellow, and blue are the primary colors. You can mix them to make lots of other colors!`,sw('#ef4444')+' '+sw('#facc15')+' '+sw('#3b82f6')],
[`Red + yellow makes what color?`,['orange','green','purple'],`Red and yellow mix to make orange, like a tasty orange! 🍊`,`${sw('#ef4444')}<span class="op">+</span>${sw('#facc15')}<span class="op">=</span>?`],
[`Blue + yellow makes what color?`,['green','orange','pink'],`Blue and yellow mix to make green, like grass and frogs! 🐸`,`${sw('#3b82f6')}<span class="op">+</span>${sw('#facc15')}<span class="op">=</span>?`],
[`Red + blue makes what color?`,['purple','green','yellow'],`Red and blue mix to make purple, like grapes! 🍇`,`${sw('#ef4444')}<span class="op">+</span>${sw('#3b82f6')}<span class="op">=</span>?`],
[`Which one is a WARM color, like fire and sunshine?`,['orange','blue','green'],`Warm colors are red, orange, and yellow — they remind us of fire and sunshine! 🔥`],
[`Which one is a COOL color, like water and ice?`,['blue','red','orange'],`Cool colors are blue, green, and purple — they remind us of water and ice. Brrr! 🧊`],
[`What kind of line is this?`,['zigzag','wavy','straight'],`This line goes up and down with sharp points, like lightning. That's a zigzag line! ⚡`,ZIG],
[`What kind of line is this?`,['wavy','zigzag','dotted'],`This line goes up and down smoothly, like ocean waves. That's a wavy line! 🌊`,WAVE],
[`What comes next in the pattern?`,['🔵','🔴','🟢'],`The pattern goes red, blue, red, blue, red... so blue comes next! Patterns repeat.`,'🔴🔵🔴🔵🔴❓'],
[`A picture of a person's face is called a...`,['portrait','landscape','sandwich'],`A portrait is art that shows a person. A selfie is a kind of portrait!`],
[`A picture of mountains, trees, and sky is called a...`,['landscape','portrait','sculpture'],`A landscape shows the outdoors, like mountains, fields, and sky. 🏞️`],
[`Art you can walk all the way around, like a statue, is a...`,['sculpture','drawing','painting'],`A sculpture is 3D art. It has height, width, and depth, so you can see it from every side!`],
[`Texture is how something feels. How does a pinecone feel?`,['bumpy','smooth','squishy'],`A pinecone has lots of hard scales, so it feels bumpy and rough. Texture is how things feel!`],
[`In a rainbow, which color comes right after RED?`,['orange','green','purple'],`The rainbow goes red, orange, yellow, green, blue, indigo, violet. Orange comes after red! 🌈`],
[`Red + white makes what color?`,['pink','orange','brown'],`Adding white makes a color lighter. Red + white = pink!`,`${sw('#ef4444')}<span class="op">+</span>${sw('#ffffff')}<span class="op">=</span>?`],
[`Black + white makes what color?`,['gray','brown','blue'],`Mixing black and white makes gray, like an elephant! 🐘`,`${sw('#1f1a3a')}<span class="op">+</span>${sw('#ffffff')}<span class="op">=</span>?`],
[`Wiggly shapes from nature, like leaves and clouds, are called...`,['organic shapes','geometric shapes','robot shapes'],`Organic shapes are curvy and free, like things in nature. Geometric shapes are neat, like squares and triangles.`]
];
const MUS=[
[`Which one makes a HIGH sound?`,['a tiny bird 🐦','a big bear 🐻','a huge drum'],`A tiny bird goes "tweet tweet" up high. A big bear growls down low. High and low is called pitch!`],
[`A lullaby to help a baby sleep should be...`,['soft and slow','loud and fast','silly and screamy'],`Lullabies are soft and slow so babies can relax and fall asleep. Shhh! 👶`],
[`Which instrument do you HIT to play?`,['drum 🥁','flute','trumpet 🎺'],`You hit a drum to make it sound. Drums are percussion instruments. Boom boom!`],
[`Which instrument has strings?`,['guitar 🎸','drum 🥁','trumpet 🎺'],`A guitar has strings you pluck or strum. The strings vibrate to make music!`],
[`Which instrument do you BLOW into?`,['trumpet 🎺','drum 🥁','piano 🎹'],`You blow air into a trumpet to make it toot! Toot toot!`],
[`Which instrument has black and white keys?`,['piano 🎹','guitar 🎸','tambourine'],`A piano has black and white keys that you press to make notes.`],
[`A steady beat is like...`,['a ticking clock','a sneeze','a hiccup'],`A steady beat keeps going the same way — tick, tock, tick, tock — like a clock or your heartbeat!`],
[`In music, a REST means...`,['be quiet for a moment','take a nap','eat a snack'],`A rest is a little moment of silence in music. Shh... then keep going!`],
[`Clap the word "pizza." How many claps?`,['2','1','3'],`Piz — za. Two claps! Yummy rhythm. 🍕`],
[`Which voice should you use in a library?`,['a whisper voice','a shouting voice','a singing voice'],`We use a soft whisper voice in the library so everyone can read quietly. 🤫`],
[`Which one is LOUD?`,['a fire truck siren 🚒','a whisper','a butterfly 🦋'],`A fire truck siren is very loud so everyone can hear it coming! WEE-OO!`],
[`The tempo of a song is how...`,['fast or slow it is','long the singer\'s hair is','yellow it is'],`Tempo means how fast or slow the music goes. A cheetah song would be fast, a sloth song would be slow!`],
[`A group of people singing together is called a...`,['choir','zoo','pizza'],`A choir is a group of singers who sing together. 🎶`]
];
/* ================= quizzes =================
   Each subject has 5+ themed quizzes. An item is:
   [question, [correct, wrong, wrong...], why (Professor Pickles), show-html?, spoken question?, spoken why?, dontReadChoices?]
   Math quizzes draw from generated pools by kind (see build.mjs), plus the listed static items. */
const qz=(name,icon,items)=>({name,icon,items});
const big=e=>`<span class="big">${e}</span>`;
const spell=(word,emoji,wrongs,ctx)=>{const L=word.toUpperCase().split('');const W=word[0].toUpperCase()+word.slice(1);
  return [`Which is the right way to spell this word?`,[word,...wrongs],`${W} is spelled ${L.join(' - ')}. Say each sound as you point to each letter!`,emoji?big(emoji):`<span class="big">🔊</span>`,
  `Which is the right way to spell ${word}${ctx?', as in, '+ctx:''}? Look closely at the letters!`,`${W} is spelled. ${L.join('. ')}. ${W}!`,true]};
const miss=(word,i,emoji,wrongs)=>{const shown=word.slice(0,i)+'_'+word.slice(i+1);const W=word[0].toUpperCase()+word.slice(1);
  return [`What letter is missing?`,[word[i],...wrongs],`The word is ${word}. Say it slowly and listen for each sound. ${W} is spelled ${word.toUpperCase().split('').join(' - ')}.`,`${big(emoji)}<br><span class="big" style="letter-spacing:.2em">${shown}</span>`,
  `What letter is missing in the word ${word}?`,`The word is ${word}. ${W} is spelled. ${word.toUpperCase().split('').join('. ')}.`,true]};
const swatch=(a,b)=>`${sw(a)}<span class="op">+</span>${sw(b)}<span class="op">=</span>?`;

const MATHQ=[
 {name:'Counting Fun',icon:'🔢',kinds:['count'],statics:[7,8,9]},
 {name:'Adding Up',icon:'➕',kinds:['add','missing'],statics:[10]},
 {name:'Taking Away',icon:'➖',kinds:['sub'],statics:[]},
 {name:'Story Problems',icon:'📖',kinds:['word'],statics:[]},
 {name:'Tens & Ones',icon:'🧱',kinds:['tens','tenmore'],statics:[]},
 {name:'Bigger or Smaller',icon:'🐊',kinds:['compare'],statics:[]},
 {name:'Clocks & Shapes',icon:'⏰',kinds:['time'],statics:[0,1,2,3,4,5,6]}
];

const READQ=[
 qz('Letter Teams','🔤',[READ[0],READ[1],READ[2],READ[18],
  [`Which word ends with the letters "ck"?`,['sock','sun','sit'],`C and K team up at the end of short words to make one "k" sound: sock, duck, back!`,'',`Which word ends with the letters C and K?`,`The letters C and K team up at the end of short words to make one k sound. Sock, duck, back!`],
  [`Which word starts with the letters "wh"?`,['whale','wall','fail'],`W and H team up to start question words like what, where and when — and whale! 🐋`,'',`Which word starts with the letters W and H, like the word when?`,`The letters W and H team up to start words like what, where, and when. And whale!`]]),
 qz('Rhymes & Sounds','🎶',[READ[3],READ[4],READ[5],READ[17],
  [`Which word rhymes with CAKE?`,['lake','cup','kite'],`Cake and lake both end with "ake." Rhyming words sound the same at the end!`,'','',`Cake and lake rhyme, because they end the same way. Like bake and snake!`],
  [`What is the FIRST sound in "map"?`,['m','p','a'],`Say it slowly: mmm — a — p. The first sound is "mmm"! 🗺️`,'',`What is the first sound you hear in the word map?`,`Say it slowly. mmm. ah. puh. The first sound is mmm!`]]),
 qz('Magic E & Tricky Words','✨',[READ[6],READ[7],READ[8],READ[9],
  [`Add a magic E to "hop." What new word do you get?`,['hope','hip','hopping'],`The magic E makes the o say its name: "oh." Hop becomes hope!`,'','',`The magic E makes the letter O say its name, oh. Hop becomes hope!`],
  [`Find the word "they."`,['they','then','the'],`"They" is a tricky word: t-h-e-y. It means a group of people, like "They are my friends."`,'',`Find the word they, as in, they are my friends. Look carefully at the letters!`,`They is a tricky word. It is spelled T. H. E. Y. Like, they are my friends.`,true]]),
 qz('Sentences & Words','📝',[READ[10],READ[11],READ[14],READ[15],READ[16],
  [`Which word is a naming word (a noun)?`,['dog','run','happy'],`Nouns name a person, place or thing. A dog is a thing you can see and pet! 🐶`],
  [`Which word is an action word (a verb)?`,['jump','table','blue'],`Verbs are things you can DO. You can jump, but you can't "table"! 🤸`]]),
 qz('Story Time','📚',[READ[12],READ[13],
  [`Read: "Lily has a little red hen. The hen lays an egg every day." What does the hen lay?`,['an egg','a ball','a hat'],`The story says the hen "lays an egg every day." Cluck cluck! 🥚`],
  [`Read: "Ben put on his coat and hat because it was snowing." Why did Ben put on his coat?`,['because it was snowing','because it was hot','because he was sleepy'],`The story tells us why: "because it was snowing." Coats keep us warm! ❄️`],
  [`Read: "First, Mia got a cup. Next, she poured milk. Last, she drank it." What did Mia do FIRST?`,['got a cup','drank the milk','poured milk'],`The word "First" tells us: Mia got a cup. Then she poured, then she drank!`],
  [`Read: "The dog ran fast to get the ball." Who ran?`,['the dog','the ball','the cat'],`The story says "The dog ran fast." The dog is the one who ran! 🐕`]])
];

const SCIQ=[
 qz('Sound & Light','💡',[SCI[0],SCI[1],SCI[2],SCI[3],SCI[4],SCI[16]]),
 qz('Plants','🌱',[SCI[5],SCI[6],SCI[7],
  [`Which part of a plant is usually green and soaks up sunlight?`,['the leaves','the roots','the seeds'],`Leaves are like little solar panels! They soak up sunlight to make food for the plant. 🍃`],
  [`What does a seed need to start growing?`,['water','a toy','a blanket'],`A seed needs water (and warmth) to wake up and start sprouting. 🌱`],
  [`What grows from a seed?`,['a new plant','a rock','a car'],`Plant a seed, give it water and sun, and a brand new plant grows! 🌻`]]),
 qz('Animals','🐾',[SCI[8],SCI[9],SCI[10],SCI[11],
  [`What does a rabbit use its big ears for?`,['hearing danger coming','flying','eating carrots'],`Big ears help rabbits hear foxes and other animals from far away, so they can hop to safety! 🐰`],
  [`What does a caterpillar turn into?`,['a butterfly','a spider','a fish'],`A caterpillar makes a chrysalis, rests inside, and comes out as a butterfly! 🦋`]]),
 qz('Sky & Seasons','🌙',[SCI[12],SCI[13],SCI[14],SCI[15],
  [`What is the Sun?`,['a star','a planet','a big lamp'],`The Sun is a star — the closest star to Earth! That's why it looks so big and bright. ☀️`],
  [`Which season comes after winter?`,['spring','summer','fall'],`The seasons go winter, spring, summer, fall. After winter, flowers bloom in spring! 🌷`]]),
 qz('Weather & Water','🌦️',[
  [`What falls from clouds when it rains?`,['drops of water','sand','leaves'],`Clouds are full of tiny water drops. When they get heavy, they fall as rain! 🌧️`],
  [`What should you wear when it is snowing?`,['a warm coat','a swimsuit','flip-flops'],`Snow is cold! A warm coat, hat and gloves keep your body cozy. 🧤`],
  [`Ice is water that is...`,['frozen','boiling','sleepy'],`When water gets very cold, it freezes and turns into ice! 🧊`],
  [`What tool tells how hot or cold it is outside?`,['a thermometer','a ruler','a spoon'],`A thermometer measures temperature — how hot or cold something is. 🌡️`],
  [`A rainbow can appear when sunlight shines through...`,['raindrops','rocks','trees'],`Sunlight bends inside raindrops and splits into all the colors — that's a rainbow! 🌈`],
  [`What happens to ice cream on a hot day?`,['it melts','it grows','it freezes more'],`Heat makes ice cream melt into a drippy puddle. Eat it fast! 🍦`]])
];

const SOCQ=[
 qz('Maps & Globes','🗺️',[SOC[0],SOC[1],SOC[2],SOC[3],SOC[4],SOC[15]]),
 qz('Community Helpers','🚒',[SOC[6],SOC[7],
  [`Who helps you when you are sick?`,['a doctor','a pilot','a painter'],`Doctors and nurses help sick people feel better. 🩺`],
  [`Who teaches kids at school?`,['a teacher','a baker','a firefighter'],`Teachers help kids learn to read, write and count — like you're doing right now! 🍎`],
  [`Who helps keep people safe and helps when someone is in trouble?`,['a police officer','a chef','a mail carrier'],`Police officers are community helpers who keep people safe. You can ask them for help! 👮`],
  [`Who grows food like corn and wheat?`,['a farmer','a dentist','a librarian'],`Farmers grow the food we eat, like corn, wheat, apples and more. 🚜`]]),
 qz('Good Citizens','🤝',[SOC[5],SOC[14],
  [`What should you do with trash at the park?`,['put it in the trash can','leave it on the grass','throw it in the pond'],`Putting trash in the trash can keeps our parks clean and animals safe. 🗑️`],
  [`Raising your hand in class lets everyone...`,['take turns talking','fall asleep','eat lunch'],`When we raise our hands, everyone gets a turn to talk and be heard. ✋`],
  [`What is a vote?`,['a way for a group to choose','a kind of boat','a dance'],`When we vote, everyone gets to say what they choose, and the choice with the most votes wins. 🗳️`],
  [`Being honest means...`,['telling the truth','being loud','running fast'],`Honest people tell the truth, even when it's hard. That's a super citizen power!`]]),
 qz('Needs, Wants & Money','🛒',[SOC[8],SOC[9],SOC[16],
  [`Which one is a WANT (nice to have, but not needed to live)?`,['a toy robot','food','water'],`A toy robot is fun, but we don't need it to live. Food and water are needs! 🤖`],
  [`A job someone does for you, like cutting hair, is a...`,['service','good','snack'],`A service is work someone does for you. Goods are things you can hold. ✂️`],
  [`Grown-ups work at jobs to earn...`,['money','candy','stickers'],`People earn money at their jobs to buy what they need — and some wants too! 💵`]]),
 qz('Then & Now, USA','🇺🇸',[SOC[10],SOC[11],SOC[12],SOC[13],
  [`Which one is from LONG AGO?`,['a candle lantern','a tablet','a microwave'],`Long ago, before electric lights, people used candles and lanterns to see at night. 🕯️`],
  [`On the Fourth of July, Americans celebrate...`,["the country's birthday",'Halloween','the first day of school'],`July 4th is Independence Day — the birthday of the United States! 🎆`],
  [`The bald eagle is a symbol of...`,['the United States','the ocean','the Moon'],`The bald eagle is the national bird of the United States. It stands for being strong and free! 🦅`]])
];

const ARTQ=[
 qz('Color Mixing','🎨',[ART[0],ART[1],ART[2],ART[3],ART[14],ART[15]]),
 qz('Warm, Cool & Rainbow','🌈',[ART[4],ART[5],ART[13],
  [`Which color comes right after GREEN in the rainbow?`,['blue','red','yellow'],`The rainbow goes red, orange, yellow, green, BLUE, indigo, violet!`],
  [`How many colors are in a rainbow?`,['7','3','20'],`Red, orange, yellow, green, blue, indigo and violet. That's 7 colors! 🌈`],
  [`Which two colors are both WARM colors?`,['red and orange','blue and green','purple and blue'],`Red and orange are warm, like fire and sunshine. Blue, green and purple are cool! 🔥`]]),
 qz('Lines & Shapes','〰️',[ART[6],ART[7],ART[16],
  [`A line that curls round and round like a snail shell is a...`,['spiral','zigzag','straight line'],`A spiral winds around and around, like a snail shell or a lollipop! 🐌`,`<svg viewBox="0 0 100 100" width="110" height="110"><path d="M50 50 m0 -4 a4 4 0 1 1 -4 4 a8 8 0 1 1 8 8 a14 14 0 1 1 -14 -14 a20 20 0 1 1 20 20 a26 26 0 1 1 -26 -26" fill="none" stroke="#ff5fa2" stroke-width="6" stroke-linecap="round"/></svg>`],
  [`A dotted line is made of lots of little...`,['dots','triangles','stars'],`Dot, dot, dot! A dotted line is made of many dots in a row. • • • •`],
  [`A line that goes straight up and down is called...`,['vertical','wavy','curly'],`Vertical lines stand tall, straight up and down, like a flagpole or a tall tree! 📏`]]),
 qz('Patterns & Texture','🧩',[ART[8],ART[12],
  [`What comes next in the pattern?`,['🌙','⭐','☀️'],`The pattern goes star, moon, star, moon, star... so moon comes next!`,'⭐🌙⭐🌙⭐❓','What comes next in the pattern? Star, moon, star, moon, star, and then?','The pattern goes star, moon, star, moon, star. So moon comes next!'],
  [`How does a bunny's fur feel?`,['soft','rough','sticky'],`Bunny fur is soft and fluffy. Soft is a kind of texture! 🐇`],
  [`How does sandpaper feel?`,['rough and scratchy','soft and fluffy','wet'],`Sandpaper is rough and scratchy — it's covered in tiny grains of sand!`],
  [`What comes next in the pattern?`,['🟦','🔺','⭐'],`The pattern is triangle, triangle, square. After two triangles comes a square!`,'🔺🔺🟦🔺🔺🟦🔺🔺❓','What comes next in the pattern? Triangle, triangle, square, triangle, triangle, square, triangle, triangle, and then?','The pattern is triangle, triangle, square. After two triangles comes a square!']]),
 qz('Kinds of Art','🖼️',[ART[9],ART[10],ART[11],
  [`A picture of fruit in a bowl is called a...`,['still life','portrait','cartoon'],`A still life is art of objects that don't move, like fruit, flowers or vases. 🍎🍐`],
  [`Art made by gluing paper scraps together is a...`,['collage','sculpture','song'],`A collage is made by gluing pieces of paper, fabric or pictures together. ✂️`],
  [`Why do artists sign their name on their art?`,['so people know who made it','to make it heavy','to hide it'],`An artist's signature shows everyone who made the art. Sign your drawings too! ✍️`]])
];

const MUSQ=[
 qz('High, Low, Loud, Soft','🔊',[MUS[0],MUS[1],MUS[9],MUS[10],
  [`A big bass drum makes a...`,['low sound','high sound','no sound'],`Big instruments usually make low, deep sounds. BOOM! 🥁`],
  [`A tiny mouse squeak is...`,['high','low','loud like thunder'],`Squeak squeak! Tiny animals often make high sounds. 🐭`]]),
 qz('Instruments','🎺',[MUS[2],MUS[3],MUS[4],MUS[5],
  [`Which instrument do you SHAKE?`,['maracas','piano','trumpet'],`Shake, shake, shake! Maracas have beads inside that rattle. 🪇`],
  [`A violin is played with a...`,['bow','hammer','spoon'],`A bow is a stick with hair on it. Rub it across the strings and the violin sings! 🎻`]]),
 qz('Beat & Rhythm','🥁',[MUS[6],MUS[7],MUS[8],MUS[11],
  [`Clap the word "butterfly." How many claps?`,['3','2','5'],`But — ter — fly. Three claps! 🦋`],
  [`Marching music has a...`,['strong, steady beat','no beat at all','sleepy beat'],`Left, right, left, right! Marching music has a strong, steady beat to march to.`]]),
 qz('Singing & Groups','🎤',[MUS[12],
  [`The person who leads a band or orchestra is the...`,['conductor','janitor','pilot'],`The conductor waves a little stick called a baton to lead the musicians. 🎼`],
  [`A big group playing violins, drums and horns together is an...`,['orchestra','octopus','oven'],`An orchestra is a big group of musicians playing many instruments together!`],
  [`The part of a song that repeats again and again is the...`,['chorus','tempo','rest'],`The chorus is the part that repeats — usually the part everyone sings along to!`],
  [`Two people singing together is a...`,['duet','solo','choir'],`"Du" means two! A duet is two singers. One singer alone is a solo.`],
  [`When you hum, your mouth is...`,['closed','wide open','full of food'],`Hmmmm! You hum with your mouth closed. Try it!`]]),
 qz('Music All Around','🎶',[
  [`What do you use to sing?`,['your voice','your elbow','your shoes'],`Your voice is an instrument you always carry with you! 🎤`],
  [`A song that helps a baby fall asleep is a...`,['lullaby','march','fight song'],`Lullabies are soft, slow songs for bedtime. Rock-a-bye baby... 😴`],
  [`Which instrument makes the LOWEST sound?`,['tuba','flute','whistle'],`The tuba is big and makes deep, low sounds — oom-pah! Flutes and whistles are high.`],
  [`Birds singing in the trees is music from...`,['nature','a radio','a robot'],`Nature makes music too: birds singing, rain pitter-pattering, wind whooshing! 🐦`],
  [`Fast, bouncy music makes many people want to...`,['dance and move','fall asleep','be very still'],`Fast music has lots of energy. Time for a silly dance! 💃`],
  [`A tambourine is in which family?`,['percussion (shake or hit)','strings','brass'],`You shake or tap a tambourine, so it is a percussion instrument, like drums!`]])
];

const SPELLQ=[
 qz('Short A & E','🐱',[spell('cat','🐱',['kat','catt']),spell('hat','🎩',['hatt','hut']),spell('bed','🛏️',['bad','bedd']),spell('ten','🔟',['tin','tenn']),spell('red','🔴',['rad','redd']),spell('pen','🖊️',['pin','penn'])]),
 qz('Short I, O & U','🐷',[spell('pig','🐷',['peg','pigg']),spell('six','6️⃣',['siks','sixx']),spell('dog','🐶',['dawg','dogg']),spell('box','📦',['boks','bocks']),spell('sun','☀️',['son','sunn']),spell('bus','🚌',['buss','bas'])]),
 qz('Letter Teams','🐟',[spell('ship','🚢',['shipp','sip']),spell('fish','🐟',['fich','fiss']),spell('chick','🐤',['chik','shick']),spell('duck','🦆',['duk','dukk']),spell('frog','🐸',['frogg','frag']),spell('star','⭐',['starr','stor'])]),
 qz('Magic E Words','🎂',[spell('cake','🎂',['cak','caik']),spell('bike','🚲',['bik','biek']),spell('bone','🦴',['bon','boan']),spell('kite','🪁',['kit','kyte']),spell('cube','🧊',['cub','kube']),spell('rose','🌹',['ros','roze'])]),
 qz('Tricky Sight Words','👀',[spell('the','',['teh','thee'],'the big dog'),spell('said','',['sed','sayd'],'Mom said hello'),spell('was','',['wuz','woz'],'it was fun'),spell('you','',['yoo','yu'],'I like you'),spell('come','',['cum','kome'],'come and play'),spell('they','',['thay','thei'],'they are friends')]),
 qz('Missing Letters','🔍',[miss('cat',1,'🐱',['o','u']),miss('dog',1,'🐶',['a','i']),miss('sun',1,'☀️',['a','o']),miss('pig',1,'🐷',['a','u']),miss('bed',1,'🛏️',['a','i']),miss('hat',0,'🎩',['b','m'])])
];

const GEOQ=[
 qz('Land & Water','🏝️',[
  [`What is a giant body of salty water called?`,['an ocean','a puddle','a hill'],`Oceans are HUGE and full of salty water. Whales and sharks live there! 🌊`],
  [`Land with water all around it is an...`,['island','ocean','mountain'],`An island is land surrounded by water on every side. 🏝️`],
  [`A very tall, pointy piece of land is a...`,['mountain','lake','river'],`Mountains are the tallest kind of land. Some even have snow on top! 🏔️`],
  [`Water that flows across the land like a long, moving road is a...`,['river','desert','island'],`Rivers flow and flow, often all the way to the ocean.`],
  [`Water with land all around it is a...`,['lake','ocean','island'],`A lake is water with land all around it — the opposite of an island! You can swim or fish in a lake. 🎣`],
  [`A hot, dry place with lots of sand is a...`,['desert','jungle','iceberg'],`Deserts are hot and dry, with lots of sand and cactus plants. 🌵`]]),
 qz('Our Planet','🌍',[
  [`What planet do we live on?`,['Earth','Mars','the Sun'],`We live on planet Earth — the only planet we know of with people! 🌍`],
  [`What shape is the Earth?`,['round like a ball','flat like a pancake','square like a box'],`Earth is round like a giant ball. Astronauts have seen it from space!`],
  [`Does Earth have more land or more water?`,['more water','more land','the same'],`Most of Earth is covered by water — that's why it looks so blue from space!`],
  [`The very big pieces of land on Earth are called...`,['continents','puddles','islands'],`Continents are Earth's biggest pieces of land. There are 7 of them!`],
  [`How many oceans are on Earth?`,['5','1','100'],`Earth has 5 oceans: the Pacific, Atlantic, Indian, Arctic and Southern Oceans.`],
  [`Which is the biggest ocean?`,['the Pacific Ocean','a swimming pool','Lake Michigan'],`The Pacific Ocean is the biggest and deepest ocean on Earth!`]]),
 qz('Where I Live','🏡',[
  [`Which one is the BIGGEST?`,['a country','a city','a house'],`A country is huge! It has lots of cities, and cities have lots of houses.`],
  [`The United States is a...`,['country','city','street'],`The United States of America is a country with 50 states! 🇺🇸`],
  [`A city is a place with lots of...`,['buildings and people','cows and barns','sand and cactus'],`Cities are busy places with tall buildings, lots of people and lots of cars! 🏙️`],
  [`A place in the country with barns and animals is a...`,['farm','mall','airport'],`Farms have barns, fields and animals like cows, pigs and chickens. 🐄`],
  [`Your address tells people...`,['where you live','how old you are','your favorite color'],`Your address has your house number and street, so mail can find you! 🏠`],
  [`Which one is the SMALLEST?`,['your bedroom','your town','your state'],`Your bedroom is inside your house, which is inside your town, which is inside your state!`]]),
 qz('Directions','🧭',[
  [`On most maps, which way is north?`,['up','down','sideways'],`Most maps put north at the top. Up is north!`],
  [`If north is up on a map, which way is south?`,['down','up','left'],`South is the opposite of north. If north is up, south is down!`],
  [`What is the opposite of east?`,['west','north','south'],`East and west are opposites. Remember: Never Eat Soggy Waffles — north, east, south, west!`],
  [`What tool helps you find north?`,['a compass','a spoon','a crayon'],`A compass has a needle that always points north. 🧭`],
  [`A compass rose on a map shows the...`,['directions','flowers','weather'],`A compass rose is a drawing on a map that shows north, south, east and west.`],
  [`The Sun comes up in the morning in the...`,['east','west','under the ground'],`The Sun rises in the east in the morning and sets in the west in the evening. 🌅`]]),
 qz('Around the World','✈️',[
  [`Which animal lives where it is very cold and icy, near the North Pole?`,['polar bear','camel','monkey'],`Polar bears have thick fur and fat to stay warm in the icy Arctic! 🐻‍❄️`],
  [`Kangaroos live in...`,['Australia','Antarctica','the ocean'],`Kangaroos hop around in Australia, a country that is also a continent! 🦘`],
  [`Where do most penguins live?`,['the cold southern part of the world','the desert','the jungle'],`Most penguins live in the southern part of the world, many near icy Antarctica. 🐧`],
  [`Which country is just NORTH of the United States?`,['Canada','Mexico','Japan'],`Canada is our neighbor to the north! 🇨🇦`],
  [`Which country is just SOUTH of the United States?`,['Mexico','Canada','France'],`Mexico is our neighbor to the south! 🇲🇽`],
  [`Where do lots of wild lions live?`,['Africa','Antarctica','the North Pole'],`Many wild lions live on the grassy plains of Africa. Roar! 🦁`]])
];

const SAFEQ=[
 qz('Road Safety','🚦',[
  [`What does a red traffic light mean?`,['stop','go','dance'],`Red means STOP! Cars and people wait until it's safe. 🚦`],
  [`What does a green traffic light mean?`,['go','stop','sleep'],`Green means GO — but still look both ways first!`],
  [`Before you cross the street, you should...`,['stop, look left and right, and listen','run as fast as you can','close your eyes'],`Stop, look left, look right, and listen for cars. Hold a grown-up's hand too! 👀`],
  [`Where is the safest place to cross the street?`,['at a crosswalk','between parked cars','in the middle of the road'],`Crosswalks are the striped places where drivers expect people to cross.`],
  [`When you ride a bike, you should wear a...`,['helmet','crown','swimsuit'],`A helmet protects your head if you fall. Click it on every ride! 🚲`],
  [`In the car, you should always wear your...`,['seat belt','sunglasses','mittens'],`Buckle up! Seat belts keep you safe in the car. Click! 🚗`]]),
 qz('Fire Safety','🚒',[
  [`If you hear a smoke alarm, you should...`,['get out fast and stay out','hide under the bed','go find your toys'],`When the smoke alarm beeps, get outside fast and stay out. Never hide! 🔔`],
  [`If your clothes catch on fire, you should...`,['stop, drop and roll','run around','jump up and down'],`Stop, drop and roll puts out the fire. Cover your face while you roll!`],
  [`Matches and lighters are...`,['only for grown-ups','toys for kids','snacks'],`Matches and lighters are tools for grown-ups only. If you find one, tell a grown-up.`],
  [`In an emergency in the United States, what number do you call?`,['911','411','123'],`9-1-1 is the emergency number. Only call it for a real emergency!`,'','In an emergency in the United States, what number do you call? Is it nine one one, four one one, or one two three?','Nine one one is the emergency number. Only call it for a real emergency!',true],
  [`If there is smoke in a room, you should...`,['stay low and crawl out','stand up tall','open the closet'],`Smoke rises up high, so the air is cleaner down low. Crawl low under the smoke!`],
  [`Firefighters in their big gear are...`,['helpers you can go to','monsters','robots'],`Firefighters may look different in their masks and gear, but they are there to help you!`]]),
 qz('Staying Safe','🛡️',[
  [`If a person you don't know asks you to go somewhere with them, you should...`,['say NO and tell a grown-up you trust','go with them','keep it a secret'],`Say no, get away, and tell a grown-up you trust right away. That's being smart and safe!`],
  [`If you get lost in a store, a good person to ask for help is...`,['a store worker or a mom with kids','nobody','a pigeon'],`Store workers and grown-ups with kids are good helpers. Stay inside the store.`],
  [`Should you tell someone online where you live?`,['no','yes','only if they ask nicely'],`Keep your address private online. Tell a grown-up if someone asks for it.`],
  [`If something makes you feel scared or uncomfortable, you should...`,['tell a grown-up you trust','keep it to yourself','pretend it didn\'t happen'],`Always tell a grown-up you trust, like a parent or teacher. They want to help!`],
  [`Knowing your grown-up's phone number by heart helps if you...`,['get lost','get hungry','get sleepy'],`If you're ever lost, a helper can call your grown-up. Practice saying the number!`],
  [`Which of these is a safe grown-up to ask for help?`,['a teacher','a stranger in a car','a person you just met online'],`Teachers, parents, police officers and other grown-ups you trust are safe helpers.`]]),
 qz('Home Safety','🏠',[
  [`Medicine should only be taken...`,['with a grown-up\'s help','like candy','whenever you want'],`Medicine can look like candy, but it isn't! Only take it when a grown-up gives it to you. 💊`],
  [`If you find something sharp, like a knife, you should...`,['not touch it and tell a grown-up','play with it','hide it in your pocket'],`Sharp things can cut. Leave them alone and tell a grown-up.`],
  [`What should you NEVER put into an electrical outlet?`,['anything — fingers or toys','nothing, it is fine','only crayons'],`Outlets have electricity that can hurt you. Never stick anything in them! ⚡`],
  [`Cleaning sprays under the sink are...`,['not for kids to touch','juice','toys'],`Cleaners can make you very sick. Leave them for grown-ups.`],
  [`Near a swimming pool, you should...`,['walk, not run','run fast','push your friends'],`Pool decks are wet and slippery. Walking keeps you from falling! 🏊`],
  [`Kids should only swim when...`,['a grown-up is watching','they are alone','it is dark'],`Always swim with a grown-up watching. Water safety is super important!`]]),
 qz('Playground & Weather','⛈️',[
  [`The safe way to go down a slide is...`,['sitting down, feet first','head first','standing up'],`Sit down and go feet first so you land safely. Wheee! 🛝`],
  [`On a swing, you should...`,['sit down and hold on with both hands','stand on the seat','let go at the top'],`Sit down and hold on tight with both hands for safe swinging!`],
  [`If you hear thunder while playing outside, you should...`,['go inside','climb a tree','keep playing'],`When thunder roars, go indoors! Lightning can be dangerous. ⚡`],
  [`On a hot, sunny day, you protect your skin with...`,['sunscreen','ketchup','mud'],`Sunscreen protects your skin from sunburn. Don't forget a hat and water too! 🧴`],
  [`When it is very cold outside, you should wear...`,['a hat, gloves and a warm coat','shorts','nothing extra'],`Bundle up! Hats, gloves and coats keep your body warm in the cold. 🧣`],
  [`Someone is still at the bottom of the slide. You should...`,['wait until they move away','slide down anyway','push them'],`Wait until the bottom is clear so nobody gets bumped. Good waiting!`]])
];

const HEALTHQ=[
 qz('Healthy Foods','🥕',[
  [`Which snack is the healthiest?`,['an apple','a candy bar','chips'],`Apples give your body vitamins and energy. Candy is a "sometimes food" — a treat once in a while! 🍎`],
  [`Which drink is best for your body most of the time?`,['water','soda','a milkshake'],`Water is the best drink for your body. It helps everything work! 💧`],
  [`Which food is a vegetable?`,['carrot','cookie','cheese'],`Carrots are vegetables that grow in the ground. Crunch crunch! 🥕`],
  [`Which food is a fruit?`,['banana','bread','egg'],`Bananas are fruits. They are sweet and give you energy! 🍌`],
  [`Eating lots of different colored fruits and veggies helps your body...`,['grow strong and healthy','turn purple','fall asleep'],`Eating a rainbow of fruits and veggies gives your body lots of different vitamins! 🌈`],
  [`Which breakfast gives your body the best start?`,['oatmeal with berries','a plate of donuts','a piece of cake'],`Oatmeal and berries give you long-lasting energy for learning and playing. Donuts are a treat!`]]),
 qz('Food Groups','🍽️',[
  [`Milk, cheese and yogurt help build strong...`,['bones and teeth','hair','eyebrows'],`Dairy foods have calcium, which builds strong bones and teeth! 🥛`],
  [`Which food has protein to help build muscles?`,['beans or eggs','a lollipop','a soda'],`Beans, eggs, fish and meat have protein to help muscles grow. 💪`],
  [`Bread, rice and pasta belong to which food group?`,['grains','fruits','dairy'],`Bread, rice, pasta and oatmeal are grains. They give you energy! 🍞`],
  [`Which food is a dairy food?`,['yogurt','apple','carrot'],`Yogurt is made from milk, so it is a dairy food.`],
  [`On a healthy plate, about half should be...`,['fruits and vegetables','candy','french fries'],`Try to fill half your plate with fruits and veggies! 🥦🍓`],
  [`Which one is a healthy grain?`,['oatmeal','gummy bears','chocolate'],`Oatmeal is a whole grain that keeps you full and gives you energy.`]]),
 qz('Clean & Germ-Free','🧼',[
  [`When should you wash your hands?`,['before eating and after using the bathroom','only on birthdays','never'],`Wash before you eat and after the bathroom to wash germs away! 🧼`],
  [`How long should you scrub your hands with soap?`,['about 20 seconds','1 second','all day'],`Scrub for about 20 seconds — that's like singing "Happy Birthday" two times!`],
  [`When you sneeze, you should cover it with...`,['your elbow','your friend','nothing'],`Sneeze into your elbow so germs don't fly everywhere. Achoo! 🤧`],
  [`How many times a day should you brush your teeth?`,['two times: morning and night','once a year','never'],`Brush in the morning and before bed to keep teeth clean and strong. 🪥`],
  [`You should brush your teeth for about...`,['two minutes','two seconds','two hours'],`Two minutes of brushing gets all your teeth sparkly clean. Try a song!`],
  [`Taking a bath or shower helps keep your body...`,['clean','sticky','muddy'],`Baths wash away dirt and germs. Splish splash! 🛁`]]),
 qz('Strong Body','💪',[
  [`How much sleep do kids your age need each night?`,['about 10 hours or more','1 hour','no sleep'],`Kids need lots of sleep — around 10 or more hours a night — so their brains and bodies can grow! 😴`],
  [`Exercise makes your heart...`,['strong','tiny','purple'],`Running and playing make your heart muscle strong! ❤️`],
  [`Which one is exercise?`,['jumping rope','watching TV','napping'],`Jumping rope gets your body moving. That's exercise!`],
  [`Kids should run, jump and play every day for about...`,['an hour','one minute','never'],`About an hour of active play each day keeps kids healthy and happy!`],
  [`When you play hard and get sweaty, you should drink...`,['water','nothing','syrup'],`Water helps your body cool down when you sweat. Glug glug! 💧`],
  [`Stretching helps your muscles stay...`,['loose and bendy','stiff','asleep'],`Stretching keeps your muscles loose, so you can move and bend easily! 🙆`]]),
 qz('My Amazing Body','🧠',[
  [`What part of your body do you use to smell?`,['your nose','your knee','your hair'],`Your nose smells yummy cookies and stinky socks! 👃`],
  [`Your heart pumps...`,['blood','air','juice'],`Your heart pumps blood all around your body, all day and all night! ❤️`],
  [`Your lungs help you...`,['breathe','walk','see'],`Your lungs fill with air when you breathe in. Take a big breath! 🫁`],
  [`Your bones help your body...`,['stand up and hold its shape','taste food','hear music'],`Bones are like a frame that holds your body up. Without them you'd be floppy!`],
  [`Which sense do you use with your ears?`,['hearing','tasting','smelling'],`Ears are for hearing! 👂`],
  [`How many senses do people have?`,['5','2','10'],`Seeing, hearing, smelling, tasting and touching — that's 5 senses!`]])
];

const FEELQ=[
 qz('Naming Feelings','😊',[
  [`Your friend's balloon popped and he is crying. He probably feels...`,['sad','happy','sleepy'],`Crying is often a sign of feeling sad. A kind friend might say, "Are you okay?" 💙`],
  [`You got a brand new puppy! You probably feel...`,['happy and excited','angry','bored'],`A new puppy is exciting! That bouncy, smiley feeling is happiness. 🐶`],
  [`Someone took your toy without asking. You might feel...`,['mad','sleepy','hungry'],`It's normal to feel mad when someone takes your things. Use your words to tell them!`],
  [`Your tummy feels jumpy before a big test. That feeling is...`,['nervous','silly','full'],`Butterflies in your tummy means you're nervous. Deep breaths can help!`],
  [`A super loud thunder boom might make you feel...`,['scared','proud','sleepy'],`Loud surprises can feel scary. Hugging a grown-up can help you feel safe. ⛈️`],
  [`You finished a hard puzzle all by yourself! You feel...`,['proud','sad','grumpy'],`Proud is the great feeling you get when you work hard and do it! 🧩`]]),
 qz('Calm-Down Tools','🫧',[
  [`When you feel really mad, a good first step is...`,['take slow, deep breaths','throw something','yell at a friend'],`Slow breaths tell your body to calm down. Breathe in... and out... 🌬️`],
  [`Counting slowly to 10 helps you...`,['calm down','get angrier','fall asleep'],`Counting gives your brain a moment to cool off before you choose what to do.`],
  [`It's okay to feel sad. What can help?`,['talking to someone you trust','keeping it all inside forever','being mean'],`Sharing feelings with someone you trust can help you feel better. 💛`],
  [`Which is NOT a good choice when you're angry?`,['hitting','taking deep breaths','asking for help'],`Hitting hurts people. Breathing, talking and asking for help are great choices instead!`],
  [`For belly breathing, you breathe in slowly through your...`,['nose','ears','toes'],`Breathe in through your nose and feel your belly puff up like a balloon! 🎈`],
  [`Hugging a stuffed animal when you're upset can help you feel...`,['calmer','angrier','hungrier'],`Squeezing something soft can help your body relax. 🧸`]]),
 qz('Being a Good Friend','🤗',[
  [`A new kid is sitting all alone at lunch. What could you do?`,['ask them to sit with you','laugh at them','ignore them'],`Inviting someone to sit with you can make their whole day! 🍎`],
  [`Your friend trips and falls down. You should...`,["ask if they're okay and help",'laugh','walk away'],`Checking on a friend shows you care. "Are you okay?" are kind words!`],
  [`Sharing your crayons with a friend is being...`,['kind','mean','sneaky'],`Sharing is a kind thing to do. Your friend will feel happy! 🖍️`],
  [`If you bump into someone by accident, you say...`,['"I\'m sorry!"','"Move!"','nothing'],`Saying sorry shows you care about the other person, even when it was an accident.`],
  [`When someone shares with you, you say...`,['"Thank you!"','"Give me more!"','"Go away!"'],`"Thank you" shows that you noticed their kindness. 💕`],
  [`Taking turns in a game is fair because...`,['everyone gets to play','it makes it shorter','nobody wins'],`When we take turns, everyone gets a chance to have fun!`]]),
 qz('Solving Problems','🧩',[
  [`Two friends both want the red ball. A fair idea is...`,['take turns or use a timer','grab it and run','throw it away'],`Taking turns means both friends get to play with the ball. Fair and fun!`],
  [`If someone is being mean to you, you can...`,['say "Stop, I don\'t like that" and tell a grown-up','be mean back','keep it a secret'],`Use a strong voice and tell a grown-up you trust. You deserve to feel safe!`],
  [`When you make a mistake, you can...`,['say sorry and try again','hide','give up forever'],`Everyone makes mistakes! Saying sorry and trying again is brave.`],
  [`Listening with your whole body means...`,['eyes looking, ears listening, body calm','running around','talking at the same time'],`Good listeners look at the speaker, listen with their ears and keep their bodies calm. 👂`],
  [`You and a friend want to play different games. You could...`,['play one game, then the other','stop being friends','cry loudly'],`Taking turns choosing games is a win-win! 🤝`],
  [`Saying "please" when you ask for something is...`,['polite','rude','silly'],`"Please" and "thank you" are magic manners words! ✨`]]),
 qz('Never Give Up!','🌟',[
  [`When something is hard, you can say: "I can't do it..."`,['YET!','ever','never'],`Adding "yet" means you're still learning. You WILL get it with practice! 💪`],
  [`Mistakes help us...`,['learn','stop trying','get in trouble'],`Every mistake teaches your brain something new. Professor Pickles makes mistakes too!`],
  [`If you don't win a game, a good sport says...`,['"Good game!"','"No fair!"','nothing'],`Good sports say "good game" whether they win or lose. Then play again!`],
  [`Practicing something every day helps your brain...`,['grow stronger','shrink','get bored'],`Your brain is like a muscle — practice makes it stronger! 🧠`],
  [`Asking for help when you're stuck is...`,['a smart thing to do','silly','against the rules'],`Smart learners ask for help. That's how we learn new things!`],
  [`Professor Pickles says: Never give...`,['up!','a sandwich!','a sneeze!'],`Never give up! Keep trying and you'll get there. 🥒`]])
];

const TIMEQ=[
 qz('Days of the Week','📅',[
  [`How many days are in a week?`,['7','5','12'],`Sunday, Monday, Tuesday, Wednesday, Thursday, Friday, Saturday — that's 7 days!`],
  [`What day comes after Monday?`,['Tuesday','Sunday','Friday'],`Monday, then Tuesday! Tuesday comes next.`],
  [`What day comes right before Friday?`,['Thursday','Saturday','Monday'],`Thursday comes right before Friday. Almost the weekend!`],
  [`Saturday and Sunday are called the...`,['weekend','weekday','birthday'],`Saturday and Sunday are the weekend. Many kids don't have school then!`],
  [`If today is Wednesday, tomorrow is...`,['Thursday','Tuesday','Sunday'],`The day after Wednesday is Thursday!`],
  [`What is the first school day of the week?`,['Monday','Saturday','Thursday'],`Monday is usually the first school day of the week.`]]),
 qz('Months & Seasons','🍂',[
  [`How many months are in a year?`,['12','7','30'],`There are 12 months, from January all the way to December!`],
  [`What is the first month of the year?`,['January','June','December'],`January is the first month. Happy New Year! 🎉`],
  [`What month comes right after March?`,['April','May','February'],`March, then April! April showers bring May flowers. 🌧️🌷`],
  [`How many seasons are there?`,['4','2','10'],`Winter, spring, summer and fall — 4 seasons!`],
  [`In many places, which season has snow?`,['winter','summer','spring'],`Winter is the coldest season. Time for snowmen! ⛄`],
  [`In which season do leaves fall off many trees?`,['fall','spring','summer'],`That's why it's called fall! Leaves turn red, orange and yellow, then fall down. 🍁`]]),
 qz('Coins','🪙',[
  [`Which coin is worth 1 cent?`,['penny','nickel','quarter'],`A penny is worth 1 cent. It's the copper-colored coin with Abraham Lincoln on it!`],
  [`Which coin is worth 5 cents?`,['nickel','penny','dime'],`A nickel is worth 5 cents. It's bigger than a penny and a dime!`],
  [`A dime is worth...`,['10 cents','1 cent','100 cents'],`A dime is worth 10 cents, even though it's the smallest coin!`],
  [`A quarter is worth...`,['25 cents','5 cents','10 cents'],`A quarter is worth 25 cents. It's the biggest of these coins.`],
  [`Which coin is the SMALLEST in size?`,['dime','quarter','nickel'],`The dime is the tiniest coin, but it's worth 10 cents — more than a penny or nickel!`],
  [`Which coin is copper-colored (brownish)?`,['penny','dime','quarter'],`Pennies are copper-colored. Nickels, dimes and quarters are silver-colored.`]]),
 qz('Counting Money','💰',[
  [`2 pennies make how many cents?`,['2 cents','5 cents','10 cents'],`Each penny is 1 cent. 1, 2 — that's 2 cents!`],
  [`1 nickel and 1 penny make...`,['6 cents','2 cents','10 cents'],`Start at 5 for the nickel, then count 1 more for the penny: 6 cents!`],
  [`2 dimes make...`,['20 cents','2 cents','12 cents'],`Count by tens: 10, 20. Two dimes make 20 cents!`],
  [`How many pennies make one nickel?`,['5','10','2'],`A nickel is worth 5 cents, so 5 pennies make a nickel!`],
  [`How many pennies make one dime?`,['10','5','100'],`A dime is worth 10 cents, so 10 pennies make a dime!`],
  [`1 dime and 1 nickel make...`,['15 cents','11 cents','6 cents'],`Start at 10 for the dime, then count up 5 for the nickel: 11, 12, 13, 14, 15 cents!`]]),
 qz('Clock Smarts','🕰️',[
  [`How many numbers are on a clock face?`,['12','10','60'],`A clock has the numbers 1 through 12 around the edge. 🕛`],
  [`The SHORT hand on a clock tells the...`,['hour','minute','day'],`The short hand points to the hour. The long hand shows the minutes.`],
  [`The LONG hand on a clock tells the...`,['minutes','hour','month'],`The long hand moves faster and shows the minutes!`],
  [`How many minutes are in one hour?`,['60','12','100'],`There are 60 minutes in an hour. The long hand goes all the way around once!`],
  [`Which one happens in the MORNING?`,['eating breakfast','eating dinner','going to bed'],`Breakfast is the first meal of the day, in the morning! 🥣`],
  [`Which takes longer?`,['watching a movie','a sneeze','a hiccup'],`A movie takes about an hour or two. A sneeze takes one second! Achoo!`]])
];

const SUBJ=[
{id:'math',name:'Math',icon:'🔢',col:'#ff8a3d',math:MATHQ},
{id:'read',name:'Reading',icon:'📖',col:'#ff5fa2',quizzes:READQ},
{id:'spell',name:'Spelling',icon:'✏️',col:'#c2255c',quizzes:SPELLQ},
{id:'sci',name:'Science',icon:'🔬',col:'#16a394',quizzes:SCIQ},
{id:'soc',name:'Social Studies',icon:'🏛️',col:'#3b7cf0',quizzes:SOCQ},
{id:'geo',name:'Geography',icon:'🌎',col:'#2f9e44',quizzes:GEOQ},
{id:'health',name:'Health',icon:'🍎',col:'#74b816',quizzes:HEALTHQ},
{id:'safe',name:'Safety',icon:'🚦',col:'#f03e3e',quizzes:SAFEQ},
{id:'feel',name:'Feelings & Friends',icon:'💛',col:'#cc5de8',quizzes:FEELQ},
{id:'time',name:'Time & Money',icon:'🕒',col:'#0c8599',quizzes:TIMEQ},
{id:'art',name:'Art',icon:'🎨',col:'#8b5cf6',quizzes:ARTQ},
{id:'mus',name:'Music',icon:'🎵',col:'#e0a100',quizzes:MUSQ}
];


export const SP={'m':'mmm','p':'puh','>':'greater than','<':'less than','=':'equals','u':'uh','a':'ah','o':'aw','🔵':'blue','🔴':'red','🟢':'green'};
export function prep(t){return String(t).replace(/<[^>]+>/g,' ').replace(/→/g,' becomes ')
 .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}\u{FE0F}\u{200D}]/gu,'')
 .replace(/\b(\d{1,2}):00\b/g,"$1 o'clock").replace(/\b(\d{1,2}):30\b/g,'$1 thirty').replace(/\b(\d{1,2}):0(\d)\b/g,'$1 oh $2').replace(/\b(\d{1,2}):(\d\d)\b/g,'$1 $2')
 .replace(/\s*−\s*/g,' minus ').replace(/\s\+\s/g,' plus ').replace(/\s=\s/g,' equals ').replace(/\s*[—–]\s*/g,', ')
 .replace(/["“”*]/g,'').replace(/\b(?!TV\b|US\b)([A-Z]{2,})\b/g,w=>w.toLowerCase()).replace(/\s+/g,' ').trim()}

export {SUBJ,MATHGEN,MATHSTATIC};
