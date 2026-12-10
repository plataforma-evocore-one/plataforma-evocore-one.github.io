/* EvoCore One · Conversas (chat entre a plataforma e as empresas clientes)
   Mensagens guardadas no Supabase (plano grátis). Cada empresa tem um canal secreto;
   só quem sabe a senha de um usuário da empresa consegue abrir o canal. O dono lê todos com a chave dele.
   © 2026 João Daniel F. Moura */
(function(){
'use strict';
const te = new TextEncoder(), td = new TextDecoder();
const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u)));
const unb = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const aleat = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2,'0')).join('');
async function chave(seg, sal, it){ const b = await crypto.subtle.importKey('raw', te.encode(seg), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({name:'PBKDF2', salt:te.encode(sal), iterations:it, hash:'SHA-256'}, b, {name:'AES-GCM', length:256}, false, ['encrypt','decrypt']); }
async function cifra(txt, k){ const i = crypto.getRandomValues(new Uint8Array(12)); const c = await crypto.subtle.encrypt({name:'AES-GCM', iv:i}, k, te.encode(txt)); return {i:b64(i), c:b64(c)}; }
async function decifra(o, k){ try { return td.decode(await crypto.subtle.decrypt({name:'AES-GCM', iv:unb(o.i)}, k, unb(o.c))); } catch(e){ return null; } }
const chaveDono = () => { try { return localStorage.getItem('evocore_dono_chave') || sessionStorage.getItem('evocore_dono_chave') || ''; } catch(e){ return ''; } };
const kDono = ch => chave(ch.trim().toUpperCase(), 'evocore-conversas', 100000);
const kUsu = (sal, emp, login, senha) => chave(senha, sal+':chat:'+emp+':'+login, 60000);
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hora = iso => { const d = new Date(iso), h = new Date(); const hm = d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}); return d.toDateString() === h.toDateString() ? hm : d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})+' '+hm; };

/* ---------- acesso ao banco (Supabase REST) ---------- */
function api(cfg, cab){ const H = Object.assign({apikey:cfg.key, 'Content-Type':'application/json'}, cab||{}); if (/^eyJ/.test(cfg.key)) H.Authorization = 'Bearer '+cfg.key; const base = cfg.url.replace(/\/+$/,'') + '/rest/v1/mensagens';
 return {
  lista: async (q) => { const r = await fetch(base+'?'+q, {headers:H, cache:'no-store'}); if (!r.ok) throw new Error('ler '+r.status); return r.json(); },
  envia: async (m) => { const r = await fetch(base, {method:'POST', headers:Object.assign({Prefer:'return=representation'}, H), body:JSON.stringify(m)}); if (!r.ok) throw new Error('enviar '+r.status); return (await r.json())[0]; },
  apaga: async (canal) => { const r = await fetch(base+'?canal=eq.'+encodeURIComponent(canal), {method:'DELETE', headers:H}); if (!r.ok) throw new Error('apagar '+r.status); }
 }; }

/* ---------- dono: cofre das conversas (token do dono + canal de cada empresa) ---------- */
async function abreCofreChat(AC){ const ch = chaveDono(); if (!ch || !AC.chat || !AC.chat.d) return null; const t = await decifra(AC.chat.d, await kDono(ch)); return t ? JSON.parse(t) : null; }
async function salvaCofreChat(AC, obj){ AC.chat.d = await cifra(JSON.stringify(obj), await kDono(chaveDono())); }
/* chamado ao criar usuário ou trocar senha: libera a conversa para esse usuário */
async function selaUsuario(AC, e, u, senha){ if (!AC.chat || !AC.chat.d) return false; const C = await abreCofreChat(AC); if (!C) return false; C.canais = C.canais || {};
 if (!C.canais[e.id]) { C.canais[e.id] = aleat(24); await salvaCofreChat(AC, C); }
 u.k = await cifra(C.canais[e.id], await kUsu(AC.sal, e.id, u.login, senha)); return true; }
/* chamado no login do cliente: descobre o canal da empresa */
async function abreCanal(sal, emp, login, senha, k){ if (!k) return null; return decifra(k, await kUsu(sal, emp, login, senha)); }

