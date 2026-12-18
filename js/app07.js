"use strict";
async function saveProfile(id){const p=S.profiles[id],sv=SAVED[id];
  if(!p){if(sv&&isAdmin()){const {error}=await sb.from('deportistas').delete().eq('id',id);if(error)throw error}delete SAVED[id];return}
  (p.ci||[]).forEach(r=>{if(!r.id)r.id=uid()});
  const snap=snapOf(p);const {datos,log,ci}=splitProfile(p);
  if(isAdmin()&&(!sv||sv.datos!==snap.datos||sv.nombre!==snap.nombre||sv.email!==snap.email)){
    const row={nombre:p.name,email:p.email||null,datos:JSON.parse(snap.datos)};
    const {error}=sv?await sb.from('deportistas').update(row).eq('id',id):await sb.from('deportistas').insert({id,...row});if(error)throw error;
    if(!sv)SAVED[id]={datos:snap.datos,nombre:snap.nombre,email:snap.email,log:{},ci:{}}}
  const svLog=(SAVED[id]||sv||{}).log||{},svCi=(SAVED[id]||sv||{}).ci||{};
  const up=[],del=[];Object.keys(snap.log).forEach(d=>{if(svLog[d]!==snap.log[d]&&/^\d{4}-\d{2}-\d{2}$/.test(d))up.push({deportista_id:id,fecha:d,datos:JSON.parse(snap.log[d])})});Object.keys(svLog).forEach(d=>{if(!(d in snap.log))del.push(d)});
  if(up.length){const {error}=await sb.from('registros').upsert(up);if(error)throw error}
  if(del.length){const {error}=await sb.from('registros').delete().eq('deportista_id',id).in('fecha',del);if(error)throw error}
  const cu=[],cd=[];Object.keys(snap.ci).forEach(k=>{if(svCi[k]!==snap.ci[k]){const r=JSON.parse(snap.ci[k]);cu.push({id:k,deportista_id:id,fecha:/^\d{4}-\d{2}-\d{2}$/.test(r.date||'')?r.date:null,datos:r})}});Object.keys(svCi).forEach(k=>{if(!(k in snap.ci))cd.push(k)});
  if(cu.length){const {error}=await sb.from('bienestar').upsert(cu);if(error)throw error}
  if(cd.length){const {error}=await sb.from('bienestar').delete().in('id',cd);if(error)throw error}
  SAVED[id]=snap}
async function selAll(table,ids){let out=[],from=0;for(;;){const {data,error}=await sb.from(table).select('*').in('deportista_id',ids).range(from,from+999);if(error)throw error;out=out.concat(data);if(data.length<1000)break;from+=1000}return out}
/* v5.04 · arranque: durante el inicio de sesión (BOOTING) las cargas de los módulos se lanzan a la vez con bootJob y app41.js
   espera a todas antes de pintar una sola vez */
let BOOTING=false;const BOOTJOBS=[];
function bootJob(f){const p=Promise.resolve().then(f).catch(e=>console.error('carga',e));if(BOOTING)BOOTJOBS.push(p);return p}
function bootDo(f){const p=bootJob(f);return BOOTING?undefined:p.then(()=>render())}
async function loadAll(){
  const {data:deps,error}=await sb.from('deportistas').select('*').order('creado');if(error)throw error;
  const ids=deps.map(d=>d.id);const [regs,bien]=ids.length?await Promise.all([selAll('registros',ids),selAll('bienestar',ids)]):[[],[]];
  const prof={};deps.forEach(d=>{prof[d.id]={...blankProfile(d.nombre),...(d.datos||{}),id:d.id,name:d.nombre,email:d.email||'',linked:!!d.user_id,log:{},ci:[],ui:{}}});
  regs.forEach(r=>{if(prof[r.deportista_id])prof[r.deportista_id].log[r.fecha]=r.datos});
  bien.forEach(b=>{const p=prof[b.deportista_id];if(p)p.ci.push({...b.datos,id:b.id})});
  Object.values(prof).forEach(p=>{SAVED[p.id]=snapOf(p)});
  const u=uiLoad();const mig=[];Object.values(prof).forEach(p=>{p.ui=(u&&u.ui&&u.ui[p.id])||{};if(migrate(p))mig.push(p.id)});
  S={profiles:prof,order:deps.map(d=>d.id),active:prof[u&&u.active]?u.active:(ids[0]||null)};P=S.profiles[S.active]||null;undoStack=[];
  if(mig.length){mig.forEach(i=>dirty.add(i));flush()}}
async function afterLogin(user){ME=user;
  const {data,error}=await sb.from('usuarios').select('rol,nombre,email').eq('id',user.id).maybeSingle();
  if(error)console.error(error);ROLE=data?data.rol:'deportista';MYNAME=data?(data.nombre||data.email):user.email;
  setSt('Cargando…');try{await loadAll();setSt('Guardado')}catch(e){console.error(e);setSt('Error al cargar')}
  route()}
