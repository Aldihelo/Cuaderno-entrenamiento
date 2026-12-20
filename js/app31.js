"use strict";
/* ============ ASCENDR · módulo 31 ============
   - Versión de la app (APP_VER) y novedades (NOVEDADES): en el menú y, para entrenadores y administrador, en las
     notificaciones. Numeración: cambios y arreglos suben el segundo número (1.13 → 1.14); un cambio grande con
     opciones nuevas sube el primero (2.01). Las versiones 1.01–1.13 corresponden a las PR #1–#13.
   - Manual de usuario en el menú: se lee docs/MANUAL.md y se muestra en una ventana con índice.
   - «Crear mi entrenamiento» también para los entrenadores (su propio perfil, asignado a sí mismos). */

/* ---------- versión y novedades ---------- */
const APP_VER='5.08';
const NOVEDADES=[
  {v:'5.08',ts:'2026-12-20T02:00:00+01:00',items:['Cada test realizado tiene una nota (dolor, compensaciones, sensaciones…): la escribe el entrenador en la sesión, el deportista la ve debajo del resultado y aparece en Evolución › Tests']},
  {v:'5.07',ts:'2026-12-20T01:30:00+01:00',items:['Si añades un test al plan después de registrar la sesión, la sesión avisa y con «+ Añadir a la sesión» ya se puede poner el resultado','Los bloques complementarios del microciclo salen en Entrenamiento como una sesión aparte ese día, con su registro, RPE, duración y similitud; no cuentan en la similitud de la semana, pero su carga sí suma. Desde una sesión registrada, «+ Sesión complementaria»','Al cambiar un ejercicio en el registro (✎) se busca en el repositorio; el deportista solo puede elegir ejercicios del repositorio','Buscador al elegir un test','Repeticiones posibles del C.E. según Nuzzo et al. 2024 (miembro superior: press banca; prensa: su tabla; el resto: tabla general). La autoevaluación no cambia','%PV: nuevos puntos del 10 y 15 % (Rodríguez-Rosell et al. 2020); por debajo del 10 % se marca como estimación sin datos']},
  {v:'5.06',ts:'2026-12-18T04:50:00+01:00',items:['En el móvil vuelve la batería del C.E. bajo el nombre de cada ejercicio del registro; pulsando el ejercicio se abre el panel, donde la batería da la pérdida de velocidad estimada','En Fisioterapia, el logo de la cabecera y el icono de la pestaña del navegador también pasan al azul verdoso del apartado']},
  {v:'5.05',ts:'2026-12-18T02:25:00+01:00',items:['En el móvil, el registro de Entrenamiento se ve entero: cada ejercicio con su pauta en dorado debajo del nombre y solo las casillas que se apuntan (reps, segundos, kg)','Al pulsar un ejercicio se abre un panel abajo con casillas grandes, botones − y +, las series, el vídeo y «‹ Anterior / Siguiente ›»','Cabecera en una sola línea, ventanas con los botones siempre a la vista, bienestar guardado en una línea, Inicio y Mis deportistas en tarjetas, microciclo en filas de casillas y la primera columna fija en las tablas anchas. En el ordenador no cambia nada']},
  {v:'5.04',ts:'2026-12-18T01:20:00+01:00',items:['La app arranca más rápido: pide a la vez los datos que antes pedía uno detrás de otro y pinta la pantalla una sola vez, con un «Cargando…» mientras tanto','Abre al instante con la versión guardada en el dispositivo; cuando hay una nueva, se descarga entera en segundo plano y sale el aviso «Actualizar»']},
  {v:'5.03',ts:'2026-12-17T18:00:00+01:00',items:['Perfiles: cada persona tiene su hueco de Entrenamiento y de Fisioterapia. Con «Asignar» eliges un readaptador para las dos partes o un entrenador y un fisioterapeuta; si falta una parte, se crea con los mismos datos','Si entrenador y fisio son distintos, la terapia activa sale dentro del entrenamiento del deportista y los dos ven lo que manda el otro. Si lo lleva un solo readaptador, no hay terapia activa: todo va en el microciclo','Ficha del paciente con apellidos, fecha de nacimiento y edad, sexo, DNI o NIE, teléfono, profesión, deporte y nivel, y número de historia clínica automático','«Vista paciente» para ver la app como la ve el paciente, y dosis completa en la terapia activa (%RM o VMP, %PV, C.E. y variables), por paciente','Política de privacidad actualizada (versión 2026-12-17): hay que aceptarla de nuevo al entrar']},
  {v:'5.02',ts:'2026-12-17T12:00:00+01:00',items:['Una persona en Entrenamiento y en Fisioterapia sin duplicar sus datos: «Añadir a Entrenamiento» en la ficha del paciente y «Añadir a Fisioterapia» en el Resumen del deportista. El nombre y el correo son los mismos en las dos','El fisioterapeuta elige qué ve el entrenador (diagnóstico, lesión, dolor, test, objetivos e indicaciones) y ve un resumen de su entrenamiento: sesiones, carga y bienestar','Al pasar un paciente a Entrenamiento se elige el entrenador: tú (si eres readaptador), uno de la lista o que lo asigne el administrador, al que le llega un aviso','Todo el apartado de Fisioterapia se ve en azul verdoso, el color de su tarjeta en la pantalla de inicio; Entrenamiento sigue en dorado','Los textos largos de las cifras del Resumen (como el nombre de la lesión) ya no se salen de su recuadro']},
  {v:'5.01',ts:'2026-12-17T01:00:00+01:00',items:['Pantalla de inicio para quien trabaja en Entrenamiento y Fisioterapia: se abre el último apartado que elegiste y el botón de la casa, junto a la campana, te devuelve a ella','Biblioteca propia: cada profesional tiene sus ejercicios, test y lesiones y los edita sin cambiar los de nadie. Al entrar se elige empezar con la del administrador o en blanco, y «Traer novedades» copia lo nuevo','Fisioterapeutas: el repositorio pasa al menú, con ejercicios, test y lesiones que pueden crear y editar']},
  {v:'4.01',ts:'2026-12-16T20:00:00+01:00',items:['Fisioterapia: roles de fisioterapeuta y readaptador; Mis pacientes con anamnesis, valoración (ROM, test, Daniels, dinamometría, ejercicio), diagnóstico, objetivos y tratamiento en calendario, terapia activa compartible por enlace, seguimiento y evolución; avisos cuando el paciente completa sus sesiones','Repositorio: 24 lesiones (con variantes y test recomendados) y 67 test con su ficha (qué evalúan, cuándo son positivos, signos, validez, fiabilidad y complementarios); test nuevos asociables a lesiones','Perfiles: una sola lista de personas con rol, entrenador, fisioterapeuta, archivar y eliminar','Recuperación de la FC a 1′, 2′ y 3′; bienestar por semana o mes en Evolución; carga visible al deportista si quieres','Apartados y bloques plegables (se recuerda cómo los dejas); ↑↓ dorados; botón Series a la izquierda del ejercicio; lupa para buscar; Clases en listas plegadas; ficha de deportista con flechas; repeticiones en el continuo variable']},
  {v:'3.03',ts:'2026-12-15T08:00:00+01:00',items:['La app instalada y el navegador cargan siempre la versión publicada al abrirse; la copia guardada solo se usa sin conexión','Si sale una versión nueva con la app abierta, aparece un aviso con el botón «Actualizar» (si tienes cambios sin guardar, te avisa antes)']},
  {v:'3.02',ts:'2026-12-14T10:17:00+01:00',items:['Entrenamiento: sin «Planificado» ni «Series»; %RM, %PV y carácter del esfuerzo en dorado (no se cambian). Con la carga y las repeticiones se estiman el %RM, el C.E. y la pérdida de velocidad reales (si hay RM estimado)','El entrenador elige en el + de cada ejercicio qué apunta el deportista: repeticiones, segundos o carga; la contracción va junto al nombre y «x lado» junto a las repeticiones','Descansos en filas doradas (vertical y horizontal) y, en horizontal, un botón «Series» dorado que despliega todas las series','Repositorio: miembro mixto (MX); los tipos de serie también se pueden renombrar y eliminar','Programación se abre en el microciclo actual; se puede eliminar el bienestar del día','Carga, uniformidad y exigencia por semanas del mes o por días de la semana','Valoraciones: interruptores para mostrar u ocultar apartados y calculadora de ritmos de VAM (% VAM y metros)']},
  {v:'3.01',ts:'2026-12-13T12:00:00+01:00',items:['Pauta: botón + en cada ejercicio para añadir variante, por lado, tipo de contracción, segundos, AMRAP, EMOM y vídeo; modalidad AMRAP o EMOM por bloque; «Otro…» para crear tipos de ejercicio y de bloque','Carácter del esfuerzo como batería; al pulsarla, la pérdida de velocidad estimada','Vista por series: quitar un ejercicio solo de una serie y series de más solo con los ejercicios que las tienen','Repositorio: clasificación, MI/MS y planos de movimiento; aviso si se añade un ejercicio muy parecido; Configuración (solo el administrador)','Registro: vídeo dentro de la sesión, nombre con lápiz, aviso si falta el esfuerzo percibido, duración propuesta y sesión completada plegada en verde','Perfiles: apartados plegados, archivar deportistas y eliminar cuentas; Mis deportistas con buscador','Nueva similitud por bloques y ejercicios, y semanal; carga, uniformidad y exigencia solo para el entrenador, con avisos']},
  {v:'2.01',ts:'2026-12-11T16:45:00+01:00',items:[
    'Series en vertical: botones Global / 1 / 2 / 3 para ver y cambiar cada serie; en horizontal, cada ejercicio despliega sus series. El deportista también lo ve al registrar.',
    '%PV y carácter del esfuerzo por separado: el %PV calcula las repeticiones con la tabla de pérdida de velocidad (miembro inferior o superior) y el C.E. muestra hechas (posibles según el %RM).',
    'El deportista ya no cambia el %RM ni el carácter del esfuerzo: apunta repeticiones y carga (también serie a serie) y, si la mide, la pérdida de velocidad.',
    'Cada entrenador puede crear su propio «Mi entrenamiento».',
    'Novedades en las notificaciones y número de versión en el menú.',
    'Manual de usuario en el menú.']},
  {v:'1.13',ts:'2026-12-11T15:30:00+01:00',items:['Ejercicios: casilla visible para escribir, buscador que permite crearlos y «Añadir ahora».','Iconos de línea para buscar y notificaciones.']},
  {v:'1.12',ts:'2026-12-11T13:00:00+01:00',items:['Tipos de bloque propios, intensidad antes que el control, series por separado y secuencia vertical u horizontal.','Batería de alta, informe del deportista y uso sin conexión.']},
  {v:'1.11',ts:'2026-12-11T10:00:00+01:00',items:['Campana de notificaciones, apartados plegables, resumen semanal por semana o mes y «Mi entrenamiento».','Lesión con escala EVA, FC máxima y umbrales.']}];