/* ---------- SQL que o dono cola no Supabase ---------- */
const sql = T => `-- EvoCore One · Conversas. Cole no SQL Editor do Supabase e clique em Run.
create table if not exists public.mensagens (
  id bigint generated always as identity primary key,
  canal text not null,
  de text not null check (de in ('cliente','plataforma')),
  autor text,
  texto text not null check (char_length(texto) between 1 and 4000),
  criado timestamptz not null default now()
);
create index if not exists mensagens_canal_id on public.mensagens (canal, id);
create or replace function public.evo_cab(n text) returns text language sql stable as $$
  select coalesce(current_setting('request.headers', true)::json->>n, '') $$;
alter table public.mensagens enable row level security;
drop policy if exists evo_ler on public.mensagens;
drop policy if exists evo_escrever on public.mensagens;
drop policy if exists evo_apagar on public.mensagens;
create policy evo_ler on public.mensagens for select to anon
  using ((char_length(canal) >= 40 and canal = public.evo_cab('x-canal')) or public.evo_cab('x-dono') = '${T}');
create policy evo_escrever on public.mensagens for insert to anon
  with check ((char_length(canal) >= 40 and canal = public.evo_cab('x-canal') and de = 'cliente') or (public.evo_cab('x-dono') = '${T}' and de = 'plataforma'));
create policy evo_apagar on public.mensagens for delete to anon
  using (public.evo_cab('x-dono') = '${T}');
grant select, insert, delete on public.mensagens to anon;`;

const ATALHOS = [['/saudacao','Olá! Tudo bem? Aqui é da EvoCore One. Como posso ajudar?'],['/acesso','Para entrar: abra https://plataforma-evocore-one.github.io/ e digite o seu usuário e a sua senha. Esqueceu a senha? Clique em "Esqueci minha senha".'],['/tlt','No menu TLT você encontra o passo a passo de cada parte da plataforma, com aulas curtas.'],['/obrigado','Obrigado pelo contato! Qualquer dúvida, é só chamar aqui.']];

