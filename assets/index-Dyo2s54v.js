(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n)}})();var e=`state`,t=`bell:state:v1`;function n(){try{let e=globalThis.localStorage;if(!e)return null;let t=`__bell_probe__`;return e.setItem(t,`1`),e.removeItem(t),e}catch{return null}}function r(e,t){return new Promise((n,r)=>{let i;try{i=e.open(t,1)}catch(e){r(e);return}i.onupgradeneeded=()=>{let e=i.result;e.objectStoreNames.contains(`kv`)||e.createObjectStore(`kv`)},i.onsuccess=()=>n(i.result),i.onerror=()=>r(i.error||Error(`Could not open IndexedDB`)),i.onblocked=()=>r(Error(`IndexedDB is blocked`))})}function i(e,t,n){return new Promise((r,i)=>{let a;try{a=e.transaction(`kv`,t)}catch(e){i(e);return}let o;try{o=n(a.objectStore(`kv`))}catch(e){i(e);return}let s;o.onsuccess=()=>{s=o.result},a.oncomplete=()=>r(s),a.onerror=()=>i(a.error||Error(`IndexedDB transaction failed`)),a.onabort=()=>i(a.error||Error(`IndexedDB transaction aborted`))})}var a=[`mon`,`tue`,`wed`,`thu`,`fri`,`sat`,`sun`],o={mon:`Monday`,tue:`Tuesday`,wed:`Wednesday`,thu:`Thursday`,fri:`Friday`,sat:`Saturday`,sun:`Sunday`},s={mon:`Mon`,tue:`Tue`,wed:`Wed`,thu:`Thu`,fri:`Fri`,sat:`Sat`,sun:`Sun`};function c(e){return String(e).padStart(2,`0`)}function l(e){return`${e.getFullYear()}-${c(e.getMonth()+1)}-${c(e.getDate())}`}function u(e){if(typeof e!=`string`)return null;let t=/^(\d{4})-(\d{2})-(\d{2})$/.exec(e);if(!t)return null;let n=Number(t[1]),r=Number(t[2]),i=Number(t[3]),a=new Date(n,r-1,i);return a.getFullYear()!==n||a.getMonth()!==r-1||a.getDate()!==i?null:a}function d(e){return u(e)!==null}function f(e){let t=/^(\d{4})-(\d{2})-(\d{2})$/.exec(e);return t?Date.UTC(Number(t[1]),Number(t[2])-1,Number(t[3])):NaN}function p(e,t){let n=f(e),r=f(t);return Number.isNaN(n)||Number.isNaN(r)?NaN:Math.round((r-n)/864e5)}function m(e,t={}){let n=u(e);if(!n)return String(e||``);let{year:r=!0,weekday:i=!1}=t;return new Intl.DateTimeFormat(`en-GB`,{day:`numeric`,month:`short`,...r?{year:`numeric`}:{},...i?{weekday:`short`}:{}}).format(n)}function h(e){let t=/^(\d{1,2}):(\d{2})$/.exec(String(e??``).trim());if(!t)return null;let n=Number(t[1]),r=Number(t[2]);return n>23||r>59?null:n*60+r}function g(e){let t=/^(\d{1,2}):(\d{2})$/.exec(String(e??``).trim());if(!t)return null;let n=Number(t[1]),r=Number(t[2]);return n>23||r>59?null:`${c(n)}:${c(r)}`}function _(e,t){let n=h(e);if(n===null||!Number.isFinite(Number(t)))return null;let r=((n+Number(t))%1440+1440)%1440;return`${c(Math.floor(r/60))}:${c(r%60)}`}function v(e){let t=(Math.round(Number(e))%1440+1440)%1440,n=Math.floor(t/60),r=t%60,i=n<12?`am`:`pm`;return`${n%12==0?12:n%12}:${c(r)} ${i}`}function y(e){let t=h(e);return t===null?``:v(t)}function b(e,t){return`${y(e)} – ${y(t)}`}function x(e,t){let n=l(t),r=function(e){return a[(e.getDay()+6)%7]}(t),i=e.settings||{},s=function(e,t){return(e.holidays||[]).find(e=>e&&e.date===t)||null}(e,n);if(s)return{dateStr:n,weekday:r,kind:`holiday`,key:null,label:s.name||`Holiday`,holidayName:s.name||``};if(!i.schoolDays||!i.schoolDays[r])return{dateStr:n,weekday:r,kind:`off`,key:null,label:`No school`,holidayName:``};if(i.mode===`weekly`)return{dateStr:n,weekday:r,kind:`school`,key:r,label:o[r],holidayName:``};let c=Number(i.rotationMap?i.rotationMap[r]:NaN),u=Number(i.rotationDays)||6;return!Number.isInteger(c)||c<1||c>u?{dateStr:n,weekday:r,kind:`off`,key:null,label:`No school`,holidayName:``}:{dateStr:n,weekday:r,kind:`school`,key:c,label:`Day ${c}`,holidayName:``}}function S(e,t){return(e.freePeriods&&e.freePeriods[t]||[]).filter(e=>Number.isInteger(e)).slice().sort((e,t)=>e-t)}function C(e,t){let n=x(e,t),r=e.settings||{},i=Array.isArray(r.periodTimes)?r.periodTimes:[],a=e.subjects||[],o=new Map(a.map(e=>[e.id,e])),s=e.timetable||{},c=[];if(n.kind===`school`){let e=r.mode===`weekly`?s.weekly:s.rotation;e&&n.key!==null&&e[String(n.key)]&&(c=e[String(n.key)])}let l=new Set(n.kind===`school`?S(e,n.dateStr):[]),u=[];return n.kind===`school`&&i.forEach((e,t)=>{let n=h(e&&e.start),r=h(e&&e.end);if(n===null||r===null||r<=n)return;let i=c[t]??null,a=i&&o.get(i)||null;u.push({number:t+1,start:g(e.start),end:g(e.end),startMin:n,endMin:r,startSec:n*60,endSec:r*60,subjectId:a?a.id:null,subjectName:a?a.name:null,color:a?a.color:null,isFree:l.has(t+1)})}),{...n,periods:u}}var w={state:`after-school`,current:null,next:null,secondsLeft:null,minutesLeft:null,nextInMinutes:null,progress:null};function T(e,t){if(t.kind===`holiday`)return{...w,state:`holiday`};if(t.kind!==`school`)return{...w,state:`off`};let n=t.periods||[];if(!n.length)return{...w,state:`after-school`};let r=e.getHours()*3600+e.getMinutes()*60+e.getSeconds();for(let e=0;e<n.length;e+=1){let t=n[e];if(r>=t.startSec&&r<t.endSec){let i=n.slice(e+1).find(e=>e.startSec>=t.endSec)||null,a=t.endSec-r;return{state:`in-class`,current:t,next:i,secondsLeft:a,minutesLeft:Math.ceil(a/60),nextInMinutes:i?Math.ceil((i.startSec-r)/60):null,progress:(r-t.startSec)/(t.endSec-t.startSec)}}}let i=n.find(e=>e.startSec>r)||null;if(i){let e=r<n[0].startSec?`before-school`:`break`;return{...w,state:e,next:i,nextInMinutes:Math.ceil((i.startSec-r)/60)}}return{...w,state:`after-school`}}function E(e,t){let n=C(e,t);return{plan:n,status:T(t,n),now:t}}function D(e,t,n={}){let{includeToday:r=!1,maxDays:i=60}=n;for(let n=+!r;n<=i;n+=1){let r=new Date(t.getFullYear(),t.getMonth(),t.getDate()+n),i=x(e,r);if(i.kind===`school`)return{date:r,dateStr:l(r),dayInfo:i,inDays:n}}return null}function O(e,t){if(t.state!==`in-class`||!t.current)return``;let n=t.current,r=n.isFree||!n.subjectName?`Free period`:n.subjectName;return`Period ${n.number}, ${r}, ${t.minutesLeft} min left`}function k(e,t,n){let r=new Set(S(e,t));r.has(n)?r.delete(n):r.add(n);let i={...e.freePeriods||{}},a=[...r].sort((e,t)=>e-t);return a.length?i[t]=a:delete i[t],{...e,freePeriods:i}}function A(e){return Math.round((Number(e)+2**-52)*100)/100}function j(e,t){let n=Number(e),r=Number(t);return!Number.isFinite(n)||!Number.isFinite(r)||r<=0||n<0?null:A(n/r*100)}function M(e,t){let n=typeof e==`string`?e.trim():e,r=typeof t==`string`?t.trim():t;if(n===``||n==null||r===``||r==null)return{ok:!1,error:`Enter the marks scored and the total marks.`};let i=Number(n),a=Number(r);return!Number.isFinite(i)||!Number.isFinite(a)?{ok:!1,error:`Marks must be numbers.`}:a<=0?{ok:!1,error:`Total marks must be more than 0.`}:a>1e3?{ok:!1,error:`Total marks must be 1000 or less.`}:i<0?{ok:!1,error:`Marks scored cannot be negative.`}:i>a?{ok:!1,error:`Marks scored cannot be more than the total.`}:{ok:!0,scored:i,total:a,percentage:j(i,a)}}function N(e){if(!e||!e.marks)return!1;let t=Number(e.marks.scored),n=Number(e.marks.total);return Number.isFinite(t)&&Number.isFinite(n)&&n>0&&t>=0}function P(e){return!!(e&&typeof e.date==`string`&&u(e.date))}function ee(e){if(!N(e))return null;let t=Number(e.marks.scored),n=Number(e.marks.total);return{percentage:j(t,n),scored:t,total:n}}function F(e,t=[]){let n=new Map((t||[]).map((e,t)=>[e.id,t])),r=new Map((t||[]).map(e=>[e.id,e])),i=new Map;for(let t of e||[]){if(!N(t))continue;let e=t.subjectId||`__other__`,n=Number(t.marks.scored),r=Number(t.marks.total),a=i.get(e)||{subjectId:e,count:0,sumPct:0,scored:0,total:0};a.count+=1,a.sumPct+=n/r*100,a.scored+=n,a.total+=r,i.set(e,a)}return[...i.values()].map(e=>{let t=r.get(e.subjectId);return{subjectId:e.subjectId,name:t?t.name:`Other`,color:t?t.color:`#64748b`,count:e.count,average:A(e.sumPct/e.count),scored:e.scored,total:e.total}}).sort((e,t)=>(n.get(e.subjectId)??9999)-(n.get(t.subjectId)??9999)||e.name.localeCompare(t.name))}function te(e){let t=0,n=0,r=0;for(let i of e||[])N(i)&&(t+=Number(i.marks.scored),n+=Number(i.marks.total),r+=1);return!r||n<=0?null:{percentage:A(t/n*100),scored:t,total:n,count:r}}function ne(e,t=[],n=5){let r=F(e,t);if(!r.length)return null;let i=r.slice().sort((e,t)=>t.average-e.average||e.name.localeCompare(t.name)).slice(0,n);return{percentage:A(i.reduce((e,t)=>e+t.average,0)/i.length),count:i.length,outOf:n,subjects:i}}function re(e,t){if(!P(e))return{days:null,label:`No date`,status:`none`,startDays:null,endDays:null};let n=p(t,e.date);return n>1?{days:n,label:`in ${n} days`,status:`upcoming`,startDays:n,endDays:n}:n===1?{days:n,label:`Tomorrow`,status:`upcoming`,startDays:1,endDays:1}:n===0?{days:n,label:`Today`,status:`today`,startDays:0,endDays:0}:n===-1?{days:n,label:`Yesterday`,status:`past`,startDays:1,endDays:1}:{days:n,label:`${-n} days ago`,status:`past`,startDays:-n,endDays:-n}}function ie(e,t){let n=e=>P(e)?p(t,e.date)<0:!1;return[...e||[]].sort((e,t)=>{let r=n(e);return r===n(t)?r?(t.date||``).localeCompare(e.date||``)||(t.createdAt||``).localeCompare(e.createdAt||``):(e.date||``).localeCompare(t.date||``)||(e.createdAt||``).localeCompare(t.createdAt||``):r?1:-1})}var ae=`bell-timetable`,oe=`#475569`,I=[`#1d4ed8`,`#b91c1c`,`#047857`,`#6d28d9`,`#c2410c`,`#0f766e`,`#be185d`,`#4d7c0f`,`#4338ca`,`#a21caf`];function se(e,t=oe){return typeof e==`string`&&/^#[0-9a-fA-F]{6}$/.test(e)?e.toLowerCase():t}function L(e,t,n,r){let i=Number(e);return Number.isFinite(i)?Math.min(n,Math.max(t,Math.round(i))):r}function R(e=`id`){return`${e}_${Date.now().toString(36)}${Math.random().toString(36).slice(2,8)}`}function ce(e,t=`08:00`,n=45){let r=L(e,1,12,8),i=L(n,5,240,45),a=g(t)||`08:00`,o=[];for(let e=0;e<r;e+=1){let e=_(a,i);o.push({start:a,end:e}),a=e}return o}function le(e,t){if(!Array.isArray(e)||e.length!==t)return`Set a start and end time for every period.`;for(let n=0;n<t;n+=1){let t=h(e[n]&&e[n].start),r=h(e[n]&&e[n].end);if(t===null||r===null)return`Period ${n+1} needs a valid start and end time.`;if(r<=t)return`Period ${n+1} must end after it starts.`}return null}function ue(e,t){let n=ce(t);return Array.isArray(e)?n.map((t,n)=>{let r=e[n],i=g(r&&r.start),a=g(r&&r.end);return i&&a&&h(a)>h(i)?{start:i,end:a}:t}):n}function z(){let e=[{id:`sub_math`,name:`Mathematics`,color:I[0]},{id:`sub_sci`,name:`Science`,color:I[1]},{id:`sub_eng`,name:`English`,color:I[2]},{id:`sub_sst`,name:`Social Science`,color:I[3]},{id:`sub_hin`,name:`Hindi`,color:I[4]}];return{version:1,setupComplete:!1,settings:{mode:`rotation`,periodsPerDay:8,rotationDays:6,periodTimes:ce(8),schoolDays:{mon:!0,tue:!0,wed:!0,thu:!0,fri:!0,sat:!0,sun:!1},rotationMap:{mon:1,tue:2,wed:3,thu:4,fri:5,sat:6,sun:null},theme:`auto`},subjects:e,timetable:{rotation:{},weekly:{}},freePeriods:{},holidays:[],homework:[],exams:[]}}function de(e){if(!Array.isArray(e))return null;let t=new Set,n=[];for(let r of e){if(!r||typeof r!=`object`)continue;let e=String(r.name??``).trim().slice(0,40);if(!e)continue;let i=typeof r.id==`string`&&r.id.trim()?r.id.trim().slice(0,60):R(`sub`);if(t.has(i)&&(i=R(`sub`)),t.add(i),n.push({id:i,name:e,color:se(r.color,I[n.length%I.length])}),n.length>=40)break}return n.length?n:null}function et(e,t,n){let r={};if(!e||typeof e!=`object`||Array.isArray(e))return r;for(let[i,a]of Object.entries(e)){if(!/^[a-z0-9]{1,12}$/i.test(i)||!Array.isArray(a))continue;let e=[];for(let r=0;r<n;r+=1){let n=a[r];e.push(typeof n==`string`&&t.has(n)?n:null)}r[i]=e}return r}function tt(e,t){let n={};if(!e||typeof e!=`object`||Array.isArray(e))return n;for(let[r,i]of Object.entries(e)){if(!d(r)||!Array.isArray(i))continue;let e=[...new Set(i.map(Number).filter(e=>Number.isInteger(e)&&e>=1&&e<=t))].sort((e,t)=>e-t);e.length&&(n[r]=e)}return n}function nt(e){if(!Array.isArray(e))return[];let t=new Map;for(let n of e)n&&typeof n==`object`&&d(n.date)&&!t.has(n.date)&&t.set(n.date,{date:n.date,name:String(n.name??``).trim().slice(0,60)});return[...t.values()].sort((e,t)=>e.date.localeCompare(t.date))}function rt(e,t,n){if(!Array.isArray(e))return[];let r=[],i=new Set;for(let a of e){if(!a||typeof a!=`object`)continue;let e=String(a.title??``).trim().slice(0,120);if(!e||!d(a.dueDate))continue;let o=typeof a.id==`string`&&a.id?a.id.slice(0,60):R(`hw`);if(i.has(o)&&(o=R(`hw`)),i.add(o),r.push({id:o,subjectId:t.has(a.subjectId)?a.subjectId:null,title:e,dueDate:a.dueDate,notes:String(a.notes??``).trim().slice(0,300),done:a.done===!0,doneAt:a.done===!0&&typeof a.doneAt==`string`?a.doneAt:null,createdAt:typeof a.createdAt==`string`&&a.createdAt?a.createdAt:n}),r.length>=500)break}return r}function it(e,t,n){if(!Array.isArray(e))return[];let r=[],i=new Set;for(let a of e){if(!a||typeof a!=`object`||!d(a.date))continue;let e=typeof a.id==`string`&&a.id?a.id.slice(0,60):R(`ex`);i.has(e)&&(e=R(`ex`)),i.add(e);let o=null;if(a.marks&&typeof a.marks==`object`){let e=Number(a.marks.scored),t=Number(a.marks.total);Number.isFinite(e)&&Number.isFinite(t)&&t>0&&e>=0&&(o={scored:e,total:t})}if(r.push({id:e,subjectId:t.has(a.subjectId)?a.subjectId:null,title:String(a.title??``).trim().slice(0,80)||`Exam`,date:a.date,syllabus:String(a.syllabus??``).trim().slice(0,400),marks:o,createdAt:typeof a.createdAt==`string`&&a.createdAt?a.createdAt:n}),r.length>=300)break}return r}function at(e,t=new Date().toISOString()){let n=z();if(!e||typeof e!=`object`||Array.isArray(e))return n;let r=e.settings&&typeof e.settings==`object`?e.settings:{},i=L(r.periodsPerDay,1,12,n.settings.periodsPerDay),o=L(r.rotationDays,1,6,n.settings.rotationDays),s=r.mode===`weekly`?`weekly`:`rotation`,c={};for(let e of a){let t=r.schoolDays?r.schoolDays[e]:n.settings.schoolDays[e];c[e]=t===void 0?n.settings.schoolDays[e]:!!t}let l={};for(let e of a){let t=r.rotationMap?Number(r.rotationMap[e]):Number(n.settings.rotationMap[e]);l[e]=Number.isInteger(t)&&t>=1&&t<=o?t:null}let u=[`auto`,`light`,`dark`].includes(r.theme)?r.theme:`auto`,d=de(e.subjects)||n.subjects,f=new Set(d.map(e=>e.id)),p=e.timetable&&typeof e.timetable==`object`?e.timetable:{};return{version:1,setupComplete:e.setupComplete===!0,settings:{mode:s,periodsPerDay:i,rotationDays:o,periodTimes:ue(r.periodTimes,i),schoolDays:c,rotationMap:l,theme:u},subjects:d,timetable:{rotation:et(p.rotation,f,i),weekly:et(p.weekly,f,i)},freePeriods:tt(e.freePeriods,i),holidays:nt(e.holidays),homework:rt(e.homework,f,t),exams:it(e.exams,f,t)}}function ot(e,t){let n=[`auto`,`light`,`dark`].includes(t)?t:`auto`;return n===e.settings.theme?e:{...e,settings:{...e.settings,theme:n}}}function st(e,{subjectId:t,title:n,dueDate:r,notes:i=``},a=new Date().toISOString()){let o=String(n??``).trim().slice(0,120);if(!o||!d(r))return e;let s={id:R(`hw`),subjectId:e.subjects.some(e=>e.id===t)?t:null,title:o,dueDate:r,notes:String(i??``).trim().slice(0,300),done:!1,doneAt:null,createdAt:a};return{...e,homework:[...e.homework,s]}}function ct(e,t,n=new Date().toISOString()){let r=!1,i=e.homework.map(e=>e.id===t?(r=!0,{...e,done:!e.done,doneAt:e.done?null:n}):e);return r?{...e,homework:i}:e}function lt(e,{subjectId:t,title:n,date:r,syllabus:i=``},a=new Date().toISOString()){if(!d(r))return e;let o={id:R(`ex`),subjectId:e.subjects.some(e=>e.id===t)?t:null,title:String(n??``).trim().slice(0,80)||`Exam`,date:r,syllabus:String(i??``).trim().slice(0,400),marks:null,createdAt:a};return{...e,exams:[...e.exams,o]}}function ut(e,t,n,r){let i=M(n,r);if(!i.ok)return e;let a=!1,o=e.exams.map(e=>e.id===t?(a=!0,{...e,marks:{scored:i.scored,total:i.total}}):e);return a?{...e,exams:o}:e}function dt(e,{date:t,name:n=``}){if(!d(t)||e.holidays.some(e=>e.date===t))return e;let r=[...e.holidays,{date:t,name:String(n??``).trim().slice(0,60)}].sort((e,t)=>e.date.localeCompare(t.date));return{...e,holidays:r}}function en(e,t){let n=t.mode===`weekly`?`weekly`:`rotation`,r=L(t.periodsPerDay,1,12,e.settings.periodsPerDay),i=L(t.rotationDays,1,6,6);if(le(t.periodTimes,r))return null;let o={};for(let e of a)o[e]=!!(t.schoolDays&&t.schoolDays[e]);if(!a.some(e=>o[e]))return null;let s={};for(let e of a){let r=o[e]&&n===`rotation`?Number(t.rotationMap&&t.rotationMap[e]):NaN;s[e]=Number.isInteger(r)&&r>=1&&r<=i?r:null}if(n===`rotation`&&!a.some(e=>o[e]&&s[e]))return null;let c=[],l=new Set;for(let e of Array.isArray(t.subjects)?t.subjects:[]){if(!e)continue;let t=String(e.name??``).trim().slice(0,40);if(!t)continue;let n=typeof e.id==`string`&&e.id?e.id.slice(0,60):R(`sub`);l.has(n)&&(n=R(`sub`)),l.add(n),c.push({id:n,name:t,color:se(e.color,I[c.length%I.length])})}if(!c.length)return null;let u=new Set(c.map(e=>e.id)),d=(e,t)=>{let n={};for(let i of t){let t=e&&e[i];n[i]=Array.from({length:r},(e,n)=>Array.isArray(t)&&u.has(t[n])?t[n]:null)}return n},f=e.timetable;if(n===`rotation`)f={rotation:d(t.rotation,Array.from({length:i},(e,t)=>String(t+1))),weekly:e.timetable.weekly};else{let n=d(t.weekly,a.filter(e=>o[e]));f={rotation:e.timetable.rotation,weekly:n}}return{...e,setupComplete:!0,settings:{...e.settings,mode:n,periodsPerDay:r,rotationDays:i,periodTimes:t.periodTimes.map(e=>({start:g(e.start),end:g(e.end)})),schoolDays:o,rotationMap:s},subjects:c,timetable:f}}function tn(e){let t=[],n=Number(e.periodsPerDay);if(!Number.isInteger(n)||n<1||n>12)t.push(`Pick between 1 and 12 periods per day.`);else{let r=le(e.periodTimes,n);r&&t.push(r)}let r=a.filter(t=>e.schoolDays&&e.schoolDays[t]);if(r.length||t.push(`Tick at least one school day.`),(e.subjects||[]).filter(e=>e&&String(e.name||``).trim()).length||t.push(`Add at least one subject with a name.`),e.mode!==`weekly`){let n=r.filter(t=>Number(e.rotationMap&&e.rotationMap[t])>=1);r.length&&!n.length&&t.push(`Map at least one school day to a rotation day.`)}return t}function B(e,t=``){return`<svg class="icon ${t}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${e}</svg>`}var V={bell:B(`<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>`),sun:B(`<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>`),check:B(`<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>`),award:B(`<circle cx="12" cy="8" r="6"/><path d="M8.21 13.89L7 23l5-3 5 3-1.21-9.12"/>`),grid:B(`<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>`),sliders:B(`<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>`),moon:B(`<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>`),auto:B(`<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor" stroke="none"/>`),wifiOff:B(`<path d="M1 1l22 22"/><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"/><path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"/><path d="M10.71 5.05A16 16 0 0 1 22.58 9"/><path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><path d="M12 20h.01"/>`),plus:B(`<path d="M12 5v14M5 12h14"/>`),trash:B(`<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/>`),download:B(`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>`),upload:B(`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>`),calendar:B(`<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>`),clock:B(`<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>`),phone:B(`<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M12 18h.01"/>`),shield:B(`<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>`),book:B(`<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>`)};function H(e){return String(e??``).replace(/[&<>"']/g,e=>({"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`,"'":`&#39;`})[e])}function U(e,t,n){return`<div class="empty"><div class="empty-icon">${e}</div><p class="empty-title">${H(t)}</p><p class="empty-text">${H(n)}</p></div>`}function nn(e){return e.isFree?`Free period`:e.subjectName||`Free period`}function W(e,t){let n=D(e,t);return n?`${n.dayInfo.label} on ${o[n.dayInfo.weekday]}, ${m(n.dateStr,{year:!1})}`:`No school days are set up yet.`}function rn(e,t,n,r){let i=t.periods.length,a=`neutral`,o=``,s=``,c=``,l=``,u=``,d=null;if(n.state===`in-class`){let e=n.current,r=!e.isFree&&!!e.subjectName;a=e.isFree?`free`:r?`live`:`neutral`,r&&(o=`style="--c:${H(e.color)}"`),s=`Period ${e.number} of ${i} · ${t.label}`,c=e.isFree?`Free period`:e.subjectName||`Free period`,l=`${n.minutesLeft} min left`,u=b(e.start,e.end),e.isFree?u+=` · No class this period`:e.subjectName||(u+=` · No subject set for this period`),d=Math.max(0,Math.min(1,n.progress))}else if(n.state===`break`||n.state===`before-school`){let e=n.next;a=n.state===`break`?`break`:`neutral`,s=`${n.state===`break`?`Break`:`Before school`} · ${t.label}`,c=`Period ${e.number} · ${nn(e)}`,l=`Starts in ${n.nextInMinutes} min`,u=b(e.start,e.end)}else n.state===`after-school`?(s=`${t.label} · Day over`,c=`School is over for today`,u=`Next school day: ${W(e,r)}.`):n.state===`holiday`?(a=`holiday`,s=`Holiday`,c=t.holidayName||`No school today`,u=`Next school day: ${W(e,r)}.`):(a=`holiday`,s=`No school`,c=`No school today`,u=`Next school day: ${W(e,r)}.`);return`<div class="hero hero-${a}" ${o} data-testid="today-hero" data-state="${n.state}">
    <p class="hero-eyebrow">${H(s)}</p>
    <h2 class="hero-title">${a===`live`?`<span class="dot" aria-hidden="true"></span>`:``}<span>${H(c)}</span></h2>
    ${l?`<p class="hero-big">${H(l)}</p>`:``}
    ${d===null?``:`<div class="bar hero-bar" aria-hidden="true"><span style="width:${Math.round(d*100)}%"></span></div>`}
    <p class="hero-sub">${H(u)}</p>
  </div>`}function an(e){if(e.state!==`in-class`||!e.next)return``;let t=e.next;return`<div class="card next-card" data-testid="next-card" ${!t.isFree&&t.color?`style="--c:${H(t.color)}"`:``}>
    <p class="eyebrow">Next up</p>
    <div class="next-row">
      <div>
        <p class="next-title">Period ${t.number} · ${H(nn(t))}</p>
        <p class="next-time">${H(b(t.start,t.end))}</p>
      </div>
      <span class="next-in">in ${e.nextInMinutes} min</span>
    </div>
  </div>`}function on(e,t,n){let r=[`period-row`];return n>=e.endSec&&r.push(`is-done`),t.current&&t.current.number===e.number&&r.push(`is-now`),t.next&&t.next.number===e.number&&r.push(`is-next`),e.isFree&&r.push(`is-free`),r.join(` `)}function sn(e,t,n){return e.periods.map(e=>{let r=e.color?`--c:${H(e.color)}`:`--c:var(--muted)`,i=e.subjectName||`Free period`;return`<li class="${on(e,t,n)}" style="${r}" data-period="${e.number}">
      <span class="p-num" aria-hidden="true">${e.number}</span>
      <div class="p-main">
        <p class="p-subject">${H(i)}${e.isFree?` <span class="tag tag-free">Free · no class</span>`:``}</p>
        <p class="p-time">${H(b(e.start,e.end))}</p>
      </div>
      <span class="tag tag-now"${t.current&&t.current.number===e.number?``:` hidden`}>Now</span>
      <span class="tag tag-next"${t.next&&t.next.number===e.number?``:` hidden`}>Next</span>
      <button type="button" class="btn btn-small btn-ghost p-toggle" data-toggle="${e.number}" aria-pressed="${e.isFree}" aria-label="${e.isFree?`Put the class back for Period ${e.number}`:`Mark Period ${e.number} as no class`}">${e.isFree?`Undo`:`Mark free`}</button>
    </li>`}).join(``)}function cn(e,t){if(e.done)return{key:`done`,days:null,label:`Done`};let n=d(e.dueDate)?p(t,e.dueDate):null;return n===null?{key:`upcoming`,days:null,label:`No due date`}:n<0?{key:`overdue`,days:n,label:n===-1?`Overdue by 1 day`:`Overdue by ${-n} days`}:n===0?{key:`today`,days:n,label:`Due today`}:n===1?{key:`tomorrow`,days:n,label:`Due tomorrow`}:{key:`upcoming`,days:n,label:`Due in ${n} days`}}function ln(e){return[...e||[]].sort((e,t)=>String(e.dueDate||``).localeCompare(String(t.dueDate||``))||String(e.createdAt||``).localeCompare(String(t.createdAt||``))||String(e.id||``).localeCompare(String(t.id||``)))}function un(e,t){return{open:ln((e||[]).filter(e=>!e.done)),done:(e||[]).filter(e=>e.done).sort((e,t)=>String(t.doneAt||``).localeCompare(String(e.doneAt||``))||String(t.createdAt||``).localeCompare(String(e.createdAt||``)))}}function dn(e,t){return e.subjects.find(e=>e.id===t.subjectId)||null}function er(e){return e?`<span class="chip" style="--c:${H(e.color)}">${H(e.name)}</span>`:`<span class="chip chip-muted">Other</span>`}function tr(e,t,n){let r=cn(t,n),i=dn(e,t),a=m(t.dueDate,{weekday:!0});return`<li class="item hw-item status-${r.key}" data-hw-id="${H(t.id)}" data-status="${r.key}">
    <input type="checkbox" class="hw-check" data-hw-toggle="${H(t.id)}" aria-label="Mark &quot;${H(t.title)}&quot; as done">
    <div class="item-main">
      <p class="item-title">${H(t.title)}</p>
      <p class="item-meta">${er(i)} <span class="due due-${r.key}">${H(r.label)} · ${H(a)}</span></p>
      ${t.notes?`<p class="item-notes">${H(t.notes)}</p>`:``}
    </div>
    <button type="button" class="btn btn-small btn-ghost" data-hw-delete="${H(t.id)}" aria-label="Delete homework: ${H(t.title)}">Delete</button>
  </li>`}function nr(e,t){let n=dn(e,t),r=m(t.dueDate,{weekday:!0});return`<li class="item hw-item status-done" data-hw-id="${H(t.id)}" data-status="done">
    <span class="done-tick" aria-hidden="true">${V.check}</span>
    <div class="item-main">
      <p class="item-title">${H(t.title)}</p>
      <p class="item-meta">${er(n)} <span class="due">Was due ${H(r)}</span></p>
      ${t.notes?`<p class="item-notes">${H(t.notes)}</p>`:``}
    </div>
    <div class="item-actions">
      <button type="button" class="btn btn-small btn-secondary" data-hw-undo="${H(t.id)}" aria-label="Undo: move &quot;${H(t.title)}&quot; back to to do">Undo</button>
      <button type="button" class="btn btn-small btn-ghost" data-hw-delete="${H(t.id)}" aria-label="Delete homework: ${H(t.title)}">Delete</button>
    </div>
  </li>`}function G(e){return`${Math.round((Number(e)+2**-52)*100)/100}%`}function K(e){return String(Math.round((Number(e)+2**-52)*100)/100)}function rr(e,t){let n=ee(e),r=H(e.id);return n&&!t?`<div class="marks-result" data-testid="marks-result">
      <div class="marks-top">
        <p class="marks-pct" data-testid="exam-percentage">${G(n.percentage)}</p>
        <p class="marks-frac">${K(n.scored)} out of ${K(n.total)} marks</p>
      </div>
      <div class="bar" aria-hidden="true"><span style="width:${Math.max(0,Math.min(100,n.percentage))}%"></span></div>
      <div class="marks-actions">
        <button type="button" class="btn btn-small btn-secondary" data-marks-edit="${r}" aria-label="Edit marks for ${H(e.title)}">Edit marks</button>
        <button type="button" class="btn btn-small btn-ghost" data-marks-clear="${r}" aria-label="Clear marks for ${H(e.title)}">Clear marks</button>
      </div>
    </div>`:`<form class="marks-form" data-marks-form="${r}" novalidate>
    <div class="field">
      <label for="ms-${r}">Marks scored</label>
      <input id="ms-${r}" name="scored" type="number" inputmode="decimal" min="0" step="any" value="${n?K(n.scored):``}" placeholder="42">
    </div>
    <div class="field">
      <label for="mt-${r}">Out of</label>
      <input id="mt-${r}" name="total" type="number" inputmode="decimal" min="1" step="any" value="${n?K(n.total):``}" placeholder="50">
    </div>
    <div class="marks-buttons">
      <button type="submit" class="btn btn-small btn-primary">${n?`Update marks`:`Save marks`}</button>
      ${n?`<button type="button" class="btn btn-small btn-ghost" data-marks-cancel="${r}">Cancel</button>`:``}
    </div>
    <p class="form-error" data-marks-error role="alert" hidden></p>
  </form>`}function ir(e,t,n,r){let i=e.subjects.find(e=>e.id===t.subjectId)||null,a=re(t,n),o=r.has(t.id),s=i?i.color:`#64748b`,c;return c=a.status===`today`?`<strong>Today</strong><span>All the best</span>`:a.status===`upcoming`?`<strong>${a.days}</strong><span>${a.days===1?`day to go`:`days to go`}</span>`:a.status===`past`?`<strong>${Math.abs(a.days)}</strong><span>${Math.abs(a.days)===1?`day ago`:`days ago`}</span>`:`<strong>No date</strong>`,`<li class="card exam-card exam-${a.status}" style="--c:${H(s)}" data-exam-id="${H(t.id)}" data-testid="exam-card" data-status="${a.status}">
    <div class="exam-head">
      <div class="exam-title-wrap">
        <p class="exam-meta">${i?`<span class="chip" style="--c:${H(i.color)}">${H(i.name)}</span>`:`<span class="chip chip-muted">Other</span>`}</p>
        <h3 class="exam-name">${H(t.title)}</h3>
        <p class="exam-date">${H(m(t.date,{weekday:!0}))} <span aria-hidden="true">·</span> <span class="exam-count-text">${H(a.label)}</span></p>
      </div>
      <div class="exam-badge exam-badge-${a.status}" aria-label="Countdown: ${H(a.label)}">${c}</div>
    </div>
    ${t.syllabus?`<p class="exam-syllabus"><span class="syllabus-label">Syllabus:</span> ${H(t.syllabus)}</p>`:``}
    ${rr(t,o)}
    <div class="exam-foot">
      <button type="button" class="btn btn-small btn-ghost btn-danger-text" data-exam-delete="${H(t.id)}" aria-label="Delete exam: ${H(t.title)}">Delete exam</button>
    </div>
  </li>`}function ar(e){let t=e.exams.filter(N),n=`<h2 id="summary-heading">Marks summary</h2>`;if(!t.length)return`${n}<p class="empty-text">No marks yet. Save marks on an exam and your subject averages, overall percentage and best of 5 will show here.</p>`;let r=te(e.exams),i=ne(e.exams,e.subjects,5),a=F(e.exams,e.subjects);return`${n}
    <div class="summary-stats">
      <div class="stat">
        <p class="stat-num" data-testid="overall-percentage">${G(r.percentage)}</p>
        <p class="stat-label">Overall average</p>
        <p class="stat-sub">${K(r.scored)} of ${K(r.total)} marks from ${r.count} ${r.count===1?`exam`:`exams`}</p>
      </div>
      <div class="stat">
        <p class="stat-num" data-testid="best-of-five">${G(i.percentage)}</p>
        <p class="stat-label">Best of 5</p>
        <p class="stat-sub">Average of your best ${i.count} ${i.count===1?`subject`:`subjects`}</p>
      </div>
    </div>
    <div class="table-wrap">
      <table class="summary-table">
        <caption class="sr-only">Subject-wise average percentage</caption>
        <thead><tr><th scope="col">Subject</th><th scope="col">Exams</th><th scope="col">Avg %</th></tr></thead>
        <tbody>
          ${a.map(e=>`<tr>
            <th scope="row"><span class="dot" style="--c:${H(e.color)}" aria-hidden="true"></span>${H(e.name)}</th>
            <td>${e.count}</td>
            <td class="num">${G(e.average)}</td>
          </tr>`).join(``)}
        </tbody>
      </table>
    </div>
    ${i.count<5?`<p class="hint">Best of 5 uses your best ${i.count} ${i.count===1?`subject`:`subjects`} so far. It will use 5 subjects as soon as more subjects have marks.</p>`:``}`}function or(e){let t={};for(let[n,r]of Object.entries(e||{}))t[n]=Array.isArray(r)?[...r]:[];return t}function sr(e,t){let n=(Array.isArray(e)?e:[]).slice(0,t).map(e=>({start:e.start,end:e.end})),r=n.length?n[n.length-1].end:`08:00`;for(;n.length<t;){let e=_(r,45);if(!e)break;n.push({start:r,end:e}),r=e}return n}function cr(e){return`<section class="setup${e?` setup-first`:``}" aria-labelledby="setup-title">
    <header class="view-head">
      <p class="eyebrow">${e?`Welcome to Bell`:`Timetable`}</p>
      <h1 id="setup-title" tabindex="-1">${e?`Set up your school timetable`:`Edit your timetable`}</h1>
      <p class="lead">${e?`Tell Bell about your school days, period times and subjects. It takes about two minutes. Everything stays on this device and works without internet.`:`Change your school days, period times, subjects or the timetable itself. Your homework, exams and marks are kept.`}</p>
      ${e?`<button type="button" class="btn btn-ghost btn-inline" id="setup-restore" data-testid="setup-restore">`+V.upload+`<span>Restore from a backup file</span></button>`:``}
    </header>

    <form id="setup-form" class="setup-form" novalidate>
      <div id="setup-errors" class="error-box" role="alert" tabindex="-1" hidden></div>

      <section class="card setup-section" aria-labelledby="s-plan">
        <h2 id="s-plan"><span class="step-num" aria-hidden="true">1</span>Plan your week</h2>
        <fieldset class="fieldset">
          <legend class="legend">How does your timetable repeat?</legend>
          <div class="choice-grid">
            <label class="choice">
              <input type="radio" name="mode" value="rotation">
              <span class="choice-body"><span class="choice-title">Rotation days</span><span class="choice-text">For example Day 1 to Day 6. Each weekday follows the next rotation day.</span></span>
            </label>
            <label class="choice">
              <input type="radio" name="mode" value="weekly">
              <span class="choice-body"><span class="choice-title">Fixed weekly</span><span class="choice-text">The same timetable every week, Monday to Saturday.</span></span>
            </label>
          </div>
        </fieldset>
        <div class="field-row">
          <div class="field" id="rotation-days-field">
            <label for="in-rotation-days">Rotation days</label>
            <select id="in-rotation-days">
              ${Array.from({length:6},(e,t)=>`<option value="${t+1}">Day 1 to Day ${t+1}</option>`).join(``)}
            </select>
          </div>
          <div class="field">
            <label for="in-periods">Periods per day</label>
            <select id="in-periods">
              ${Array.from({length:12},(e,t)=>`<option value="${t+1}">${t+1} ${t===0?`period`:`periods`}</option>`).join(``)}
            </select>
          </div>
        </div>
        <fieldset class="fieldset">
          <legend class="legend">School days</legend>
          <div class="day-checks" id="day-checks">
            ${a.map(e=>`<label class="check-chip"><input type="checkbox" data-day="${e}"><span>${s[e]}</span></label>`).join(``)}
          </div>
        </fieldset>
        <div id="rotation-map-wrap">
          <h3 class="subhead">Which rotation day is each weekday?</h3>
          <p class="hint">Match this to your school timetable. If your school runs odd and even weeks, the same Day 1 to Day 6 order simply continues from week to week.</p>
          <div id="rotation-map" class="map-grid"></div>
        </div>
      </section>

      <section class="card setup-section" aria-labelledby="s-times">
        <h2 id="s-times"><span class="step-num" aria-hidden="true">2</span>Period times</h2>
        <div class="time-fill">
          <div class="field">
            <label for="in-first-start">First period starts</label>
            <input type="time" id="in-first-start" value="08:00">
          </div>
          <div class="field">
            <label for="in-length">Length (minutes)</label>
            <input type="number" id="in-length" value="45" min="5" max="240" step="5" inputmode="numeric">
          </div>
          <button type="button" class="btn btn-secondary" id="fill-times">Fill times</button>
        </div>
        <p class="hint">Use “Fill times” for equal periods, or edit any row by hand. A period must end after it starts.</p>
        <div id="period-times" class="period-times"></div>
      </section>

      <section class="card setup-section" aria-labelledby="s-subjects">
        <h2 id="s-subjects"><span class="step-num" aria-hidden="true">3</span>Subjects and colours</h2>
        <p class="hint">Type each subject name. Tap the colour square to pick a colour.</p>
        <ul id="subject-list" class="subject-edit-list"></ul>
        <button type="button" class="btn btn-secondary" id="add-subject">${V.plus}<span>Add subject</span></button>
      </section>

      <section class="card setup-section" aria-labelledby="s-grid">
        <h2 id="s-grid"><span class="step-num" aria-hidden="true">4</span>Timetable</h2>
        <p class="hint" id="grid-hint"></p>
        <div id="tt-grid" class="tt-grid"></div>
      </section>

      <div class="setup-actions">
        <button type="submit" class="btn btn-primary btn-wide" id="setup-save" data-testid="setup-save">${e?`Save and open Today`:`Save changes`}</button>
        ${e?``:`<button type="button" class="btn btn-ghost" id="setup-cancel">Cancel</button>`}
      </div>
    </form>
  </section>`}function lr(e,t,n={}){let r=!!n.firstRun,i=t.state,s=i.settings,c={mode:s.mode,periodsPerDay:s.periodsPerDay,rotationDays:s.rotationDays,periodTimes:sr(s.periodTimes,s.periodsPerDay),schoolDays:{...s.schoolDays},rotationMap:{...s.rotationMap},subjects:i.subjects.map(e=>({...e})),rotation:or(i.timetable.rotation),weekly:or(i.timetable.weekly)};e.innerHTML=cr(r);let l=e.querySelector(`#setup-form`),u=e.querySelector(`#setup-errors`),d=e.querySelector(`#rotation-days-field`),f=e.querySelector(`#in-rotation-days`),p=e.querySelector(`#in-periods`),m=e.querySelector(`#day-checks`),h=e.querySelector(`#rotation-map-wrap`),_=e.querySelector(`#rotation-map`),v=e.querySelector(`#in-first-start`),b=e.querySelector(`#in-length`),x=e.querySelector(`#fill-times`),S=e.querySelector(`#period-times`),C=e.querySelector(`#subject-list`),w=e.querySelector(`#add-subject`),T=e.querySelector(`#grid-hint`),E=e.querySelector(`#tt-grid`),D=e.querySelector(`#setup-cancel`);function O(e){return e===`rotation`?c.rotation:c.weekly}function k(e,t,n){let r=O(c.mode);for(Array.isArray(r[e])||(r[e]=Array.from({length:c.periodsPerDay},()=>null));r[e].length<c.periodsPerDay;)r[e].push(null);r[e][t]=n||null}function A(){d.hidden=c.mode!==`rotation`,h.hidden=c.mode!==`rotation`}function j(){S.innerHTML=c.periodTimes.map((e,t)=>`<div class="pt-row">
      <span class="pt-label">Period ${t+1}</span>
      <div class="pt-inputs">
        <label class="sr-only" for="pt-start-${t}">Period ${t+1} start time</label>
        <input id="pt-start-${t}" type="time" data-pt-start="${t}" value="${H(e.start)}">
        <span class="pt-to" aria-hidden="true">to</span>
        <label class="sr-only" for="pt-end-${t}">Period ${t+1} end time</label>
        <input id="pt-end-${t}" type="time" data-pt-end="${t}" value="${H(e.end)}">
      </div>
    </div>`).join(``)}function M(){if(c.mode!==`rotation`){h.hidden=!0;return}h.hidden=!1;let e=a.filter(e=>c.schoolDays[e]);e.length?_.innerHTML=e.map(e=>{let t=Number(c.rotationMap[e]);(!Number.isInteger(t)||t<1||t>c.rotationDays)&&(t=1),c.rotationMap[e]=t;let n=Array.from({length:c.rotationDays},(e,n)=>`<option value="${n+1}"${n+1===t?` selected`:``}>Day ${n+1}</option>`).join(``);return`<div class="field">
        <label for="rm-${e}">${o[e]}</label>
        <select id="rm-${e}" data-rmap="${e}">${n}</select>
      </div>`}).join(``):_.innerHTML=`<p class="hint">Tick at least one school day to map rotation days.</p>`}function N(e){if(C.innerHTML=c.subjects.map((e,t)=>{let n=e.name.trim()||`new subject ${t+1}`;return`<li class="subject-edit" data-sid="${H(e.id)}" style="--c:${H(e.color)}">
        <div class="subject-row">
          <button type="button" class="color-btn" data-color-toggle="${H(e.id)}" aria-label="Change colour for ${H(n)}" aria-expanded="false" style="--c:${H(e.color)}"></button>
          <label class="sr-only" for="sub-name-${H(e.id)}">Subject name</label>
          <input id="sub-name-${H(e.id)}" type="text" maxlength="40" value="${H(e.name)}" data-subject-name="${H(e.id)}" placeholder="Subject name" autocomplete="off">
          <button type="button" class="icon-btn btn-danger-text" data-subject-remove="${H(e.id)}" aria-label="Remove ${H(n)}"${c.subjects.length<=1?` disabled`:``}>${V.trash}</button>
        </div>
        <div class="palette" data-palette="${H(e.id)}" hidden role="group" aria-label="Colours for ${H(n)}">
          ${I.map((t,n)=>`<button type="button" class="color-btn color-btn-small${t===e.color?` is-active`:``}" data-color="${t}" data-for="${H(e.id)}" style="--c:${t}" aria-label="Colour ${n+1}" aria-pressed="${t===e.color}"></button>`).join(``)}
        </div>
      </li>`}).join(``),e){let t=C.querySelector(`[data-subject-name="${CSS.escape(e)}"]`);t&&t.focus()}}function P(){let e=c.mode===`rotation`?Array.from({length:c.rotationDays},(e,t)=>String(t+1)):a.filter(e=>c.schoolDays[e]);T.textContent=c.mode===`rotation`?`Fill each rotation day. Leave a period on “Free” when there is no class.`:`Fill each school day. Leave a period on “Free” when there is no class.`,e.length?E.innerHTML=e.map(e=>{let t=c.mode===`rotation`?`Day ${e}`:o[e],n=c.periodTimes.map((t,n)=>{let r=function(e,t){let n=O(c.mode)[e],r=Array.isArray(n)?n[t]:null;return r&&c.subjects.some(e=>e.id===r)?r:``}(e,n),i=r?c.subjects.find(e=>e.id===r):null,a=`<option value="">Free</option>${c.subjects.map(e=>`<option value="${H(e.id)}"${e.id===r?` selected`:``}>${H(e.name.trim()||`Untitled subject`)}</option>`).join(``)}`;return`<div class="tt-cell">
          <label class="tt-label" for="tt-${H(e)}-${H(String(n))}"><span class="tt-p">Period ${n+1}</span><span class="tt-time">${H(y(t.start))} – ${H(y(t.end))}</span></label>
          <select id="tt-${H(e)}-${H(String(n))}" class="tt-select${i?` has-subject`:``}" data-tt="${H(e)}" data-tt-i="${n}" style="--c:${i?H(i.color):`transparent`}">${a}</select>
        </div>`}).join(``);return`<div class="tt-day"><h3 class="tt-day-title">${H(t)}</h3><div class="tt-cells">${n}</div></div>`}).join(``):E.innerHTML=`<p class="hint">Tick at least one school day above.</p>`}function ee(e){u.innerHTML=`<p class="error-title">Please fix this before saving:</p><ul>${e.map(e=>`<li>${H(e)}</li>`).join(``)}</ul>`,u.hidden=!1,u.focus();try{u.scrollIntoView({block:`center`})}catch{}}f.value=String(c.rotationDays),p.value=String(c.periodsPerDay);for(let e of m.querySelectorAll(`input[data-day]`))e.checked=!!c.schoolDays[e.dataset.day];for(let e of l.querySelectorAll(`input[name="mode"]`))e.checked=e.value===c.mode;A(),j(),M(),N(),P(),l.addEventListener(`change`,e=>{let t=e.target;if(t.name===`mode`)c.mode=t.value===`weekly`?`weekly`:`rotation`,A(),M(),P();else if(t===f){c.rotationDays=Number(t.value);for(let e of a){let t=Number(c.rotationMap[e]);!Number.isInteger(t)||t<1?t=c.schoolDays[e]?1:null:t>c.rotationDays&&(t=c.rotationDays),c.rotationMap[e]=t}M(),P()}else if(t===p){let e=Number(t.value);c.periodsPerDay=Math.min(12,Math.max(1,Number.isInteger(e)?e:1)),c.periodTimes=sr(c.periodTimes,c.periodsPerDay),j(),P()}else if(t.dataset.day){let e=t.dataset.day;if(c.schoolDays[e]=t.checked,c.mode===`rotation`){if(t.checked){let t=Number(c.rotationMap[e]);(!Number.isInteger(t)||t<1||t>c.rotationDays)&&(c.rotationMap[e]=1)}else c.rotationMap[e]=null;M()}P()}else if(t.dataset.rmap)c.rotationMap[t.dataset.rmap]=Number(t.value);else if(t.dataset.ptStart!==void 0)c.periodTimes[Number(t.dataset.ptStart)].start=t.value,P();else if(t.dataset.ptEnd!==void 0)c.periodTimes[Number(t.dataset.ptEnd)].end=t.value,P();else if(t.dataset.tt!==void 0){k(t.dataset.tt,Number(t.dataset.ttI),t.value);let e=t.value?c.subjects.find(e=>e.id===t.value):null;t.classList.toggle(`has-subject`,!!e),t.style.setProperty(`--c`,e?e.color:`transparent`)}else if(t.dataset.subjectName){let e=c.subjects.find(e=>e.id===t.dataset.subjectName);e&&(e.name=t.value,P())}}),l.addEventListener(`input`,e=>{let t=e.target;if(t.dataset&&t.dataset.subjectName){let e=c.subjects.find(e=>e.id===t.dataset.subjectName);e&&(e.name=t.value)}}),x.addEventListener(`click`,()=>{let e=g(v.value),n=Number(b.value);!e||!Number.isFinite(n)||n<5||n>240?t.toast(`Enter a start time and a length from 5 to 240 minutes`,`error`):(c.periodTimes=ce(c.periodsPerDay,e,Math.round(n)),j(),P(),t.toast(`Period times filled`))}),w.addEventListener(`click`,()=>{if(c.subjects.length>=40){t.toast(`You can add up to 40 subjects`);return}let e=new Set(c.subjects.map(e=>e.color)),n=I.find(t=>!e.has(t))||I[c.subjects.length%I.length],r=R(`sub`);c.subjects.push({id:r,name:``,color:n}),N(r),P()}),C.addEventListener(`click`,e=>{let n=e.target.closest(`[data-color-toggle]`);if(n){let e=C.querySelector(`[data-palette="${CSS.escape(n.dataset.colorToggle)}"]`);e&&(e.hidden=!e.hidden,n.setAttribute(`aria-expanded`,String(!e.hidden)));return}let r=e.target.closest(`[data-color]`);if(r){let e=r.dataset.for,t=c.subjects.find(t=>t.id===e);if(!t)return;t.color=r.dataset.color;let n=r.closest(`.subject-edit`);n.style.setProperty(`--c`,t.color),n.querySelector(`[data-color-toggle]`).style.setProperty(`--c`,t.color);for(let e of n.querySelectorAll(`[data-color]`)){let n=e.dataset.color===t.color;e.classList.toggle(`is-active`,n),e.setAttribute(`aria-pressed`,String(n))}P();return}let i=e.target.closest(`[data-subject-remove]`);if(i){if(c.subjects.length<=1){t.toast(`Keep at least one subject`);return}let e=i.dataset.subjectRemove;c.subjects=c.subjects.filter(t=>t.id!==e);for(let t of[c.rotation,c.weekly])for(let n of Object.keys(t))t[n]=t[n].map(t=>t===e?null:t);N(),P(),t.toast(`Subject removed`)}}),l.addEventListener(`submit`,e=>{e.preventDefault();let n=tn(c);if(n.length){ee(n);return}let i=en(t.state,c);i?(u.hidden=!0,t.replaceState(i),t.go(`today`),t.toast(r?`Timetable saved. Welcome to Bell!`:`Timetable saved`)):ee([`Please check the period times, school days and subjects.`])}),D&&D.addEventListener(`click`,()=>t.go(`today`));let F=e.querySelector(`#setup-restore`);return F&&F.addEventListener(`click`,()=>t.openRestore()),()=>{}}function ur(e,t=new Date){let n={app:ae,version:1,exportedAt:t.toISOString(),data:{setupComplete:e.setupComplete,settings:e.settings,subjects:e.subjects,timetable:e.timetable,freePeriods:e.freePeriods,holidays:e.holidays,homework:e.homework,exams:e.exams}};return JSON.stringify(n,null,2)}function dr(e,t=new Date().toISOString()){if(typeof e!=`string`||!e.trim())return{ok:!1,error:`This file is empty.`};let n;try{n=JSON.parse(e)}catch{return{ok:!1,error:`This file is not valid JSON.`}}if(!n||typeof n!=`object`||Array.isArray(n)||n.app!==`bell-timetable`)return{ok:!1,error:`This file is not a Bell backup.`};if(!Number.isInteger(n.version)||n.version<1)return{ok:!1,error:`This backup has no valid version.`};if(n.version>1)return{ok:!1,error:`This backup was made by a newer version of Bell (version ${n.version}). Update the app first.`};if(!n.data||typeof n.data!=`object`||Array.isArray(n.data))return{ok:!1,error:`This backup has no data in it.`};let r=at(function(e,t){let n={...e};return t<1&&(n={...z(),...n}),n}(n.data,n.version),t);return{ok:!0,data:r,meta:{version:n.version,exportedAt:typeof n.exportedAt==`string`?n.exportedAt:null,homework:r.homework.length,exams:r.exams.length,subjects:r.subjects.length,holidays:r.holidays.length,hadSetup:r.setupComplete}}}function ei(e=new Date){return`bell-backup-${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,`0`)}-${String(e.getDate()).padStart(2,`0`)}.json`}function ti(e){if(!e)return``;let t=[];return e.hadSetup&&t.push(`${e.subjects} subjects`),t.push(`${e.homework} homework`),t.push(`${e.exams} exams`),e.holidays&&t.push(`${e.holidays} holidays`),t.join(`, `)}var ni=[{value:`auto`,label:`System`,icon:`auto`,hint:`Follows your device`},{value:`light`,label:`Light`,icon:`sun`,hint:`Always light`},{value:`dark`,label:`Dark`,icon:`moon`,hint:`Always dark`}];function ri(e){switch(e){case`ready`:return`Offline mode is ready. Bell is saved on this device and opens without internet.`;case`pending`:return`Saving Bell for offline use…`;case`error`:return`Offline mode could not start in this browser. The app still works, but a reload needs internet.`;case`dev`:return`Offline mode is on in the built app. Run “npm run build” and open the built site to test it.`;case`unsupported`:return`This browser does not support offline mode.`;default:return`Checking offline mode…`}}function ii(e){return e.holidays.length?`<ul class="item-list">${e.holidays.map(e=>`<li class="item holiday-item">
    <div class="item-main">
      <p class="item-title">${H(e.name||`Holiday`)}</p>
      <p class="item-meta"><span class="due">${H(m(e.date,{weekday:!0}))}</span></p>
    </div>
    <button type="button" class="btn btn-small btn-ghost" data-holiday-remove="${H(e.date)}" aria-label="Remove holiday on ${H(m(e.date))}">Remove</button>
  </li>`).join(``)}</ul>`:U(V.calendar,`No holidays added`,`Add school holidays here and Bell will show a day off on those dates.`)}var ai=[`auto`,`light`,`dark`],oi={auto:`System`,light:`Light`,dark:`Dark`},si={auto:`auto`,light:`sun`,dark:`moon`},q=[{id:`today`,label:`Today`,icon:`sun`,mount:function(e,t){e.innerHTML=`<section class="today" aria-labelledby="today-title">
    <div class="day-head">
      <div>
        <p class="eyebrow">Today</p>
        <h1 id="today-title" tabindex="-1" data-testid="today-date"></h1>
      </div>
      <span class="day-badge" data-testid="day-label"></span>
    </div>
    <div id="today-hero-slot"></div>
    <div id="today-next-slot"></div>
    <section class="card day-card" aria-labelledby="day-card-title">
      <div class="card-head">
        <h2 id="day-card-title">Full day</h2>
        <span class="hint" id="day-count"></span>
      </div>
      <div id="period-list" data-testid="period-list"></div>
    </section>
    <p class="sr-only" id="today-announce" aria-live="polite"></p>
  </section>`;let n=e.querySelector(`[data-testid="today-date"]`),r=e.querySelector(`[data-testid="day-label"]`),i=e.querySelector(`#today-hero-slot`),a=e.querySelector(`#today-next-slot`),o=e.querySelector(`#period-list`),s=e.querySelector(`#day-count`),c=e.querySelector(`#today-announce`),u=``,d=``,f=null;function p(e,t){let n,r;t.state===`in-class`?(n=`live|${e.dateStr}|${t.current.number}|${t.current.isFree?`free`:`class`}`,r=`${O(e,t)}.`):t.state===`break`||t.state===`before-school`?(n=`${t.state}|${e.dateStr}|${t.next.number}`,r=`${t.state===`break`?`Break`:`Before school`}. Period ${t.next.number}, ${nn(t.next)}, starts at ${v(t.next.startMin)}.`):(n=`${t.state}|${e.dateStr}`,r=t.state===`holiday`?`No school today. ${e.holidayName||`Holiday`}.`:t.state===`off`?`No school today.`:`School is over for today.`),n!==d&&(d=n,c.textContent=r)}function m(e,n,r,i){if(n.kind!==`school`){let i=r.state===`holiday`?`It is a holiday${n.holidayName?` (${n.holidayName})`:``}. Next school day: ${W(e,t.now())}.`:`There are no classes today. Next school day: ${W(e,t.now())}.`;return U(V.calendar,`No periods today`,i)}return n.periods.length?`<ol class="period-rows">${sn(n,r,i)}</ol>`:U(V.clock,`No periods set up`,`Open Timetable to set the period times for your school day.`)}function h(){let e=t.now(),c=t.state;u=l(e);let{plan:d,status:f}=E(c,e),h=e.getHours()*3600+e.getMinutes()*60+e.getSeconds();n.textContent=function(e){return new Intl.DateTimeFormat(`en-GB`,{weekday:`long`,day:`numeric`,month:`long`,year:`numeric`}).format(e)}(e),r.textContent=d.label,r.dataset.kind=d.kind,i.innerHTML=rn(c,d,f,e),a.innerHTML=an(f),s.textContent=d.kind===`school`&&d.periods.length?`${d.periods.length} periods`:``;let g=document.activeElement,_=g&&g.dataset&&g.dataset.toggle&&o.contains(g)?g.dataset.toggle:null;if(o.innerHTML=m(c,d,f,h),_){let e=o.querySelector(`[data-toggle="${_}"]`);e&&e.focus()}p(d,f)}function g(){let e=t.now();if(l(e)!==u){h();return}let n=t.state,{plan:r,status:s}=E(n,e),c=e.getHours()*3600+e.getMinutes()*60+e.getSeconds();i.innerHTML=rn(n,r,s,e),a.innerHTML=an(s);for(let e of o.querySelectorAll(`.period-row`)){let t=Number(e.dataset.period),n=r.periods.find(e=>e.number===t);if(!n)continue;e.className=on(n,s,c);let i=!!(s.current&&s.current.number===t),a=!!(s.next&&s.next.number===t),o=e.querySelector(`.tag-now`),l=e.querySelector(`.tag-next`);o&&(o.hidden=!i),l&&(l.hidden=!a)}p(r,s)}o.addEventListener(`click`,e=>{let n=e.target.closest(`[data-toggle]`);if(!n)return;let r=Number(n.dataset.toggle),i=l(t.now());t.update(e=>k(e,i,r));let a=E(t.state,t.now()).plan.periods.find(e=>e.number===r);t.toast(a&&a.isFree?`Period ${r} marked as no class`:`Period ${r} is back to normal`)});let _=t.subscribe(h),y=()=>{document.hidden||g()};return document.addEventListener(`visibilitychange`,y),f=setInterval(g,1e3),h(),()=>{clearInterval(f),_(),document.removeEventListener(`visibilitychange`,y)}}},{id:`homework`,label:`Homework`,icon:`check`,mount:function(e,t){e.innerHTML=`<section class="homework" aria-labelledby="hw-heading">
    <header class="view-head">
      <p class="eyebrow">Homework</p>
      <h1 id="hw-heading" tabindex="-1">What to do next</h1>
      <p class="lead">Add classwork and homework with a due date. Overdue tasks turn red. Tick a task when it is done.</p>
    </header>

    <form id="hw-form" class="card form-card" novalidate>
      <div class="field-row">
        <div class="field">
          <label for="hw-subject">Subject</label>
          <select id="hw-subject" name="subject"></select>
        </div>
        <div class="field">
          <label for="hw-due">Due date</label>
          <input id="hw-due" name="due" type="date" required>
        </div>
      </div>
      <div class="field">
        <label for="hw-title">Task</label>
        <input id="hw-title" name="title" type="text" maxlength="120" placeholder="e.g. Ex 6.2, Q1 to Q5" autocomplete="off" required>
      </div>
      <div class="field">
        <label for="hw-notes">Notes <span class="optional">(optional)</span></label>
        <textarea id="hw-notes" name="notes" rows="2" maxlength="300" placeholder="Page numbers, questions, reminders"></textarea>
      </div>
      <p class="form-error" id="hw-error" role="alert" hidden></p>
      <button type="submit" class="btn btn-primary">Add homework</button>
    </form>

    <section class="list-section" aria-labelledby="hw-open-heading">
      <div class="section-head">
        <h2 id="hw-open-heading">To do</h2>
        <span class="count" id="hw-open-count" data-testid="hw-open-count"></span>
      </div>
      <div id="hw-open" data-testid="hw-open-list"></div>
    </section>

    <section class="list-section" id="hw-done-section" aria-labelledby="hw-done-heading" hidden>
      <div class="section-head">
        <h2 id="hw-done-heading">Done</h2>
        <span class="count" id="hw-done-count"></span>
      </div>
      <div id="hw-done" data-testid="hw-done-list"></div>
    </section>
  </section>`;let n=e.querySelector(`#hw-form`),r=e.querySelector(`#hw-subject`),i=e.querySelector(`#hw-due`),a=e.querySelector(`#hw-title`),o=e.querySelector(`#hw-notes`),s=e.querySelector(`#hw-error`),c=e.querySelector(`#hw-open`),u=e.querySelector(`#hw-done`),d=e.querySelector(`#hw-done-section`),f=e.querySelector(`#hw-open-count`),p=e.querySelector(`#hw-done-count`);function m(){let e=r.value;r.innerHTML=t.state.subjects.map(e=>`<option value="${H(e.id)}">${H(e.name)}</option>`).join(``),e&&t.state.subjects.some(t=>t.id===e)&&(r.value=e)}function h(e){s.textContent=e,s.hidden=!e}function g(){let e=t.state,n=l(t.now()),{open:r,done:i}=un(e.homework,n);f.textContent=r.length?`${r.length} to do`:``,p.textContent=i.length?`${i.length} done`:``,c.innerHTML=r.length?`<ul class="item-list">${r.map(t=>tr(e,t,n)).join(``)}</ul>`:U(V.check,`No homework to do`,`Nothing is pending. Add a task above when your teacher gives one.`),u.innerHTML=`<ul class="item-list">${i.map(t=>nr(e,t)).join(``)}</ul>`,d.hidden=i.length===0}r.innerHTML=t.state.subjects.map(e=>`<option value="${H(e.id)}">${H(e.name)}</option>`).join(``),i.value=l(t.now()),n.addEventListener(`submit`,e=>{e.preventDefault();let n=a.value.trim(),s=i.value;n?s?(h(``),t.update(e=>st(e,{subjectId:r.value,title:n,dueDate:s,notes:o.value})),a.value=``,o.value=``,t.toast(`Homework added`),a.focus()):(h(`Choose a due date.`),i.focus()):(h(`Add a short task name, like "Ex 6.2 Q1 to Q5".`),a.focus())});function _(e){let n=e.target.closest(`[data-hw-undo]`);if(n){let e=n.dataset.hwUndo;t.update(t=>ct(t,e)),t.toast(`Homework moved back to to do`);return}let r=e.target.closest(`[data-hw-delete]`);if(r){let e=r.dataset.hwDelete,n=t.state.homework.find(t=>t.id===e);t.update(t=>function(e,t){let n=e.homework.filter(e=>e.id!==t);return n.length===e.homework.length?e:{...e,homework:n}}(t,e)),t.toast(n?`Deleted "${n.title}"`:`Homework deleted`)}}c.addEventListener(`change`,function(e){let n=e.target.closest(`[data-hw-toggle]`);if(!n)return;let r=n.dataset.hwToggle;t.update(e=>ct(e,r))}),c.addEventListener(`click`,_),u.addEventListener(`click`,_);let v=t.subscribe(()=>{m(),g()});return g(),()=>v()}},{id:`exams`,label:`Exams`,icon:`award`,mount:function(e,t){e.innerHTML=`<section class="exams" aria-labelledby="exam-heading">
    <header class="view-head">
      <p class="eyebrow">Exams</p>
      <h1 id="exam-heading" tabindex="-1">Tests, marks and averages</h1>
      <p class="lead">Add each exam with its date and syllabus. After the paper, save your marks to see percentages, subject averages and your best of 5.</p>
    </header>

    <form id="exam-form" class="card form-card" novalidate>
      <div class="field-row">
        <div class="field">
          <label for="exam-subject">Subject</label>
          <select id="exam-subject" name="subject"></select>
        </div>
        <div class="field">
          <label for="exam-date">Exam date</label>
          <input id="exam-date" name="date" type="date" required>
        </div>
      </div>
      <div class="field">
        <label for="exam-title">Exam name <span class="optional">(optional)</span></label>
        <input id="exam-title" name="title" type="text" maxlength="80" placeholder="e.g. Unit Test 2" autocomplete="off">
      </div>
      <div class="field">
        <label for="exam-syllabus">Syllabus <span class="optional">(optional)</span></label>
        <textarea id="exam-syllabus" name="syllabus" rows="2" maxlength="400" placeholder="Chapters, page numbers, topics"></textarea>
      </div>
      <p class="form-error" id="exam-error" role="alert" hidden></p>
      <button type="submit" class="btn btn-primary">Add exam</button>
    </form>

    <div id="exam-lists">
      <section class="list-section" aria-labelledby="exam-upcoming-heading">
        <div class="section-head">
          <h2 id="exam-upcoming-heading">Upcoming</h2>
          <span class="count" id="exam-upcoming-count"></span>
        </div>
        <div id="exam-upcoming" data-testid="exam-upcoming"></div>
      </section>
      <section class="list-section" id="exam-past-section" aria-labelledby="exam-past-heading" hidden>
        <div class="section-head">
          <h2 id="exam-past-heading">Past</h2>
          <span class="count" id="exam-past-count"></span>
        </div>
        <div id="exam-past" data-testid="exam-past"></div>
      </section>
    </div>

    <section class="card summary-card" data-testid="marks-summary" aria-labelledby="summary-heading"></section>
  </section>`;let n=e.querySelector(`#exam-form`),r=e.querySelector(`#exam-subject`),i=e.querySelector(`#exam-date`),a=e.querySelector(`#exam-title`),o=e.querySelector(`#exam-syllabus`),s=e.querySelector(`#exam-error`),c=e.querySelector(`#exam-lists`),u=e.querySelector(`#exam-upcoming`),d=e.querySelector(`#exam-past`),f=e.querySelector(`#exam-past-section`),p=e.querySelector(`#exam-upcoming-count`),m=e.querySelector(`#exam-past-count`),h=e.querySelector(`[data-testid="marks-summary"]`),g=new Set,_=null;function v(){let e=r.value;r.innerHTML=t.state.subjects.map(e=>`<option value="${H(e.id)}">${H(e.name)}</option>`).join(``),e&&t.state.subjects.some(t=>t.id===e)&&(r.value=e)}function y(){let n=t.state,r=l(t.now()),i=ie(n.exams,r),a=i.filter(e=>re(e,r).status!==`past`),o=i.filter(e=>re(e,r).status===`past`);if(u.innerHTML=a.length?`<ul class="exam-list">${a.map(e=>ir(n,e,r,g)).join(``)}</ul>`:U(V.award,`No upcoming exams`,`Add your next test or exam above. Bell counts down the days for you.`),p.textContent=a.length?`${a.length} ${a.length===1?`exam`:`exams`}`:``,d.innerHTML=`<ul class="exam-list">${o.map(e=>ir(n,e,r,g)).join(``)}</ul>`,m.textContent=o.length?`${o.length} ${o.length===1?`exam`:`exams`}`:``,f.hidden=o.length===0,h.innerHTML=ar(n),_){let t=e.querySelector(_);_=null,t&&t.focus()}}r.innerHTML=t.state.subjects.map(e=>`<option value="${H(e.id)}">${H(e.name)}</option>`).join(``),i.value=l(t.now()),n.addEventListener(`submit`,e=>{e.preventDefault();let n=i.value;n?(s.hidden=!0,t.update(e=>lt(e,{subjectId:r.value,title:a.value,date:n,syllabus:o.value})),a.value=``,o.value=``,t.toast(`Exam added`)):(s.textContent=`Choose the exam date.`,s.hidden=!1,i.focus())}),c.addEventListener(`submit`,e=>{let n=e.target.closest(`[data-marks-form]`);if(!n)return;e.preventDefault();let r=n.dataset.marksForm,i=n.elements.scored,a=n.elements.total,o=n.querySelector(`[data-marks-error]`),s=M(i.value,a.value);s.ok?(g.delete(r),t.update(e=>ut(e,r,s.scored,s.total)),t.toast(`Marks saved: ${G(s.percentage)}`)):(o.textContent=s.error,o.hidden=!1,String(i.value).trim()===``||Number.isNaN(Number(i.value))?i.focus():a.focus())}),c.addEventListener(`click`,e=>{let n=e.target.closest(`[data-marks-edit]`);if(n){g.add(n.dataset.marksEdit),_=`#ms-${CSS.escape(n.dataset.marksEdit)}`,y();return}let r=e.target.closest(`[data-marks-cancel]`);if(r){g.delete(r.dataset.marksCancel),y();return}let i=e.target.closest(`[data-marks-clear]`);if(i){t.update(e=>function(e,t){let n=!1,r=e.exams.map(e=>e.id!==t||!N(e)?e:(n=!0,{...e,marks:null}));return n?{...e,exams:r}:e}(e,i.dataset.marksClear)),t.toast(`Marks cleared`);return}let a=e.target.closest(`[data-exam-delete]`);if(a){let e=a.dataset.examDelete,n=t.state.exams.find(t=>t.id===e);g.delete(e),t.update(t=>function(e,t){let n=e.exams.filter(e=>e.id!==t);return n.length===e.exams.length?e:{...e,exams:n}}(t,e)),t.toast(n?`Deleted "${n.title}"`:`Exam deleted`)}});let b=t.subscribe(()=>{v(),y()});return y(),()=>b()}},{id:`timetable`,label:`Timetable`,icon:`grid`,mount:lr},{id:`more`,label:`More`,icon:`sliders`,mount:function(e,t){e.innerHTML=`<section class="more" aria-labelledby="more-heading">
    <header class="view-head">
      <p class="eyebrow">More</p>
      <h1 id="more-heading" tabindex="-1">Settings, backup and offline</h1>
      <p class="lead">Bell has no account and no server. Your timetable, homework and marks live only in this browser on this device.</p>
    </header>

    <section class="card more-card restore-banner" id="restore-banner" data-testid="restore-banner" hidden>
      <h2>You have not set up a timetable yet</h2>
      <p class="hint">Import a Bell backup file below to bring your data to this device, or go back and set up your timetable.</p>
      <button type="button" class="btn btn-secondary" id="back-to-setup" data-testid="back-to-setup">Back to setup</button>
    </section>

    <section class="card more-card" aria-labelledby="m-theme">
      <h2 id="m-theme">Appearance</h2>
      <div class="theme-options" role="radiogroup" aria-labelledby="m-theme">
        ${ni.map(e=>`<label class="theme-option">
          <input type="radio" name="theme" value="${e.value}">
          <span class="theme-body">${V[e.icon]}<span class="theme-label">${e.label}</span><span class="theme-hint">${e.hint}</span></span>
        </label>`).join(``)}
      </div>
    </section>

    <section class="card more-card" aria-labelledby="m-offline">
      <h2 id="m-offline">Offline and install</h2>
      <p class="status-line" id="sw-status" data-testid="sw-status"></p>
      <p class="status-line status-muted" id="storage-status" data-testid="storage-status"></p>
      <div id="install-slot"></div>
    </section>

    <section class="card more-card" aria-labelledby="m-backup">
      <h2 id="m-backup">Backup</h2>
      <p class="hint">Export saves every subject, timetable, homework task, exam and mark into one JSON file. Import puts it back on any device and replaces the data here.</p>
      <div class="backup-actions">
        <button type="button" class="btn btn-primary" id="export-btn" data-testid="export-btn">${V.download}<span>Export backup (.json)</span></button>
        <label class="btn btn-secondary file-btn" for="import-input">${V.upload}<span>Import backup</span></label>
        <input type="file" id="import-input" data-testid="import-input" accept=".json,application/json" class="sr-only">
      </div>
      <div class="confirm-box" id="import-confirm" data-testid="import-confirm" hidden>
        <p id="import-confirm-text"></p>
        <div class="confirm-actions">
          <button type="button" class="btn btn-primary" id="import-confirm-btn" data-testid="import-confirm-btn">Import and replace data</button>
          <button type="button" class="btn btn-ghost" id="import-cancel-btn">Cancel</button>
        </div>
      </div>
      <p class="status-line" id="import-message" role="status" data-testid="import-message" hidden></p>
    </section>

    <section class="card more-card" aria-labelledby="m-holidays">
      <h2 id="m-holidays">Holidays</h2>
      <p class="hint">On a holiday, Today shows a day off instead of your periods.</p>
      <form id="holiday-form" class="holiday-form" novalidate>
        <div class="field">
          <label for="holiday-date">Holiday date</label>
          <input id="holiday-date" name="date" type="date" required>
        </div>
        <div class="field">
          <label for="holiday-name">Name <span class="optional">(optional)</span></label>
          <input id="holiday-name" name="name" type="text" maxlength="60" placeholder="e.g. Republic Day" autocomplete="off">
        </div>
        <button type="submit" class="btn btn-secondary">Add holiday</button>
      </form>
      <p class="form-error" id="holiday-error" role="alert" hidden></p>
      <div id="holiday-list" data-testid="holiday-list"></div>
    </section>

    <section class="card more-card danger-card" aria-labelledby="m-erase">
      <h2 id="m-erase">Erase all data</h2>
      <p class="hint">This removes your timetable, homework, exams and marks from this device. You cannot undo it. Export a backup first if you want to keep a copy.</p>
      <button type="button" class="btn btn-secondary btn-danger" id="erase-btn" data-testid="erase-btn">Erase all data</button>
      <div class="confirm-box" id="erase-confirm" data-testid="erase-confirm" hidden>
        <p>Erase everything on this device and start again?</p>
        <div class="confirm-actions">
          <button type="button" class="btn btn-danger-solid" id="erase-yes" data-testid="erase-yes">Yes, erase everything</button>
          <button type="button" class="btn btn-ghost" id="erase-no">Cancel</button>
        </div>
      </div>
    </section>

    <section class="card more-card about-card" aria-labelledby="m-about">
      <h2 id="m-about">About Bell</h2>
      <p class="hint">Bell is free and open source (MIT licence). It has no account, no ads, no tracking and no external API. Built for students in classes 6 to 12 in India.</p>
      <p class="hint">Source code: <a href="https://github.com/udworld5-svg/bell-timetable" rel="noopener noreferrer" target="_blank">github.com/udworld5-svg/bell-timetable</a></p>
    </section>
  </section>`;let n=e.querySelector(`#sw-status`),r=e.querySelector(`#storage-status`),i=e.querySelector(`#install-slot`),a=e.querySelector(`#export-btn`),o=e.querySelector(`#import-input`),s=e.querySelector(`#import-confirm`),c=e.querySelector(`#import-confirm-text`),f=e.querySelector(`#import-confirm-btn`),p=e.querySelector(`#import-cancel-btn`),h=e.querySelector(`#import-message`),g=e.querySelector(`#holiday-form`),_=e.querySelector(`#holiday-date`),v=e.querySelector(`#holiday-name`),y=e.querySelector(`#holiday-error`),b=e.querySelector(`#holiday-list`),x=e.querySelector(`#erase-btn`),S=e.querySelector(`#erase-confirm`),C=e.querySelector(`#erase-yes`),w=e.querySelector(`#erase-no`),T=null;function E(){n.textContent=ri(t.swState),n.dataset.sw=t.swState||`unknown`,r.textContent=function(e){let t=e.storage.backend;return t===`indexeddb`?`Saved on this device with IndexedDB.`:t===`localstorage`?`Saved on this device with localStorage (IndexedDB is not available here).`:`Storage is not available in this browser. Data will be lost when you close this page.`}(t),t.installPrompt?(i.innerHTML=`<button type="button" class="btn btn-secondary" id="install-btn">`+V.phone+`<span>Install Bell on this device</span></button>`,e.querySelector(`#install-btn`).addEventListener(`click`,async()=>{let e=t.installPrompt;t.installPrompt=null;try{await e.prompt();let n=await e.userChoice;t.toast(n&&n.outcome===`accepted`?`Installing Bell…`:`Install cancelled`)}catch{t.toast(`Install is not available right now`)}E()})):i.innerHTML=`<p class="hint install-hint">${V.phone} <span>To install Bell, open your browser menu and choose “Install app” or “Add to Home screen”.</span></p>`}function D(){for(let n of e.querySelectorAll(`input[name="theme"]`))n.checked=n.value===t.state.settings.theme;let n=e.querySelector(`#restore-banner`);n&&(n.hidden=t.state.setupComplete)}function O(){b.innerHTML=ii(t.state)}function k(e,t){h.textContent=e,h.dataset.kind=t?`error`:`ok`,h.hidden=!e}for(let n of e.querySelectorAll(`input[name="theme"]`))n.addEventListener(`change`,()=>{n.checked&&t.update(e=>ot(e,n.value))});a.addEventListener(`click`,()=>{let e=ur(t.state,t.now()),n=new Blob([e],{type:`application/json`}),r=URL.createObjectURL(n),i=document.createElement(`a`);i.href=r,i.download=ei(t.now()),document.body.appendChild(i),i.click(),i.remove(),setTimeout(()=>URL.revokeObjectURL(r),1500),t.toast(`Backup file exported`)}),o.addEventListener(`change`,async()=>{let e=o.files&&o.files[0];if(!e)return;let t=``;try{t=await e.text()}catch{k(`Bell could not read this file.`,!0),o.value=``;return}o.value=``;let n=dr(t);if(!n.ok){T=null,s.hidden=!0,k(n.error,!0);return}T=n,k(``,!1);let r=``;if(n.meta.exportedAt){let e=new Date(n.meta.exportedAt);Number.isNaN(e.getTime())||(r=` from ${m(l(e),{weekday:!0})}`)}let i=ti(n.meta);c.textContent=`Found a Bell backup${r}${i?` with ${i}`:``}. Importing replaces everything on this device.`,s.hidden=!1,f.focus()}),f.addEventListener(`click`,()=>{if(!T)return;let e=T;T=null,s.hidden=!0,t.replaceState(e.data),t.state.setupComplete?(k(`Backup imported. Your data was replaced with the backup.`,!1),t.go(`today`),t.toast(`Backup imported. Your data is back.`)):(t.go(`timetable`),t.toast(`Backup imported. Finish setting up your timetable.`))}),p.addEventListener(`click`,()=>{T=null,s.hidden=!0,k(`Import cancelled. Nothing was changed.`,!1)}),g.addEventListener(`submit`,e=>{e.preventDefault();let n=_.value,r=u(n)?u(n).getFullYear():0;d(n)?r<2e3||r>2100?(y.textContent=`Choose a date between 2000 and 2100.`,y.hidden=!1,_.focus()):t.state.holidays.some(e=>e.date===n)?(y.textContent=`That date is already a holiday.`,y.hidden=!1):(y.hidden=!0,t.update(e=>dt(e,{date:n,name:v.value})),v.value=``,t.toast(`Holiday added`)):(y.textContent=`Choose the holiday date.`,y.hidden=!1,_.focus())}),b.addEventListener(`click`,e=>{let n=e.target.closest(`[data-holiday-remove]`);n&&(t.update(e=>function(e,t){let n=e.holidays.filter(e=>e.date!==t);return n.length===e.holidays.length?e:{...e,holidays:n}}(e,n.dataset.holidayRemove)),t.toast(`Holiday removed`))}),x.addEventListener(`click`,()=>{S.hidden=!1,C.focus()}),w.addEventListener(`click`,()=>{S.hidden=!0,x.focus()}),C.addEventListener(`click`,async()=>{S.hidden=!0,await t.resetAll(),t.toast(`All data erased`)});let A=e.querySelector(`#back-to-setup`);A&&A.addEventListener(`click`,()=>t.go(`timetable`)),D(),E(),O();let j=t.subscribe(()=>{D(),E(),O()});return()=>j()}}],ci=function(a={}){let o=a.idb===void 0?globalThis.indexedDB:a.idb,s=a.ls===void 0?n():a.ls,c=a.dbName||`bell-db`,l=new Map,u=`memory`,d=null,f=!1;async function p(){if(!o||typeof o.open!=`function`)return null;d||(d=r(o,c).then(e=>(f=!0,e)));try{return await d}catch{return d=null,f=!1,null}}function m(){if(s)try{return s.getItem(t)}catch{}}function h(e){if(!s)return!1;try{return s.setItem(t,e),!0}catch{return!1}}return{get backend(){return u},get databaseOpened(){return f},async load(){let t=await p();if(t)try{let n=await i(t,`readonly`,t=>t.get(e));if(u=`indexeddb`,typeof n==`string`)return JSON.parse(n);let r=m();if(typeof r==`string`)try{return JSON.parse(r)}catch{}return null}catch{}let n=m();if(typeof n==`string`)try{let e=JSON.parse(n);return u=`localstorage`,e}catch{return u=`localstorage`,null}return s&&(u=`localstorage`),null},async save(t){let n=JSON.stringify(t),r=await p();if(r)try{return await i(r,`readwrite`,t=>t.put(n,e)),u=`indexeddb`,`indexeddb`}catch{}return h(n)?(u=`localstorage`,`localstorage`):(l.set(e,n),u=`memory`,`memory`)},async clear(){try{s&&s.removeItem(t)}catch{}l.clear();let n=await p();if(n)try{await i(n,`readwrite`,t=>t.delete(e))}catch{}},memorySize(){return l.size}}}(),J=z(),Y=`today`,li=!1,X=null,ui=null,di=new Set,ea=window.matchMedia(`(prefers-color-scheme: dark)`),Z={get state(){return J},now:()=>new Date,storage:ci,swState:`pending`,installPrompt:null,update(e,t={}){let n=e(J),r=!!n&&n!==J;return r&&(J=n,Q()),t.notify!==!1&&r&&$(),r},replaceState(e,t={}){J=e,Q(),t.notify!==!1&&$()},async resetAll(){try{await ci.clear()}catch{}J=z(),Q(),li=!1,$(),Y=`timetable`,ua()},subscribe(e){return di.add(e),()=>di.delete(e)},toast:ta,go(e){la(e)},openRestore(){li=!0,Y=`more`,ua(),ca()}};function Q(){ci.save(J).catch(e=>console.warn(`Bell could not save data`,e))}function $(){for(let e of[...di])try{e()}catch(e){console.error(`Bell view update failed`,e)}sa()}function ta(e,t=`info`){let n=document.getElementById(`toast`);n&&(n.textContent=e,n.dataset.kind=t,n.classList.add(`show`),clearTimeout(ui),ui=setTimeout(()=>n.classList.remove(`show`),2800))}function na(){let e=function(){let e=J.settings.theme;return e===`light`||e===`dark`?e:ea.matches?`dark`:`light`}();document.documentElement.dataset.theme=e;let t=document.querySelector(`meta[name="theme-color"]`);t&&t.setAttribute(`content`,e===`dark`?`#0f141b`:`#f6f4ef`);let n=document.getElementById(`theme-btn`);if(n){let e=J.settings.theme;n.innerHTML=V[si[e]],n.setAttribute(`aria-label`,`Theme: ${oi[e]}. Tap to change.`),n.title=`Theme: ${oi[e]}`}}function ra(){let e=ai[(ai.indexOf(J.settings.theme)+1)%ai.length];Z.update(t=>ot(t,e)),ta(`Theme: ${oi[e]}`)}function ia(){let e=document.getElementById(`offline-pill`);e&&(e.hidden=navigator.onLine!==!1)}function aa(){let e=document.getElementById(`app`);e.innerHTML=`
    <div class="app">
      <header class="topbar">
        <div class="brand" aria-label="Bell">
          <span class="brand-mark">${V.bell}</span>
          <span class="brand-name">Bell</span>
        </div>
        <div class="topbar-actions">
          <span id="offline-pill" class="pill pill-offline" role="status" data-testid="offline-pill" hidden>${V.wifiOff}<span>Offline, still working</span></span>
          <button type="button" id="theme-btn" class="icon-btn" aria-label="Change theme"></button>
        </div>
      </header>
      <nav id="tabs" class="tabs" aria-label="Sections">
        ${q.map(e=>`<button type="button" class="tab" data-tab="${e.id}">${V[e.icon]}<span>${e.label}</span></button>`).join(``)}
      </nav>
      <main id="view" class="view" tabindex="-1"></main>
      <div id="toast" class="toast" role="status" aria-live="polite"></div>
    </div>`,document.getElementById(`theme-btn`).addEventListener(`click`,ra),document.getElementById(`tabs`).addEventListener(`click`,e=>{let t=e.target.closest(`[data-tab]`);t&&la(t.dataset.tab)}),ea.addEventListener(`change`,()=>{J.settings.theme===`auto`&&(na(),$())}),window.addEventListener(`online`,()=>{ia(),$()}),window.addEventListener(`offline`,()=>{ia(),$()}),window.addEventListener(`beforeinstallprompt`,e=>{e.preventDefault(),Z.installPrompt=e,$()}),window.addEventListener(`appinstalled`,()=>{Z.installPrompt=null,ta(`Bell was installed on this device`),$()})}function oa(){return!J.setupComplete&&!(li&&Y===`more`)}function sa(){let e=oa();document.body.classList.toggle(`is-onboarding`,e);let t=document.getElementById(`tabs`);t&&(t.hidden=e);for(let t of document.querySelectorAll(`#tabs [data-tab]`))t.dataset.tab===Y&&!e?t.setAttribute(`aria-current`,`page`):t.removeAttribute(`aria-current`);na(),ia()}function ca(){try{window.scrollTo({top:0,left:0,behavior:`instant`})}catch{window.scrollTo(0,0)}}function la(e){let t=q.some(t=>t.id===e)?e:`today`;t!==`more`&&(li=!1),Y=t,ua(),ca()}function ua(){let e=document.getElementById(`view`);if(X){try{X()}catch{}X=null}if(di.clear(),e.innerHTML=``,sa(),oa()){e.dataset.mode=`onboarding`,X=lr(e,Z,{firstRun:!0});return}e.dataset.mode=`tab`;let t=q.find(e=>e.id===Y)||q[0];X=t.mount(e,Z,t.id===`timetable`?{firstRun:!1}:{})}function da(){`serviceWorker`in navigator&&(navigator.serviceWorker.register(`./sw.js`,{scope:`./`}).then(()=>navigator.serviceWorker.ready).then(()=>{Z.swState=`ready`,$()}).catch(e=>{console.warn(`Bell service worker failed`,e),Z.swState=`error`,$()}),navigator.serviceWorker.controller&&(Z.swState=`ready`),navigator.serviceWorker.addEventListener(`controllerchange`,()=>{Z.swState=`ready`,$()}))}Z.ready=async function(){aa();let e=null;try{e=await ci.load()}catch{e=null}e?(J=at(e),Q()):J=z(),da(),J.setupComplete&&(Y=`today`),ua(),document.documentElement.dataset.ready=`true`}();