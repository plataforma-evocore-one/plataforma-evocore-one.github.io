/* EvoCore Advisor · Contador 24h — Reforma Tributária, escala 5x2 e perguntas frequentes
   Orientação geral, não substitui o contador. Base legal conferida em 11/12/2026.
   © 2026 João Daniel F. Moura */
(function(){
'use strict';
const ATUAL = '11/12/2026';
const ZAP = '15991778263';
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sem = s => String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9% ]/g,' ').replace(/\s+/g,' ').trim();
const D_ = () => (window.EVO_D || {});
const salva = () => { try { if (typeof window.salvar === 'function') window.salvar(); } catch(e){} };

/* ---------- Base de conhecimento (perguntas prontas) ---------- */
const KB = [
 // ===== Visão geral =====
 {id:'oque', t:'Reforma', p:'O que é a Reforma Tributária, em palavras simples?', k:'reforma tributaria o que e resumo simples entender mudanca impostos consumo iva dual',
  r:`A Reforma Tributária troca <b>5 impostos sobre o consumo</b> (PIS, Cofins, IPI, ICMS e ISS) por <b>3 novos</b>:
  <ul><li><b>CBS</b>: federal, substitui PIS e Cofins.</li><li><b>IBS</b>: dos estados e municípios, substitui ICMS e ISS.</li><li><b>Imposto Seletivo (IS)</b>: só sobre produtos que fazem mal à saúde ou ao meio ambiente.</li></ul>
  CBS + IBS formam o chamado <b>IVA dual</b>: um imposto cobrado "por fora" do preço, com <b>crédito amplo</b> (o que você paga nas compras abate do que deve nas vendas) e cobrado no <b>destino</b> (onde está o cliente).
  <br><br>A base é a <b>Emenda Constitucional 132/2023</b>, regulamentada pela <b>Lei Complementar 214/2025</b> e pela <b>LC 227/2026</b>.`, seg:['crono','2027','meucaso']},
 {id:'crono', t:'Reforma', p:'Qual é o cronograma da reforma, ano a ano?', k:'cronograma quando ano a ano calendario transicao 2026 2027 2028 2029 2030 2031 2032 2033 prazo',
  r:`<ul><li><b>2026 – ano de teste:</b> CBS de 0,9% e IBS de 0,1% aparecem na nota, mas são compensados com PIS/Cofins. Não aumenta o que você paga.</li>
  <li><b>2027:</b> a <b>CBS começa a ser cobrada de verdade</b>, PIS e Cofins acabam, o IPI vai a zero (menos Zona Franca de Manaus) e o Imposto Seletivo começa. O IBS continua em teste (0,1%).</li>
  <li><b>2028:</b> igual a 2027.</li>
  <li><b>2029 a 2032:</b> ICMS e ISS caem para 90%, 80%, 70% e 60% das alíquotas atuais, e o IBS sobe no lugar.</li>
  <li><b>2033:</b> ICMS e ISS deixam de existir. Fica só CBS + IBS (+ Seletivo).</li></ul>
  Essas datas estão na Constituição: para adiar, seria preciso outra emenda constitucional.`, seg:['2027','icms','2026']},
 {id:'2026', t:'Reforma', p:'O que muda em 2026, no ano de teste?', k:'2026 teste ano de teste 0,9 0,1 destaque nota sem pagar compensa',
  r:`Em 2026 as notas fiscais passaram a mostrar a <b>CBS (0,9%)</b> e o <b>IBS (0,1%)</b>. Esse valor é <b>compensado</b> com o PIS/Cofins, então o total pago não muda.
  <br><br>O que importa em 2026 é o <b>sistema</b>: cadastro dos produtos e serviços (NCM/NBS), códigos novos (CST e cClassTrib) e o emissor de notas atualizado. Quem não preencher os campos novos não toma multa imediata, mas a Receita está mandando avisos de conformidade, e as correções devem ser feitas até 31/12/2026.`, seg:['multa','notas','2027']},
 {id:'2027', t:'Reforma', p:'O que muda em janeiro de 2027?', k:'2027 janeiro comeca cbs cobranca pis cofins acaba ipi zero seletivo',
  r:`A partir de <b>1º/01/2027</b>:
  <ul><li><b>A CBS passa a ser cobrada</b> e o <b>PIS e a Cofins acabam</b>.</li><li>O <b>IPI vai a zero</b> (menos produtos da Zona Franca de Manaus).</li><li>O <b>Imposto Seletivo</b> começa em <b>02/02/2027</b> (cigarro, bebida alcoólica, bebida açucarada, veículos, barcos e aviões, minérios…).</li><li>O <b>IBS segue em teste</b> (0,1%), e ICMS e ISS continuam iguais até 2028.</li></ul>
  A alíquota de referência da CBS para 2027 foi aprovada pelo Senado em <b>10,5%</b> (o TCU tinha calculado 11,3%). Em 2027 e 2028 a alíquota padrão é a referência menos 0,1 ponto, por causa do IBS de teste.`, seg:['aliquota','porfora','credito']},
 {id:'aliquota', t:'Reforma', p:'Qual vai ser a alíquota da CBS e do IBS?', k:'aliquota quanto percentual taxa cbs ibs 10,5 11,3 26,5 27 28 30 quanto vou pagar',
  r:`<b>CBS 2027:</b> referência de <b>10,5%</b>, aprovada pelo Senado em 09/12/2026. Em 2027 e 2028 a alíquota padrão fica em cerca de <b>10,4%</b> (referência − 0,1 ponto). Muitos setores pagam menos por causa das reduções; o relator citou uma média efetiva perto de 6,7%.
  <br><br><b>IBS:</b> 0,1% de teste em 2027 e 2028. A alíquota cheia só será definida para a fase que começa em 2029. Estimativas do mercado apontam CBS + IBS perto de 28% a 30% somados, mas <b>nenhum número final existe ainda</b>.
  <br><br>Existe uma trava: se na revisão de 2031 a soma passar de <b>26,5%</b>, o governo tem que propor redução.`, seg:['reducoes','porfora','meucaso']},
 {id:'porfora', t:'Reforma', p:'O que quer dizer imposto "por fora"? Muda o meu preço?', k:'por fora preco formacao de preco calculo nota destaque somado repassar',
  r:`Hoje o ICMS, por exemplo, está "embutido" no preço. Com a CBS e o IBS, o imposto é <b>calculado sobre o valor sem imposto e somado</b> por cima, aparecendo separado na nota.
  <br><br><b>Na prática:</b> você passa a pensar em <b>preço líquido + imposto</b>. Exemplo ilustrativo: serviço de R$ 1.000 líquido, com CBS de 10,4% → nota de R$ 1.104 (R$ 104 de CBS).
  <br><br>👉 <b>Revise sua tabela de preços</b> antes de janeiro: como a empresa de Lucro Presumido ou Real passa a ter crédito nas compras, o custo real muda. Use o simulador da tela <b>Reforma Tributária</b>.`, seg:['credito','presumido','contratos']},
 {id:'credito', t:'Reforma', p:'Como funciona o crédito da CBS e do IBS?', k:'credito creditar abater compras insumos nao cumulativo recuperar',
  r:`A regra nova é o <b>crédito amplo</b>: quase tudo que a empresa compra para o negócio e que teve CBS/IBS cobrados gera crédito, que abate do imposto das vendas.
  <br><br><b>Não geram crédito:</b> itens de uso pessoal, folha de pagamento, compras isentas e compras em que o fornecedor não pagou o imposto.
  <br><br>👉 Isso valoriza fornecedores que <b>destacam o imposto certinho</b>. Comprar de quem está no Simples (dentro do DAS) gera crédito menor.`, seg:['simples','fornecedor','split']},
 {id:'split', t:'Reforma', p:'O que é split payment? Vai pegar meu dinheiro na hora?', k:'split payment pix cartao boleto ted retencao divisao pagamento caixa',
  r:`No <b>split payment</b>, no momento do pagamento (Pix, cartão, boleto, TED) o banco ou a maquininha <b>separa a parte do imposto</b> e manda direto para o governo. Você recebe o valor já sem o tributo.
  <br><br><b>Situação hoje:</b> em 2027 ele começa de forma <b>gradual e facultativa entre empresas</b>. Ainda não há data obrigatória definida.
  <br><br>👉 Prepare o <b>fluxo de caixa</b>: quando virar regra, o dinheiro do imposto não passa mais pela sua conta.`, seg:['caixa','2027','credito']},
 {id:'seletivo', t:'Reforma', p:'O que é o Imposto Seletivo?', k:'imposto seletivo is pecado cigarro bebida alcool acucar veiculo minerio aposta',
  r:`É um imposto federal <b>extra</b> sobre produtos que fazem mal à saúde ou ao meio ambiente: <b>tabaco, bebidas alcoólicas, bebidas açucaradas, veículos, barcos e aviões, bens minerais e apostas</b>.
  <br><br>Começa em <b>02/02/2027</b>, com alíquotas fixadas pela <b>Medida Provisória 1.399/2026</b>, que ainda precisa virar lei. Se o seu produto está na lista, converse com o contador sobre preço e estoque.`, seg:['2027','porfora']},
 {id:'icms', t:'Reforma', p:'Quando acabam o ICMS e o ISS? E os incentivos fiscais?', k:'icms iss acaba quando incentivo beneficio fiscal guerra fiscal 2029 2032 2033',
  r:`O ICMS e o ISS <b>continuam iguais até 2028</b>. De 2029 a 2032 caem para 90%, 80%, 70% e 60%, enquanto o IBS sobe. Em <b>2033</b> deixam de existir.
  <br><br><b>Incentivos de ICMS</b> diminuem na mesma proporção e acabam em 2032. Se a sua margem depende de um benefício estadual, planeje desde já.`, seg:['crono','destino']},
 {id:'destino', t:'Reforma', p:'O que muda com a cobrança no destino?', k:'destino origem estado municipio onde cliente esta guerra fiscal',
  r:`Hoje boa parte do ICMS fica no estado de onde sai a mercadoria. Com o IBS, o imposto vai para o <b>estado e município onde está o cliente</b>. Para a sua empresa, o efeito prático é: escolher onde se instalar por causa de incentivo fiscal perde o sentido ao longo da transição.`, seg:['icms']},
 // ===== Regimes =====
 {id:'simples', t:'Regimes', p:'Estou no Simples Nacional. O que muda para mim?', k:'simples nacional das me epp pequena empresa o que muda hibrido regime regular',
  r:`O Simples <b>continua</b>. A novidade é que você pode escolher como paga CBS e IBS:
  <ul><li><b>Dentro do DAS</b> (como hoje): mais simples, mas quem compra de você só aproveita o crédito do valor pago no DAS, que é pequeno.</li>
  <li><b>Por fora, no regime regular</b> (Simples "híbrido"): você continua no Simples para os outros tributos, mas paga CBS/IBS como as grandes, e seu cliente empresa recebe <b>crédito cheio</b>. Em troca, há mais obrigações.</li></ul>
  👉 <b>Regra prática:</b> se você vende principalmente para <b>outras empresas</b> do Lucro Presumido ou Real, o híbrido pode te deixar mais competitivo. Se vende para <b>consumidor final</b>, o DAS costuma bastar. Faça a conta com o contador.`, seg:['simplesprazo','credito','mei']},
 {id:'simplesprazo', t:'Regimes', p:'Qual o prazo para escolher o Simples "híbrido"?', k:'prazo opcao simples hibrido regime regular setembro outubro marco 2027 cancelar desistir',
  r:`<ul><li>A escolha para o <b>1º semestre de 2027</b> foi de <b>1º/09 a 30/10/2026</b> (já encerrada).</li><li>Quem optou e quer <b>desistir</b> tinha até <b>20/12/2026</b>.</li><li>Próxima janela: <b>1º a 31/03/2027</b>, valendo para o <b>2º semestre de 2027</b>.</li><li>Empresas abertas no fim do ano podem escolher já na inscrição do CNPJ.</li></ul>
  Quem não escolheu continua com CBS e IBS dentro do DAS.`, seg:['simples']},
 {id:'mei', t:'Regimes', p:'Sou MEI. O que muda para mim?', k:'mei microempreendedor individual das mei simei valor fixo',
  r:`O <b>MEI continua existindo</b>, com o DAS em <b>valor fixo</b> por mês. Você <b>não</b> passa a calcular CBS e IBS e não existe a opção pelo regime regular para o MEI.
  <br><br>O ponto de atenção: o MEI gera <b>pouco crédito</b> para quem compra dele. Se você presta serviço para empresas maiores, elas podem preferir fornecedores que geram crédito cheio. Acompanhe também as regras de emissão de nota, que estão sendo atualizadas.`, seg:['nano','simples']},
 {id:'nano', t:'Regimes', p:'O que é o nanoempreendedor?', k:'nanoempreendedor nano pessoa fisica pequeno renda',
  r:`É a pessoa física que fatura <b>menos da metade do limite do MEI</b> e não é MEI. Ela <b>não paga CBS nem IBS</b>. Ajuda quem tem uma renda pequena e informal (ex.: motorista de aplicativo, venda ocasional).`, seg:['mei']},
 {id:'presumido', t:'Regimes', p:'Estou no Lucro Presumido. Vou pagar mais?', k:'lucro presumido presumido pagar mais aumento servico 3,65 cumulativo',
  r:`É o regime com <b>maior impacto</b>, principalmente para <b>prestadores de serviço</b> com poucos custos:
  <ul><li><b>Hoje:</b> PIS/Cofins de 3,65% sobre a receita, sem crédito.</li><li><b>2027:</b> CBS de cerca de 10,4%, mas com crédito sobre as compras.</li></ul>
  Se a empresa compra pouco (ex.: consultoria), o crédito é pequeno e a carga tende a subir, a menos que tenha redução de alíquota (saúde, educação, profissões regulamentadas).
  <br><br>Atenção também à <b>LC 239/2026</b>: a partir de 2027 o acréscimo do Lucro Presumido sobre a receita acima de <b>R$ 5 milhões por ano</b> sobe de 10% para 20%.
  <br><br>👉 <b>Faça uma simulação</b> com o contador comparando Presumido, Real e Simples para 2027.`, seg:['reducoes','porfora','real']},
 {id:'real', t:'Regimes', p:'Estou no Lucro Real. O que muda?', k:'lucro real 9,25 nao cumulativo grande empresa',
  r:`Hoje o PIS/Cofins é de 9,25% com créditos limitados a insumos. Em 2027 vira a <b>CBS (cerca de 10,4%)</b> com <b>crédito bem mais amplo</b>. Para quem compra muito (comércio, indústria), o efeito pode ser neutro ou até favorável.
  <br><br>👉 Antes da virada, <b>levante os créditos de PIS/Cofins acumulados</b>: há regras para aproveitá-los depois de 2027.`, seg:['credacum','credito']},
 {id:'credacum', t:'Regimes', p:'E os créditos de PIS/Cofins que eu tenho acumulados?', k:'credito acumulado saldo pis cofins icms aproveitar perder estoque',
  r:`Os saldos de PIS/Cofins e de ICMS <b>não se perdem automaticamente</b>, mas têm regras e prazos próprios para compensação ou ressarcimento depois da extinção desses tributos.
  <br><br>👉 Peça ao contador um <b>relatório dos saldos em 31/12/2026</b> e o plano de uso. Guarde notas e documentos: sem prova, não tem crédito.`, seg:['real']},
 // ===== Setores =====
 {id:'reducoes', t:'Setores', p:'Quais setores pagam menos (alíquota reduzida ou zero)?', k:'reducao reduzida zero isento 60% 30% 100% cesta basica saude educacao medicamento setor',
  r:`<ul><li><b>Alíquota zero:</b> Cesta Básica Nacional de Alimentos.</li><li><b>Redução de 100%:</b> hortícolas, frutas e ovos.</li><li><b>Redução de 60%:</b> educação, saúde, medicamentos, transporte público coletivo, alimentos e produtos agropecuários.</li><li><b>Redução de 30%:</b> profissões intelectuais regulamentadas, fiscalizadas por conselho (ex.: contadores, advogados, engenheiros).</li></ul>
  A lista exata de produtos e serviços está nos anexos da LC 214/2025. Confira o código (NCM/NBS) do que você vende.`, seg:['saude','profissional','especificos']},
 {id:'saude', t:'Setores', p:'Tenho clínica, escola ou curso. Como fica?', k:'clinica saude escola curso educacao hospital consultorio odontologia ensino',
  r:`Serviços de <b>saúde</b> e <b>educação</b> listados na lei têm <b>redução de 60%</b> na CBS e no IBS. Com CBS de cerca de 10,4%, isso fica perto de <b>4,2%</b> em 2027.
  <br><br>⚠️ Nem todo curso entra: a redução vale para o ensino previsto nos anexos da lei (ex.: educação infantil, fundamental, médio, superior, técnico). Cursos livres podem ficar na alíquota cheia. Confira com o contador o enquadramento do seu serviço.`, seg:['reducoes','presumido']},
 {id:'profissional', t:'Setores', p:'Sou profissional liberal (contador, advogado, engenheiro…). E agora?', k:'profissional liberal advogado contador engenheiro arquiteto medico conselho regulamentada sociedade',
  r:`Profissões intelectuais <b>regulamentadas e fiscalizadas por conselho</b> têm <b>redução de 30%</b> na CBS e no IBS (saúde tem 60%). Isso vale para o profissional e para a sociedade de profissionais, conforme as regras da lei.
  <br><br>👉 Se a sua empresa está no Lucro Presumido, compare com o Simples: a decisão de regime em 2027 pesa muito para quem tem poucos custos.`, seg:['presumido','simples']},
 {id:'comercio', t:'Setores', p:'Tenho comércio (loja). O que eu faço?', k:'comercio loja varejo revenda mercadoria estoque atacado',
  r:`<ul><li>Revise o <b>cadastro de produtos</b> (NCM correto) e o sistema de vendas (NF-e/NFC-e com campos de IBS e CBS).</li><li>Confira se algum produto tem <b>redução ou alíquota zero</b> (alimentos, medicamentos).</li><li>Prefira fornecedores que geram <b>crédito cheio</b>.</li><li>Recalcule preços com o imposto "por fora".</li><li>Se vende para outras empresas e está no Simples, avalie o <b>Simples híbrido</b>.</li></ul>`, seg:['porfora','credito','simples']},
 {id:'servico', t:'Setores', p:'Presto serviços. O que eu faço?', k:'servico prestador servicos consultoria agencia ti tecnologia manutencao nfs-e',
  r:`<ul><li>A <b>NFS-e</b> passa a ter os campos de IBS e CBS (para prestadores do Simples, desde 01/01/2027).</li><li>No <b>Lucro Presumido</b>, a carga pode subir, porque há poucos créditos: simule a troca de regime.</li><li>Confira se a sua atividade tem <b>redução</b> (saúde, educação, profissão regulamentada).</li><li>Revise <b>contratos longos</b> e inclua cláusula de reajuste por mudança de tributo.</li></ul>`, seg:['presumido','contratos','notas']},
 {id:'industria', t:'Setores', p:'Tenho indústria. O que muda?', k:'industria fabrica ipi producao insumo materia prima',
  r:`O <b>IPI vai a zero em 2027</b> (menos produtos da Zona Franca de Manaus), e a CBS entra com <b>crédito amplo sobre insumos</b>, o que tende a ajudar a indústria.
  <br><br>Se o seu produto está na lista do <b>Imposto Seletivo</b> (bebidas, veículos, minérios…), há um imposto extra a partir de 02/02/2027.`, seg:['seletivo','credito','incentivos']},
 {id:'especificos', t:'Setores', p:'Quais setores têm regras próprias?', k:'regime especifico combustivel banco financeiro plano de saude bar restaurante imovel loteria',
  r:`Têm cálculo próprio: <b>combustíveis</b> (cobrança única), <b>serviços financeiros</b>, <b>planos de saúde</b>, <b>concursos de prognósticos</b> (apostas), <b>bares e restaurantes</b> e <b>imóveis</b>. Nesses casos, não use a regra geral: peça uma análise específica ao contador.`, seg:['imovel','reducoes']},
 {id:'imovel', t:'Setores', p:'Tenho imóveis alugados. Vou pagar CBS/IBS?', k:'aluguel locacao imovel alugado proprietario pessoa fisica imobiliaria redutor social',
  r:`A partir de 2027 (art. 251 da LC 214):
  <ul><li><b>Empresa</b> no regime regular que aluga imóveis paga desde o primeiro imóvel.</li><li><b>Pessoa física</b> paga se, no ano anterior, tinha <b>mais de 3 imóveis alugados</b> e recebeu <b>mais de R$ 240 mil</b> em aluguéis (valor corrigido pelo IPCA).</li><li>Para aluguel, a alíquota tem <b>redução de 70%</b>, e o residencial tem <b>redutor social de R$ 600 por mês</b> por imóvel.</li></ul>`, seg:['especificos']},
 // ===== Rotina =====
 {id:'notas', t:'Rotina', p:'O que muda nas notas fiscais e quais são os prazos?', k:'nota fiscal nf-e nfc-e nfs-e layout campo cst cclasstrib ncm nbs emissor prazo',
  r:`As notas ganharam campos de <b>IBS e CBS</b>, com os códigos <b>CST</b> e <b>cClassTrib</b>, além do NCM (produto) ou NBS (serviço). Datas principais:
  <ul><li><b>03/08/2026:</b> novos layouts de NF-e, NFC-e e CT-e.</li><li><b>01/10/2026:</b> NFS-e.</li><li><b>01/12/2026:</b> NF-e para quem não é contribuinte de ICMS.</li><li><b>01/01/2027:</b> NFS-e de prestadores do Simples, locações e condomínios.</li><li><b>01/03/2027:</b> NF-e e NFC-e dos demais do Simples e plataformas digitais.</li></ul>
  👉 Peça ao fornecedor do seu emissor de notas a <b>versão atualizada</b> e confira notas emitidas desde agosto/2026.`, seg:['multa','2026']},
 {id:'multa', t:'Rotina', p:'Vou levar multa se errar os campos novos?', k:'multa penalidade autuacao erro errar preencher campo conformidade aviso',
  r:`Em 2026, a falta dos campos de IBS/CBS <b>não gera multa imediata</b>. A Receita criou o <b>Programa Nacional de Conformidade</b>: primeiro manda um aviso e dá <b>60 dias</b> para corrigir, e quem corrige não é multado. As correções de 2026 devem estar feitas até <b>31/12/2026</b>.
  <br><br>A partir de 2027 a CBS é cobrada de verdade, então erro na nota vira imposto errado. Não deixe para depois.`, seg:['notas']},
 {id:'contratos', t:'Rotina', p:'Preciso mudar meus contratos?', k:'contrato longo prazo clausula reajuste reequilibrio aluguel fornecimento servico mensal',
  r:`Sim, para contratos que passam de 2027. Inclua uma <b>cláusula de reequilíbrio</b> por mudança de tributos e deixe claro se o preço é <b>com ou sem CBS/IBS</b> ("por fora").
  <br><br>Modelo de frase para levar ao advogado: <i>"Os valores deste contrato não incluem CBS e IBS, que serão acrescidos conforme a legislação vigente na data de cada faturamento."</i>`, seg:['porfora']},
 {id:'caixa', t:'Rotina', p:'Como preparar o fluxo de caixa?', k:'fluxo de caixa capital de giro dinheiro planejamento financeiro',
  r:`<ul><li>Separe o imposto do faturamento: com o imposto "por fora", trate a CBS/IBS como <b>dinheiro do governo</b>, não seu.</li><li>Com o <b>split payment</b>, o imposto vai sair na hora do recebimento: o capital de giro precisa considerar isso.</li><li>Acompanhe os créditos: eles reduzem o imposto a pagar no mês.</li></ul>
  Use a tela <b>Money</b> para registrar recebimentos e pagamentos e enxergar o caixa.`, seg:['split','credito']},
 {id:'fornecedor', t:'Rotina', p:'Como escolher fornecedores depois da reforma?', k:'fornecedor compra escolher credito cheio simples mei',
  r:`Quem está no Lucro Presumido ou Real deve comparar o <b>custo líquido</b>: preço − crédito. Um fornecedor um pouco mais caro, mas que gera <b>crédito cheio</b>, pode sair mais barato que um do Simples (dentro do DAS) ou MEI, que geram crédito pequeno.`, seg:['credito','simples']},
 {id:'incentivos', t:'Rotina', p:'Tenho benefício fiscal. Vou perder?', k:'beneficio incentivo fiscal reducao base icms perder 2032',
  r:`Os benefícios de ICMS e ISS diminuem de 2029 a 2032 e acabam em 2033. Alguns foram substituídos por <b>créditos presumidos</b> ou fundos de compensação. Faça um plano de margem para os próximos anos.`, seg:['icms']},
 {id:'cashback', t:'Rotina', p:'Como funciona o cashback (devolução de imposto)?', k:'cashback devolucao baixa renda cadunico familia',
  r:`Famílias do <b>CadÚnico</b> com renda de até meio salário mínimo por pessoa recebem parte do imposto de volta: <b>100% da CBS e 20% do IBS</b> em gás de cozinha (13 kg), energia, água, esgoto, gás canalizado e telecomunicações, e <b>20%</b> nos demais casos. Começa com a CBS em <b>2027</b> e com o IBS em <b>2029</b>. Para a sua empresa, não muda nada na operação.`, seg:['reducoes']},
 {id:'ir', t:'Rotina', p:'E o Imposto de Renda, também mudou?', k:'imposto de renda ir isencao 5 mil dividendos lucro distribuido 10% retencao pessoa fisica',
  r:`Mudou, mas por outra lei (<b>Lei 15.270/2025</b>), separada da reforma do consumo:
  <ul><li>Quem ganha até <b>R$ 5 mil por mês</b> ficou isento, com desconto até R$ 7.350.</li><li>Rendas acima de <b>R$ 600 mil por ano</b> têm um imposto mínimo de até 10%.</li><li>Desde jan/2026, a empresa retém <b>10% de IR</b> sobre lucros distribuídos acima de <b>R$ 50 mil no mês</b> para a mesma pessoa.</li></ul>
  👉 Se você é sócio e retira lucros altos, reveja com o contador a forma e o valor das retiradas.`, seg:['presumido']},
 {id:'agora', t:'Rotina', p:'O que eu preciso fazer AGORA, antes de janeiro de 2027?', k:'fazer agora urgente checklist preparar lista o que fazer acao passo a passo',
  r:`<ol><li>Atualize o <b>emissor de notas</b> e o cadastro (NCM/NBS, CST, cClassTrib).</li><li>Peça ao contador a <b>simulação de 2027</b> (carga e regime).</li><li>Revise a <b>tabela de preços</b> com imposto "por fora".</li><li>Levante os <b>créditos de PIS/Cofins</b> acumulados.</li><li>Ajuste os <b>contratos longos</b>.</li><li>Planeje o <b>caixa</b> para o split payment.</li><li>Simples: decida o <b>DAS x híbrido</b> para a janela de março/2027.</li></ol>
  A tela <b>Reforma Tributária</b> tem esse checklist para você ir marcando.`, seg:['meucaso','porfora']},
 {id:'meucaso', t:'Rotina', p:'Qual é o meu caso? Me dá um passo a passo personalizado.', k:'meu caso personalizado minha empresa passo a passo diagnostico',
  r:`Abra a tela <b>Reforma Tributária</b> e responda 3 perguntas (regime, atividade e para quem vende). O Advisor monta o seu plano. <a href="#/reforma">Abrir agora →</a>`, seg:['agora']},
 // ===== Escala 5x2 =====
 {id:'5x2', t:'Escala 5x2', p:'O que muda com a escala 5x2?', k:'5x2 6x1 escala jornada 42 horas 40 horas folga descanso emenda 141',
  r:`A <b>Emenda Constitucional 141/2026</b> acabou com a escala 6x1:
  <ul><li>Desde <b>16/12/2026</b>: no máximo <b>42 horas</b> por semana e <b>2 dias de descanso remunerado</b>.</li><li>A partir de <b>16/12/2027</b>: <b>40 horas</b> por semana.</li><li><b>Sem redução de salário.</b></li></ul>
  O guia completo, por setor e sindicato, está em <a href="#/escala">Nova jornada 5x2 →</a>`, seg:['5x2stf','5x2horas']},
 {id:'5x2stf', t:'Escala 5x2', p:'Posso fazer jornada de 8h24 sem acordo com o sindicato?', k:'8h24 8 horas 24 acordo sindicato convencao stf liminar adi 90 dias negociar',
  r:`Uma liminar do <b>STF</b> (ADIs 8.041/8.042, de 12/11/2026) permitiu a jornada de <b>8h24</b> por dia sem acordo coletivo, deu <b>90 dias</b> (até <b>16/03/2027</b>) para renegociar as convenções e 180 dias para o Congresso. É uma decisão provisória: acompanhe, e siga a convenção do seu sindicato quando ela existir.`, seg:['5x2']},
 {id:'5x2horas', t:'Escala 5x2', p:'Como calculo hora extra e salário por hora agora?', k:'hora extra divisor 210 200 salario hora calculo banco de horas',
  r:`O <b>Decreto 13.173/2026</b> fixou os divisores: <b>210</b> para 42 horas semanais e <b>200</b> para 40 horas. Salário-hora = salário ÷ divisor. A hora extra continua com adicional mínimo de 50%. Use a tela <a href="#/escala">Nova jornada 5x2</a> para simular a escala da sua equipe.`, seg:['5x2']},
];
const START = ['oque','2027','simples','presumido','porfora','agora','5x2','mei'];

