const $=s=>document.querySelector(s), el=$('#conteudo');
const api=async(u,o)=>{const r=await fetch(u,o?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)}:undefined);
  const d=await r.json().catch(()=>({erro:'resposta inválida do servidor'}));if(!r.ok)throw new Error(d.erro||('HTTP '+r.status));return d;};
const toast=msg=>{let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';document.body.appendChild(t);}t.textContent=msg;t.classList.add('mostrar');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('mostrar'),3500);};
const acao=fn=>async(...args)=>{try{await fn(...args);}catch(e){toast('Não salvou: '+e.message);}};
const ROT={estudo:'📚 Estudo',questoes:'✍️ Questões',revisao:'🃏 Revisão',simulado:'⏱️ Simulado',
  nao_iniciada:'Não iniciada',em_andamento:'Em andamento',concluida:'Concluída',
  desenvolvimento:'Desenvolvimento',infraestrutura:'Infraestrutura/Segurança',ambos:'Ambos',geral:'Geral'};
const rot=v=>ROT[v]||v||'';
const fmtData=s=>{if(!s)return'';const d=new Date(String(s).replace(' ','T'));return isNaN(d)?s:d.toLocaleDateString('pt-BR')+' '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const barra=(pct,cls='')=>`<div class="barra"><div class="${cls||(pct>=70?'':pct>=40?'amarelo':'vermelho')}" style="width:${Math.min(100,pct||0)}%"></div></div>`;
const corPct=p=>p===null?'':p>=70?'verde':p>=40?'amarelo':'vermelho';
let settings={};
const VIEWS=[['dashboard','🏠 Dashboard'],['edital','📋 Edital verticalizado'],['aulas','🎬 Videoaulas'],['questoes','✍️ Questões'],['erradas','❌ Questões erradas'],['simulados','⏱️ Simulados'],['flashcards','🃏 Flashcards'],['cronograma','🗓️ Cronograma'],['estatisticas','📊 Estatísticas'],['biblioteca','📚 Biblioteca'],['github','🐙 GitHub'],['config','⚙️ Configurações']];
$('#nav').innerHTML=VIEWS.map(([id,n])=>`<button data-v="${id}">${n}</button>`).join('');
$('#nav').onclick=e=>{const b=e.target.closest('button');if(b){location.hash=b.dataset.v;fecharMenu();}};
const backdrop=document.createElement('div');backdrop.id='backdrop';document.body.appendChild(backdrop);
function fecharMenu(){$('#sidebar').classList.remove('aberto');backdrop.classList.remove('mostrar');$('#menuBtn').setAttribute('aria-expanded','false');}
$('#menuBtn').onclick=()=>{const aberto=$('#sidebar').classList.toggle('aberto');backdrop.classList.toggle('mostrar',aberto);$('#menuBtn').setAttribute('aria-expanded',String(aberto));};
backdrop.onclick=fecharMenu;
document.addEventListener('keydown',e=>{if(e.key==='Escape')fecharMenu();});
async function iniciar(){settings=await api('/api/settings');document.documentElement.dataset.tema=settings.tema||'escuro';
  $('#sideInfo').innerHTML=`${esc(settings.nome)}<br>Perfil-alvo: ${esc(rot(settings.perfil_alvo))}`;
  rotear();}
let rotaAtual=0;
window.addEventListener('hashchange',()=>rotear());
function rotear(manterScroll){const v=(location.hash||'#dashboard').slice(1);const minha=++rotaAtual;
  document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('ativo',b.dataset.v===v));
  fecharMenu();
  if(!manterScroll)window.scrollTo(0,0);
  el.innerHTML='<div class="carregando">Carregando…</div>';
  const views={dashboard:vDashboard,edital:vEdital,aulas:vAulas,questoes:()=>vQuestoes('treino'),erradas:()=>vQuestoes('erradas'),
    simulados:vSimulados,flashcards:vFlash,cronograma:vCronograma,estatisticas:vStats,biblioteca:vBiblioteca,
    github:vGithub,config:vConfig};
  (views[v]||vDashboard)(minha).catch(e=>{if(minha===rotaAtual)el.innerHTML=`<div class="aviso">Erro: ${esc(e.message)}</div>`;});}
const telaViva=minha=>minha===undefined||minha===rotaAtual;
const AVISO_EDITAL=`<div class="aviso"><strong>Concurso BNB 2027 confirmado</strong> (banca FGV; Especialista Técnico – Analista de Sistema: 110 vagas + 330 CR; remuneração a partir de R$ 7.584,43; 1º semestre de 2027), mas <strong>sem edital publicado</strong>. A trilha abaixo usa o <strong>edital de referência nº 1/2022 (Cebraspe)</strong> como base histórica — aguardando o edital FGV 2027.</div>`;

async function vDashboard(){const d=await api('/api/dashboard');
  el.innerHTML=`<h1>Olá, ${esc(d.settings.nome)} 👋</h1><p class="sub">Sua preparação para TI no Banco do Nordeste.</p>${AVISO_EDITAL}
  <div class="grid">
   <div class="card"><div class="num">${d.editalPct}%</div><div class="rot">Edital de referência concluído (${d.assuntosEstudados}/${d.assuntosTotal} assuntos)</div>${barra(d.editalPct)}</div>
   <div class="card"><div class="num">${d.aulasConcluidas}/${d.aulasTotal}</div><div class="rot">Videoaulas concluídas</div>${barra(d.aulasTotal?100*d.aulasConcluidas/d.aulasTotal:0)}</div>
   <div class="card"><div class="num">${d.questoesRespondidas}</div><div class="rot">Questões respondidas · acerto ${d.pctAcerto===null?'—':d.pctAcerto+'%'}</div>${barra(d.pctAcerto||0)}</div>
   <div class="card"><div class="num">🔥 ${d.streak}</div><div class="rot">Dias seguidos de estudo</div></div>
   <div class="card"><div class="num">Nv ${d.nivel} · ${d.xp} XP</div><div class="rot">Próximo nível: ${d.xpProxNivel} XP</div>${barra(d.xpProxNivel?100*d.xp/d.xpProxNivel:0)}</div>
   <div class="card"><div class="num">${d.hojeQuestoes}/${d.metaQuestoes}</div><div class="rot">Meta de questões de hoje</div>${barra(d.metaQuestoes?100*d.hojeQuestoes/d.metaQuestoes:0)}</div>
   <div class="card"><div class="num">${d.flashcardsHoje}</div><div class="rot">Flashcards para revisar hoje</div><br><button class="btn" onclick="location.hash='flashcards'">Revisar agora</button></div>
   ${d.recomendacao?`<div class="card"><div class="rot">Próximo foco recomendado</div><h3>${esc(d.recomendacao.nome)}</h3><div class="muted">${d.recomendacao.estudados}/${d.recomendacao.assuntos} assuntos · acerto ${d.recomendacao.pctAcerto===null?'sem dados':d.recomendacao.pctAcerto+'%'}</div><br><button class="btn" onclick="location.hash='edital'">Abrir trilha</button></div>`:''}
  </div>
  <h2>Desempenho por disciplina</h2><div class="card">${d.porDisciplina.map(r=>`<div class="linha" style="align-items:center"><span style="flex:2">${esc(r.nome)} <span class="tag">${esc(rot(r.perfil))}</span></span><span style="flex:3">${barra(r.assuntos?100*r.estudados/r.assuntos:0)}</span><span class="muted">${r.estudados}/${r.assuntos} assuntos</span><span class="tag ${corPct(r.pctAcerto)}">${r.pctAcerto===null?'sem questões':r.pctAcerto+'% acerto ('+r.questoes+')'}</span></div>`).join('')}</div>
  <h2>Conquistas</h2><div class="conquistas">${d.conquistas.map(c=>`<span class="tag ${c.ok?'verde':''}">${c.ok?'🏅':'🔒'} ${esc(c.nome)}</span>`).join('')}</div>`;}

async function vEdital(){const discs=await api('/api/edital');
  el.innerHTML=`<h1>Edital verticalizado</h1><p class="sub">Referência: edital nº 1/2022 (Cebraspe) — aguardando edital FGV 2027. Perfil-alvo: <strong>${esc(rot(settings.perfil_alvo))}</strong> (mude em Configurações).</p>${AVISO_EDITAL}
  ${discs.map(d=>{const est=d.assuntos.filter(a=>a.estudado).length;return `<details class="card" ${est<d.assuntos.length?'open':''}>
   <summary>${esc(d.nome)} <span class="tag">${esc(rot(d.perfil))}</span> <span class="muted">${est}/${d.assuntos.length} estudados</span></summary>${barra(d.assuntos.length?100*est/d.assuntos.length:0)}
   <div class="tabelaWrap"><table><tr><th>Assunto</th><th>Estudado</th><th>Revisado</th><th></th></tr>
   ${d.assuntos.map(a=>`<tr><td>${esc(a.nome)}</td>
     <td><input class="check" type="checkbox" ${a.estudado?'checked':''} onchange="marcarAssunto(${a.id},'estudado',this.checked)"></td>
     <td><input class="check" type="checkbox" ${a.revisado?'checked':''} onchange="marcarAssunto(${a.id},'revisado',this.checked)"></td>
     <td><button class="btn sec mini" data-a="${esc(a.nome)}" data-d="${esc(d.nome)}" onclick="irQuestoes(this.dataset.d,this.dataset.a)">✍️ Questões</button></td></tr>`).join('')}</table></div></details>`;}).join('')}`;}
window.marcarAssunto=acao(async(id,campo,valor)=>{await api('/api/assuntos/'+id,{[campo]:valor});});
window.treinarAssunto=a=>{sessionStorage.assuntoTreino=a;const ja=location.hash==='#questoes';location.hash='questoes';if(ja)rotear();};
window.irAula=termo=>{sessionStorage.buscaAula=termo||'';const ja=location.hash==='#aulas';location.hash='aulas';if(ja)rotear();};
window.irQuestoes=(disc,assunto)=>{sessionStorage.treinoDisc=disc||'';sessionStorage.treinoAssunto=assunto||'';const ja=location.hash==='#questoes';location.hash='questoes';if(ja)rotear();};
window.irRevisao=()=>{location.hash='flashcards';};
window.irErradas=()=>{location.hash='erradas';};
window.irSimulado=()=>{location.hash='simulados';};

async function vAulas(minha){
  el.innerHTML=`<h1>Videoaulas</h1><p class="sub">Aulas gratuitas do YouTube, <strong>em português primeiro</strong>. Marque o status — fica salvo.</p>
  <div class="linha"><input id="buscaAula" placeholder="Buscar aula, assunto ou canal…">
  <select id="statusAula"><option value="">Todos os status</option><option value="nao_iniciada">Não iniciada</option><option value="em_andamento">Em andamento</option><option value="concluida">Concluída</option></select></div>
  <label class="diaCheck" style="margin-top:8px"><input type="checkbox" id="soPortugues" checked> 🇧🇷 Só aulas em português</label>
  <div id="listaAulas" style="margin-top:14px"></div>`;
  let seqAula=0;
  const carregar=async()=>{const minhaSeq=++seqAula;const busca=$('#buscaAula')?.value||'',status=$('#statusAula')?.value||'';
    const qs=new URLSearchParams({busca,status});
    let aulas=await api('/api/aulas?'+qs);let avisoAula='';
    if($('#soPortugues')?.checked)aulas=aulas.filter(a=>a.idioma!=='en');
    if(!aulas.length&&busca){avisoAula=`<div class="aviso">Nenhuma aula mapeada para “${esc(busca)}” ainda — mostrando todas as aulas.</div>`;
      aulas=await api('/api/aulas?'+new URLSearchParams({status}));if($('#soPortugues')?.checked)aulas=aulas.filter(a=>a.idioma!=='en');}
    if(minhaSeq!==seqAula||!$('#listaAulas'))return;
    $('#listaAulas').innerHTML=avisoAula+(aulas.length?aulas.map(a=>`<div class="card" style="margin:10px 0">
      <span class="tag">${esc(a.disciplina)}</span> ${a.idioma==='en'?'<span class="tag amarelo">🇺🇸 inglês</span>':'<span class="tag verde">🇧🇷 português</span>'} ${a.complementar?'<span class="tag amarelo">complementar — não constou no edital TI 2022</span>':''}
      <span class="tag tagStatus ${a.status==='concluida'?'verde':a.status==='em_andamento'?'amarelo':''}">${rot(a.status)}</span>
      <h3 style="margin-top:8px">${esc(a.titulo)}</h3><div class="muted">${esc(a.assunto)}${a.canal?' · '+esc(a.canal):''}${a.duracao?' · '+esc(a.duracao):''}${a.nivel?' · '+esc(a.nivel):''}</div>
      <div class="linha" style="margin-top:10px"><a class="btn" style="text-decoration:none;text-align:center" href="${esc(a.url)}" target="_blank" rel="noopener">▶ ASSISTIR AULA</a>
      <select onchange="statusAula(${a.id},this.value,this)"><option value="nao_iniciada" ${a.status==='nao_iniciada'?'selected':''}>Não iniciada</option><option value="em_andamento" ${a.status==='em_andamento'?'selected':''}>Em andamento</option><option value="concluida" ${a.status==='concluida'?'selected':''}>Concluída</option></select></div></div>`).join('')
      :'<div class="aviso">Nenhuma aula encontrada com esse filtro.</div>');};
  if(sessionStorage.buscaAula){$('#buscaAula').value=sessionStorage.buscaAula;sessionStorage.removeItem('buscaAula');}
  let debAula;$('#buscaAula').oninput=()=>{clearTimeout(debAula);debAula=setTimeout(carregar,250);};
  $('#statusAula').onchange=carregar;$('#soPortugues').onchange=carregar;carregar();}
window.statusAula=acao(async(id,status,sel)=>{await api(`/api/aulas/${id}/status`,{status});
  const tag=sel?.closest('.card')?.querySelector('.tagStatus');
  if(tag){tag.textContent=rot(status);tag.className='tag tagStatus '+(status==='concluida'?'verde':status==='em_andamento'?'amarelo':'');}
  toast('Status salvo ✔');});

let sessaoQ=null;
async function vQuestoes(modoInicial){const f=await api('/api/questoes/filtros');
  el.innerHTML=`<h1>${modoInicial==='erradas'?'Questões erradas':'Banco de questões'}</h1>
  <p class="sub">${f.total} questões <strong>inéditas elaboradas por IA (estilo FGV)</strong> — não são questões oficiais de banca. Correção imediata e comentada.</p>
  <div class="card"><div class="linha">
   <select id="modoQ"><option value="aleatorias">Aleatórias</option><option value="disciplina">Por disciplina</option><option value="assunto">Por assunto</option><option value="erradas" ${modoInicial==='erradas'?'selected':''}>Só as que errei</option></select>
   <select id="discQ"><option value="">— disciplina —</option>${f.disciplinas.map(d=>`<option>${esc(d)}</option>`).join('')}</select>
   <select id="assQ"><option value="">— assunto —</option>${f.assuntos.map(a=>`<option value="${esc(a.assunto)}">${esc(a.disciplina)} · ${esc(a.assunto)}</option>`).join('')}</select>
   <select id="qtdQ"><option>5</option><option selected>10</option><option>20</option><option>30</option></select>
   <button class="btn" id="iniciarQ">Iniciar</button></div></div><div id="areaQ" style="margin-top:14px"></div>`;
  let autoIniciar=false,avisoFallback='';
  if(sessionStorage.treinoDisc!==undefined||sessionStorage.treinoAssunto!==undefined){
    const disc=sessionStorage.treinoDisc||'',ass=sessionStorage.treinoAssunto||'';
    sessionStorage.removeItem('treinoDisc');sessionStorage.removeItem('treinoAssunto');
    if(ass){$('#assQ').value=ass;}
    if(ass&&$('#assQ').value===ass){$('#modoQ').value='assunto';}
    else if(disc){$('#discQ').value=disc;
      if($('#discQ').value===disc){$('#modoQ').value='disciplina';
        if(ass)avisoFallback=`<div class="aviso">Ainda não há questões do assunto “${esc(ass)}” no banco — treinando questões de <strong>${esc(disc)}</strong>.</div>`;}
      else{$('#modoQ').value='aleatorias';
        avisoFallback=`<div class="aviso">Ainda não há questões de <strong>${esc(disc)}</strong> no banco — sorteando questões gerais do seu perfil.</div>`;}}
    autoIniciar=true;}
  if(sessionStorage.assuntoTreino){$('#assQ').value=sessionStorage.assuntoTreino;$('#modoQ').value=$('#assQ').value===sessionStorage.assuntoTreino?'assunto':'aleatorias';sessionStorage.removeItem('assuntoTreino');}
  $('#iniciarQ').onclick=async()=>{const qs=new URLSearchParams({modo:$('#modoQ').value,disciplina:$('#discQ').value,assunto:$('#assQ').value,limite:$('#qtdQ').value,perfil:settings.perfil_alvo});
    const qsList=await api('/api/questoes?'+qs);
    if(!qsList.length){$('#areaQ').innerHTML=avisoFallback+'<div class="aviso">Nenhuma questão nesse filtro (se for “só as que errei”, parabéns: nada pendente!).</div>';return;}
    sessaoQ={lista:qsList,i:0,acertos:0,aviso:avisoFallback};mostrarQuestao();};
  if(autoIniciar)$('#iniciarQ').click();}
function mostrarQuestao(){const {lista,i}=sessaoQ;const q=lista[i];const letras='ABCDE';
  $('#areaQ').innerHTML=`${i===0?(sessaoQ.aviso||''):''}<div class="card"><div class="muted">Questão ${i+1} de ${lista.length} · acertos: ${sessaoQ.acertos}</div>${barra(100*i/lista.length)}
   <span class="tag">${esc(q.disciplina)}</span> <span class="tag">${esc(q.assunto)}</span> <span class="tag">${esc(q.dificuldade)}</span> <span class="tag amarelo">${esc(q.origem)}</span>
   <p style="font-size:16px">${esc(q.enunciado)}</p>
   ${q.alternativas.map((a,j)=>`<button class="alt" onclick="responder(${q.id},${j},this)"><strong>${letras[j]})</strong> ${esc(a)}</button>`).join('')}
   <div id="feedbackQ"></div></div>`;}