const newsHtml=(cur)=>NOVEDADES.map(n=>`<div class="newsv${n.v===cur?' cur':''}"><div class="row sp"><b>Versión ${esc(n.v)}</b><span class="small muted">${esc(fmtDY(n.ts.slice(0,10)))}</span></div><ul>${n.items.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`).join('');
function showNews(v){modal(`Novedades de ASCENDR`,`<p class="small muted" style="margin:0">Estás usando la versión ${APP_VER}.</p><div style="display:grid;gap:10px;max-height:60vh;overflow:auto">${newsHtml(v||APP_VER)}</div>`,[{l:'Cerrar',pri:true}])}
{const _nl=notifList;notifList=function(){const out=_nl();if(!isAdmin())return out;const L=(PREFS&&PREFS.leidas)||{};const now=Date.now();
  NOVEDADES.forEach(n=>{const ts=Date.parse(n.ts);if(now-ts>30*864e5)return;out.push({k:'ver:'+n.v,ts,pid:null,d:null,ic:'',t:`Novedades de ASCENDR ${n.v}`,s:n.items[0],go:'ver',nueva:!L['ver:'+n.v]})});
  return out.sort((a,b)=>b.ts-a.ts).slice(0,60)}}
{const _ng=A.notifGo;A.notifGo=d=>{if(String(d.k||'').startsWith('ver:')){markRead([d.k]);const pn=$('#notifPanel');if(pn)pn.hidden=true;showNews(d.k.slice(4));return}return _ng(d)}}
ICO.news='<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>';
ICO.book='<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 21.5A2.5 2.5 0 0 0 6.5 24H20"/>';
{const _np=notifPanel;notifPanel=function(){_np();document.querySelectorAll('#notifPanel .nitem[data-k^="ver:"] .nic').forEach(n=>{n.innerHTML=ic('news')})}}