/* ---------- Busca ---------- */
const SIN = {imposto:'tributo', tributo:'imposto', preco:'valor', valor:'preco', empresa:'negocio', mei:'microempreendedor', nf:'nota', nota:'nf'};
function busca(q){ const t = sem(q); if (!t) return []; const pal = t.split(' ').filter(w => w.length > 2 && !['que','como','para','com','uma','meu','minha','sou','tenho','vai','vou','qual','sobre','isso','esta','ainda','pode','mais','dos','das','nos','nas','por'].includes(w));
 const extra = pal.map(w => SIN[w]).filter(Boolean); const todas = pal.concat(extra);
 return KB.map(e => { const base = sem(e.p+' '+e.k+' '+e.t), ws = new Set(base.split(' ')); let n = 0; todas.forEach(w => { if (w.length <= 4) { if (ws.has(w)) n += 2; return; } if (base.includes(w)) n += w.length > 5 ? 2 : 1; else if (base.includes(w.slice(0,5))) n += 1; }); if (/\b20(2[6-9]|3[0-3])\b/.test(t) && base.includes(t.match(/\b20(2[6-9]|3[0-3])\b/)[0])) n += 2; return {e, n}; })
  .filter(x => x.n > 0).sort((a,b) => b.n - a.n).slice(0,4); }