window.responder=async(id,escolha,btn)=>{if(sessaoQ.respondendo)return;sessaoQ.respondendo=true;
  document.querySelectorAll('.alt').forEach(b=>b.disabled=true);
  let r;try{r=await api('/api/respostas',{questao_id:id,escolha,modo:'treino'});}
  catch(e){sessaoQ.respondendo=false;document.querySelectorAll('.alt').forEach(b=>b.disabled=false);toast('Não salvou: '+e.message);return;}
  document.querySelectorAll('.alt').forEach((b,j)=>{b.disabled=true;if(j===r.correta)b.classList.add('certa');else if(j===escolha)b.classList.add('errada');});
  if(r.acertou)sessaoQ.acertos++;
  $('#feedbackQ').innerHTML=`<div class="aviso" style="border-color:${r.acertou?'var(--verde)':'var(--vermelho)'}">
   <strong>${r.acertou?'✅ Você acertou!':'❌ Você errou.'}</strong> Gabarito: <strong>${'ABCDE'[r.correta]}</strong>
   <p>${esc(r.explicacao)}</p>${r.distratores?`<p class="muted"><strong>Por que as outras estão erradas:</strong> ${esc(r.distratores)}</p>`:''}
   <button class="btn" onclick="proximaQ()">${sessaoQ.i+1<sessaoQ.lista.length?'Próxima questão':'Ver resultado'}</button></div>`;};