async function boot(){
  if(!window.supabase){$('#main').innerHTML='<p>No se pudo cargar la conexión con la base de datos. Revisa tu conexión a internet y recarga.</p>';return}
  sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  sb.auth.onAuthStateChange((ev,session)=>{if(ev==='PASSWORD_RECOVERY'){AUTH={mode:'newpw',msg:''};ME=null;render()}});
  const {data:{session}}=await sb.auth.getSession();
  if(session&&session.user&&AUTH.mode!=='newpw')await afterLogin(session.user);else render();
}
async function saveTrack(id){if(!sb)return;try{const {error}=await sb.from('garmin').upsert({id,deportista_id:S.active,puntos:TR[id]});if(error)throw error}catch(e){console.error(e);setSt('No se pudo guardar el archivo de Garmin')}}
async function loadTrack(id){if(TR[id]||!sb)return;try{const {data,error}=await sb.from('garmin').select('puntos').eq('id',id).maybeSingle();if(error)throw error;if(data)TR[id]=data.puntos}catch(e){console.error(e)}}
async function dropTrack(id){delete TR[id];if(!sb)return;try{await sb.from('garmin').delete().eq('id',id)}catch(e){console.error(e)}}
function authView(){const m=AUTH.mode;
  const title={login:'Entrar',signup:'Crear cuenta',forgot:'Recuperar contraseña',newpw:'Nueva contraseña'}[m];
  return `<div class="authbox card"><h1 style="font-size:32px">${title}</h1><p class="lead">Cuaderno de entrenamiento</p>
   <form id="authForm" style="display:grid;gap:12px;margin-top:16px">
    ${m==='signup'?'<label class="f">Nombre<input class="inp" id="auName" autocomplete="name"></label>':''}
    ${m!=='newpw'?`<label class="f">Correo<input class="inp" id="auEmail" type="email" autocomplete="email" required value="${esc(AUTH.email||'')}"></label>`:''}
    ${m!=='forgot'?`<label class="f">Contraseña<input class="inp" id="auPw" type="password" autocomplete="${m==='login'?'current-password':'new-password'}" minlength="6" required></label>`:''}
    <button class="btn pri" type="submit" style="min-height:46px">${{login:'Entrar',signup:'Crear cuenta',forgot:'Enviar enlace',newpw:'Guardar contraseña'}[m]}</button>
   </form>
   ${AUTH.msg?`<p class="small" style="margin-top:12px;color:${AUTH.err?'var(--bad)':'var(--ok)'}">${esc(AUTH.msg)}</p>`:''}
   <div class="row small" style="margin-top:14px;justify-content:space-between">
    ${m==='login'?'<button class="btn ghost sm" data-a="auMode" data-v="signup">Crear una cuenta</button><button class="btn ghost sm" data-a="auMode" data-v="forgot">He olvidado la contraseña</button>':'<button class="btn ghost sm" data-a="auMode" data-v="login">Volver a entrar</button>'}
   </div></div>`}
document.addEventListener('submit',async e=>{if(e.target.id!=='authForm')return;e.preventDefault();const v=id=>{const x=$(id);return x?x.value.trim():''};const m=AUTH.mode;AUTH.email=v('#auEmail')||AUTH.email;AUTH.pw=$('#auPw')?$('#auPw').value:AUTH.pw;AUTH.name=v('#auName')||AUTH.name;AUTH.msg='Un momento…';AUTH.err=false;render();
  try{
    if(m==='login'){const {data,error}=await sb.auth.signInWithPassword({email:AUTH.email,password:AUTH.pw});if(error)throw error;AUTH={mode:'login',msg:''};await afterLogin(data.user);return}
    if(m==='signup'){const {data,error}=await sb.auth.signUp({email:AUTH.email,password:AUTH.pw,options:{data:{nombre:AUTH.name},emailRedirectTo:location.origin+location.pathname}});if(error)throw error;
      if(data.session){AUTH={mode:'login',msg:''};await afterLogin(data.user);return}AUTH={mode:'login',msg:'Cuenta creada. Revisa tu correo y pulsa el enlace de confirmación; después entra aquí.'};render();return}
    if(m==='forgot'){const {error}=await sb.auth.resetPasswordForEmail(AUTH.email,{redirectTo:location.origin+location.pathname});if(error)throw error;AUTH={mode:'login',msg:'Si el correo existe, te hemos enviado un enlace para cambiar la contraseña.'};render();return}
    if(m==='newpw'){const {data,error}=await sb.auth.updateUser({password:AUTH.pw});if(error)throw error;AUTH={mode:'login',msg:''};await afterLogin(data.user);return}
  }catch(err){AUTH.msg=traduceErr(err);AUTH.err=true;render()}
},true);
document.addEventListener('input',e=>{if(!e.target.closest('#authForm'))return;AUTH.email=$('#auEmail')?$('#auEmail').value.trim():AUTH.email;AUTH.pw=$('#auPw')?$('#auPw').value:AUTH.pw;AUTH.name=$('#auName')?$('#auName').value.trim():AUTH.name});
function traduceErr(e){const m=(e&&e.message)||String(e);if(/Invalid login/i.test(m))return 'Correo o contraseña incorrectos.';if(/Email not confirmed/i.test(m))return 'Tienes que confirmar el correo antes de entrar (revisa tu bandeja de entrada).';if(/already registered|already been registered/i.test(m))return 'Ese correo ya tiene cuenta. Entra o recupera la contraseña.';if(/Password should be/i.test(m))return 'La contraseña debe tener al menos 6 caracteres.';if(/rate limit/i.test(m))return 'Demasiados intentos; espera unos minutos.';return m}