/* ---------- menú: manual y versión ---------- */
function menuExtras(){const m=$('#topMenu');if(!m)return;
  if(!$('#manBtn')){const b=document.createElement('button');b.id='manBtn';b.className='tb';b.innerHTML=`${ic('book')} <span>Manual de usuario</span>`;m.insertBefore(b,$('#privBtn')||$('#refBtn')||null)}
  if(!$('#verBtn')){const b=document.createElement('button');b.id='verBtn';b.className='tb verb';b.innerHTML=`<span>Versión ${APP_VER}</span><span class="small">Novedades</span>`;m.appendChild(b)}
  $('#manBtn').style.display=ME?'':'none';$('#verBtn').style.display=ME?'':'none'}
{const _r=render;render=function(){_r();try{menuExtras()}catch(e){console.error(e)}}}
document.addEventListener('click',e=>{const t=e.target;
  if(t.closest('#manBtn')){e.preventDefault();const m=$('#topMenu');if(m)m.hidden=true;openManual();return}
  if(t.closest('#verBtn')){e.preventDefault();const m=$('#topMenu');if(m)m.hidden=true;showNews();return}
  /* sin ningún perfil abierto (p. ej., un entrenador nuevo) el menú general de acciones no responde: estas sí */
  if(!P){const el=t.closest('[data-a]');if(el&&['mioNew','notifOpen','notifGo','notifAll'].includes(el.dataset.a)){e.preventDefault();A[el.dataset.a](el.dataset)}}});