window.proximaQ=()=>{sessaoQ.respondendo=false;sessaoQ.i++;if(sessaoQ.i<sessaoQ.lista.length)mostrarQuestao();
  else $('#areaQ').innerHTML=`<div class="card"><h2>Sessão concluída 🎉</h2><p>Você acertou <strong>${sessaoQ.acertos} de ${sessaoQ.lista.length}</strong> (${Math.round(100*sessaoQ.acertos/sessaoQ.lista.length)}%).</p><button class="btn" onclick="rotear(true)">Nova sessão</button> <button class="btn sec" onclick="location.hash='flashcards'">Revisar flashcards</button></div>`;};

let sim=null,timerSim=null;
async function vSimulados(minha){const anteriores=await api('/api/simulados');if(!telaViva(minha))return;
  el.innerHTML=`<h1>Simulados</h1>
  <div class="card"><h3>Modo FGV estimado (2027)</h3><p class="muted">Como o edital FGV 2027 ainda não foi publicado, este modo é uma <strong>estimativa</strong>: questões inéditas de múltipla escolha sorteadas do nosso banco, com cronômetro e relatório por disciplina.</p>
  <div class="linha"><select id="simPerfil"><option value="desenvolvimento">Desenvolvimento de Sistemas</option><option value="infraestrutura">Infraestrutura e Segurança</option><option value="ambos">Ambos os perfis</option></select>
  <select id="simQtd"><option>20</option><option>40</option><option selected>60</option></select>
  <button class="btn" id="iniciarSim">Iniciar simulado</button></div></div>
  <div class="card" style="margin-top:14px"><h3>Referência 2022 (Cebraspe)</h3><p class="muted">Estrutura histórica: P1 com 50 itens de conhecimentos gerais (Português + Raciocínio Lógico e Quantitativo) e P2 com 70 itens específicos, formato <strong>certo/errado com penalidade de −1</strong> por erro; mínimos P1 10 / P2 21 / total 36. As provas oficiais estão na <a href="#biblioteca">Biblioteca</a> — nosso banco não é a prova oficial.</p></div>
  <div id="areaSim" style="margin-top:14px"></div>
  <h2>Simulados anteriores</h2><div class="card">${anteriores.length?`<div class="tabelaWrap"><table><tr><th>Data</th><th>Perfil</th><th>Resultado</th><th>Tempo</th></tr>${anteriores.map(s=>`<tr><td>${fmtData(s.criado_em)}</td><td>${esc(rot(s.perfil))}</td><td>${s.acertos}/${s.total} (${s.total?Math.round(100*s.acertos/s.total):0}%)</td><td>${Math.floor(s.duracao_seg/60)}min ${s.duracao_seg%60}s</td></tr>`).join('')}</table></div>`:'<p class="muted">Nenhum simulado feito ainda.</p>'}</div>`;
  $('#simPerfil').value=settings.perfil_alvo||'ambos';
  if(sim){mostrarSim();toast('Simulado em andamento restaurado ⏱️');}
  $('#iniciarSim').onclick=async()=>{const d=await api('/api/simulado/novo',{perfil:$('#simPerfil').value,total:Number($('#simQtd').value)});
    sim={perfil:d.perfil,lista:d.questoes,respostas:{},marcadas:new Set(),i:0,inicio:Date.now()};
    clearInterval(timerSim);timerSim=setInterval(()=>{const t=$('#tempoSim');if(t)t.textContent=fmtTempo((Date.now()-sim.inicio)/1000);},1000);
    mostrarSim();};}
