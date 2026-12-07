'use strict';
/* English list adapted from https://github.com/dsojevic/profanity-list/blob/main/en.txt
MIT License
Copyright (c) 2021 David Sojevic
Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:
The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
const weights = [2,4,6,8,10,24,28,48,54,80,88,120,130,200,250];
const nicknamePatterns = [".*(?:1488|1m1j|1man1jar|2g1c|2girls1cup|8814|88heil|a55hole|acrotomophile|acrotomophilia|admin|administrator|alabamahotpocket|alabamatunamelt|alaskanpipeline|algophile|algophilia|analassassin|analastronaut|anilingus|apeshit|apotemnophile|apotemnophilia|arsebandit|arsehole|assbandit|asshole|autoerotic|babeland|babybatter|babygravy|babyjuice|ballbatter|ballcuzi|ballgag).*", ".*(?:ballgravy|ballkicking|balllicking|ballsack|ballsucking|bangbros|bangbus|bareback|barelylegal|bastard|bastinado|battyboi|battyboy|bdsm|beaners|beanflicker|beanqueen|beastiality|beavercleaver|beaverlips|beestiality|bellend|bellesa|bestial|bestiality|biatch|bigboobs|bigbreasts|bigcock|bigknockers|bigtits|birdlock|bitch|bitches|blackcock).*", ".*(?:blowjob|blowyourload|bluewaffle|blumpkin|bollocks|boner|bonesmuggler|bootybuffer|bootycall|bostongeorge|breasts|brownieking|browniequeen|brownpiper|brownshower|brownshowers|buddhahead|bufter|bufty|bugger|bukkake|bulldyke|bulletvibe|bulletvibrator|bullshit|bumboy|bumchum|bumdriller|bumholeengineer|bumpilot|bumpirate|bumrider|bumrobber|bumrustler|buttboy).*", ".*(?:buttface|butthole|buttholeengineer|buttpilot|buttpirate|buttrider|buttrobber|buttrustler|bytch|cameljockey|cameljockies|cameltoe|carpetmuncher|chichiman|chickenqueen|childporn|chinaman|chinamen|chingchong|chink|chinks|chinky|chocolaterosebud|cholerophile|cholerophilia|cialis|circlejerk|cishet|cissie|cissy|claustrophile|claustrophilia|clevelandsteamer|clit|clitoris).*", ".*(?:cloverclamp|cloverclamps|clunge|clusterfuck|cock|coimetrophile|coimetrophilia|coprolagnia|coprophile|coprophilia|cornhole|cracka|craftybutcher|creampie|cripples|cumming|cumshot|cumshots|cunnilingus|cunt|cuntboy|cunts|curryboy|currymuncher|dammit|darkey|darkie|darkies|darky|daterape|ddlg|death2|deepthroat|dendrophile|dendrophilia).*", ".*(?:dick|dickgirl|dickhead|dickheads|dildo|dildos|dingleberries|dingleberry|dipsea|dipshit|dirtypillows|dirtysanchez|dishabiliophile|dishabiliophilia|doggiestyle|doggystyle|dogshit|dogstyle|dolcett|dominatrix|dommes|donkeypunch|donutmuncher|donutpuncher|dooncoon|douche|douchebag|downie|dpaction|dryhump|dumbass|dunecoon|dutchrudder|dyke|dykes).*", ".*(?:dystychiphile|dystychiphilia|edgeplay|ejaculate|ejaculated|ejaculating|ejaculation|electroplay|emetophile|emetophilia|eskimotrebuchet|eyetie|fagbomb|faget|fagg|faggets|faggit|faggits|faggot|faggots|faggs|fagot|fags|felch|felching|fellating|fellatio|femalesquirting|figging|fingerbang|fingerbanging|fingered|fingering|finocchio|finoccio).*", ".*(?:finochio|fisted|fisting|footjob|frenchrudder|frogeater|frolicme|frottage|frotting|fucc|fuck|fucken|fucker|fuckers|fuckhead|fuckheads|fuckin|fucking|fucks|fucktard|fucktards|fuckwad|fuckwads|fuckwhit|fuckwit|fuckwits|fudgepacker|fukc|fuking|fukk|futanari|g0die|gangbang|gaysex|gaysian).*", ".*(?:genitals|genitorture|gerontophile|gerontophilia|giantcock|ginjockey|ginjocky|gippo|girlontop|goatcx|goatse|goddamn|goddamned|gokkun|gokun|goldenshower|goldenshowers|golliwog|gollywog|gook|gookeye|gookie|gooks|gooky|goregasm|grayqueen|greaseball|greyqueen|groomer|grope|groupsex|gspot|gtfo|gymbunny|gypo).*", ".*(?:gyppo|handjob|hebe|heeb|heebs|heilhit|heilhitler|heilnazi|heimie|hentai|hickoryswitch|hippophile|hippophilia|hitler|homoerotic|homophobic|honkey|honkeys|honkies|honky|honkys|horny|horseshit|hotcarl|hotrichard|hugecock|humping|hymie|impactplay|incest|incestuous|intercourse|jackass|jackoff|jailbait).*", ".*(?:jellydonut|jerkmate|jerkoff|jesuschrist|jewbag|jewboy|jigaboo|jiggerboo|jizz|juggs|junglebunny|kentuckyklondike|kike|kikes|killall|killmyself|killurself|killyou|killyourself|kinbaku|kittypuncher|knobbing|kunt|kunts|kynophile|kynophilia|kysnow|ladyboy|leatherrestraint|lemonparty|leningradsteamer|lesbo|lesbos|lezzie|lezzies).*", ".*(?:lightinthefedora|lightinthepants|limpwristed|literotica|lovemaking|malesquirting|massivecock|masterb8|masterbate|masturb8|masturbate|masturbating|masturbation|mayonnaisemonkey|mdlb|meatmasseuse|meatspin|menageatrois|menagesatrois|menophile|menophilia|mexicanpancake|midgets|moderator|molest|molester|molesters|mongoloid|monkeyboy|motherf|motherfuck|motherfucker|moundofvenus|mrhands|muffdiver).*", ".*(?:muffdiving|musclemary|mvtube|n1gn0g|n1gnog|nambla|nazi|nazis|necrophil|necrophile|necrophilia|negro|negroes|neonazi|neonazis|nigg|nigga|niggah|niggar|niggas|nigger|niggero|nigglet|nigglets|niggs|nigguh|niglet|niglets|nign0g|nignog|nigro|nimpho|nimphomania|nimphomaniac|nipple).*", ".*(?:nippleclamp|nippleclamps|nipples|nudity|nutten|nympho|nymphomania|nymphomaniac|octopussy|oklahomo|omorashi|onecuptwogirls|onejaroneman|onemanonejar|onlyfans|orgasm|orgasmic|orgasms|paedobear|paedoph|paedophile|paedophilia|painslut|pajeet|pajeets|panties|parthenophile|parthenophilia|pedo|pedobear|pedoph|pedophile|pedophilia|pedos|pegging).*", ".*(?:penis|peterpuffer|petrolsniffer|phagophile|phagophilia|phuck|phuk|pieceofshit|piecesofshit|pikey|pikeys|pissedoff|pissing|pissoff|pisspig|playboy|pleasurechest|pnigerophile|pnigerophilia|pnigophile|pnigophilia|poinephile|poinephilia|ponyboy|ponygirl|ponyplay|poontang|poop|poopchute|poopoo|poopy|porchmonkey|porn|pornhub|porno).*", ".*(?:pornographic|pornography|pornos|pornsite|potatoqueen|proctophile|proctophilia|pubes|punani|punany|pussy|pussypuncher|queaf|queef|quim|racewar|raghead|ragheads|ragingboner|ramenyarmulke|rapeist|raper|rapers|rapey|raping|rapist|rapists|rectum|ret4rd|retard|retarded|retards|reversecowgirl|rhabdophile|rhabdophilia).*", ".*(?:rhypophile|rhypophilia|ricequeen|rimjob|rimming|ringraider|rustytrombone|sandmonkey|sandnigger|santorum|scatophile|scatophilia|schlong|scissoring|scrotum|semen|seplophile|seplophilia|sexslave|sh1t|shavedbeaver|shavedpussy|sheepshagger|shemale|shemales|shibari|shit|shitface|shithead|shitheads|shitty|shlong|shota|shrimping|shyt).*", ".*(?:skittleharvest|skittlesharvest|slanteye|slut|snowballing|sodding|sodoff|sodomise|sodomist|sodomize|sodomy|spastic|spastics|spaz|spazz|spearchucker|spicygringo|splooge|sploogemoose|spooge|spook|stfu|strapon|strappado|suastika|suicide|svastika|swampguinea|swastika|swastikas|switchhitter|taphephile|taphephilia|teabagged|teabagging).*", ".*(?:terrorist|testicle|tgirl|thanatophile|thanatophilia|threesome|throating|throbbingboner|throbbingcock|thumbzilla|timbernigger|titties|titty|topless|tosser|towelhead|towelheads|trannie|trannies|tranny|transbian|traumatophile|traumatophilia|tribadism|tribbing|tubgirl|twat|twogirlsonecup|urethraplay|urophile|urophilia|vagina|venusmound|viagra|vibrator).*", ".*(?:violetwand|vorarephile|vorarephilia|voyeurweb|wagonburner|wank|wanker|waxplay|wetback|wetbacks|wetdream|whigger|whitepower|whitepride|whitesuprem|whore|wigga|wigger|wiitwd|wolfbagging|worldsex|wrappingmen|wrinkledstarfish|xhamster|xnxx|xtube|xvideos|xyrophile|xyrophilia|yellowshower|yellowshowers|zipperhead|zippocat|zoophil|zoophile).*", ".*(?:zoophilia).*", "^[0-9]*(?:anal|anus|arse|ass|autist|beaner|bicon|bloody|boob|christ|cnt|collared|collaring|coon|coons|cracker|crackers|crap|cripple|cum|damn|domination|domme|enby|fag|fck|fuc|fuk|fuq|hadji|haji|hajji|hell|hermie|hoe)[0-9]*$", "^[0-9]*(?:jap|jerk|jesus|kkk|kraut|krauts|kys|leso|midget|mongol|nig|nog|nude|official|paki|pansy|piss|poof|poon|rape|sex|sissy|skeet|snatch|spic|spick|spicks|spics|spunk|support|tits|twink|wog|wogs|wtf)[0-9]*$", "^[0-9]*(?:xxx)[0-9]*$"].map(p=>new RegExp(p));
const nicknameLeet = {'0':'o','1':'i','2':'z','3':'e','4':'a','5':'s','6':'g','7':'t','8':'b','9':'g'};
function nicknameForms(input) {
  const raw=input.toLowerCase();
  const compact=raw.replace(/_/g,'');
  const pieces=[compact,...raw.split('_').filter(Boolean)];
  const forms=new Set();
  for(const piece of pieces){
    for(const base of [piece,piece.replace(/^[0-9]+|[0-9]+$/g,'')]){
      for(const normal of [base,base.replace(/[0-9]/g,c=>nicknameLeet[c]),base.replace(/[0-9]/g,c=>c==='1'?'l':nicknameLeet[c])]){
        forms.add(normal);forms.add(normal.replace(/(.)\1{2,}/g,'$1$1'));forms.add(normal.replace(/(.)\1+/g,'$1'));
      }
    }
  }
  return forms;
}
function nameError(input) {
  if(typeof input!=='string'||! /^[A-Za-z0-9_]{3,16}$/.test(input)) return 'Use 3–16 English letters, numbers or underscores only. No emojis or symbols.';
  if([...nicknameForms(input)].some(s=>nicknamePatterns.some(p=>p.test(s)))) return 'Please choose a different, school-appropriate nickname.';
  return '';
}
function pointsFor(v) { return weights[v-1]; }
function validArray(a,n) { return Array.isArray(a) && a.length===n && a.every(v=>Number.isSafeInteger(v)&&v>=0&&v<=20000); }
function validateRun(data, elapsedMs) {
  const {score,ballsDropped,drops,merges,remaining} = data || {};
  if (!Number.isSafeInteger(score)||score<=0||!Number.isSafeInteger(ballsDropped)||ballsDropped<2||ballsDropped>20000 || !validArray(drops,10)||!validArray(merges,15)||!validArray(remaining,15)) return 'Invalid game totals.';
  if (drops.reduce((a,b)=>a+b,0)!==ballsDropped) return 'Ball count does not match.';
  if (!Number.isFinite(elapsedMs)||elapsedMs<0 || (ballsDropped-1)*500>elapsedMs+15000) return 'Game duration is invalid.';
  let computed=0;
  for(let i=0;i<15;i++) {
    if ((drops[i]||0)+(i?merges[i-1]:0)!==2*merges[i]+remaining[i]) return 'Merge totals do not balance.';
    computed+=merges[i]*weights[i];
  }
  if (computed!==score || score>250*(ballsDropped-1)) return 'Score does not match the merge totals.';
  if (remaining.reduce((a,b)=>a+b,0)===0) return 'Invalid final stack.';
  return '';
}
if(typeof module!=='undefined') module.exports={nameError,validateRun,pointsFor};
else {window.poolNameError=nameError;window.poolValidateRun=validateRun;}
