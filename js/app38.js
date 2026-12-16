"use strict";
/* ============ ASCENDR · módulo 38 (v4.02): acceso a Fisioterapia desde el menú ============
   «Ir a Fisioterapia» / «Ir a Entrenamiento» en el menú para quien tiene el conmutador (admin, readaptador y clientes
   con perfil de entrenamiento y ficha de paciente). Usa REALROL, MODO, PACS, GUEST y canSwitch() de app37.js. */
const canModo=()=>!!ME&&!GUEST&&(canSwitch()||(REALROL==='deportista'&&Object.keys(S.profiles||{}).length>0&&(PACS||[]).some(p=>p.user_id===ME.id)));
function modoMenu(){const m=$('#topMenu');if(!m)return;let b=$('#modoBtn');if(!b){b=document.createElement('button');b.id='modoBtn';b.className='tb';b.dataset.a='modo';m.insertBefore(b,m.firstChild)}
  const fis=MODO==='fis';b.style.display=canModo()?'':'none';b.dataset.v=fis?'ent':'fis';b.textContent=fis?'Ir a Entrenamiento':'Ir a Fisioterapia'}
{const _r=render;render=function(){_r();try{modoMenu()}catch(e){console.error(e)}}}