/* ---------- Chat "Pergunte ao Advisor" ---------- */
function chat(el){ if (!el) return; let hist = [];
 const desenha = () => { el.innerHTML = `<div class="card" style="border-color:var(--ac2)">
  <div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2 style="margin:0">🧑‍💼 Pergunte ao Advisor</h2><p class="muted" style="margin:4px 0 0">Seu contador de plantão, 24 horas. Reforma Tributária, Simples, MEI, notas, preços e escala 5x2, em linguagem simples.</p></div><span class="st ok">● Online 24h</span></div>
  <div id="advH" style="display:flex;flex-direction:column;gap:10px;margin:14px 0;max-height:520px;overflow:auto">${hist.length ? hist.map(m => m.eu ? `<div style="align-self:flex-end;max-width:80%;background:var(--ac2);color:#04231f;padding:9px 13px;border-radius:14px 14px 4px 14px;font-weight:600">${h(m.txt)}</div>` : `<div style="align-self:flex-start;max-width:92%;background:var(--card2);padding:12px 15px;border-radius:14px 14px 14px 4px;line-height:1.55">${m.html}</div>`).join('') : `<div style="align-self:flex-start;max-width:92%;background:var(--card2);padding:12px 15px;border-radius:14px 14px 14px 4px">Olá! Eu sou o <b>Advisor</b>, o contador 24h da EvoCore. 👋 Escolha uma pergunta abaixo ou escreva a sua.</div>`}</div>
  <div class="row" style="gap:6px;margin-bottom:10px" id="advSug">${(hist.length ? (hist[hist.length-1].seg||[]) : START).map(id => KB.find(e=>e.id===id)).filter(Boolean).map(e => `<button class="btn sm" type="button" data-adv="${e.id}">${h(e.p)}</button>`).join('')}</div>
  <div class="row" style="flex-wrap:nowrap"><input id="advQ" placeholder="Escreva sua dúvida… ex.: sou do Simples e vendo para empresas" style="flex:1"><button class="btn pri" id="advEnv" type="button">Perguntar</button></div>
  <p class="muted" style="font-size:12px;margin:8px 0 0">Orientação geral com base na lei, conferida em ${ATUAL}. Não substitui a análise do seu contador para casos específicos.</p></div>`;
  const H = el.querySelector('#advH'); H.scrollTop = H.scrollHeight;
  el.querySelectorAll('[data-adv]').forEach(b => b.onclick = () => responde(KB.find(e => e.id === b.dataset.adv)));
  const q = el.querySelector('#advQ'); const vai = () => { const v = q.value.trim(); if (!v) return; pergunta(v); };
  el.querySelector('#advEnv').onclick = vai; q.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); vai(); } }; };
 const especialista = txt => `<div class="row" style="margin-top:10px;gap:6px"><a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/55${ZAP}?text=${encodeURIComponent('Olá! Tenho uma dúvida para um especialista: '+txt)}">💬 Falar com um especialista</a></div>`;
 const responde = (e, perguntaTxt) => { hist.push({eu:true, txt: perguntaTxt || e.p}); hist.push({html:'<span class="muted">Digitando…</span>'}); desenha();
  setTimeout(() => { hist.pop(); hist.push({html: `<div style="font-size:12px;color:var(--ac2);font-weight:700;margin-bottom:4px">${h(e.t)}</div>${e.r}`, seg:e.seg}); desenha(); }, 550); };
 const pergunta = v => { const R = busca(v);
  if (!R.length || R[0].n < 2) { hist.push({eu:true, txt:v}); hist.push({html:`Essa pergunta é bem específica, e eu não quero te passar nada errado. 🙂 Veja se uma destas ajuda${R.length?':':', ou fale com um especialista:'}${R.length?'<ul>'+R.map(x=>`<li><a href="javascript:void 0" data-adv2="${x.e.id}">${h(x.e.p)}</a></li>`).join('')+'</ul>':''}${especialista(v)}`, seg:START.slice(0,4)}); desenha(); el.querySelectorAll('[data-adv2]').forEach(a => a.onclick = () => responde(KB.find(e => e.id === a.dataset.adv2))); return; }
  responde(R[0].e, v); if (R[1] && R[1].n >= R[0].n - 1) setTimeout(() => { const ult = hist[hist.length-1]; if (ult && ult.seg) { ult.seg = [R[1].e.id].concat(ult.seg).slice(0,4); desenha(); } }, 600); };
 desenha(); }