/* ---------- manual de usuario (Markdown sencillo → HTML) ---------- */
function mdInline(t){return esc(t).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\*)/g,'$1<i>$2</i>')
  .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>').replace(/(^|[\s(>])(https?:\/\/[^\s<)]+)/g,'$1<a href="$2" target="_blank" rel="noopener">$2</a>')}
function mdHtml(src){const L=String(src).replace(/\r/g,'').split('\n');let out='',i=0;const toc=[];const st=[];let para=[];
  const flushP=()=>{if(para.length){out+=`<p>${mdInline(para.join(' '))}</p>`;para=[]}};const closeL=()=>{while(st.length)out+=`</li></${st.pop().t}>`};
  while(i<L.length){const l=L[i];let m;
    if(/^\s*$/.test(l)){flushP();closeL();i++;continue}
    if((m=l.match(/^(#{1,4})\s+(.*)$/))){flushP();closeL();const lv=m[1].length,id='man-'+i;if(lv===2||lv===3)toc.push({lv,id,t:m[2]});out+=`<h${lv+1} id="${id}">${mdInline(m[2])}</h${lv+1}>`;i++;continue}
    if(/^---+\s*$/.test(l)){flushP();closeL();out+='<hr>';i++;continue}
    if(/^\|/.test(l)){flushP();closeL();const rows=[];while(i<L.length&&/^\|/.test(L[i]))rows.push(L[i++]);const cells=r=>r.replace(/^\||\|\s*$/g,'').split('|').map(c=>c.trim());
      out+=`<div class="scroll"><table class="t"><thead><tr>${cells(rows[0]).map(c=>`<th>${mdInline(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(2).map(r=>`<tr>${cells(r).map(c=>`<td>${mdInline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;continue}
    if((m=l.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/))){flushP();const ind=m[1].length,t=/\d/.test(m[2])?'ol':'ul';
      if(!st.length||ind>st.at(-1).ind){out+=`<${t}>`;st.push({t,ind})}else{while(st.length>1&&ind<st.at(-1).ind)out+=`</li></${st.pop().t}>`;out+='</li>'}
      out+=`<li>${mdInline(m[3])}`;i++;continue}
    if(st.length&&/^\s+\S/.test(l)){out+='<br>'+mdInline(l.trim());i++;continue}
    closeL();para.push(l.trim());i++}
  flushP();closeL();return {html:out,toc}}
async function openManual(){modal('Manual de usuario','<p class="muted">Cargando el manual…</p>',[{l:'Cerrar',pri:true}]);const box=$('#modalRoot .box');if(box)box.classList.add('wide');
  let txt=null;try{const r=await fetch('docs/MANUAL.md',{cache:'no-cache'});if(r.ok)txt=await r.text()}catch(e){}
  const bx=$('#modalRoot .box');if(!bx)return;const body=bx.querySelector('h2').nextElementSibling;
  if(!txt){body.outerHTML='<p>No se ha podido cargar el manual. Comprueba la conexión e inténtalo de nuevo.</p>';return}
  const {html,toc}=mdHtml(txt.replace(/^# .*\n/,''));
  body.outerHTML=`<div class="manwrap"><nav class="mantoc" aria-label="Índice del manual">${toc.map(x=>`<button class="lnk lv${x.lv}" data-to="${x.id}">${mdInline(x.t)}</button>`).join('')}</nav><div class="mandoc">${html}</div></div>`;
  bx.querySelector('.mantoc').addEventListener('click',e=>{const b=e.target.closest('[data-to]');if(!b)return;const el=bx.querySelector('#'+b.dataset.to);if(el)el.scrollIntoView({block:'start',behavior:'smooth'})})}

/* ---------- «Crear mi entrenamiento» (administrador y entrenadores) ---------- */
{const _vm=V.mio;V.mio=()=>{let h=_vm();h=h.replace('Crear mi perfil de entrenamiento','Crear mi entrenamiento');if(isSuper()||ownProfile()||!ME)return h;
  return h.replace(/<p style="margin:0">Aún no tienes perfil de entrenamiento propio\.[\s\S]*?<\/p>/,`<p style="margin-top:0">Aún no tienes perfil de entrenamiento propio. Se creará con tu nombre y tu correo (${esc(ME.email)}) y quedará asignado a ti.</p><button class="btn pri" data-a="mioNew">Crear mi entrenamiento</button>`)}}
A.mioNew=async()=>{if(!ME||!isGestor()||ownProfile())return;const p={...blankProfile(MYNAME||ME.email),id:newPid(),email:ME.email,log:{},ci:[],ui:{}};
  if(isSuper()){addProfile(p);setTimeout(()=>go('programacion'),50);return}
  const sn=snapOf(p);const {error}=await sb.from('deportistas').insert({id:p.id,nombre:p.name,email:p.email,entrenador_id:ME.id,datos:JSON.parse(sn.datos)});
  if(error){modal('No se pudo crear tu perfil',`<p>${esc(error.message)}</p><p class="small muted">Si el problema sigue, pídeselo al administrador.</p>`,[{l:'Vale',pri:true}]);return}
  SAVED[p.id]={datos:sn.datos,nombre:sn.nombre,email:sn.email,log:{},ci:{}};if(typeof COACHOF!=='undefined')COACHOF[p.id]=ME.id;
  S.profiles[p.id]=p;S.order.push(p.id);S.active=p.id;P=p;undoStack=[];touch('__meta');go('programacion')};