/* ---------- tela do dono ---------- */
let timerDono = null;
async function telaDono(X, topo, salvar){ const AC = X.acessos = X.acessos || {empresas:[]}; clearInterval(timerDono);
 const app = document.getElementById('app');
 if (!AC.chat || !AC.chat.url) return configura(X, topo, salvar);
 const C = await abreCofreChat(AC);
 if (!C) { app.innerHTML = topo + '<div class="card"><p>Não consegui abrir as conversas com a chave deste aparelho. Entre com a chave do dono e tente de novo.</p></div>'; return; }
 const db = api(AC.chat, {'x-dono':C.T}); const nomeDe = {}; Object.entries(C.canais||{}).forEach(([emp, canal]) => { const e = AC.empresas.find(x => x.id === emp); nomeDe[canal] = e ? e.nome : emp; });
 X.chatSt = X.chatSt || {}; X.chatAt = X.chatAt || ATALHOS; let msgs = [], ultimo = 0, sel = X.chatSel || '', filtro = 'abertas', busca = '';
 app.innerHTML = topo + `<style>.cv{display:grid;grid-template-columns:330px 1fr;gap:12px;min-height:560px}.cv-l,.cv-r{background:var(--card);border:1px solid var(--line);border-radius:14px;display:flex;flex-direction:column;min-height:0}.cv-it{display:flex;gap:10px;padding:10px 12px;border-bottom:1px solid var(--line);cursor:pointer}.cv-it:hover,.cv-it.on{background:var(--card2)}.cv-av{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:var(--ac);color:#04201d;font-weight:800}.cv-it b{display:block;font-size:14px}.cv-it small{color:var(--tx2);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px}.cv-msgs{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:8px;max-height:460px}.cv-b{max-width:75%;padding:8px 12px;border-radius:12px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}.cv-b small{display:block;font-size:11px;color:var(--tx2);margin-top:3px;text-align:right}.cv-b.cli{align-self:flex-start;background:var(--card2);border:1px solid var(--line)}.cv-b.pla{align-self:flex-end;background:rgba(45,212,191,.16);border:1px solid rgba(45,212,191,.4)}.cv-nlida{background:var(--red);color:#fff;border-radius:99px;font-size:11px;padding:1px 7px;font-weight:800;margin-left:auto;align-self:center}@media(max-width:820px){.cv{grid-template-columns:1fr}}</style>
 <div class="row" style="justify-content:space-between;margin-bottom:10px"><div class="tabs" style="margin:0" id="cvF"><a href="#" data-f="abertas" class="on">Abertas</a><a href="#" data-f="resolvidas">Resolvidas</a><a href="#" data-f="todas">Todas</a></div><span class="muted" style="font-size:13px" id="cvSt">Conectando…</span></div>
 <div class="cv"><div class="cv-l"><div style="padding:10px"><input id="cvBusca" placeholder="Buscar empresa ou palavra da conversa"></div><div id="cvLista" style="overflow:auto;flex:1"></div></div>
 <div class="cv-r" id="cvDir"><div class="empty" style="margin:auto">Escolha uma conversa à esquerda.</div></div></div>
 <p class="muted" style="font-size:12.5px">As empresas aparecem aqui quando um usuário delas recebe senha nova ou é criado depois que as conversas foram ligadas. Para liberar quem já existia: Acessos dos clientes → <b>Trocar senha</b>.</p>`;
 const st = canal => { const doCli = msgs.filter(m => m.canal===canal && m.de==='cliente'); const ultCli = doCli.length ? doCli[doCli.length-1].id : 0; const s = X.chatSt[canal] || {}; return {aberta: ultCli > (s.res||0) || (!s.res && doCli.length>0), naoLidas: doCli.filter(m => m.id > (s.lido||0)).length}; };
 const lista = () => { const canais = [...new Set([...Object.values(C.canais||{}), ...msgs.map(m=>m.canal)])];
  const L = canais.map(c => { const ms = msgs.filter(m=>m.canal===c); const u = ms[ms.length-1]; return {c, nome:nomeDe[c]||'Empresa removida', u, s:st(c)}; })
   .filter(x => filtro==='todas' || (filtro==='abertas' ? x.s.aberta : !x.s.aberta && x.u))
   .filter(x => !busca || (x.nome+' '+msgs.filter(m=>m.canal===x.c).map(m=>m.texto).join(' ')).toLowerCase().includes(busca))
   .sort((a,b) => (b.u?b.u.id:0) - (a.u?a.u.id:0));
  document.getElementById('cvLista').innerHTML = L.map(x => `<div class="cv-it ${x.c===sel?'on':''}" data-c="${x.c}"><span class="cv-av">${esc(x.nome.charAt(0).toUpperCase())}</span><span style="min-width:0;flex:1"><b>${esc(x.nome)}</b><small>${x.u ? (x.u.de==='plataforma'?'Você: ':'')+esc(x.u.texto) : 'Sem mensagens ainda'}</small></span>${x.s.naoLidas?`<span class="cv-nlida">${x.s.naoLidas}</span>`:x.u?`<small style="color:var(--tx3);font-size:11px">${hora(x.u.criado)}</small>`:''}</div>`).join('') || `<div class="empty">${filtro==='abertas'?'Nenhuma conversa aberta. Tudo respondido!':'Nada por aqui.'}</div>`;
  document.querySelectorAll('#cvLista [data-c]').forEach(d => d.onclick = () => { sel = d.dataset.c; X.chatSel = sel; conversa(); lista(); }); };
 const conversa = () => { const dir = document.getElementById('cvDir'); if (!sel) return; const ms = msgs.filter(m=>m.canal===sel); const s = st(sel);
  X.chatSt[sel] = Object.assign({}, X.chatSt[sel], {lido: ms.length ? ms[ms.length-1].id : 0}); salvar(X);
  dir.innerHTML = `<div class="row" style="justify-content:space-between;padding:10px 14px;border-bottom:1px solid var(--line)"><span class="row"><span class="cv-av">${esc((nomeDe[sel]||'?').charAt(0))}</span><b>${esc(nomeDe[sel]||'Empresa removida')}</b></span><span class="row" style="gap:6px">${s.aberta?'<button class="btn sm pri" id="cvRes">✓ Resolver</button>':'<button class="btn sm" id="cvAbre">Reabrir</button>'}<button class="btn sm dng" id="cvDel" title="Apagar todas as mensagens desta conversa">Apagar</button></span></div>
  <div class="cv-msgs" id="cvMsgs">${ms.map(m => `<div class="cv-b ${m.de==='cliente'?'cli':'pla'}">${m.de==='cliente'&&m.autor?`<b style="font-size:12px;color:var(--ac2)">${esc(m.autor)}</b><br>`:''}${esc(m.texto)}<small>${hora(m.criado)}</small></div>`).join('') || '<div class="empty" style="margin:auto">Nenhuma mensagem ainda. Escreva a primeira!</div>'}</div>
  <div style="padding:8px 12px;border-top:1px solid var(--line)"><div class="row" style="gap:6px;margin-bottom:6px">${X.chatAt.map(([a],i)=>`<button class="btn sm" data-at="${i}">${esc(a)}</button>`).join('')}</div>
  <div class="row" style="flex-wrap:nowrap"><textarea id="cvTx" placeholder="Escreva a resposta… (Enter envia, Shift+Enter quebra linha)" style="min-height:48px;flex:1"></textarea><button class="btn pri" id="cvEnv">Enviar</button></div></div>`;
  const box = document.getElementById('cvMsgs'); box.scrollTop = box.scrollHeight;
  dir.querySelectorAll('[data-at]').forEach(b => b.onclick = () => { const t = document.getElementById('cvTx'); t.value = X.chatAt[b.dataset.at][1]; t.focus(); });
  const env = async () => { const t = document.getElementById('cvTx'), txt = t.value.trim(); if (!txt) return; t.disabled = true; try { await db.envia({canal:sel, de:'plataforma', autor:'EvoCore One', texto:txt}); t.value = ''; await puxa(); } catch(e){ alert('Não consegui enviar. Confira a internet e tente de novo.'); } t.disabled = false; t.focus(); };
  document.getElementById('cvEnv').onclick = env; document.getElementById('cvTx').onkeydown = e => { if (e.key==='Enter' && !e.shiftKey) { e.preventDefault(); env(); } };
  const r = document.getElementById('cvRes'); if (r) r.onclick = () => { X.chatSt[sel] = Object.assign({}, X.chatSt[sel], {res: ms.length ? ms[ms.length-1].id : 1}); salvar(X); conversa(); lista(); };
  const a = document.getElementById('cvAbre'); if (a) a.onclick = () => { X.chatSt[sel] = Object.assign({}, X.chatSt[sel], {res: 0}); salvar(X); conversa(); lista(); };
  document.getElementById('cvDel').onclick = async () => { if (!confirm('Apagar TODAS as mensagens da conversa com '+(nomeDe[sel]||'esta empresa')+'? Não dá para desfazer.')) return; try { await db.apaga(sel); msgs = msgs.filter(m=>m.canal!==sel); conversa(); lista(); } catch(e){ alert('Não consegui apagar agora.'); } }; };
 const puxa = async () => { try { const novas = await db.lista('select=*&order=id.asc&limit=1000&id=gt.'+ultimo); if (novas.length) { msgs = msgs.concat(novas); ultimo = novas[novas.length-1].id; lista(); if (sel && novas.some(m=>m.canal===sel)) conversa(); } document.getElementById('cvSt').textContent = 'Atualizado às '+new Date().toLocaleTimeString('pt-BR'); }
  catch(e){ const s = document.getElementById('cvSt'); if (s) s.innerHTML = '<span style="color:var(--red)">Sem conexão com o banco das conversas. Tentando de novo…</span>'; } };
 document.querySelectorAll('#cvF [data-f]').forEach(a => a.onclick = ev => { ev.preventDefault(); filtro = a.dataset.f; document.querySelectorAll('#cvF a').forEach(x=>x.classList.toggle('on', x===a)); lista(); });
 document.getElementById('cvBusca').oninput = e => { busca = e.target.value.trim().toLowerCase(); lista(); };
 lista(); await puxa(); if (sel) conversa();
 timerDono = setInterval(() => { if (!document.getElementById('cvLista')) return clearInterval(timerDono); puxa(); }, 5000); }