/* ---------- Tela Reforma Tributária ---------- */
const ANOS = [
 ['2026','Ano de teste','CBS 0,9% e IBS 0,1% destacados na nota e compensados com PIS/Cofins. Foco: sistema e cadastro.'],
 ['2027','A CBS começa','CBS cobrada (referência 10,5%), PIS e Cofins acabam, IPI zero (menos Zona Franca), Imposto Seletivo a partir de 02/02. IBS em teste (0,1%).'],
 ['2028','Igual a 2027','CBS cheia e IBS em teste. ICMS e ISS continuam iguais.'],
 ['2029','Começa a troca do ICMS/ISS','ICMS e ISS caem para 90% e o IBS sobe. Cashback do IBS começa.'],
 ['2030','80%','ICMS e ISS em 80% das alíquotas atuais.'],
 ['2031','70%','ICMS e ISS em 70%. Revisão: se CBS + IBS passarem de 26,5%, o governo deve propor redução.'],
 ['2032','60%','ICMS e ISS em 60%. Incentivos de ICMS acabam.'],
 ['2033','Sistema novo completo','ICMS e ISS extintos. Só CBS + IBS (+ Seletivo).']];
const CK = [
 ['ck1','Atualizar o emissor de notas (campos de IBS e CBS, CST e cClassTrib)'],
 ['ck2','Conferir o NCM (produtos) ou NBS (serviços) de tudo o que eu vendo'],
 ['ck3','Pedir ao contador a simulação de carga de 2027'],
 ['ck4','Revisar a tabela de preços com o imposto "por fora"'],
 ['ck5','Levantar créditos de PIS/Cofins e ICMS acumulados'],
 ['ck6','Incluir cláusula de reajuste por tributo nos contratos longos'],
 ['ck7','Planejar o caixa para o split payment'],
 ['ck8','Revisar fornecedores pensando em crédito']];