const fmtTempo=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(Math.floor(s%60)).padStart(2,'0')}`;
function mostrarSim(){const q=sim.lista[sim.i];const letras='ABCDE';
  $('#areaSim').innerHTML=`<div class="card"><div class="linha"><span>Questão ${sim.i+1}/${sim.lista.length} · respondidas ${Object.keys(sim.respostas).length}</span>
   <strong style="flex:0" id="tempoSim">${fmtTempo((Date.now()-sim.inicio)/1000)}</strong></div>${barra(100*Object.keys(sim.respostas).length/sim.lista.length)}
   <span class="tag">${esc(q.disciplina)}</span> <span class="tag">${esc(q.assunto)}</span>
   <p style="font-size:16px">${esc(q.enunciado)}</p>
   ${q.alternativas.map((a,j)=>`<button class="alt ${sim.respostas[q.id]===j?'sel':''}" onclick="respSim(${q.id},${j})"><strong>${letras[j]})</strong> ${esc(a)}</button>`).join('')}
   <div class="linha"><button class="btn sec" onclick="navSim(-1)" ${sim.i===0?'disabled':''}>← Anterior</button>
   <button class="btn sec" onclick="marcarSim()">${sim.marcadas.has(q.id)?'🚩 Marcada p/ revisão':'Marcar p/ revisão'}</button>
   <button class="btn sec" onclick="navSim(1)" ${sim.i===sim.lista.length-1?'disabled':''}>Próxima →</button>
   <button class="btn" onclick="finalizarSim()">Finalizar e corrigir</button></div>
   <div class="paleta" style="margin-top:12px">${sim.lista.map((x,j)=>`<button class="${sim.respostas[x.id]!==undefined?'feita':''} ${sim.marcadas.has(x.id)?'marcada':''} ${j===sim.i?'atual':''}" onclick="sim.i=${j};mostrarSim()">${j+1}</button>`).join('')}</div></div>`;}
window.respSim=(id,j)=>{sim.respostas[id]=j;mostrarSim();};
window.navSim=d=>{sim.i=Math.min(sim.lista.length-1,Math.max(0,sim.i+d));mostrarSim();};
window.marcarSim=()=>{const id=sim.lista[sim.i].id;sim.marcadas.has(id)?sim.marcadas.delete(id):sim.marcadas.add(id);mostrarSim();};
window.finalizarSim=async()=>{const faltam=sim.lista.length-Object.keys(sim.respostas).length;
  if(faltam&&!confirm(`Faltam ${faltam} questões sem resposta. Finalizar mesmo assim?`))return;
  clearInterval(timerSim);
  const r=await api('/api/simulado/finalizar',{perfil:sim.perfil,respostas:sim.respostas,duracao_seg:Math.round((Date.now()-sim.inicio)/1000)});
  $('#areaSim').innerHTML=`<div class="card"><h2>Resultado: ${r.acertos}/${r.total} (${r.pct}%)</h2>
   ${Object.entries(r.porDisciplina).map(([d,v])=>`<div class="linha"><span style="flex:2">${esc(d)}</span><span style="flex:3">${barra(100*v.acertos/v.total)}</span><span class="muted">${v.acertos}/${v.total}</span></div>`).join('')}
   ${r.anteriores.length?`<p class="muted">Anterior: ${r.anteriores[0].acertos}/${r.anteriores[0].total} (${r.anteriores[0].total?Math.round(100*r.anteriores[0].acertos/r.anteriores[0].total):0}%)</p>`:''}
   <h3>Gabarito comentado</h3>${r.gabarito.map((g,j)=>`<details style="margin:8px 0"><summary>${g.escolha===g.correta?'✅':'❌'} ${j+1}. ${esc(g.disciplina)} · ${esc(g.assunto)} — gabarito ${'ABCDE'[g.correta]} (você: ${g.escolha==null?'em branco':'ABCDE'[g.escolha]})</summary><p>${esc(g.enunciado)}</p><p class="muted">${esc(g.explicacao)}</p></details>`).join('')}
   <button class="btn" onclick="rotear(true)">Voltar aos simulados</button></div>`;sim=null;};

let filaFlash=[],idxFlash=0,versoVisivel=false;
async function vFlash(){filaFlash=await api('/api/flashcards?fila=hoje');idxFlash=0;versoVisivel=false;
  const todos=await api('/api/flashcards');
  el.innerHTML=`<h1>Flashcards</h1><p class="sub">Repetição espaçada SM-2. Fila de hoje: <strong>${filaFlash.length}</strong> · total no baralho: ${todos.length}</p>
  <div id="areaFlash"></div>
  <h2>Criar cartão</h2><div class="card"><label>Frente (pergunta)</label><input id="fFrente"><label>Verso (resposta)</label><input id="fVerso">
  <div class="linha"><input id="fDisc" placeholder="Disciplina (opcional)"><input id="fAss" placeholder="Assunto (opcional)"><button class="btn" id="criarFlash">Criar</button></div></div>
  <h2>Importar</h2><div class="card"><p class="muted">Uma linha por cartão, no formato <code>frente;verso</code>.</p>
  <textarea id="impFlash" rows="4" placeholder="O que é polimorfismo?;Capacidade de objetos responderem à mesma interface de formas distintas"></textarea>
  <br><button class="btn" id="importarFlash">Importar</button> <span id="impMsg" class="muted"></span></div>`;
  $('#criarFlash').onclick=acao(async()=>{if(!$('#fFrente').value.trim()||!$('#fVerso').value.trim()){toast('Preencha frente e verso do cartão.');return;}
    await api('/api/flashcards',{frente:$('#fFrente').value,verso:$('#fVerso').value,disciplina:$('#fDisc').value,assunto:$('#fAss').value});
    toast('Cartão criado ✔');rotear(true);});
  $('#importarFlash').onclick=acao(async()=>{const r=await api('/api/flashcards/importar',{texto:$('#impFlash').value});
    toast(r.importados+' cartões importados ✔');if(location.hash==='#flashcards')rotear(true);});
  mostrarFlash();}
function mostrarFlash(){const area=$('#areaFlash');if(!area)return;
  if(idxFlash>=filaFlash.length){area.innerHTML=filaFlash.length
    ?'<div class="card"><h3>🎉 Fila de hoje concluída!</h3><p class="muted">Volte amanhã para os próximos cartões vencidos.</p></div>'
    :'<div class="card"><h3>Nenhum cartão vencido hoje</h3><p class="muted">Os cartões aparecem aqui quando chega o dia da revisão. Você pode criar ou importar novos abaixo.</p></div>';return;}
  const c=filaFlash[idxFlash];
  area.innerHTML=`<div class="card"><div class="muted">Cartão ${idxFlash+1} de ${filaFlash.length} · ${esc(c.disciplina)} ${c.assunto?'· '+esc(c.assunto):''} · erros anteriores: ${c.erros}</div>
   <div class="flash">${esc(versoVisivel?c.verso:c.frente)}</div>
   ${versoVisivel?`<div class="linha"><button class="btn perigo" onclick="avaliarFlash(${c.id},'errei')">Errei</button>
     <button class="btn sec" onclick="avaliarFlash(${c.id},'dificil')">Difícil</button>
     <button class="btn sec" onclick="avaliarFlash(${c.id},'medio')">Médio</button>
     <button class="btn" onclick="avaliarFlash(${c.id},'facil')">Fácil</button></div>`
    :`<button class="btn" style="width:100%" onclick="versoVisivel=true;mostrarFlash()">Mostrar resposta</button>`}</div>`;}
let avaliandoFlash=false;
window.avaliarFlash=async(id,avaliacao)=>{if(avaliandoFlash)return;avaliandoFlash=true;
  try{await api(`/api/flashcards/${id}/revisar`,{avaliacao});idxFlash++;versoVisivel=false;mostrarFlash();}
  catch(e){toast('Não salvou: '+e.message);}finally{avaliandoFlash=false;}};

function atalhosCron(t){
  const disc=esc(t.disciplina||''),ass=esc(t.assunto_nome||'');
  if(t.tipo==='simulado')return `<button class="btn sec mini" onclick="irSimulado()">⏱️ Fazer simulado</button>`;
  if(t.tipo==='revisao')return `<button class="btn sec mini" onclick="irRevisao()">🃏 Flashcards</button><button class="btn sec mini" onclick="irErradas()">❌ Questões erradas</button>`;
  return `<button class="btn sec mini" data-t="${disc}" onclick="irAula(this.dataset.t)">🎬 Aula</button><button class="btn sec mini" data-d="${disc}" data-a="${ass}" onclick="irQuestoes(this.dataset.d,this.dataset.a)">✍️ Questões</button><button class="btn sec mini" onclick="irRevisao()">🃏 Revisão</button>`;}
async function vCronograma(){const tarefas=await api('/api/cronograma');
  const diasNomes=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
  const fmt=d=>d.split('-').reverse().join('/');
  const hojeIso=new Date().toLocaleDateString('en-CA');
  const assuntosPlano=new Set(tarefas.filter(t=>t.tipo==='estudo').map(t=>t.assunto_id)).size;
  const datas=[...new Set(tarefas.map(t=>t.data))].sort();
  const semanas={};
  tarefas.forEach(t=>{const d=new Date(t.data+'T12:00');const seg=new Date(d);seg.setDate(d.getDate()-((d.getDay()+6)%7));
    const chave=seg.toLocaleDateString('en-CA');(semanas[chave]=semanas[chave]||[]).push(t);});
  const chavesSemana=Object.keys(semanas).sort();
  const feitas=tarefas.filter(t=>t.feito).length;
  el.innerHTML=`<h1>Cronograma — zerar o edital</h1><p class="sub">Plano completo até acabar <strong>todos os assuntos pendentes</strong>: específicas primeiro, revisão todo dia de estudo e simulado semanal.</p>
  ${tarefas.length?`<div class="card"><strong>${assuntosPlano} assuntos</strong> no plano · <strong>${chavesSemana.length} semanas</strong> · término previsto <strong>${fmt(datas[datas.length-1])}</strong> · ${feitas}/${tarefas.length} tarefas feitas
  <div style="margin-top:8px">${barra(tarefas.length?Math.round(100*feitas/tarefas.length):0)}</div></div>`:''}
  <div class="card"><label>Horas por dia</label><input id="cHoras" type="number" min="1" max="12" value="${esc(settings.horas_dia||2)}" style="max-width:140px">
  <label>Dias de estudo</label><div class="diasSemana">${diasNomes.map((n,i)=>`<label class="diaCheck"><input type="checkbox" class="cDia" value="${i}" ${(settings.dias_semana||'1,2,3,4,5,6').split(',').includes(String(i))?'checked':''}> ${n}</label>`).join('')}</div>
  <button class="btn" id="gerarCron" style="margin-top:12px">Gerar plano completo / reorganizar</button>
  <p class="muted">Reorganizar mantém as tarefas já feitas e redistribui tudo o que falta a partir de hoje, até zerar o edital. Mais horas por dia = termina antes.</p></div>
  <div id="listaCron" style="margin-top:14px">${tarefas.length?chavesSemana.map((chave,si)=>{
    const ts=semanas[chave];const porData={};ts.forEach(t=>{(porData[t.data]=porData[t.data]||[]).push(t);});
    const aberta=si<2||ts.some(t=>t.data===hojeIso);
    return `<details class="card" style="margin:10px 0" ${aberta?'open':''}><summary style="cursor:pointer;font-weight:700">Semana ${si+1} · ${fmt(chave)} — ${ts.filter(t=>t.tipo==='estudo').length} assuntos · ${ts.filter(t=>t.feito).length}/${ts.length} feitas</summary>
    ${Object.entries(porData).map(([data,dts])=>`<div style="margin-top:12px"><h3>${diasNomes[new Date(data+'T12:00').getDay()]} · ${fmt(data)}${data===hojeIso?' · <span class="tag verde">hoje</span>':''}</h3>
    ${dts.map(t=>`<div class="tarefaCron"><label style="color:var(--texto);font-size:14px"><input class="check" type="checkbox" ${t.feito?'checked':''} onchange="feitoCron(${t.id},this.checked)"> <span class="tag">${esc(rot(t.tipo))}</span> ${t.feito?'<s>':''}${esc(t.titulo)}${t.feito?'</s>':''}</label>
      <span class="atalhos">${atalhosCron(t)}</span></div>`).join('')}</div>`).join('')}</details>`;}).join('')
    :'<div class="aviso">Nenhum plano ainda. Informe suas horas e clique em “Gerar plano completo”.</div>'}</div>`;
  $('#gerarCron').onclick=acao(async()=>{const dias=[...document.querySelectorAll('.cDia:checked')].map(c=>c.value).join(',');
    if(!dias){toast('Selecione pelo menos um dia de estudo.');return;}
    const btn=$('#gerarCron');btn.disabled=true;btn.textContent='Gerando…';
    try{settings=await api('/api/settings',{horas_dia:$('#cHoras').value,dias_semana:dias});
      await api('/api/cronograma/gerar',{horas_dia:Number($('#cHoras').value),dias_semana:dias});
      toast('Plano completo gerado ✔');rotear(true);}
    finally{btn.disabled=false;btn.textContent='Gerar plano completo / reorganizar';}});}
window.feitoCron=acao(async(id,feito)=>{await api('/api/cronograma/'+id,{feito});});

async function vStats(){const s=await api('/api/estatisticas');const hist=await api('/api/historico');
  el.innerHTML=`<h1>Estatísticas</h1><p class="sub">Baseado nas suas respostas reais salvas.</p>
  <h2>Por disciplina</h2><div class="card">${s.porDisciplina.length?s.porDisciplina.map(r=>{const p=Math.round(100*r.acertos/r.total);
    return `<div class="linha"><span style="flex:2">${esc(r.disciplina)}</span><span style="flex:3">${barra(p)}</span><span class="tag ${corPct(p)}">${p}% (${r.acertos}/${r.total})</span></div>`;}).join(''):'<p class="muted">Responda questões para ver estatísticas.</p>'}</div>
  <h2>Assuntos: dominados × atenção</h2><div class="card">${s.porAssunto.map(r=>{const p=Math.round(100*r.acertos/r.total);
    return `<div class="linha"><span style="flex:2">${esc(r.disciplina)} · ${esc(r.assunto)}</span><span class="tag ${corPct(p)}">${p>=70?'🟢 dominado':p>=40?'🟡 reforço':'🔴 atenção'} ${p}% (${r.acertos}/${r.total})</span></div>`;}).join('')||'<p class="muted">Sem dados ainda.</p>'}</div>
  <h2>Evolução (últimos 14 dias)</h2><div class="card">${s.evolucao.length?s.evolucao.map(r=>`<div class="linha"><span>${r.dia.split('-').reverse().join('/')}</span><span style="flex:3">${barra(Math.min(100,r.total*4),'')}</span><span class="muted">${r.total} questões · ${r.acertos} acertos</span></div>`).join(''):'<p class="muted">Sem respostas nos últimos 14 dias.</p>'}</div>
  <h2>Histórico recente</h2><div class="card">${hist.length?`<div class="tabelaWrap"><table><tr><th>Quando</th><th>Disciplina / assunto</th><th>Resultado</th></tr>
  ${hist.slice(0,30).map(h=>`<tr><td>${fmtData(h.criado_em)}</td><td>${esc(h.disciplina)} · ${esc(h.assunto)}</td><td>${h.acertou?'✅':'❌'}</td></tr>`).join('')}</table></div>`:'<p class="muted">Nenhuma questão respondida ainda.</p>'}</div>`;}

async function vBiblioteca(){const b=await api('/api/biblioteca');
  el.innerHTML=`<h1>Biblioteca</h1><p class="sub">Fontes oficiais e documentação. Provas de 2022 são do Cebraspe (referência histórica).</p>${AVISO_EDITAL}
  <div class="grid">${b.links.map(l=>`<div class="card"><span class="tag">${esc(l.categoria||'')}</span><h3 style="margin-top:8px">${esc(l.titulo)}</h3>
   <p class="muted">${esc(l.descricao||'')}</p><a class="btn" style="text-decoration:none;display:inline-block" href="${esc(l.url)}" target="_blank" rel="noopener">Abrir</a></div>`).join('')}</div>`;}

async function vGithub(){const b=await api('/api/biblioteca');
  el.innerHTML=`<h1>Projetos e ferramentas do GitHub</h1><p class="sub">Catálogo de referências verificadas em 30/12/2026 — inspiração e dependências possíveis. Nenhum código foi copiado; a arquitetura é própria (Node + SQLite).</p>
  <div class="aviso"><strong>Conclusão:</strong> arquitetura própria + SQLite, UX inspirada em plataformas de estudo de concursos, edital reconstruído da fonte oficial e questões próprias rotuladas como inéditas.</div>
  <div class="grid">${b.github.map(g=>`<div class="card"><h3><a href="${esc(g.url)}" target="_blank" rel="noopener">${esc(g.nome)}</a></h3>
   <p class="muted">${esc(g.descricao)}</p><span class="tag">${esc(g.linguagem)}</span> <span class="tag">★ ${esc(g.estrelas)}</span> <span class="tag">${esc(g.licenca)}</span>
   <p><strong>Veredito:</strong> ${esc(g.veredito)}</p></div>`).join('')}</div>`;}

async function vConfig(){settings=await api('/api/settings');
  el.innerHTML=`<h1>Configurações e perfil</h1>
  <div class="card"><label>Seu nome</label><input id="cfgNome" value="${esc(settings.nome)}">
  <label>Perfil-alvo (filtra a trilha do edital)</label><select id="cfgPerfil">
   <option value="desenvolvimento" ${settings.perfil_alvo==='desenvolvimento'?'selected':''}>Perfil 1 — Desenvolvimento de Sistemas</option>
   <option value="infraestrutura" ${settings.perfil_alvo==='infraestrutura'?'selected':''}>Perfil 2 — Infraestrutura e Segurança</option>
   <option value="ambos" ${settings.perfil_alvo==='ambos'?'selected':''}>Ambos (ainda decidindo)</option></select>
  <label>Horas de estudo por dia</label><input id="cfgHoras" type="number" min="1" max="12" value="${esc(settings.horas_dia)}">
  <label>Meta diária de questões</label><input id="cfgMeta" type="number" min="1" max="500" value="${esc(settings.meta_questoes)}">
  <label>Tema</label><select id="cfgTema"><option value="escuro" ${settings.tema==='escuro'?'selected':''}>Escuro</option><option value="claro" ${settings.tema==='claro'?'selected':''}>Claro</option></select>
  <br><button class="btn" id="salvarCfg">Salvar</button> <span id="cfgMsg" class="muted"></span></div>
  <h2>Dados</h2><div class="card"><p class="muted">Seu progresso fica no banco SQLite local (<code>data/bnb.db</code>).</p>
  <a class="btn sec" style="text-decoration:none;display:inline-block" href="/api/backup">⬇ Exportar backup (JSON)</a>
  <button class="btn perigo" id="resetBtn">Resetar progresso</button></div>`;
  $('#salvarCfg').onclick=async()=>{settings=await api('/api/settings',{nome:$('#cfgNome').value,perfil_alvo:$('#cfgPerfil').value,
    horas_dia:$('#cfgHoras').value,meta_questoes:$('#cfgMeta').value,tema:$('#cfgTema').value});
    document.documentElement.dataset.tema=settings.tema;$('#cfgMsg').textContent='Salvo ✔';
    $('#sideInfo').innerHTML=`${esc(settings.nome)}<br>Perfil-alvo: ${esc(rot(settings.perfil_alvo))}`;};
  $('#resetBtn').onclick=async()=>{const c=prompt('Isso apaga respostas, simulados, XP e marcações. Digite RESETAR para confirmar:');
    if(c==='RESETAR'){await api('/api/reset',{confirmar:c});alert('Progresso resetado.');if(location.hash==='#dashboard')rotear();else location.hash='dashboard';}};}
iniciar();
