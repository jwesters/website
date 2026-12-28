(function(){
"use strict";
const config={apiKey:"AIzaSyAP00RIGw4Jb400CHZ4OgT3s3mr7TjbwRY",authDomain:"pool-ball-drop-stack.firebaseapp.com",projectId:"pool-ball-drop-stack",storageBucket:"pool-ball-drop-stack.firebasestorage.app",messagingSenderId:"590952943646",appId:"1:590952943646:web:6a2db7820504ab21c55e0f"};
let connection;
function timeout(p,ms=12000){let id;return Promise.race([p,new Promise((_,reject)=>id=setTimeout(()=>reject(Error("Connection timed out. Try again.")),ms))]).finally(()=>clearTimeout(id))}
async function connect(){
 if(!connection)connection=(async()=>{
  const base="https://www.gstatic.com/firebasejs/11.10.0/";
  const [a,f,u]=await Promise.all([import(base+"firebase-app.js"),import(base+"firebase-firestore.js"),import(base+"firebase-auth.js")]);
  const app=a.initializeApp(config,"little-mysteries"),db=f.getFirestore(app),auth=u.getAuth(app);
  await auth.authStateReady();if(!auth.currentUser)await u.signInAnonymously(auth);return {f,db,uid:auth.currentUser.uid}
 })().catch(error=>{connection=null;throw error});
 return timeout(connection)
}
const dayKey=(date=new Date())=>String(Math.floor(date.getTime()/86400000));
const dateKey=(date=new Date())=>date.toISOString().slice(0,10);
const collectionPath=day=>["littleMysteriesDaily","v1","days",String(day)];
const forbiddenPatterns=[".*(?:1488|1m1j|1man1jar|2g1c|2girls1cup|8814|88heil|a55hole|acrotomophile|acrotomophilia|admin|alabamahotpocket|alabamatunamelt|alaskanpipeline|algophile|algophilia|analassassin|analastronaut|anilingus|apotemnophile|apotemnophilia|arsebandit|arsehole|assbandit|asshole|autoerotic|babeland|babybatter|babygravy|babyjuice|ballbatter|ballcuzi|ballgag|ballgravy|ballkicking|balllicking|ballsack|ballsucking|bangbros|bangbus).*",".*(?:bareback|barelylegal|bastard|bastinado|battyboi|battyboy|bdsm|beaners|beanflicker|beanqueen|beastiality|beavercleaver|beaverlips|beestiality|bellend|bellesa|bestial|biatch|bigboobs|bigknockers|bigtits|birdlock|bitch|blowjob|blowyourload|bluewaffle|blumpkin|bollocks|boner|bonesmuggler|bootybuffer|bootycall|bostongeorge|breasts|brownieking|browniequeen|brownpiper|brownshower|buddhahead|bufter|bufty|bugger|bukkake).*",".*(?:bulletvibe|bumboy|bumchum|bumdriller|bumholeengineer|bumpilot|bumpirate|bumrider|bumrobber|bumrustler|buttboy|buttface|butthole|buttpilot|buttpirate|buttrider|buttrobber|buttrustler|bytch|cameljockey|cameljockies|cameltoe|carpetmuncher|chichiman|chickenqueen|chinaman|chinamen|chingchong|chink|chocolaterosebud|cholerophile|cholerophilia|cialis|circlejerk|cishet|cissie|cissy|claustrophile|claustrophilia).*",".*(?:clevelandsteamer|clit|cloverclamp|clunge|cock|coimetrophile|coimetrophilia|coprolagnia|coprophile|coprophilia|cornhole|cracka|craftybutcher|creampie|cripples|cumming|cumshot|cunnilingus|cunt|curryboy|currymuncher|dammit|darkey|darkie|darky|daterape|ddlg|death2|deepthroat|dendrophile|dendrophilia|dick|dildo|dingleberries|dingleberry|dipsea|dirtypillows|dirtysanchez|dishabiliophile|dishabiliophilia|doggiestyle).*",".*(?:doggystyle|dogstyle|dolcett|dominatrix|dommes|donkeypunch|donutmuncher|donutpuncher|dooncoon|douche|downie|dpaction|dryhump|dumbass|dunecoon|dutchrudder|dyke|dystychiphile|dystychiphilia|edgeplay|ejaculate|ejaculating|ejaculation|electroplay|emetophile|emetophilia|eskimotrebuchet|eyetie|fagbomb|faget|fagg|fagot|fags|felch|fellating|fellatio|figging|fingerbang|fingered|fingering|finocchio|finoccio|finochio|fisted).*",".*(?:fisting|footjob|frenchrudder|frogeater|frolicme|frottage|frotting|fucc|fuck|fudgepacker|fukc|fuking|fukk|futanari|g0die|gangbang|gaysex|gaysian|genitals|genitorture|gerontophile|gerontophilia|ginjockey|ginjocky|gippo|girlontop|goatcx|goatse|goddamn|gokkun|gokun|goldenshower|golliwog|gollywog|gook|goregasm|grayqueen|greaseball|greyqueen|groomer|grope|groupsex|gspot|gtfo|gymbunny|gypo|gyppo|handjob|hebe|heeb|heilhit).*",".*(?:heimie|hentai|hickoryswitch|hippophile|hippophilia|hitler|homoerotic|homophobic|honkey|honkies|honky|horny|hotcarl|hotrichard|humping|hymie|impactplay|incest|intercourse|jackass|jackoff|jailbait|jellydonut|jerkmate|jerkoff|jesuschrist|jewbag|jewboy|jigaboo|jiggerboo|jizz|juggs|junglebunny|kentuckyklondike|kike|killall|killmyself|killurself|killyou|kinbaku|kittypuncher|knobbing|kunt|kynophile|kynophilia|kysnow|ladyboy).*",".*(?:leatherrestraint|lemonparty|leningradsteamer|lesbo|lezzie|lightinthefedora|lightinthepants|limpwristed|literotica|lovemaking|malesquirting|masterb8|masterbate|masturb8|masturbate|masturbating|masturbation|mayonnaisemonkey|mdlb|meatmasseuse|meatspin|menageatrois|menagesatrois|menophile|menophilia|mexicanpancake|midgets|moderator|molest|mongoloid|monkeyboy|motherf|moundofvenus|mrhands|muffdiver|muffdiving|musclemary).*",".*(?:mvtube|n1gn0g|n1gnog|nambla|nazi|necrophil|negro|nigg|niglet|nign0g|nignog|nigro|nimpho|nipple|nudity|nutten|nympho|oklahomo|omorashi|onecuptwogirls|onejaroneman|onemanonejar|onlyfans|orgasm|paedobear|paedoph|pajeet|panties|parthenophile|parthenophilia|pedo|pegging|penis|peterpuffer|petrolsniffer|phagophile|phagophilia|phuck|phuk|pikey|pissedoff|pissing|pissoff|pisspig|playboy|pleasurechest|pnigerophile|pnigerophilia).*",".*(?:pnigophile|pnigophilia|poinephile|poinephilia|ponyboy|ponygirl|ponyplay|poontang|poop|porchmonkey|porn|potatoqueen|proctophile|proctophilia|pubes|punani|punany|pussy|queaf|queef|quim|racewar|raghead|ramenyarmulke|rapeist|raper|rapey|raping|rapist|rectum|ret4rd|retard|reversecowgirl|rhabdophile|rhabdophilia|rhypophile|rhypophilia|ricequeen|rimjob|rimming|ringraider|rustytrombone|sandmonkey|santorum|scatophile).*",".*(?:scatophilia|schlong|scissoring|scrotum|semen|seplophile|seplophilia|sexslave|sh1t|shavedbeaver|sheepshagger|shemale|shibari|shit|shlong|shota|shrimping|shyt|skittleharvest|skittlesharvest|slanteye|slut|snowballing|sodding|sodoff|sodomise|sodomist|sodomize|sodomy|spastic|spaz|spearchucker|spicygringo|splooge|spooge|spook|stfu|strapon|strappado|suastika|suicide|svastika|swampguinea|swastika|switchhitter|taphephile).*",".*(?:taphephilia|teabagged|teabagging|terrorist|testicle|tgirl|thanatophile|thanatophilia|threesome|throating|thumbzilla|titties|titty|topless|tosser|towelhead|trannie|tranny|transbian|traumatophile|traumatophilia|tribadism|tribbing|tubgirl|twat|twogirlsonecup|urethraplay|urophile|urophilia|vagina|venusmound|viagra|vibrator|violetwand|vorarephile|vorarephilia|voyeurweb|wagonburner|wank|waxplay|wetback|wetdream|whigger).*",".*(?:whitepower|whitepride|whitesuprem|whore|wigga|wigger|wiitwd|wolfbagging|worldsex|wrappingmen|wrinkledstarfish|xhamster|xnxx|xtube|xvideos|xyrophile|xyrophilia|yellowshower|zipperhead|zippocat|zoophil).*"].map(s=>new RegExp(s));
const blockedTokenPattern="anal|anus|arse|ass|autist|beaner|bicon|bloody|boob|christ|cnt|collared|collaring|coon|coons|cracker|crackers|crap|cripple|cum|damn|domination|domme|enby|fag|fck|fuc|fuk|fuq|hadji|haji|hajji|hell|hermie|hoe|jap|jerk|jesus|kkk|kraut|krauts|kys|leso|midget|mongol|nig|nog|nude|official|paki|pansy|piss|poof|poon|rape|sex|sissy|skeet|snatch|spic|spick|spicks|spics|spunk|support|tits|twink|wog|wogs|wtf|xxx";
const wholeToken=new RegExp("^[0-9]*(?:"+blockedTokenPattern+")[0-9]*$");
const underscoreToken=new RegExp("(?:^|.*_)[0-9]*(?:"+blockedTokenPattern+")[0-9]*(?:_.*|$)");
function nameError(name){
 if(typeof name!=="string"||!/^[A-Za-z0-9_]{3,16}$/.test(name))return "Use 3–16 letters, numbers or underscores.";
 let raw=name.toLowerCase(),clean=raw.replace(/_/g,""),leet=raw.replace(/[0-9]/g,x=>"oizeasgtbg"[+x]),leetClean=leet.replace(/_/g,"");
 let validText=s=>!forbiddenPatterns.some(r=>r.test(s))&&!wholeToken.test(s);
 return validText(clean)&&(leetClean===clean||validText(leetClean))&&(raw===clean||!underscoreToken.test(raw))&&(leet===raw||leet===leetClean||!underscoreToken.test(leet))?"":"Please choose another nickname.";
}

function runId(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("")}
async function reserve(day,id,name){
 if(nameError(name))throw Error(nameError(name));
 if(day!==dayKey())throw Error("A new daily case has begun.");
 const {f,db,uid}=await connect(),ref=f.doc(db,...collectionPath(day),"attempts",uid);
 return timeout(f.runTransaction(db,async tx=>{
  let snapshot=await tx.get(ref);
  if(snapshot.exists())return snapshot.data().runId===id&&snapshot.data().name===name;
  tx.set(ref,{name,runId:id,startedAt:f.serverTimestamp()});return true
 }))
}
async function submit(result){
 const {day,runId,name,timeMs}=result;if(nameError(name)||!Number.isInteger(timeMs)||timeMs<1000||timeMs>86400000)throw Error("Invalid daily result.");
 const {f,db,uid}=await connect(),ref=f.doc(db,...collectionPath(day),"scores",uid);
 return timeout(f.runTransaction(db,async tx=>{
  let snapshot=await tx.get(ref);
  if(snapshot.exists()){
   if(snapshot.data().runId===runId)return;throw Error("This day's ranked result is already saved.")
  }
  tx.set(ref,{name,runId,timeMs,achievedAt:f.serverTimestamp()})
 }))
}
async function scores(day){
 const {f,db}=await connect(),q=f.query(f.collection(db,...collectionPath(day),"scores"),f.orderBy("timeMs","asc"),f.limit(10));
 const snapshot=await timeout(f.getDocsFromServer(q));
 return snapshot.docs.map(d=>d.data()).filter(d=>Number.isInteger(d.timeMs)&&d.timeMs>=1000&&d.timeMs<=86400000).map(d=>({name:nameError(d.name)?"Hidden nickname":d.name,timeMs:d.timeMs})).sort((a,b)=>a.timeMs-b.timeMs)
}
window.DailyOnline={dayKey,dateKey,nameError,runId,reserve,submit,scores};
})();
