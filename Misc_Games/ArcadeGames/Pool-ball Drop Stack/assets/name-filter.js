'use strict';
const weights = [2,4,6,8,10,24,28,48,54,80,88,120,130,200,250];
// Supplemental strict English nickname screening, also used in the browser.
function nameError(input) {
  if (typeof input !== 'string' || !/^[A-Za-z0-9_]{3,16}$/.test(input)) return 'Use 3–16 letters, numbers or underscores.';
  const raw = input.toLowerCase();
  const norm = raw.replace(/[_]/g,'').replace(/[01345789]/g,c=>({'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','8':'b','9':'g'})[c]);
  const forms = [raw,norm,norm.replace(/(.)\1{2,}/g,'$1$1'),norm.replace(/(.)\1+/g,'$1')];
  const blocked = /fuck|fuk|fck|fuq|fuc|phuck|phuk|shit|sh1t|shyt|bitch|biatch|bytch|cunt|cnt|dick|cock|pussy|puss[yie]|whore|slut|bastard|asshole|a55hole|motherf|nigg|nigga|fagg|fagot|fag|kike|chink|wetback|tranny|retard|dyke|gook|rapist|rap[e][0-9_]|nazi|hitler|kkk|heilhit|porn|hentai|blowjob|handjob|dildo|vagina|penis|testicle|scrotum|semen|cumshot|jizz|titty|titties|boob|killurself|killyourself|kys|suicide|pedoph|paedoph|pedo|molest|terrorist|whitepower|whitesuprem|killyou|killall|death2|death_to|go die|g0die|sexslave|incest|bestial|zoophil|necrophil|childporn|1488|admin|moderator/;
  if (forms.some(s=>blocked.test(s)) || /^(ass|damn|hell|sex|cum|hoe|twat|wank|piss|crap|jerk)([0-9_]*$)/.test(raw)) return 'Please choose a different, school-appropriate nickname.';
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
