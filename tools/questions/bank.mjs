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
function tenmore(){const n=rint(11,88),more=rnd()<.6,ans=more?n+10:n-10;return mk(`What is 10 ${more?'more':'less'} than ${n}?`,ans,[more?n+1:n-1,more?n+20:n+10,more?n-10:n-1],`When you ${more?'add':'take away'} 10, only the TENS number changes — it goes ${more?'up':'down'} by 1. The ones stay the same! ${n} → ${ans}.`)},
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
const SUBJ=[
{id:'math',name:'Math',icon:'🔢',col:'#ff8a3d',bank:[...MATHGEN,...MATHSTATIC]},
{id:'read',name:'Reading',icon:'📖',col:'#ff5fa2',bank:READ},
{id:'sci',name:'Science',icon:'🔬',col:'#16a394',bank:SCI},
{id:'soc',name:'Social Studies',icon:'🗺️',col:'#3b7cf0',bank:SOC},
{id:'art',name:'Art',icon:'🎨',col:'#8b5cf6',bank:ART},
{id:'mus',name:'Music',icon:'🎵',col:'#e0a100',bank:MUS}
];

export const SP={'>':'greater than','<':'less than','=':'equals','u':'uh','a':'ah','o':'aw','🔵':'blue','🔴':'red','🟢':'green'};
export function prep(t){return String(t).replace(/<[^>]+>/g,' ').replace(/→/g,' becomes ')
 .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}\u{FE0F}\u{200D}]/gu,'')
 .replace(/\b(\d{1,2}):00\b/g,"$1 o'clock").replace(/\b(\d{1,2}):30\b/g,'$1 thirty').replace(/\b(\d{1,2}):0(\d)\b/g,'$1 oh $2').replace(/\b(\d{1,2}):(\d\d)\b/g,'$1 $2')
 .replace(/\s*−\s*/g,' minus ').replace(/\s\+\s/g,' plus ').replace(/\s=\s/g,' equals ').replace(/\s*[—–]\s*/g,', ')
 .replace(/["“”*]/g,'').replace(/\b(?!TV\b|US\b)([A-Z]{2,})\b/g,w=>w.toLowerCase()).replace(/\s+/g,' ').trim()}

export {SUBJ,MATHGEN,MATHSTATIC};