const REG = {mei:'MEI', simples:'Simples Nacional', presumido:'Lucro Presumido', real:'Lucro Real'};
const ATV = {comercio:'Comércio', servico:'Serviços em geral', saude:'Saúde ou educação', prof:'Profissão regulamentada (conselho)', industria:'Indústria', imovel:'Aluguel de imóveis'};
const PUB = {cf:'Consumidor final', pj:'Outras empresas', ambos:'Os dois'};
function plano(c){ const P = [];
 if (c.reg === 'mei') { P.push(['MEI continua com DAS fixo','Você não calcula CBS/IBS e não tem opção pelo regime regular.','mei']); if (c.pub !== 'cf') P.push(['Atenção aos clientes empresa','O MEI gera pouco crédito. Se crescer e vender muito para empresas, avalie virar ME no Simples (e o híbrido).','fornecedor']); P.push(['Nota fiscal','Acompanhe as novas regras de emissão de nota do MEI e use sempre o emissor oficial.','notas']); }
 if (c.reg === 'simples') { P.push([c.pub === 'cf' ? 'Manter CBS/IBS dentro do DAS tende a ser melhor' : 'Avalie o Simples híbrido em março/2027', c.pub === 'cf' ? 'Vendendo para consumidor final, o crédito não faz diferença para o seu cliente.' : 'Seu cliente empresa ganha crédito cheio se você recolher CBS/IBS por fora. Próxima janela: 1º a 31/03/2027 (vale no 2º semestre).','simples']); P.push(['Notas do Simples','NFS-e de prestadores do Simples desde 01/01/2027; NF-e/NFC-e dos demais a partir de 01/03/2027.','notas']); }
 if (c.reg === 'presumido') { P.push(['Simule a troca de regime antes de janeiro','No Presumido, o PIS/Cofins de 3,65% vira CBS de cerca de 10,4% com crédito. Quem compra pouco tende a pagar mais.','presumido']); P.push(['LC 239/2026','Receita acima de R$ 5 milhões/ano: o acréscimo do Presumido sobe de 10% para 20% em 2027.','presumido']); }
 if (c.reg === 'real') { P.push(['Levante créditos acumulados','Faça o relatório de saldos de PIS/Cofins e ICMS em 31/12/2026.','credacum']); P.push(['Aproveite o crédito amplo','Mapeie todas as compras que passam a gerar crédito de CBS.','credito']); }
 if (c.atv === 'saude') P.push(['Redução de 60%','Saúde e educação listadas na lei pagam 40% da alíquota (≈ 4,2% de CBS em 2027). Confirme o enquadramento do seu serviço.','saude']);
 if (c.atv === 'prof') P.push(['Redução de 30%','Profissões intelectuais regulamentadas pagam 70% da alíquota.','profissional']);
 if (c.atv === 'industria') P.push(['IPI zero e crédito de insumos','Confira se algum produto está no Imposto Seletivo (a partir de 02/02/2027).','industria']);
 if (c.atv === 'comercio') P.push(['Cadastro e preços','Confira NCM, produtos com redução (alimentos, medicamentos) e recalcule preços com o imposto por fora.','comercio']);
 if (c.atv === 'servico') P.push(['Contratos e NFS-e','Inclua cláusula de reajuste por tributo e garanta a NFS-e com os campos novos.','servico']);
 if (c.atv === 'imovel') P.push(['Regras de aluguel','Empresa paga desde o 1º imóvel; pessoa física, com mais de 3 imóveis e mais de R$ 240 mil/ano. Redução de 70% e redutor social de R$ 600.','imovel']);
 if (c.reg !== 'mei') P.push(['Split payment e caixa','Em 2027 ele é gradual e facultativo. Planeje o caixa para quando virar regra.','split']);
 return P; }

