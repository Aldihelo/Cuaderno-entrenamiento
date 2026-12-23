/* v5.11 · Deportistas: sin pantalla de inicio ni repositorio.
   Quien no es profesional (rol «deportista») entra directo a lo que tiene pautado:
   - solo entrenamiento → su entrenamiento; solo fisioterapia → «Mis ejercicios»;
   - las dos cosas (ficha de fisio sin enlazar a su perfil) → el último apartado usado (por defecto, el entrenamiento),
     con un selector «Mi entrenamiento | Mis ejercicios» arriba en lugar de la pantalla «¿Dónde quieres trabajar?».
   Con la ficha enlazada (v5.03) la fisioterapia ya va dentro del entrenamiento y no hay selector.
   El administrador en «Vista deportista» ve lo mismo (sin pantalla de inicio ni repositorio). */
const esCliente=()=>!!ME&&!GUEST&&(REALROL==='deportista'||!!ASATH);
const clienteMixto=()=>!!ME&&!GUEST&&!ASATH&&REALROL==='deportista'&&canModo();
{const _al=afterLogin;afterLogin=async function(user){await _al(user);if(esCliente()&&HOME){HOME=false;if(clienteMixto())MODO=modoGuardado()||'ent';render()}}}
{const _i=irInicio;irInicio=function(){if(esCliente())return;return _i()}}
{const _g=A.go;A.go=d=>{if(esCliente()&&d&&d.v==='repositorio')return;return _g(d)}}
{const _r=render;render=function(){if(esCliente()&&HOME)HOME=false;_r();if(!esCliente())return;
  const hb=$('#homeBtn');if(hb)hb.style.display='none';
  const rb=$('#repoBtn');if(rb)rb.style.display='none';
  document.querySelectorAll('#tabs a[data-v="repositorio"],#tabs a[data-a="fTop"][data-v="repo"]').forEach(a=>a.remove());
  if(clienteMixto()){const t=$('#tabs');if(t&&!t.querySelector('.modosw'))t.insertAdjacentHTML('afterbegin',`<span class="modosw" role="group" aria-label="Apartado"><button class="${MODO==='ent'?'on':''}" data-a="modo" data-v="ent" aria-pressed="${MODO==='ent'}">Mi entrenamiento</button><button class="${MODO==='fis'?'on':''}" data-a="modo" data-v="fis" aria-pressed="${MODO==='fis'}">Mis ejercicios</button></span>`)}}}