/* ---------- assistente de configuração (uma vez só) ---------- */
function configura(X, topo, salvar){ const AC = X.acessos; X.chatT = X.chatT || aleat(24); salvar(X);
 document.getElementById('app').innerHTML = topo + `<div class="card" style="border-color:var(--ac)"><h2 style="margin-top:0">Ligar as conversas (uma vez só, uns 10 minutos)</h2>
 <p class="muted" style="margin-top:0">As mensagens ficam guardadas num banco de dados grátis (Supabase) que fica no seu nome. Depois disso, cada empresa cliente conversa com você aqui dentro, com tudo registrado.</p>
 <h3>1. Criar o banco grátis</h3><ol style="padding-left:20px"><li>Abra <a href="https://supabase.com/dashboard/sign-up" target="_blank" rel="noopener">supabase.com</a> e crie a conta (pode usar <b>Continue with GitHub</b>).</li><li>Clique em <b>New project</b>. <b>Name:</b> evocore · <b>Database Password:</b> clique em <b>Generate a password</b> e guarde num lugar seguro · <b>Region:</b> South America (São Paulo).</li><li>Clique em <b>Create new project</b> e espere uns 2 minutos até terminar.</li></ol>
 <h3>2. Criar a tabela das mensagens</h3><ol style="padding-left:20px"><li>Clique aqui: <button class="btn sm pri" id="cfSql">📋 Copiar o comando</button></li><li>No Supabase, menu da esquerda: <b>SQL Editor</b>. Clique na área de texto, aperte <b>Ctrl + V</b> e clique em <b>Run</b>.</li><li>Deve aparecer <b>Success. No rows returned</b>.</li></ol>
 <h3>3. Ligar na plataforma</h3><ol style="padding-left:20px"><li>No Supabase, clique em <b>Connect</b> (no alto) ou em <b>Project Settings → API Keys</b>.</li><li>Copie a <b>Project URL</b> (começa com https:// e termina com .supabase.co) e cole aqui:</li></ol>
 <input id="cfUrl" placeholder="https://xxxxxxxx.supabase.co" style="margin-bottom:8px">
 <ol start="3" style="padding-left:20px"><li>Copie a chave <b>publishable</b> (começa com sb_publishable_) ou, se não houver, a <b>anon public</b> (começa com eyJ), e cole aqui. Ela é pública por natureza; a segurança está nas regras do passo 2.</li></ol>
 <input id="cfKey" placeholder="sb_publishable_… ou eyJ…">
 <button class="btn pri" id="cfOk" style="margin-top:12px">Testar e ligar as conversas</button><div id="cfMsg" style="margin-top:8px"></div></div>`;
 document.getElementById('cfSql').onclick = async () => { const s = sql(X.chatT); try { await navigator.clipboard.writeText(s); window.toast ? toast('Comando copiado') : 0; } catch(e){ prompt('Copie o comando:', s); } };
 document.getElementById('cfOk').onclick = async () => { const url = document.getElementById('cfUrl').value.trim().replace(/\/+$/,''), key = document.getElementById('cfKey').value.trim(), msg = document.getElementById('cfMsg');
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)) { msg.innerHTML = '<span style="color:var(--yel)">A Project URL deve ser parecida com https://abcdefgh.supabase.co</span>'; return; }
  if (!/^(sb_publishable_|eyJ)/.test(key)) { msg.innerHTML = '<span style="color:var(--yel)">Cole a chave publishable (sb_publishable_…) ou anon (eyJ…). Nunca a secret.</span>'; return; }
  if (!chaveDono()) { msg.innerHTML = '<span style="color:var(--red)">Entre com a chave do dono neste aparelho antes de ligar.</span>'; return; }
  msg.innerHTML = '<span class="muted">Testando…</span>';
  try { await api({url, key}, {'x-dono':X.chatT}).lista('select=id&limit=1'); }
  catch(e){ msg.innerHTML = '<span style="color:var(--red);font-weight:700">O Supabase não aceitou. Confira se rodou o comando do passo 2 (deve dar Success) e se copiou a URL e a chave certas.</span>'; return; }
  AC.chat = {url, key, d:null}; await salvaCofreChat(AC, {T:X.chatT, canais:{}}); delete X.chatT; salvar(X); if (window.toast) toast('Conversas ligadas!'); telaDono(X, topo, salvar); };
}