function tela(app){ const D = D_(); D.reforma = D.reforma || {ck:[], caso:{}}; const R = D.reforma; let ano = String(Math.min(2033, Math.max(2026, new Date().getFullYear())));
 const dias = Math.max(0, Math.ceil((new Date('2027-01-01T00:00:00') - new Date())/864e5));
 const desenha = () => { const c = R.caso || {}; const pr = Math.round((R.ck||[]).length*100/CK.length); const A = ANOS.find(a => a[0] === ano);
  app.innerHTML = `<section class="hero" style="padding:26px"><div class="hero-in"><span class="selo">EvoCore Advisor · Contador 24h</span><h1 style="font-size:clamp(24px,3.4vw,36px)">Reforma Tributária, explicada como um contador explicaria.</h1><p>CBS, IBS, Simples, preços e notas fiscais: o que muda, quando muda e o que fazer na sua empresa.</p>
   <div class="row" style="gap:16px;margin-top:10px"><div class="faltam-mini"><b>${dias} dias</b><span>até a CBS começar (01/01/2027)</span></div><div class="faltam-mini"><b>${pr}%</b><span>da sua empresa preparada</span></div></div></div></section>
  <div class="card"><h2 style="margin-top:0">🗓️ Linha do tempo</h2><p class="muted" style="margin-top:-6px">Clique em um ano.</p>
   <div class="tabs" id="rfAnos">${ANOS.map(a => `<a href="javascript:void 0" data-ano="${a[0]}" class="${a[0]===ano?'on':''}">${a[0]}</a>`).join('')}</div>
   <div style="padding:6px 2px"><h3 style="margin:0 0 4px">${A[0]} · ${h(A[1])}</h3><p style="margin:0">${h(A[2])}</p></div></div>
  <div class="card"><h2 style="margin-top:0">🧭 Qual é o meu caso?</h2><p class="muted" style="margin-top:-6px">Responda 3 perguntas e receba o seu passo a passo.</p>
   <div class="grid g3"><label>1. Regime da empresa<select id="rfReg"><option value="">Escolha…</option>${Object.entries(REG).map(([k,v]) => `<option value="${k}" ${c.reg===k?'selected':''}>${v}</option>`).join('')}</select></label>
   <label>2. Atividade principal<select id="rfAtv"><option value="">Escolha…</option>${Object.entries(ATV).map(([k,v]) => `<option value="${k}" ${c.atv===k?'selected':''}>${v}</option>`).join('')}</select></label>
   <label>3. Vende principalmente para<select id="rfPub"><option value="">Escolha…</option>${Object.entries(PUB).map(([k,v]) => `<option value="${k}" ${c.pub===k?'selected':''}>${v}</option>`).join('')}</select></label></div>
   <div id="rfPlano" style="margin-top:12px">${c.reg && c.atv && c.pub ? plano(c).map((p,i) => `<div class="item" style="align-items:flex-start"><span><b>${i+1}. ${h(p[0])}</b><br><span class="muted">${h(p[1])}</span></span><a class="btn sm" href="javascript:void 0" data-kb="${p[2]}">Entender</a></div>`).join('') : '<p class="muted">Preencha as 3 respostas para ver o seu plano.</p>'}</div></div>
  <div class="card"><h2 style="margin-top:0">🧮 Simulador: preço com imposto "por fora"</h2><p class="muted" style="margin-top:-6px">Exemplo para 2027, com a CBS padrão de 10,4%. Valores ilustrativos.</p>
   <div class="grid g3"><label>Preço sem imposto (R$)<input id="rfVal" inputmode="decimal" value="${h(R.sv||'1000')}"></label><label>Redução do seu setor<select id="rfRed"><option value="0">Nenhuma (alíquota cheia)</option><option value="30" ${R.sr==='30'?'selected':''}>30% (profissão regulamentada)</option><option value="60" ${R.sr==='60'?'selected':''}>60% (saúde, educação…)</option><option value="100" ${R.sr==='100'?'selected':''}>100% / zero (cesta básica…)</option></select></label><div id="rfRes" style="align-self:end"></div></div></div>
  <div class="card"><h2 style="margin-top:0">✅ O que fazer agora</h2><div class="pbar" style="margin:4px 0 12px"><div style="width:${pr}%"></div></div>
   ${CK.map(([id,txt]) => `<label class="nec" style="font-weight:400"><input type="checkbox" data-ck="${id}" ${(R.ck||[]).includes(id)?'checked':''}> ${h(txt)}</label>`).join('')}</div>
  <div id="rfChat"></div>
  <div class="aviso">Base legal: EC 132/2023, LC 214/2025, LC 227/2026, Decreto 12.955/2026 (regulamento da CBS) e Resolução CGIBS 6/2026, com as alterações de 02/12/2026. Alíquota de referência da CBS para 2027 aprovada pelo Senado em 09/12/2026. Conferido em ${ATUAL}. Orientação geral: confirme o seu caso com o seu contador.</div>`;
  app.querySelectorAll('[data-ano]').forEach(a => a.onclick = () => { ano = a.dataset.ano; desenha(); });
  ['rfReg','rfAtv','rfPub'].forEach(id => app.querySelector('#'+id).onchange = () => { R.caso = {reg:app.querySelector('#rfReg').value, atv:app.querySelector('#rfAtv').value, pub:app.querySelector('#rfPub').value}; salva(); desenha(); });
  app.querySelectorAll('[data-ck]').forEach(c => c.onchange = () => { const s = new Set(R.ck||[]); c.checked ? s.add(c.dataset.ck) : s.delete(c.dataset.ck); R.ck = [...s]; salva(); desenha(); });
  const calc = () => { const v = parseFloat(String(app.querySelector('#rfVal').value).replace(/\./g,'').replace(',','.')) || 0, red = +app.querySelector('#rfRed').value; R.sv = app.querySelector('#rfVal').value; R.sr = String(red); const al = 10.4 * (1 - red/100), imp = v*al/100;
   app.querySelector('#rfRes').innerHTML = `<div style="font-size:13px" class="muted">CBS de ${al.toLocaleString('pt-BR',{maximumFractionDigits:2})}%</div><div style="font-size:20px;font-weight:800">R$ ${(v+imp).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}</div><div class="muted" style="font-size:12.5px">na nota (R$ ${imp.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})} de CBS)</div>`; };
  app.querySelector('#rfVal').oninput = () => { calc(); salva(); }; app.querySelector('#rfRed').onchange = () => { calc(); salva(); }; calc();
  chat(app.querySelector('#rfChat'));
  app.querySelectorAll('[data-kb]').forEach(b => b.onclick = () => { const ch = app.querySelector('#rfChat'); ch.scrollIntoView({behavior:'smooth'}); const bt = ch.querySelector(`[data-adv="${b.dataset.kb}"]`); if (bt) bt.click(); else { const e = KB.find(x => x.id === b.dataset.kb); if (e) { const q = ch.querySelector('#advQ'); q.value = e.p; ch.querySelector('#advEnv').click(); } } }); };
 desenha(); }

function progresso(){ const R = (D_().reforma) || {}; return {feito:(R.ck||[]).length + (R.caso && R.caso.reg && R.caso.atv && R.caso.pub ? 1 : 0), total: CK.length + 1}; }
window.ADV = {chat, tela, progresso, KB, busca};
})();
