"use strict";
function addProfile(p){S.profiles[p.id]=p;S.order.push(p.id);S.active=p.id;P=p;undoStack=[];touch(p.id);touch('__meta');if(TAB!=='inicio')go('inicio');else render()}
document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(!el||el.closest('#modalRoot .modal')&&!el.dataset.a)return;const f=A[el.dataset.a];if(!f)return;if(el.tagName==='BUTTON')e.preventDefault();if(!P&&!['seedProfile','newProfile','profMenu','auMode','logout','refresh'].includes(el.dataset.a))return;f(el.dataset)});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='z'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();A.undo()}});
const route=()=>{let h=location.hash.slice(1);if(ALIAS[h]){const a=ALIAS[h];if(P)P.ui[a[1]]=a[2];h=a[0]}TAB=tabs().some(t=>t[0]===h)?h:'inicio';render();window.scrollTo(0,0)};
window.addEventListener('hashchange',route);


const A_newMeso=A.newMeso;Object.assign(A,XA);
{const _r=render;render=function(){_r();viewAsUI()};const _i=V.inicio;V.inicio=()=>{const h=_i(),k=h.indexOf('</p>');return k<0?h+bioCard():h.slice(0,k+4)+bioCard()+h.slice(k+4)}}
window.__app={get ROLE(){return ROLE},get P(){return P},get TAB(){return TAB}};
route();boot();
