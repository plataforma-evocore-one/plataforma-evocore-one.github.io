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
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(s)))].map(x => x.toString(16).padStart(2,'0')).join('');
const chaveDono = () => { try { return localStorage.getItem('evocore_dono_chave') || sessionStorage.getItem('evocore_dono_chave') || ''; } catch(e){ return ''; } };
const kDono = ch => chave(ch.trim().toUpperCase(), 'evocore-conversas', 100000);
const kUsu = (sal, emp, login, senha) => chave(senha, sal+':chat:'+emp+':'+login, 60000);
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hora = iso => { const d = new Date(iso), h = new Date(); const hm = d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}); return d.toDateString() === h.toDateString() ? hm : d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})+' '+hm; };

/* ---------- acesso ao banco (Supabase REST) ---------- */
function api(cfg, cab, tabela){ const H = Object.assign({apikey:cfg.key, 'Content-Type':'application/json'}, cab||{}); if (/^eyJ/.test(cfg.key)) H.Authorization = 'Bearer '+cfg.key; const base = cfg.url.replace(/\/+$/,'') + '/rest/v1/' + (tabela||'mensagens');
 return {
  lista: async (q) => { const r = await fetch(base+'?'+q, {headers:H, cache:'no-store'}); if (!r.ok) throw new Error('ler '+r.status); return r.json(); },
  envia: async (m) => { const r = await fetch(base, {method:'POST', headers:Object.assign({Prefer:'return=representation'}, H), body:JSON.stringify(m)}); if (!r.ok) throw new Error('enviar '+r.status); return (await r.json())[0]; },
  apaga: async (canal, campo) => { const r = await fetch(base+'?'+(campo||'canal')+'=eq.'+encodeURIComponent(canal), {method:'DELETE', headers:H}); if (!r.ok) throw new Error('apagar '+r.status); }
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
grant select, insert, delete on public.mensagens to anon;
-- Atendimento: cada empresa conversa com os clientes e fornecedores dela pelo link de atendimento
create extension if not exists pgcrypto with schema extensions;
create table if not exists public.atend (
  id bigint generated always as identity primary key,
  emp text not null,
  visita text not null,
  de text not null check (de in ('visitante','empresa')),
  nome text,
  contato text,
  texto text not null check (char_length(texto) between 1 and 4000),
  criado timestamptz not null default now()
);
create index if not exists atend_emp_id on public.atend (emp, id);
create index if not exists atend_visita_id on public.atend (visita, id);
create or replace function public.evo_hash(n text) returns text language sql stable as $$
  select encode(extensions.digest(public.evo_cab(n), 'sha256'), 'hex') $$;
alter table public.atend enable row level security;
drop policy if exists evo_a_ler on public.atend;
drop policy if exists evo_a_escrever on public.atend;
drop policy if exists evo_a_apagar on public.atend;
create policy evo_a_ler on public.atend for select to anon
  using ((char_length(visita) >= 40 and visita = public.evo_cab('x-visita')) or (public.evo_cab('x-empresa') <> '' and emp = public.evo_hash('x-empresa')));
create policy evo_a_escrever on public.atend for insert to anon
  with check ((char_length(visita) >= 40 and visita = public.evo_cab('x-visita') and de = 'visitante' and char_length(emp) = 64) or (public.evo_cab('x-empresa') <> '' and emp = public.evo_hash('x-empresa') and de = 'empresa'));
create policy evo_a_apagar on public.atend for delete to anon
  using (public.evo_cab('x-empresa') <> '' and emp = public.evo_hash('x-empresa'));
grant select, insert, delete on public.atend to anon;
-- WhatsApp integrado (Evolution API): números conectados e mensagens, cada empresa vê só o dela
create table if not exists public.wa_inst (
  emp text primary key,
  inst text unique not null,
  estado text,
  qr text,
  numero text,
  atualizado timestamptz default now()
);
create table if not exists public.wa_msgs (
  id bigint generated always as identity primary key,
  emp text not null,
  jid text not null,
  nome text,
  de_mim boolean not null default false,
  texto text not null,
  wid text not null,
  criado timestamptz not null default now(),
  unique (emp, wid)
);
create index if not exists wa_msgs_emp_id on public.wa_msgs (emp, id);
alter table public.wa_inst enable row level security;
alter table public.wa_msgs enable row level security;
drop policy if exists evo_wi_ler on public.wa_inst;
drop policy if exists evo_wm_ler on public.wa_msgs;
create policy evo_wi_ler on public.wa_inst for select to anon using (public.evo_cab('x-empresa') <> '' and emp = public.evo_hash('x-empresa'));
create policy evo_wm_ler on public.wa_msgs for select to anon using (public.evo_cab('x-empresa') <> '' and emp = public.evo_hash('x-empresa'));
grant select on public.wa_inst, public.wa_msgs to anon;`;
const FUNCAO_WA = "// EvoCore One · função evo-wa (Supabase Edge Function)\n// Liga a EvoCore One à Evolution API (WhatsApp). Recebe os eventos da Evolution (webhook)\n// e executa os pedidos da plataforma (conectar, estado, enviar, desconectar).\n// Segredos necessários (Supabase → Edge Functions → Secrets): EVOLUTION_URL, EVOLUTION_APIKEY, WEBHOOK_SEGREDO.\n// © 2026 João Daniel F. Moura\nimport { createClient } from 'npm:@supabase/supabase-js@2';\nconst SB = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);\nconst EVO = (Deno.env.get('EVOLUTION_URL') || '').replace(/\\/+$/, '');\nconst KEY = Deno.env.get('EVOLUTION_APIKEY') || '';\nconst WS = Deno.env.get('WEBHOOK_SEGREDO') || '';\nconst ACESSOS = 'https://plataforma-evocore-one.github.io/acessos.json';\nconst cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };\nconst json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });\nasync function sha(s: string) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }\nlet cache = { t: 0, wa: [] as string[] };\nasync function liberados() { if (Date.now() - cache.t < 60000) return cache.wa; try { const r = await fetch(ACESSOS + '?t=' + Date.now()); const a = await r.json(); cache = { t: Date.now(), wa: (a.chat && a.chat.wa) || [] }; } catch (_) { /* mantém a lista anterior */ } return cache.wa; }\nasync function evo(path: string, method = 'GET', body?: unknown) { const r = await fetch(EVO + path, { method, headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); const t = await r.text(); let j: any; try { j = JSON.parse(t); } catch (_) { j = { raw: t }; } return { ok: r.ok, status: r.status, j }; }\nfunction texto(m: any) { const x = m || {}; return x.conversation || x.extendedTextMessage?.text || x.imageMessage?.caption || x.videoMessage?.caption || (x.audioMessage ? '🎤 Áudio' : '') || (x.imageMessage ? '📷 Foto' : '') || (x.videoMessage ? '🎬 Vídeo' : '') || (x.documentMessage ? '📄 ' + (x.documentMessage.fileName || 'Documento') : '') || (x.stickerMessage ? 'Figurinha' : '') || (x.locationMessage ? '📍 Localização' : '') || (x.contactMessage ? '👤 Contato' : '') || ''; }\nDeno.serve(async (req) => {\n  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });\n  const u = new URL(req.url);\n  if (u.searchParams.get('acao') === 'webhook') {\n    if (!WS || u.searchParams.get('s') !== WS) return json({ erro: 'proibido' }, 403);\n    const ev: any = await req.json().catch(() => null); if (!ev) return json({ ok: true });\n    const tipo = String(ev.event || '').toLowerCase().replace(/_/g, '.'); const inst = ev.instance;\n    const { data: wi } = await SB.from('wa_inst').select('emp').eq('inst', inst).maybeSingle(); if (!wi) return json({ ok: true });\n    const agora = new Date().toISOString();\n    if (tipo === 'qrcode.updated') await SB.from('wa_inst').update({ qr: ev.data?.qrcode?.base64 || null, estado: 'qrcode', atualizado: agora }).eq('inst', inst);\n    if (tipo === 'connection.update') { const st = ev.data?.state || 'close'; const up: any = { estado: st, atualizado: agora }; if (st === 'open') up.qr = null; if (ev.data?.wuid) up.numero = String(ev.data.wuid).split('@')[0]; await SB.from('wa_inst').update(up).eq('inst', inst); }\n    if (tipo === 'messages.upsert' || tipo === 'send.message') {\n      const lista = Array.isArray(ev.data) ? ev.data : [ev.data];\n      for (const d of lista) { if (!d || !d.key) continue; const jid = String(d.key.remoteJid || ''); if (!jid || jid.endsWith('@g.us') || jid === 'status@broadcast') continue; const tx = texto(d.message); if (!tx) continue;\n        await SB.from('wa_msgs').upsert({ emp: wi.emp, jid, nome: d.key.fromMe ? null : (d.pushName || null), de_mim: !!d.key.fromMe, texto: tx, wid: d.key.id, criado: d.messageTimestamp ? new Date(Number(d.messageTimestamp) * 1000).toISOString() : agora }, { onConflict: 'emp,wid', ignoreDuplicates: true }); }\n    }\n    return json({ ok: true });\n  }\n  const seg = req.headers.get('x-empresa') || ''; if (seg.length < 40) return json({ erro: 'acesso negado' }, 403);\n  const emp = await sha(seg); if (!(await liberados()).includes(emp)) return json({ erro: 'nao-liberado' }, 403);\n  if (!EVO || !KEY || !WS) return json({ erro: 'servidor-sem-configuracao' }, 500);\n  const inst = 'evocore-' + emp.slice(0, 16); const b: any = await req.json().catch(() => ({}));\n  const hook = `${Deno.env.get('SUPABASE_URL')}/functions/v1/evo-wa?acao=webhook&s=${WS}`;\n  if (b.acao === 'conectar') {\n    const { data: wi } = await SB.from('wa_inst').select('inst').eq('emp', emp).maybeSingle();\n    if (!wi) { const c = await evo('/instance/create', 'POST', { instanceName: inst, integration: 'WHATSAPP-BAILEYS', qrcode: true, webhook: { url: hook, byEvents: false, base64: true, events: ['QRCODE_UPDATED', 'CONNECTION_UPDATE', 'MESSAGES_UPSERT', 'SEND_MESSAGE'] } }); if (!c.ok && c.status !== 403) return json({ erro: 'evolution', detalhe: c.status }, 502); await SB.from('wa_inst').upsert({ emp, inst, estado: 'qrcode' }); }\n    const c = await evo('/instance/connect/' + inst + (b.numero ? '?number=' + encodeURIComponent(String(b.numero).replace(/\\D/g, '')) : ''));\n    return json({ qr: c.j?.base64 || null, codigo: c.j?.pairingCode || null });\n  }\n  if (b.acao === 'estado') { const c = await evo('/instance/connectionState/' + inst); const estado = c.j?.instance?.state || c.j?.state || 'close'; await SB.from('wa_inst').update({ estado }).eq('emp', emp); return json({ estado }); }\n  if (b.acao === 'enviar') {\n    const num = String(b.jid || b.numero || '').replace(/@.*/, '').replace(/\\D/g, ''); const tx = String(b.texto || '').slice(0, 4000);\n    if (!num || !tx) return json({ erro: 'numero-e-texto' }, 400);\n    const c = await evo('/message/sendText/' + inst, 'POST', { number: num, text: tx }); if (!c.ok) return json({ erro: 'falha-envio', detalhe: c.status }, 502);\n    const k = c.j?.key; if (k?.id) await SB.from('wa_msgs').upsert({ emp, jid: k.remoteJid || (num + '@s.whatsapp.net'), de_mim: true, texto: tx, wid: k.id, criado: new Date().toISOString() }, { onConflict: 'emp,wid', ignoreDuplicates: true });\n    return json({ ok: true });\n  }\n  if (b.acao === 'desconectar') { await evo('/instance/logout/' + inst, 'DELETE'); await SB.from('wa_inst').update({ estado: 'close', qr: null }).eq('emp', emp); return json({ ok: true }); }\n  return json({ erro: 'acao-desconhecida' }, 400);\n});\n";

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
 <div class="tabs" id="cvModo"><a href="#" class="on" data-m="cli">Clientes da plataforma</a><a href="#" data-m="wa">📱 Meu WhatsApp</a><a href="#" data-m="vis">Futuros clientes</a><a href="#" data-m="wadm">⚙ Ativação do WhatsApp</a></div><div id="cvVis"></div><div id="cvCli">
 <div class="row" style="justify-content:space-between;margin-bottom:10px"><div class="tabs" style="margin:0" id="cvF"><a href="#" data-f="abertas" class="on">Abertas</a><a href="#" data-f="resolvidas">Resolvidas</a><a href="#" data-f="todas">Todas</a></div><span class="muted" style="font-size:13px" id="cvSt">Conectando…</span></div>
 <div class="cv"><div class="cv-l"><div style="padding:10px"><input id="cvBusca" placeholder="Buscar empresa ou palavra da conversa"></div><div id="cvLista" style="overflow:auto;flex:1"></div></div>
 <div class="cv-r" id="cvDir"><div class="empty" style="margin:auto">Escolha uma conversa à esquerda.</div></div></div>
 <p class="muted" style="font-size:12.5px">As empresas aparecem aqui quando um usuário delas recebe senha nova ou é criado depois que as conversas foram ligadas. Para liberar quem já existia: Dono → Acessos → <b>Trocar senha</b>.</p></div>`;
 document.querySelectorAll('#cvModo [data-m]').forEach(a => a.onclick = ev => { ev.preventDefault(); document.querySelectorAll('#cvModo a').forEach(x => x.classList.toggle('on', x===a)); const m = a.dataset.m; document.getElementById('cvCli').style.display = m==='cli' ? '' : 'none'; clearInterval(timerCaixa); clearInterval(timerWa); const box = document.getElementById('cvVis'); box.innerHTML = ''; try { sessionStorage.setItem('evocore_cv_aba', m); } catch(_){} if (m === 'vis') caixa(box, AC.chat, C.T, 'EvoCore One', null, true); if (m === 'wa') sha(C.T).then(hs => waTela(box, AC.chat, C.T, hs)); if (m === 'wadm') waAdmin(box, X, C, salvar); }); try { const ab = sessionStorage.getItem('evocore_cv_aba'); const a = ab && ab !== 'cli' && document.querySelector('#cvModo [data-m="'+ab+'"]'); if (a) a.click(); } catch(_){}
 if (!AC.chat.pub) { AC.chat.pub = await sha(C.T); salvar(X); }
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
  AC.chat = {url, key, d:null, pub: await sha(X.chatT)}; await salvaCofreChat(AC, {T:X.chatT, canais:{}}); delete X.chatT; salvar(X); if (window.toast) toast('Conversas ligadas!'); telaDono(X, topo, salvar); };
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

/* ---------- atendimento: caixa de entrada da empresa (clientes e fornecedores dela) ---------- */
const linkFale = (hash, nome) => location.origin + location.pathname.replace(/index\.html$/,'') + '#/fale/' + hash + '/' + encodeURIComponent(nome||'');
let timerCaixa = null;
async function caixa(el, cfg, segredo, nomeEmp, salvaSt, semWa){ clearInterval(timerCaixa); const hash = await sha(segredo); const db = api(cfg, {'x-empresa':segredo}, 'atend'); const SK = 'evocore_atend_st_'+hash.slice(0,16);
 let S = {}; try { S = JSON.parse(localStorage.getItem(SK)||'{}'); } catch(e){} const guarda = () => { try { localStorage.setItem(SK, JSON.stringify(S)); } catch(e){} };
 let msgs = [], ultimo = 0, sel = '', filtro = 'abertas', busca = ''; const link = linkFale(hash, nomeEmp);
 el.innerHTML = `<style>#cvBot,#cvPan{display:none!important}.cv{display:grid;grid-template-columns:330px 1fr;gap:12px;min-height:520px}.cv-l,.cv-r{background:var(--card);border:1px solid var(--line);border-radius:14px;display:flex;flex-direction:column;min-height:0}.cv-it{display:flex;gap:10px;padding:10px 12px;border-bottom:1px solid var(--line);cursor:pointer}.cv-it:hover,.cv-it.on{background:var(--card2)}.cv-av{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:var(--ac);color:#04201d;font-weight:800}.cv-it b{display:block;font-size:14px}.cv-it small{color:var(--tx2);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px}.cv-msgs{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:8px;max-height:440px}.cv-b{max-width:75%;padding:8px 12px;border-radius:12px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}.cv-b small{display:block;font-size:11px;color:var(--tx2);margin-top:3px;text-align:right}.cv-b.cli{align-self:flex-start;background:var(--card2);border:1px solid var(--line)}.cv-b.pla{align-self:flex-end;background:rgba(45,212,191,.16);border:1px solid rgba(45,212,191,.4)}.cv-nlida{background:var(--red);color:#fff;border-radius:99px;font-size:11px;padding:1px 7px;font-weight:800;margin-left:auto;align-self:center}@media(max-width:820px){.cv{grid-template-columns:1fr}}</style>
 ${semWa ? '' : '<div class="tabs" id="cxModo"><a href="#" class="on" data-m="link">🔗 Link de atendimento</a><a href="#" data-m="wa">📱 WhatsApp</a></div>'}<div id="cxWa" style="display:none"></div><div id="cxAt">
 <div class="card" style="border-color:var(--ac)"><b>Seu link de atendimento</b><p class="muted" style="margin:4px 0 8px">Mande para clientes e fornecedores, coloque no Instagram, no site, no cartão ou num QR Code no balcão. Quem abrir conversa com você aqui, e fica tudo registrado.</p>
 <div class="row"><input readonly value="${esc(link)}" id="cxLink" style="flex:1;min-width:220px"><button class="btn pri" id="cxCp" type="button">Copiar o link</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('Fale com a '+(nomeEmp||'nossa empresa')+' por aqui: '+link)}">Enviar pelo WhatsApp</a><a class="btn" target="_blank" rel="noopener" href="https://api.qrserver.com/v1/create-qr-code/?size=600x600&data=${encodeURIComponent(link)}">QR Code para imprimir</a></div></div>
 <div class="row" style="justify-content:space-between;margin:10px 0"><div class="tabs" style="margin:0" id="cxF"><a href="#" data-f="abertas" class="on">Abertas</a><a href="#" data-f="pend">⏳ Aguardando solução <span id="cxPn"></span></a><a href="#" data-f="resolvidas">Resolvidas</a><a href="#" data-f="todas">Todas</a></div><span class="muted" style="font-size:13px" id="cxSt">Conectando…</span></div>
 <div class="cv"><div class="cv-l"><div style="padding:10px"><input id="cxBusca" placeholder="Buscar nome, telefone ou palavra"></div><div id="cxLista" style="overflow:auto;flex:1"></div></div><div class="cv-r" id="cxDir"><div class="empty" style="margin:auto">Escolha uma conversa à esquerda.</div></div></div></div>`;
 document.querySelectorAll('#cxModo [data-m]').forEach(a => a.onclick = ev => { ev.preventDefault(); document.querySelectorAll('#cxModo a').forEach(x => x.classList.toggle('on', x===a)); const wa = a.dataset.m === 'wa'; document.getElementById('cxAt').style.display = wa ? 'none' : ''; document.getElementById('cxWa').style.display = wa ? '' : 'none'; if (wa) waTela(document.getElementById('cxWa'), cfg, segredo, hash); else clearInterval(timerWa); });
 document.getElementById('cxCp').onclick = async () => { try { await navigator.clipboard.writeText(link); } catch(e){ prompt('Copie o link:', link); } if (window.toast) toast('Link copiado'); };
 const quem = v => { const m = msgs.find(x => x.visita===v && x.de==='visitante'); return {nome:(m&&m.nome)||'Visitante', contato:(m&&m.contato)||''}; };
 const st = v => { const dele = msgs.filter(m => m.visita===v && m.de==='visitante'); const ult = dele.length ? dele[dele.length-1].id : 0; const s = S[v]||{}; const ms = msgs.filter(m=>m.visita===v), u = ms[ms.length-1]; const semResp = u && u.de==='visitante' ? Math.floor((Date.now() - new Date(u.criado))/3600000) : 0; return {aberta: ult > (s.res||0), pend: s.pend||null, semResp, naoLidas: dele.filter(m => m.id > (s.lido||0)).length}; };
 const lista = () => { const vs = [...new Set(msgs.map(m=>m.visita))];
  const L = vs.map(v => { const ms = msgs.filter(m=>m.visita===v); return {v, q:quem(v), u:ms[ms.length-1], s:st(v)}; })
   .filter(x => filtro==='todas' || (filtro==='pend' ? !!x.s.pend : filtro==='abertas' ? x.s.aberta && !x.s.pend : !x.s.aberta && !x.s.pend))
   .filter(x => !busca || (x.q.nome+' '+x.q.contato+' '+msgs.filter(m=>m.visita===x.v).map(m=>m.texto).join(' ')).toLowerCase().includes(busca))
   .sort((a,b) => b.u.id - a.u.id);
  document.getElementById('cxLista').innerHTML = L.map(x => `<div class="cv-it ${x.v===sel?'on':''}" data-v="${x.v}"><span class="cv-av">${esc(x.q.nome.charAt(0).toUpperCase())}</span><span style="min-width:0;flex:1"><b>${esc(x.q.nome)}</b><small>${x.u.de==='empresa'?'Você: ':''}${esc(x.u.texto)}</small>${x.s.pend?`<span class="tag" style="background:rgba(251,191,36,.18);color:var(--yel);border-color:var(--yel)">⏳ ${esc(x.s.pend.m)}</span>`:x.s.aberta&&x.s.semResp>=1?`<span class="tag" style="background:rgba(248,113,113,.15);color:var(--red);border-color:var(--red)">⏰ Sem resposta há ${x.s.semResp>=24?Math.floor(x.s.semResp/24)+' d':x.s.semResp+' h'}</span>`:''}</span>${x.s.naoLidas?`<span class="cv-nlida">${x.s.naoLidas}</span>`:`<small style="color:var(--tx3);font-size:11px">${hora(x.u.criado)}</small>`}</div>`).join('') || `<div class="empty">${filtro==='abertas'?'Nenhuma conversa aberta.':'Nada por aqui.'}<br><small>Mande o seu link de atendimento para começar.</small></div>`;
  const pn = vs.filter(v => (S[v]||{}).pend).length; const pe = document.getElementById('cxPn'); if (pe) pe.innerHTML = pn ? `<b class="cv-nlida" style="margin-left:4px">${pn}</b>` : '';
  document.querySelectorAll('#cxLista [data-v]').forEach(d => d.onclick = () => { sel = d.dataset.v; conversa(); lista(); }); };
 const conversa = () => { if (!sel) return; const dir = document.getElementById('cxDir'); const ms = msgs.filter(m=>m.visita===sel), q = quem(sel), s = st(sel); S[sel] = Object.assign({}, S[sel], {lido: ms[ms.length-1].id}); guarda();
  const fone = (q.contato||'').replace(/\D/g,''); const zapN = fone.length >= 10 ? (fone.length <= 11 ? '55'+fone : fone) : '';
  dir.innerHTML = `<div class="row" style="justify-content:space-between;padding:10px 14px;border-bottom:1px solid var(--line)"><span class="row"><span class="cv-av">${esc(q.nome.charAt(0).toUpperCase())}</span><span><b>${esc(q.nome)}</b>${q.contato?`<br><small class="muted">${esc(q.contato)}</small>`:''}</span></span><span class="row" style="gap:6px">${fone.length>=10?`<a class="btn sm" href="tel:+${zapN}" title="Ligar">📞</a>`:''}${zapN?`<a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/${zapN}">WhatsApp</a>`:''}${s.pend?'<button class="btn sm" id="cxPok" style="border-color:var(--yel);color:var(--yel)">✓ Pendência resolvida</button>':'<button class="btn sm" id="cxPend" title="Marcar que está aguardando uma solução">⏳ Aguardando</button>'}${s.aberta||s.pend?'<button class="btn sm pri" id="cxRes">✓ Resolver</button>':'<button class="btn sm" id="cxAbre">Reabrir</button>'}</span></div>
  ${s.pend?`<div style="padding:8px 14px;background:rgba(251,191,36,.12);color:var(--yel);font-size:13.5px;font-weight:600">⏳ Pendência: ${esc(s.pend.m)} · marcada em ${hora(s.pend.em)}</div>`:''}
  <div class="cv-msgs" id="cxMsgs">${ms.map(m => `<div class="cv-b ${m.de==='visitante'?'cli':'pla'}">${esc(m.texto)}<small>${hora(m.criado)}</small></div>`).join('')}</div>
  <div style="padding:8px 12px;border-top:1px solid var(--line)"><div class="row" style="flex-wrap:nowrap"><textarea id="cxTx" placeholder="Escreva a resposta… (Enter envia, Shift+Enter quebra linha)" style="min-height:48px;flex:1"></textarea><button class="btn pri" id="cxEnv">Enviar</button></div></div>`;
  const box = document.getElementById('cxMsgs'); box.scrollTop = box.scrollHeight;
  const env = async () => { const t = document.getElementById('cxTx'), txt = t.value.trim(); if (!txt) return; t.disabled = true; try { await db.envia({emp:hash, visita:sel, de:'empresa', nome:nomeEmp||'', texto:txt}); t.value = ''; await puxa(); } catch(e){ alert('Não consegui enviar. Confira a internet e tente de novo.'); } t.disabled = false; t.focus(); };
  document.getElementById('cxEnv').onclick = env; document.getElementById('cxTx').onkeydown = e => { if (e.key==='Enter' && !e.shiftKey) { e.preventDefault(); env(); } };
  const r = document.getElementById('cxRes'); if (r) r.onclick = () => { S[sel] = Object.assign({}, S[sel], {res: ms[ms.length-1].id, pend:null}); guarda(); conversa(); lista(); };
  const pd = document.getElementById('cxPend'); if (pd) pd.onclick = () => { const m = prompt('Aguardando o quê? (ex.: aguardando pagamento, aguardando peça, aguardando instalação)', 'aguardando retorno'); if (!m) return; S[sel] = Object.assign({}, S[sel], {pend:{m:m.trim().slice(0,60), em:new Date().toISOString()}}); guarda(); conversa(); lista(); };
  const po = document.getElementById('cxPok'); if (po) po.onclick = () => { S[sel] = Object.assign({}, S[sel], {pend:null}); guarda(); conversa(); lista(); };
  const a = document.getElementById('cxAbre'); if (a) a.onclick = () => { S[sel] = Object.assign({}, S[sel], {res: 0}); guarda(); conversa(); lista(); }; };
 const puxa = async () => { try { const novas = await db.lista('select=*&order=id.asc&limit=1000&emp=eq.'+hash+'&id=gt.'+ultimo); if (novas.length) { msgs = msgs.concat(novas); ultimo = novas[novas.length-1].id; if (sel && novas.some(m=>m.visita===sel)) conversa(); } lista(); const s = document.getElementById('cxSt'); if (s) s.textContent = 'Atualizado às '+new Date().toLocaleTimeString('pt-BR'); }
  catch(e){ const s = document.getElementById('cxSt'); if (s) s.innerHTML = '<span style="color:var(--red)">Sem conexão com o banco das conversas. Tentando de novo…</span>'; } };
 document.querySelectorAll('#cxF [data-f]').forEach(a => a.onclick = ev => { ev.preventDefault(); filtro = a.dataset.f; document.querySelectorAll('#cxF a').forEach(x=>x.classList.toggle('on', x===a)); lista(); });
 document.getElementById('cxBusca').oninput = e => { busca = e.target.value.trim().toLowerCase(); lista(); };
 lista(); await puxa(); timerCaixa = setInterval(() => { if (!document.getElementById('cxLista')) return clearInterval(timerCaixa); puxa(); }, 5000); }

/* ---------- WhatsApp integrado (Evolution API, pela função evo-wa do Supabase) ---------- */
let timerWa = null;
const njid = j => { let n = String(j||'').split('@')[0].replace(/\D/g,''); if (n.length === 13 && n.startsWith('55') && n[4] === '9') n = n.slice(0,4) + n.slice(5); return n + '@s.whatsapp.net'; };
const fmtNum = jid => { let n = String(jid).split('@')[0]; if (n.length === 12 && n.startsWith('55') && /[6-9]/.test(n[4])) n = n.slice(0,4) + '9' + n.slice(4); return n.length >= 12 && n.startsWith('55') ? `(${n.slice(2,4)}) ${n.slice(4, n.length-4)}-${n.slice(-4)}` : n; };
function waChama(cfg, segredo){ const fn = cfg.url.replace(/\/+$/,'') + '/functions/v1/evo-wa'; return async (acao, extra) => { const H = {apikey:cfg.key, 'Content-Type':'application/json', 'x-empresa':segredo}; if (/^eyJ/.test(cfg.key)) H.Authorization = 'Bearer '+cfg.key; const ac = new AbortController(), to = setTimeout(() => ac.abort(), 30000); let r; try { r = await fetch(fn, {method:'POST', headers:H, body:JSON.stringify(Object.assign({acao}, extra||{})), signal:ac.signal}); } finally { clearTimeout(to); } let j = {}; try { j = await r.json(); } catch(e){} if (!r.ok) throw Object.assign(new Error(j.erro || ('erro '+r.status)), {codigo:j.erro, status:r.status}); return j; }; }
async function waTela(el, cfg, segredo, hash){ clearInterval(timerWa);
 if (!cfg.waOn) { el.innerHTML = `<div class="card"><h3 style="margin-top:0">WhatsApp integrado</h3><p>Converse com os seus clientes pelo <b>seu número de WhatsApp</b> aqui dentro, com tudo sincronizado com o seu celular.</p><p class="muted">Este recurso ainda não foi ativado na plataforma. Fale com o responsável pelo botão <b>💬 Fale com a EvoCore</b>.</p></div>`; return; }
 if (!(cfg.wa||[]).includes(hash)) { el.innerHTML = `<div class="card"><h3 style="margin-top:0">WhatsApp integrado</h3><p>Converse com os seus clientes pelo <b>seu número de WhatsApp</b> aqui dentro: as mensagens aparecem aqui e no seu celular, e a equipe inteira atende do computador.</p><p class="muted">O WhatsApp integrado é um <b>adicional</b> do seu plano. Para contratar, fale com o responsável pelo botão <b>💬 Fale com a EvoCore</b>.</p></div>`; return; }
 const chama = waChama(cfg, segredo), dbI = api(cfg, {'x-empresa':segredo}, 'wa_inst'), dbM = api(cfg, {'x-empresa':segredo}, 'wa_msgs');
 let estado = 'close'; el.innerHTML = '<p class="muted">⏳ Verificando o seu WhatsApp…</p>'; try { const r = await chama('estado'); estado = r.estado || 'close'; } catch(e){ try { const r = await dbI.lista('select=estado,numero,qr&emp=eq.'+hash); if (r[0]) estado = r[0].estado || 'close'; } catch(_){} }
 if (estado !== 'open') return waConecta(el, chama, dbI, hash, () => waTela(el, cfg, segredo, hash));
 let msgs = [], ultimo = 0, sel = '', busca = ''; const LK = 'evocore_wa_lido_'+hash.slice(0,16); let L = {}; try { L = JSON.parse(localStorage.getItem(LK)||'{}'); } catch(e){}
 el.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:10px"><span class="row"><span class="st ok">● Conectado</span><span class="muted" id="waNum"></span></span><span class="row" style="gap:6px"><button class="btn sm pri" id="waNova" type="button">+ Nova conversa</button><button class="btn sm dng" id="waSair" type="button">Desconectar</button></span></div>
 <div class="cv"><div class="cv-l"><div style="padding:10px"><input id="waBusca" placeholder="Buscar nome, número ou palavra"></div><div id="waLista" style="overflow:auto;flex:1"></div></div><div class="cv-r" id="waDir"><div class="empty" style="margin:auto">Escolha uma conversa à esquerda.</div></div></div>`;
 try { const r = await dbI.lista('select=numero&emp=eq.'+hash); if (r[0] && r[0].numero) document.getElementById('waNum').textContent = fmtNum(r[0].numero); } catch(e){}
 const nomeDe = jid => { const m = [...msgs].reverse().find(x => x.jid===jid && !x.de_mim && x.nome); return m ? m.nome : fmtNum(jid); };
 const lista = () => { const js = [...new Set(msgs.map(m=>m.jid))]; if (sel && !js.includes(sel)) js.push(sel);
  const R = js.map(j => { const ms = msgs.filter(m=>m.jid===j); const u = ms[ms.length-1]; return {j, nome:nomeDe(j), u, n: ms.filter(m => !m.de_mim && m.id > (L[j]||0)).length}; })
   .filter(x => !busca || (x.nome+' '+x.j+' '+msgs.filter(m=>m.jid===x.j).map(m=>m.texto).join(' ')).toLowerCase().includes(busca)).sort((a,b) => (b.u?b.u.id:1e12) - (a.u?a.u.id:1e12));
  document.getElementById('waLista').innerHTML = R.map(x => `<div class="cv-it ${x.j===sel?'on':''}" data-j="${esc(x.j)}"><span class="cv-av">${esc(x.nome.charAt(0).toUpperCase())}</span><span style="min-width:0;flex:1"><b>${esc(x.nome)}</b><small>${x.u ? (x.u.de_mim?'Você: ':'')+esc(x.u.texto) : 'Nova conversa'}</small></span>${x.n?`<span class="cv-nlida">${x.n}</span>`:x.u?`<small style="color:var(--tx3);font-size:11px">${hora(x.u.criado)}</small>`:''}</div>`).join('') || '<div class="empty">As conversas do seu WhatsApp aparecem aqui assim que chegarem mensagens novas.</div>';
  document.querySelectorAll('#waLista [data-j]').forEach(d => d.onclick = () => { sel = d.dataset.j; conversa(); lista(); }); };
 const conversa = () => { if (!sel) return; const dir = document.getElementById('waDir'); const ms = msgs.filter(m=>m.jid===sel); if (ms.length) { L[sel] = ms[ms.length-1].id; try { localStorage.setItem(LK, JSON.stringify(L)); } catch(e){} }
  dir.innerHTML = `<div class="row" style="justify-content:space-between;padding:10px 14px;border-bottom:1px solid var(--line)"><span class="row"><span class="cv-av">${esc(nomeDe(sel).charAt(0).toUpperCase())}</span><span><b>${esc(nomeDe(sel))}</b><br><small class="muted">${esc(fmtNum(sel))}</small></span></span><a class="btn sm" href="tel:+${esc(String(sel).split('@')[0])}" title="Ligar">📞</a></div>
  <div class="cv-msgs" id="waMsgs">${ms.map(m => `<div class="cv-b ${m.de_mim?'pla':'cli'}">${esc(m.texto)}<small>${hora(m.criado)}</small></div>`).join('') || '<div class="empty" style="margin:auto">Escreva a primeira mensagem.</div>'}</div>
  <div style="padding:8px 12px;border-top:1px solid var(--line)"><div class="row" style="flex-wrap:nowrap"><textarea id="waTx" placeholder="Escreva a mensagem… (Enter envia, Shift+Enter quebra linha)" style="min-height:48px;flex:1"></textarea><button class="btn pri" id="waEnv">Enviar</button></div></div>`;
  const box = document.getElementById('waMsgs'); box.scrollTop = box.scrollHeight;
  const env = async () => { const tx = document.getElementById('waTx'), v = tx.value.trim(); if (!v) return; tx.disabled = true; try { const r = await chama('enviar', {jid:sel, texto:v}); tx.value = ''; await puxa(); if (!msgs.some(m => m.jid===sel && m.de_mim && m.texto===v)) { msgs.push({id:0, jid:sel, de_mim:true, texto:v, criado:new Date().toISOString()}); conversa(); lista(); } } catch(e){ alert(e.codigo==='falha-envio' ? 'O WhatsApp não aceitou o envio. Confira se o número existe e se o seu WhatsApp está conectado.' : 'Não consegui enviar agora. Tente de novo.'); } tx.disabled = false; tx.focus(); };
  document.getElementById('waEnv').onclick = env; document.getElementById('waTx').onkeydown = e => { if (e.key==='Enter' && !e.shiftKey) { e.preventDefault(); env(); } }; };
 const puxa = async () => { try { const novas = await dbM.lista('select=*&order=id.asc&limit=2000&emp=eq.'+hash+'&id=gt.'+ultimo); novas.forEach(m => { if (/@s\.whatsapp\.net$/.test(m.jid)) m.jid = njid(m.jid); }); if (novas.length) { msgs = msgs.filter(m => !(m.id === 0 && novas.some(n => n.jid === m.jid && n.de_mim && n.texto === m.texto))).concat(novas); ultimo = novas[novas.length-1].id; if (sel && novas.some(m=>m.jid===sel)) conversa(); } lista(); } catch(e){} };
 document.getElementById('waBusca').oninput = e => { busca = e.target.value.trim().toLowerCase(); lista(); };
 document.getElementById('waNova').onclick = () => { const n = prompt('Número do WhatsApp com DDD (ex.: 15 99999-9999):', ''); if (!n) return; let d = n.replace(/\D/g,''); if (d.length === 10 || d.length === 11) d = '55'+d; if (d.length < 12) return alert('Número incompleto. Use DDD + número.'); sel = njid(d); conversa(); lista(); document.getElementById('waTx').focus(); };
 document.getElementById('waSair').onclick = async () => { if (!confirm('Desconectar este WhatsApp da plataforma? As conversas guardadas continuam aqui. Para voltar, é só conectar de novo.')) return; try { await chama('desconectar'); } catch(e){} waTela(el, cfg, segredo, hash); };
 lista(); await puxa(); timerWa = setInterval(() => { if (!document.getElementById('waLista')) return clearInterval(timerWa); puxa(); }, 4000); }
function waConecta(el, chama, dbI, hash, pronto){ clearInterval(timerWa);
 el.innerHTML = `<div class="card" style="max-width:720px"><h3 style="margin-top:0">Conectar o seu WhatsApp</h3><p class="muted" style="margin-top:0">É igual ao WhatsApp Web: as conversas continuam no seu celular e aparecem aqui também.</p>
 <button class="btn pri" id="waQr" type="button">Mostrar o QR Code</button> <span class="muted">ou</span> <input id="waPn" placeholder="seu número com DDD" style="max-width:200px" inputmode="tel"> <button class="btn" id="waPc" type="button">Receber código</button>
 <div id="waBox" style="margin-top:14px"></div>
 <ol class="muted" style="padding-left:20px;font-size:13.5px"><li>No celular, abra o <b>WhatsApp</b>.</li><li>Toque nos <b>três pontinhos</b> (Android) ou em <b>Configurações</b> (iPhone) → <b>Dispositivos conectados</b> → <b>Conectar dispositivo</b>.</li><li>Aponte a câmera para o QR Code. Se escolheu o código, toque em <b>Conectar com número de telefone</b> e digite o código.</li></ol></div>`;
 const box = el.querySelector('#'+'waBox'); let n = 0;
 const erro = e => { box.innerHTML = `<p style="color:var(--red);font-weight:700">${e.codigo==='nao-liberado' ? 'O WhatsApp integrado não está liberado para esta empresa.' : e.codigo==='servidor-sem-configuracao' ? 'O servidor do WhatsApp ainda não terminou de ser configurado (confira os 3 segredos no Supabase).' : e.name==='AbortError' ? 'O servidor do WhatsApp demorou para responder. Clique de novo em Mostrar o QR Code.' : 'Não consegui falar com o servidor do WhatsApp agora. Tente de novo em 1 minuto.'}</p><p class="muted" style="font-size:12px">Detalhe para o suporte: ${esc(String(e.codigo||e.status||e.message||e))}</p>`; };
 const vigia = () => { clearInterval(timerWa); timerWa = setInterval(async () => { if (!el.querySelector('#'+'waBox')) return clearInterval(timerWa); n++; try { const r = await chama('estado'); if (r.estado === 'open') { clearInterval(timerWa); if (window.toast) toast('WhatsApp conectado!'); pronto(); return; } if (n % 6 === 0 && el.querySelector('#'+'waImg')) { const q = await chama('conectar'); if (q.qr) el.querySelector('#'+'waImg').src = q.qr; } } catch(e){} }, 3000); };
 el.querySelector('#'+'waQr').onclick = async ev => { const bt = ev.currentTarget; bt.disabled = true; bt.textContent = 'Gerando…'; setTimeout(() => { bt.disabled = false; bt.textContent = 'Mostrar o QR Code'; }, 8000); box.innerHTML = '<p class="muted">⏳ Gerando o QR Code… na primeira vez pode levar até 20 segundos.</p>'; try { const q = await chama('conectar'); if (!q.qr) { box.innerHTML = '<p class="muted">Aguardando o QR Code… se não aparecer em 10 segundos, clique de novo.</p>'; } else box.innerHTML = `<img id="waImg" src="${q.qr}" alt="QR Code do WhatsApp" style="width:260px;height:260px;background:#fff;padding:8px;border-radius:12px">`; vigia(); } catch(e){ erro(e); } };
 el.querySelector('#'+'waPc').onclick = async () => { const num = el.querySelector('#'+'waPn').value.replace(/\D/g,''); if (num.length < 10) return alert('Digite o seu número com DDD.'); box.innerHTML = '<p class="muted">Gerando o código…</p>'; try { const q = await chama('conectar', {numero: num.length <= 11 ? '55'+num : num}); box.innerHTML = q.codigo ? `<p>Digite este código no WhatsApp do celular:</p><b style="font:800 32px ui-monospace,Consolas,monospace;letter-spacing:4px;color:var(--ac2)">${esc(q.codigo)}</b>` : '<p class="muted">Não veio o código. Tente o QR Code.</p>'; vigia(); } catch(e){ erro(e); } }; }
/* dono: ativação do WhatsApp integrado e liberação por empresa */
async function waAdmin(el, X, C, salvar){ const AC = X.acessos, cfg = AC.chat; cfg.wa = cfg.wa || []; const nomes = {}; for (const [emp, canal] of Object.entries(C.canais||{})) { const e = AC.empresas.find(x => x.id === emp); nomes[await sha(canal)] = e ? e.nome : emp; } nomes[await sha(C.T)] = 'Você (EvoCore One)';
 const WS = X.waSeg || (X.waSeg = aleat(20)); salvar(X);
 el.innerHTML = `<div class="card" style="border-color:${cfg.waOn?'var(--grn)':'var(--yel)'}"><h3 style="margin-top:0">WhatsApp integrado ${cfg.waOn?'<span class="st ok">Ativado</span>':'<span class="st at">Desativado</span>'}</h3>
 <p class="muted" style="margin-top:0">Usa a <b>mesma Evolution API do EVO CRM</b> (Railway). Deixe tudo pronto e ative quando entrar o primeiro cliente que contratar o adicional.</p>
 <details ${cfg.waOn?'':'open'}><summary style="cursor:pointer;font-weight:700">Passo a passo da ativação (uma vez só, uns 20 minutos)</summary><ol style="padding-left:20px">
 <li><b>Endereço público da Evolution:</b> no Railway, abra o serviço da <b>Evolution API</b> → <b>Settings</b> → <b>Networking</b>. Se não houver um endereço terminado em <b>.up.railway.app</b>, clique em <b>Generate Domain</b>. Copie esse endereço (com https://).</li>
 <li><b>Chave da Evolution:</b> no mesmo serviço, aba <b>Variables</b>, copie o valor de <b>AUTHENTICATION_API_KEY</b>. Não mande para ninguém.</li>
 <li>No Supabase: menu <b>Edge Functions</b> → <b>Deploy a new function</b> → <b>Via Editor</b>. Nome: <b>evo-wa</b>. Apague o texto de exemplo, clique aqui <button class="btn sm pri" id="waCpF" type="button">📋 Copiar a função</button> e cole com <b>Ctrl + V</b>. Clique em <b>Deploy function</b>.</li>
 <li>Na função <b>evo-wa</b> → <b>Details</b> (ou Settings): desligue <b>Enforce JWT verification</b> (Verify JWT) e salve.</li>
 <li>Edge Functions → <b>Secrets</b> → crie 3 segredos: <b>EVOLUTION_URL</b> = o endereço do passo 1 · <b>EVOLUTION_APIKEY</b> = a chave do passo 2 · <b>WEBHOOK_SEGREDO</b> = <code id="waWs">${WS}</code> <button class="btn sm" id="waCpS" type="button">Copiar</button></li>
 <li>Volte aqui, ligue <b>Ativado</b> abaixo e libere a sua empresa e as empresas que contrataram.</li></ol></details>
 <label class="nec" style="border:0"><input type="checkbox" id="waOn" ${cfg.waOn?'checked':''}> WhatsApp integrado <b>ativado</b> na plataforma</label></div>
 <div class="card"><h3 style="margin-top:0">Quem pode usar o WhatsApp integrado</h3><p class="muted" style="margin-top:0">Marque quem contratou o adicional. Desmarcou, a empresa deixa de usar (o número dela continua no celular normalmente).</p>
 ${Object.entries(nomes).map(([hs, nm]) => `<label class="nec"><input type="checkbox" data-wa="${hs}" ${cfg.wa.includes(hs)?'checked':''}> ${esc(nm)}</label>`).join('')}
 <p class="muted" style="font-size:12.5px">Empresas aparecem aqui depois que as conversas foram liberadas para elas (Dono → Acessos → Trocar senha). As mudanças valem no site em cerca de 1 minuto (publicação automática).</p></div>`;
 const cp = async s => { try { await navigator.clipboard.writeText(s); if (window.toast) toast('Copiado'); } catch(e){ prompt('Copie:', s); } };
 document.getElementById('waCpF').onclick = () => cp(FUNCAO_WA); document.getElementById('waCpS').onclick = () => cp(WS);
 document.getElementById('waOn').onchange = e => { cfg.waOn = e.target.checked; salvar(X); waAdmin(el, X, C, salvar); };
 el.querySelectorAll('[data-wa]').forEach(c => c.onchange = () => { const s = new Set(cfg.wa); c.checked ? s.add(c.dataset.wa) : s.delete(c.dataset.wa); cfg.wa = [...s]; salvar(X); if (window.toast) toast('Salvo. Vale no site em cerca de 1 minuto.'); }); }

/* tela Conversas da empresa cliente */
function telaEmpresa(sessao, cfg){ const app = document.getElementById('app');
 app.innerHTML = `<h1>Conversas</h1><p class="sub">Atenda clientes e fornecedores da ${esc(sessao.empresa||'sua empresa')} num só lugar, com tudo registrado.</p><div id="cxBox"></div>`;
 caixa(document.getElementById('cxBox'), cfg, sessao.canal, sessao.empresa||''); }

/* página pública do link de atendimento (quem conversa com a empresa) */
let timerVis = null;
function telaVisitante(hash, nomeEmp, cfg){ clearInterval(timerVis); const app = document.getElementById('app'); nomeEmp = nomeEmp || 'a empresa';
 if (!cfg || !cfg.url || !/^[0-9a-f]{64}$/.test(hash||'')) { app.innerHTML = '<div class="card" style="max-width:560px;margin:40px auto"><h2 style="margin-top:0">Link de atendimento inválido</h2><p class="muted">Peça o link de novo para a empresa.</p></div>'; return; }
 const VK = 'evocore_visita_'+hash.slice(0,16); let V = {}; try { V = JSON.parse(localStorage.getItem(VK)||'{}'); } catch(e){}
 const db = () => api(cfg, {'x-visita':V.id}, 'atend'); let msgs = [], ultimo = 0;
 const casca = corpo => { app.innerHTML = `<div class="card" style="max-width:640px;margin:20px auto;padding:0;overflow:hidden"><div style="padding:14px 18px;background:var(--card2);border-bottom:1px solid var(--line)"><b style="font-size:18px">💬 ${esc(nomeEmp)}</b><div class="muted" style="font-size:13px">Atendimento online · as mensagens ficam registradas para o seu atendimento</div></div>${corpo}</div><p class="muted" style="text-align:center;font-size:12px">Atendimento feito com a EvoCore One</p>`; };
 const inicio = () => { casca(`<div style="padding:18px"><p style="margin-top:0">Olá! Deixe o seu nome e a sua mensagem. A ${esc(nomeEmp)} responde por aqui.</p><label for="vsN">Seu nome</label><input id="vsN" placeholder="ex.: Maria Souza"><label for="vsC">Seu WhatsApp (opcional)</label><input id="vsC" inputmode="tel" placeholder="(15) 99999-9999"><label for="vsT">Mensagem</label><textarea id="vsT" placeholder="Escreva aqui…"></textarea><button class="btn pri" id="vsOk" style="margin-top:12px;width:100%">Enviar</button><p class="muted" style="font-size:12px;margin:8px 0 0">Seus dados são usados só para este atendimento (LGPD).</p></div>`);
  document.getElementById('vsOk').onclick = async () => { const n = document.getElementById('vsN').value.trim(), c = document.getElementById('vsC').value.trim(), tx = document.getElementById('vsT').value.trim(); if (!n || !tx) return alert('Preencha o seu nome e a mensagem.');
   V = {id: aleat(24), nome:n, contato:c}; try { await db().envia({emp:hash, visita:V.id, de:'visitante', nome:n, contato:c, texto:tx}); localStorage.setItem(VK, JSON.stringify(V)); conversa(); } catch(e){ alert('Não consegui enviar agora. Confira a internet e tente de novo.'); } }; };
 const conversa = () => { casca(`<div class="cv-msgs" id="vsM" style="height:min(60vh,520px);overflow:auto;padding:14px;display:flex;flex-direction:column;gap:8px"></div><div class="row" style="padding:10px;border-top:1px solid var(--line);flex-wrap:nowrap"><textarea id="vsT" placeholder="Escreva a sua mensagem… (Enter envia)" style="min-height:46px;flex:1"></textarea><button class="btn pri" id="vsE">Enviar</button></div>`);
  const desenha = () => { const b = document.getElementById('vsM'); if (!b) return; b.innerHTML = `<style>#vsM .cv-b{max-width:80%;padding:8px 12px;border-radius:12px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}#vsM .cv-b small{display:block;font-size:11px;color:var(--tx2);margin-top:3px;text-align:right}#vsM .eu{align-self:flex-end;background:rgba(45,212,191,.16);border:1px solid rgba(45,212,191,.4)}#vsM .ela{align-self:flex-start;background:var(--card2);border:1px solid var(--line)}</style>` + msgs.map(m => `<div class="cv-b ${m.de==='visitante'?'eu':'ela'}">${esc(m.texto)}<small>${hora(m.criado)}</small></div>`).join('') + (msgs.length && msgs[msgs.length-1].de==='visitante' ? '<div class="muted" style="font-size:12px;align-self:center">Mensagem enviada. A resposta aparece aqui; pode deixar esta página aberta ou voltar pelo mesmo link.</div>' : ''); b.scrollTop = b.scrollHeight; };
  const puxa = async () => { try { const novas = await db().lista('select=*&order=id.asc&limit=500&visita=eq.'+V.id+'&id=gt.'+ultimo); if (novas.length) { msgs = msgs.concat(novas); ultimo = novas[novas.length-1].id; desenha(); } } catch(e){} };
  const env = async () => { const t = document.getElementById('vsT'), tx = t.value.trim(); if (!tx) return; t.disabled = true; try { await db().envia({emp:hash, visita:V.id, de:'visitante', nome:V.nome, contato:V.contato, texto:tx}); t.value = ''; await puxa(); } catch(e){ alert('Não consegui enviar. Tente de novo.'); } t.disabled = false; t.focus(); };
  document.getElementById('vsE').onclick = env; document.getElementById('vsT').onkeydown = e => { if (e.key==='Enter' && !e.shiftKey) { e.preventDefault(); env(); } };
  desenha(); puxa(); timerVis = setInterval(() => { if (!document.getElementById('vsM')) return clearInterval(timerVis); puxa(); }, 4000); };
 V.id ? conversa() : inicio(); }

window.CONV = {selaUsuario, abreCanal, telaDono, botaoCliente, sql, caixa, telaEmpresa, telaVisitante, sha};
})();
