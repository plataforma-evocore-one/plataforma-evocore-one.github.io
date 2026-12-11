/* EvoCore One · Colaboradores digitais Eva e Evo (semi-prontos) · João Daniel F. Moura */
(function(){
'use strict';
const K = 'evocore_func_v1';
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sem = s => String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();

const PODE = {
 eva: [['chat','Atender pelo chat do site e da plataforma'],['wa','Atender pelo WhatsApp'],['duvidas','Tirar dúvidas sobre a empresa e os serviços'],['5x2','Explicar a escala 5x2 (sempre como orientação)'],['ensina','Ensinar a usar o sistema (TLT Fácil)'],['anota','Anotar nome, empresa, telefone e assunto'],['agenda','Agendar horário com a equipe'],['recebe','Atender ligações que chegam (voz)']],
 evo: [['retorno','Dar retorno para quem pediu contato'],['segue','Acompanhar propostas paradas'],['proposta','Preparar rascunho de proposta para aprovação'],['prazos','Lembrar prazos da 5x2 e vencimentos'],['resumo','Fazer o resumo do dia para o dono'],['wa','Mandar mensagens e áudios no WhatsApp'],['liga','Fazer ligações de retorno (voz), só para quem pediu']]
};
const HUMANO = [['pede','A pessoa pedir para falar com alguém'],['naosabe','Não souber a resposta'],['reclama','A pessoa estiver chateada ou reclamando'],['dinheiro','For assunto de preço especial, desconto ou cancelamento'],['lei','For caso trabalhista específico (demissão, processo)']];

function padrao(){ return {
 eva:{nome:'Eva', tom:'simpatico', voz:'dona', ligado:false, pode:['chat','wa','duvidas','5x2','ensina','anota','agenda','recebe'], saud:'Olá! Eu sou a Eva, assistente virtual da [EMPRESA]. Posso te ajudar com dúvidas, agendar um horário ou chamar alguém da equipe. Como posso ajudar?'},
 evo:{nome:'Evo', tom:'direto', voz:'dono', ligado:false, pode:['retorno','segue','proposta','prazos','resumo','wa','liga'], saud:'Oi, tudo bem? Aqui é o Evo, assistente virtual da [EMPRESA]. Estou retornando o seu contato. Você tem um minutinho?'},
 humano:['pede','naosabe','reclama','dinheiro','lei'], horario:'Segunda a sexta, das 8h às 18h',
 base:'Quanto custa? | Durante o lançamento o teste é gratuito. Depois há planos por módulo, avisados antes.\nComo funciona? | É uma plataforma no navegador que organiza clientes, vendas, cobranças e a adaptação à escala 5x2.\nPrecisa instalar? | Não. Abre no navegador do computador ou do celular.'
}; }
function ler(){ try { const x = JSON.parse(localStorage.getItem(K)||'null'); if (x && x.eva && x.evo) { ['eva','evo'].forEach(q => { if (!VOZ[x[q].voz]) x[q].voz = q==='eva'?'dona':'dono'; }); return Object.assign(padrao(), x); } } catch(e){} return padrao(); }
function grava(C){ try { localStorage.setItem(K, JSON.stringify(C)); } catch(e){} }

const VOZ = {dona:'Voz clonada da dona', dono:'Voz clonada do dono'};
const TOM = {simpatico:'simpático e acolhedor, frases curtas', formal:'educado e formal', direto:'direto e objetivo, sem enrolar'};

function instrucoes(C, q, emp){
 const f = C[q], P = PODE[q];
 return `Você é ${f.nome}, ${q==='eva'?'atendente':'assistente comercial'} virtual da ${emp}. Fale sempre em português do Brasil, de forma ${TOM[f.tom]}.
REGRAS FIXAS:
1. Na primeira mensagem ou ligação, diga que é assistente virtual (inteligência artificial).
2. Nunca invente preços, prazos ou promessas. Use só as informações abaixo.
3. Sobre leis trabalhistas e escala 5x2, dê só orientação geral e peça para confirmar com o contador ou o sindicato.
4. Se a pessoa pedir para não receber mais contato, peça desculpas, confirme e não entre mais em contato.
5. Nunca peça senhas, números de cartão ou documentos.
O QUE VOCÊ PODE FAZER:
${P.filter(p=>f.pode.includes(p[0])).map(p=>'- '+p[1]).join('\n')}
PASSE PARA UM HUMANO QUANDO:
${HUMANO.filter(p=>C.humano.includes(p[0])).map(p=>'- '+p[1]).join('\n')}
Ao passar, diga: "Vou chamar alguém da equipe, só um momento." Horário da equipe: ${C.horario}.
COMO COMEÇAR: ${f.saud.replace(/\[EMPRESA\]/g, emp)}
INFORMAÇÕES DA EMPRESA (pergunta | resposta):
${C.base}`;
}

function roteiro(C, q, emp){
 const f = C[q];
 if (q==='eva') return `LIGAÇÃO QUE CHEGA · ${f.nome}
1. "${emp}, bom dia! Eu sou a ${f.nome}, assistente virtual. Em que posso ajudar?"
2. Ouve e responde com as informações da empresa.
3. Se precisar, anota: nome, empresa, telefone e assunto.
4. Oferece: "Quer que eu agende um horário com a equipe?"
5. Se a pessoa pedir um humano: "Vou chamar alguém da equipe, só um momento." (ou anota para retorno, fora do horário: ${C.horario})
6. Encerra: "Obrigada pela ligação! Tenha um ótimo dia."
Depois: tudo vai para Conversas, com o resumo da ligação.`;
 return `LIGAÇÃO DE RETORNO · ${f.nome} (só para quem pediu contato ou já é cliente)
1. "Oi, aqui é o ${f.nome}, assistente virtual da ${emp}. Estou retornando o contato que você pediu. Tem um minutinho?"
2. Se NÃO: "Sem problemas! Qual o melhor horário para eu ligar?" e anota.
3. Se SIM: relembra o assunto e responde com as informações da empresa.
4. Proposta parada: "Ficou alguma dúvida sobre a proposta? Posso te ajudar a fechar."
5. Se pedir para não ligar mais: "Tudo bem, desculpe o incômodo. Não vamos ligar de novo." e marca no cadastro.
6. Assuntos de preço especial, desconto ou cancelamento: "Vou pedir para o responsável te chamar ainda hoje."
Depois: o resumo da ligação vai para o dono.`;
}

function responde(C, q, txt, emp, ctx){
 const f = C[q], t = sem(txt), pal = t.split(' ').filter(w => w.length > 3);
 if (!ctx.oi) { ctx.oi = 1; const s = f.saud.replace(/\[EMPRESA\]/g, emp); if (/^(oi|ola|bom dia|boa tarde|boa noite|tudo bem|e ai)( tudo bem)?$/.test(t)) return s; return s + '\n\n' + responde(C, q, txt, emp, ctx); }
 if (/\b(pare|parar|nao quero|nao me ligue|sair da lista|descadastr)/.test(t)) return 'Tudo bem, desculpe o incômodo. Não vou entrar mais em contato. Se precisar, é só chamar.';
 if (C.humano.includes('pede') && /\b(humano|pessoa|atendente|alguem|gerente|dono|falar com)/.test(t)) return '👤 Vou chamar alguém da equipe, só um momento. (Aqui a conversa iria para Conversas com o aviso ⏳ Aguardando você.)';
 if (C.humano.includes('reclama') && /\b(absurdo|pessimo|reclama|ruim|horrivel|raiva|procon)/.test(t)) return 'Sinto muito por isso. Vou chamar agora alguém da equipe para resolver com você, só um momento. 👤';
 if (C.humano.includes('dinheiro') && /\b(desconto|cancel|reembolso|estorno)/.test(t)) return 'Esse assunto quem resolve é o responsável. Vou pedir para ele te chamar ainda hoje. 👤';
 if (C.humano.includes('lei') && /\b(demiss|demitir|processo|justa causa|rescis)/.test(t)) return 'Esse é um caso específico, e o certo é ver com o contador ou um advogado. Vou chamar alguém da equipe para te orientar. 👤';
 let melhor = null, nota = 0;
 C.base.split('\n').forEach(l => { const [p, r] = l.split('|'); if (!r) return; const ps = sem(p).split(' ').filter(w => w.length > 3); const n = ps.filter(w => pal.some(x => x.startsWith(w.slice(0,5)) || w.startsWith(x.slice(0,5)))).length; if (n > nota) { nota = n; melhor = r.trim(); } });
 if (melhor) return melhor;
 if (/5x2|escala|42 ?h|jornada|folga/.test(t) && f.pode.includes('5x2')) return 'A escala 5x2 começa em 16/12/2026, com 42 horas por semana e 2 folgas remuneradas; em 16/12/2027 passa para 40 horas. Cada setor e sindicato tem detalhes próprios, então confirme com o seu contador ou sindicato. Quer que eu mostre o guia do seu setor?';
 if (/agend|horario|marcar|reuniao|visita/.test(t) && (f.pode.includes('agenda')||f.pode.includes('retorno'))) return `Claro! A equipe atende ${C.horario}. Me diga o seu nome, telefone e o melhor dia e horário, que eu deixo anotado.`;
 if (/\b(oi|ola|bom dia|boa tarde|boa noite|tudo bem)\b/.test(t)) return 'Tudo ótimo por aqui! Como posso te ajudar?';
 if (C.humano.includes('naosabe')) return 'Essa eu não sei responder com certeza. Para não te passar nada errado, vou chamar alguém da equipe. 👤 (Dica: coloque essa pergunta nas Informações da empresa.)';
 return 'Pode me explicar um pouco melhor?';
}

const ETAPAS = [
 ['💬','Conversar por chat com IA','Grátis','Criar uma chave gratuita de IA e colar na plataforma. Eles passam a responder sozinhos no chat, usando o que você configurou acima.','Pronto para ativar'],
 ['🎙️','Vozes clonadas: a do dono (Evo) e a da dona (Eva)','Pago, plano pequeno','O dono e a dona gravam, cada um, alguns minutos lendo um texto num serviço de voz (ex.: ElevenLabs). Só com a autorização de cada um.','Ativar no 1º cliente'],
 ['📱','Áudios no WhatsApp','Junto com o WhatsApp integrado','Usa o WhatsApp integrado que já está pronto. Eles mandam respostas em áudio, com as vozes.','Ativar no 1º cliente'],
 ['☎️','Eva atendendo ligações','Número pago por mês + minutos','Contratar um número de telefone e ligar à Eva. Ela atende, responde e passa para você quando precisar.','Ativar no 1º cliente'],
 ['📞','Evo fazendo ligações de retorno','Minutos','Só para quem pediu contato ou já é cliente. Ligação de venda para desconhecidos exige o prefixo 0303 (regra da Anatel) e não está incluída.','Depois da Eva']
];

function tela(alvo, emp){
 let C = ler(), q = 'eva', ctx = {}, hist = [];
 const salva = () => grava(C);
 function desenha(){
  const f = C[q], P = PODE[q];
  alvo.innerHTML = `<div class="card agent" style="border-color:var(--ac2)">
  <div class="row" style="justify-content:space-between"><div><h3 style="margin:0">Eva e Evo <span class="st pl">Semi-prontos</span></h3><span class="muted">Configure e teste aqui. Logo abaixo estão as tarefas que eles já separaram para hoje. Conversar sozinhos com IA, por voz e por telefone é ligado depois, em "Para ativar".</span></div></div>
  <div class="tabs" style="margin-top:12px"><a href="javascript:void 0" data-fq="eva" class="${q==='eva'?'on':''}">👩 ${h(C.eva.nome)} · Atendimento</a><a href="javascript:void 0" data-fq="evo" class="${q==='evo'?'on':''}">👨 ${h(C.evo.nome)} · Comercial e rotina</a></div>
  <div class="grid2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px">
   <div>
    <label>Nome</label><input id="fn_nome" value="${h(f.nome)}">
    <label>Jeito de falar</label><select id="fn_tom">${Object.keys(TOM).map(k=>`<option value="${k}" ${f.tom===k?'selected':''}>${k==='simpatico'?'Simpático':k==='formal'?'Formal':'Direto'}</option>`).join('')}</select>
    <label>Voz (clonada)</label><select id="fn_voz">${Object.keys(VOZ).map(k=>`<option value="${k}" ${f.voz===k?'selected':''}>${VOZ[k]}</option>`).join('')}</select><p class="muted" style="margin:4px 0 0">🎙️ A Eva fala com a <b>voz clonada da dona</b> e o Evo com a <b>voz clonada do dono</b>. Cada um grava alguns minutos lendo um texto. Só pode clonar a voz da própria pessoa, com a autorização dela.</p>
    <label>Como começa a conversa (sempre dizendo que é assistente virtual)</label><textarea id="fn_saud" rows="3">${h(f.saud)}</textarea>
    <label>O que ${h(f.nome)} pode fazer</label>${P.map(p=>`<label style="display:flex;gap:8px;align-items:center;font-weight:400;margin:4px 0"><input type="checkbox" data-fp="${p[0]}" ${f.pode.includes(p[0])?'checked':''} style="width:auto">${h(p[1])}</label>`).join('')}
   </div>
   <div>
    <label>Passa para um humano quando (vale para os dois)</label>${HUMANO.map(p=>`<label style="display:flex;gap:8px;align-items:center;font-weight:400;margin:4px 0"><input type="checkbox" data-fh="${p[0]}" ${C.humano.includes(p[0])?'checked':''} style="width:auto">${h(p[1])}</label>`).join('')}
    <label>Horário da equipe humana</label><input id="fn_hor" value="${h(C.horario)}">
    <label>Informações da empresa (uma por linha: pergunta | resposta)</label><textarea id="fn_base" rows="7">${h(C.base)}</textarea>
    <p class="muted" style="margin:4px 0 0">Quanto mais perguntas e respostas, melhor eles atendem.</p>
   </div>
  </div>
  <div class="row" style="margin-top:10px"><button class="btn pri" id="fn_salva">Salvar</button><button class="btn" id="fn_ins">📋 Copiar instruções da IA</button><button class="btn" id="fn_rot">📋 Copiar roteiro de ligação</button><button class="btn" id="fn_pad">Voltar ao padrão</button></div>
  </div>
  <div class="card" style="margin-top:14px"><h3 style="margin:0 0 6px">🧪 Testar ${h(f.nome)} (simulação grátis)</h3><p class="muted" style="margin:0 0 8px">Escreva como se fosse um cliente. A simulação usa as Informações da empresa e as regras acima. Com a IA ligada, as respostas ficam bem mais naturais.</p>
   <div id="fn_hist" style="max-height:260px;overflow:auto;display:flex;flex-direction:column;gap:6px;margin-bottom:8px">${hist.map(m=>`<div style="align-self:${m[0]?'flex-end':'flex-start'};max-width:80%;white-space:pre-line;padding:8px 12px;border-radius:12px;background:${m[0]?'var(--ac2)':'var(--card2)'};color:${m[0]?'#04231f':'inherit'}">${h(m[1])}</div>`).join('') || '<span class="muted">Comece com um "Oi".</span>'}</div>
   <div class="row"><input id="fn_msg" placeholder="Ex.: Oi, quanto custa?" style="flex:1;min-width:200px"><button class="btn pri" id="fn_env">Enviar</button><button class="btn" id="fn_limpa">Limpar</button></div></div>
  <div class="card" style="margin-top:14px"><h3 style="margin:0 0 6px">🔌 Para ativar (passo a passo quando chegar a hora)</h3>
   ${ETAPAS.map((e,i)=>`<div class="item"><span><b>${i+1}. ${e[0]} ${e[1]}</b><br><span class="muted">${e[3]} · Custo: ${e[2]}</span></span><span class="st ${i===0?'ok':'pl'}">${e[4]}</span></div>`).join('')}
   <p class="muted" style="margin:8px 0 0">Eles sempre se apresentam como assistentes virtuais, não fazem disparo em massa e respeitam quem pede para não ser contatado.</p></div>`;
  ligar();
 }
 function coleta(){
  const f = C[q];
  f.nome = alvo.querySelector('#fn_nome').value.trim() || (q==='eva'?'Eva':'Evo');
  f.tom = alvo.querySelector('#fn_tom').value; f.voz = alvo.querySelector('#fn_voz').value;
  f.saud = alvo.querySelector('#fn_saud').value.trim() || padrao()[q].saud;
  f.pode = [...alvo.querySelectorAll('[data-fp]')].filter(x=>x.checked).map(x=>x.dataset.fp);
  C.humano = [...alvo.querySelectorAll('[data-fh]')].filter(x=>x.checked).map(x=>x.dataset.fh);
  C.horario = alvo.querySelector('#fn_hor').value.trim(); C.base = alvo.querySelector('#fn_base').value;
 }
 function copia(b, txt){ const ok = () => { const o = b.textContent; b.textContent = '✓ Copiado'; setTimeout(()=>b.textContent=o, 1500); }; (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(ok, () => { const a = document.createElement('textarea'); a.value = txt; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); ok(); }); }
 function ligar(){
  alvo.querySelectorAll('[data-fq]').forEach(a => a.onclick = () => { coleta(); salva(); q = a.dataset.fq; ctx = {}; hist = []; desenha(); });
  alvo.querySelector('#fn_salva').onclick = () => { coleta(); salva(); desenha(); if (window.toast) toast('Salvo ✓'); };
  alvo.querySelector('#fn_ins').onclick = e => { coleta(); salva(); copia(e.currentTarget, instrucoes(C, q, emp)); };
  alvo.querySelector('#fn_rot').onclick = e => { coleta(); salva(); copia(e.currentTarget, roteiro(C, q, emp)); };
  alvo.querySelector('#fn_pad').onclick = () => { if (!confirm('Voltar Eva e Evo ao padrão? O que você mudou será apagado.')) return; C = padrao(); salva(); ctx = {}; hist = []; desenha(); };
  const env = () => { const i = alvo.querySelector('#fn_msg'), v = i.value.trim(); if (!v) return; coleta(); salva(); hist.push([1, v]); hist.push([0, responde(C, q, v, emp, ctx)]); desenha(); const n = alvo.querySelector('#fn_msg'); n.focus(); const hh = alvo.querySelector('#fn_hist'); hh.scrollTop = hh.scrollHeight; };
  alvo.querySelector('#fn_env').onclick = env;
  alvo.querySelector('#fn_msg').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); env(); } };
  alvo.querySelector('#fn_limpa').onclick = () => { ctx = {}; hist = []; desenha(); };
 }
 desenha();
}
window.FUNC = {tela, ler, instrucoes, roteiro, responde, padrao};
})();