/* ---------- botão de conversa do cliente ---------- */
let timerCli = null;
function botaoCliente(sessao, cfg){ if (!sessao || !sessao.canal || !cfg || !cfg.url || document.getElementById('cvBot')) return;
 const db = api(cfg, {'x-canal':sessao.canal}); const LK = 'evocore_chat_lido_'+sessao.emp; let msgs = [], ultimo = 0, aberto = false;
 const w = document.createElement('div'); w.innerHTML = `<style>#cvBot{position:fixed;right:18px;bottom:18px;z-index:45;border:0;border-radius:99px;padding:12px 18px;background:var(--ac);color:#04201d;font-weight:800;box-shadow:0 8px 24px rgba(0,0,0,.35);cursor:pointer;font-size:15px}#cvBot i{font-style:normal;background:var(--red);color:#fff;border-radius:99px;padding:0 7px;margin-left:6px;font-size:12px}#cvPan{position:fixed;right:18px;bottom:78px;z-index:46;width:min(380px,calc(100vw - 24px));height:min(520px,calc(100vh - 120px));background:var(--card);border:1px solid var(--ac);border-radius:16px;display:none;flex-direction:column;box-shadow:0 12px 40px rgba(0,0,0,.45)}#cvPan.on{display:flex}#cvPan .cv-msgs{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:8px}#cvPan .cv-b{max-width:80%;padding:8px 12px;border-radius:12px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}#cvPan .cv-b small{display:block;font-size:11px;color:var(--tx2);margin-top:3px;text-align:right}#cvPan .cli{align-self:flex-end;background:rgba(45,212,191,.16);border:1px solid rgba(45,212,191,.4)}#cvPan .pla{align-self:flex-start;background:var(--card2);border:1px solid var(--line)}</style>
 <button id="cvBot" type="button">💬 Fale com a EvoCore<span id="cvN"></span></button>
 <div id="cvPan"><div class="row" style="justify-content:space-between;padding:10px 14px;border-bottom:1px solid var(--line)"><b>Fale com a EvoCore One</b><button class="btn sm" id="cvX" type="button">✕</button></div><div class="cv-msgs" id="cvCm"></div>
 <div style="padding:8px;border-top:1px solid var(--line)" class="row"><textarea id="cvCt" placeholder="Escreva a sua mensagem… (Enter envia)" style="min-height:44px;flex:1"></textarea><button class="btn pri" id="cvCe" type="button">Enviar</button></div></div>`;
 document.body.appendChild(w);
 const desenha = () => { const lido = +localStorage.getItem(LK) || 0; const n = msgs.filter(m => m.de==='plataforma' && m.id > lido).length; document.getElementById('cvN').innerHTML = n && !aberto ? `<i>${n}</i>` : '';
  if (!aberto) return; const box = document.getElementById('cvCm'); box.innerHTML = msgs.map(m => `<div class="cv-b ${m.de==='cliente'?'cli':'pla'}">${m.de==='cliente'&&m.autor?`<b style="font-size:12px;color:var(--ac2)">${esc(m.autor)}</b><br>`:''}${esc(m.texto)}<small>${hora(m.criado)}</small></div>`).join('') || '<div class="empty" style="margin:auto">Mande a sua dúvida ou pedido. Respondemos por aqui, e fica tudo registrado.</div>'; box.scrollTop = box.scrollHeight;
  if (msgs.length) localStorage.setItem(LK, msgs[msgs.length-1].id); };
 const puxa = async () => { try { const novas = await db.lista('select=*&order=id.asc&limit=500&canal=eq.'+encodeURIComponent(sessao.canal)+'&id=gt.'+ultimo); if (novas.length) { msgs = msgs.concat(novas); ultimo = novas[novas.length-1].id; } desenha(); } catch(e){} };
 const env = async () => { const t = document.getElementById('cvCt'), txt = t.value.trim(); if (!txt) return; t.disabled = true; try { await db.envia({canal:sessao.canal, de:'cliente', autor:sessao.nome||sessao.login, texto:txt}); t.value=''; await puxa(); } catch(e){ alert('Não consegui enviar. Confira a internet e tente de novo.'); } t.disabled = false; t.focus(); };
 const ciclo = () => { clearInterval(timerCli); timerCli = setInterval(puxa, aberto ? 4000 : 20000); };
 document.getElementById('cvBot').onclick = () => { aberto = !aberto; document.getElementById('cvPan').classList.toggle('on', aberto); desenha(); ciclo(); if (aberto) document.getElementById('cvCt').focus(); };
 document.getElementById('cvX').onclick = () => { aberto = false; document.getElementById('cvPan').classList.remove('on'); ciclo(); };
 document.getElementById('cvCe').onclick = env; document.getElementById('cvCt').onkeydown = e => { if (e.key==='Enter' && !e.shiftKey) { e.preventDefault(); env(); } };
 puxa(); ciclo(); }

window.CONV = {selaUsuario, abreCanal, telaDono, botaoCliente, sql};
})();
