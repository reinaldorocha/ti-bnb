// BNB TI MASTER — servidor único, sem dependências (Node >= 22.5: node:http + node:sqlite)
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { sm2 } = require('./lib/sm2');
const { gerarPlano } = require('./lib/plano');

// .env simples (sem dependência)
try { for (const l of fs.readFileSync(path.join(__dirname,'.env'),'utf8').split('\n')) { const m=l.match(/^\s*([\w.]+)\s*=\s*(.*)\s*$/); if(m && !process.env[m[1]]) process.env[m[1]]=m[2].replace(/^["']|["']$/g,''); } } catch {}
const PORT = Number(process.env.PORT || 3000);
const DB_PATH = process.env.DB_PATH ? path.resolve(__dirname, process.env.DB_PATH) : path.join(__dirname,'data','bnb.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive:true });
const db = new DatabaseSync(DB_PATH);
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT);
CREATE TABLE IF NOT EXISTS disciplinas(id INTEGER PRIMARY KEY, nome TEXT, perfil TEXT, peso INTEGER DEFAULT 1, ordem INTEGER);
CREATE TABLE IF NOT EXISTS assuntos(id INTEGER PRIMARY KEY, disciplina_id INTEGER REFERENCES disciplinas(id), nome TEXT, ordem INTEGER, estudado INTEGER DEFAULT 0, revisado INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS aulas(id INTEGER PRIMARY KEY, disciplina TEXT, assunto TEXT, titulo TEXT, canal TEXT, url TEXT, duracao TEXT, nivel TEXT, complementar INTEGER DEFAULT 0, status TEXT DEFAULT 'nao_iniciada');
CREATE TABLE IF NOT EXISTS questoes(id INTEGER PRIMARY KEY, disciplina TEXT, assunto TEXT, perfil TEXT, dificuldade TEXT, enunciado TEXT, alternativas TEXT, correta INTEGER, explicacao TEXT, distratores TEXT, origem TEXT DEFAULT 'Inédita IA — estilo FGV');
CREATE TABLE IF NOT EXISTS respostas(id INTEGER PRIMARY KEY, questao_id INTEGER, escolha INTEGER, acertou INTEGER, modo TEXT, criado_em TEXT DEFAULT (datetime('now','localtime')));
CREATE TABLE IF NOT EXISTS flashcards(id INTEGER PRIMARY KEY, disciplina TEXT, assunto TEXT, frente TEXT, verso TEXT, ef REAL DEFAULT 2.5, repeticoes INTEGER DEFAULT 0, intervalo INTEGER DEFAULT 0, proxima_revisao TEXT DEFAULT (date('now','localtime')), erros INTEGER DEFAULT 0, revisoes INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS simulados(id INTEGER PRIMARY KEY, perfil TEXT, total INTEGER, acertos INTEGER, duracao_seg INTEGER, detalhe TEXT, criado_em TEXT DEFAULT (datetime('now','localtime')));
CREATE TABLE IF NOT EXISTS cronograma(id INTEGER PRIMARY KEY, data TEXT, tipo TEXT, titulo TEXT, disciplina TEXT, assunto_id INTEGER, feito INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS xp(id INTEGER PRIMARY KEY, tipo TEXT, pontos INTEGER, criado_em TEXT DEFAULT (datetime('now','localtime')));
CREATE TABLE IF NOT EXISTS chat(id INTEGER PRIMARY KEY, role TEXT, content TEXT, criado_em TEXT DEFAULT (datetime('now','localtime')));
CREATE TABLE IF NOT EXISTS atividade(data TEXT PRIMARY KEY);
`);
const hoje = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD local
function seedIfEmpty(){
  const n = db.prepare('SELECT COUNT(*) c FROM disciplinas').get().c;
  if (n>0) return;
  db.exec('BEGIN');
  const ler = f => { try { return JSON.parse(fs.readFileSync(path.join(__dirname,'seed',f),'utf8')); } catch { return []; } };
  const disc = ler('disciplinas.json');
  const insD = db.prepare('INSERT INTO disciplinas(nome,perfil,peso,ordem) VALUES (?,?,?,?)');
  const insA = db.prepare('INSERT INTO assuntos(disciplina_id,nome,ordem) VALUES (?,?,?)');
  disc.forEach((d,i)=>{ const r=insD.run(d.nome,d.perfil,d.peso||1,i); (d.assuntos||[]).forEach((a,j)=>insA.run(r.lastInsertRowid, typeof a==='string'?a:a.nome, j)); });
  const insAula = db.prepare('INSERT INTO aulas(disciplina,assunto,titulo,canal,url,duracao,nivel,complementar) VALUES (?,?,?,?,?,?,?,?)');
  ler('aulas.json').forEach(a=>insAula.run(a.disciplina||'',a.assunto||'',a.titulo,a.canal||'',a.url,a.duracao||'',a.nivel||'',a.complementar?1:0));
  const insQ = db.prepare('INSERT INTO questoes(disciplina,assunto,perfil,dificuldade,enunciado,alternativas,correta,explicacao,distratores,origem) VALUES (?,?,?,?,?,?,?,?,?,?)');
  ler('questoes.json').forEach(q=>insQ.run(q.disciplina,q.assunto,q.perfil||'geral',q.dificuldade||'media',q.enunciado,JSON.stringify(q.alternativas),q.correta,q.explicacao||'',q.distratores||'',q.origem||'Inédita IA — estilo FGV'));
  const insF = db.prepare('INSERT INTO flashcards(disciplina,assunto,frente,verso) VALUES (?,?,?,?)');
  ler('flashcards.json').forEach(f=>insF.run(f.disciplina||'',f.assunto||'',f.frente,f.verso));
  const defs = { nome:'Candidato(a)', perfil_alvo:'ambos', horas_dia:'2', meta_questoes:'20', tema:'escuro', dias_semana:'1,2,3,4,5,6' };
  const insS = db.prepare('INSERT OR IGNORE INTO settings(k,v) VALUES (?,?)');
  Object.entries(defs).forEach(([k,v])=>insS.run(k,v));
  db.exec('COMMIT');
}
seedIfEmpty();
const getSettings = () => Object.fromEntries(db.prepare('SELECT k,v FROM settings').all().map(r=>[r.k,r.v]));
const addXP = (tipo,pontos)=>{ db.prepare('INSERT INTO xp(tipo,pontos) VALUES (?,?)').run(tipo,pontos); db.prepare('INSERT OR IGNORE INTO atividade(data) VALUES (?)').run(hoje()); };
const perfisDoAlvo = alvo => alvo==='desenvolvimento' ? ['geral','desenvolvimento'] : alvo==='infraestrutura' ? ['geral','infraestrutura'] : ['geral','desenvolvimento','infraestrutura'];

function dashboard(){
  const s = getSettings(); const perfis = perfisDoAlvo(s.perfil_alvo);
  const ph = perfis.map(()=>'?').join(',');
  const totAss = db.prepare(`SELECT COUNT(*) c FROM assuntos a JOIN disciplinas d ON d.id=a.disciplina_id WHERE d.perfil IN (${ph})`).get(...perfis).c;
  const estAss = db.prepare(`SELECT COUNT(*) c FROM assuntos a JOIN disciplinas d ON d.id=a.disciplina_id WHERE d.perfil IN (${ph}) AND a.estudado=1`).get(...perfis).c;
  const aulas = db.prepare("SELECT COUNT(*) total, SUM(status='concluida') concluidas FROM aulas").get();
  const resp = db.prepare('SELECT COUNT(*) total, COALESCE(SUM(acertou),0) acertos FROM respostas').get();
  const hojeResp = db.prepare("SELECT COUNT(*) c FROM respostas WHERE date(criado_em)=date('now','localtime')").get().c;
  const xpTotal = db.prepare('SELECT COALESCE(SUM(pontos),0) s FROM xp').get().s;
  const nivel = Math.floor(Math.sqrt(xpTotal/100))+1;
  // streak
  const dias = new Set(db.prepare('SELECT data FROM atividade').all().map(r=>r.data));
  let streak=0; const d=new Date();
  if(!dias.has(hoje())) d.setDate(d.getDate()-1);
  while(dias.has(d.toLocaleDateString('en-CA'))){ streak++; d.setDate(d.getDate()-1); }
  const porDisc = db.prepare(`SELECT d.nome, d.perfil, COUNT(a.id) assuntos, COALESCE(SUM(a.estudado),0) estudados FROM disciplinas d LEFT JOIN assuntos a ON a.disciplina_id=d.id WHERE d.perfil IN (${ph}) GROUP BY d.id ORDER BY d.ordem`).all(...perfis)
    .map(r=>{ const q=db.prepare('SELECT COUNT(*) t, COALESCE(SUM(acertou),0) a FROM respostas r JOIN questoes q ON q.id=r.questao_id WHERE q.disciplina=?').get(r.nome);
      return {...r, questoes:q.t, acertos:q.a, pctAcerto:q.t?Math.round(100*q.a/q.t):null}; });
  const recomendacao = porDisc.filter(r=>r.estudados<r.assuntos)
    .sort((a,b)=>((a.pctAcerto??50)-(b.pctAcerto??50)) || (a.estudados/a.assuntos)-(b.estudados/b.assuntos))[0] || null;
  const flashHoje = db.prepare("SELECT COUNT(*) c FROM flashcards WHERE proxima_revisao<=date('now','localtime')").get().c;
  return { settings:s, editalPct: totAss?Math.round(100*estAss/totAss):0, assuntosTotal:totAss, assuntosEstudados:estAss,
    aulasTotal:aulas.total, aulasConcluidas:aulas.concluidas||0, questoesRespondidas:resp.total, acertos:resp.acertos,
    pctAcerto: resp.total?Math.round(100*resp.acertos/resp.total):null, hojeQuestoes:hojeResp, metaQuestoes:Number(s.meta_questoes||20),
    xp:xpTotal, nivel, xpProxNivel: Math.pow(nivel,2)*100, streak, porDisciplina:porDisc, recomendacao, flashcardsHoje:flashHoje,
    conquistas: conquistas(resp, aulas, streak, xpTotal) };
}
function conquistas(resp,aulas,streak,xp){
  const sims = db.prepare('SELECT COUNT(*) c FROM simulados').get().c;
  const lista=[['Primeira questão',resp.total>=1],['100 questões',resp.total>=100],['500 questões',resp.total>=500],
    ['Primeira aula concluída',(aulas.concluidas||0)>=1],['10 aulas concluídas',(aulas.concluidas||0)>=10],
    ['3 dias seguidos',streak>=3],['7 dias seguidos',streak>=7],['Primeiro simulado',sims>=1],['1.000 XP',xp>=1000]];
  return lista.map(([nome,ok])=>({nome,ok}));
}

const json = (res,code,obj)=>{ res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'}); res.end(JSON.stringify(obj)); };
const lerBody = req => new Promise(ok=>{ let b=''; req.on('data',c=>b+=c); req.on('end',()=>{ try{ok(JSON.parse(b||'{}'))}catch{ok({})} }); });
const semGabarito = q => ({...q, alternativas:JSON.parse(q.alternativas), correta:undefined, explicacao:undefined, distratores:undefined});

async function api(req,res,url){
  const p=url.pathname, m=req.method, q=url.searchParams;
  try{
    if(p==='/api/dashboard') return json(res,200,dashboard());
    if(p==='/api/settings'&&m==='GET') return json(res,200,getSettings());
    if(p==='/api/settings'&&m==='POST'){ const b=await lerBody(req); const up=db.prepare('INSERT INTO settings(k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v');
      for(const k of ['nome','perfil_alvo','horas_dia','meta_questoes','tema','dias_semana']) if(b[k]!==undefined) up.run(k,String(b[k]));
      return json(res,200,getSettings()); }
    if(p==='/api/edital'){ const s=getSettings(); const perfis=perfisDoAlvo(s.perfil_alvo); const ph=perfis.map(()=>'?').join(',');
      const discs=db.prepare(`SELECT * FROM disciplinas WHERE perfil IN (${ph}) ORDER BY ordem`).all(...perfis);
      return json(res,200,discs.map(d=>({...d, assuntos:db.prepare('SELECT * FROM assuntos WHERE disciplina_id=? ORDER BY ordem').all(d.id)}))); }
    let mm;
    if((mm=p.match(/^\/api\/assuntos\/(\d+)$/))&&m==='POST'){ const b=await lerBody(req);
      const a=db.prepare('SELECT * FROM assuntos WHERE id=?').get(mm[1]); if(!a) return json(res,404,{erro:'assunto não encontrado'});
      const estudado=b.estudado!==undefined?(b.estudado?1:0):a.estudado, revisado=b.revisado!==undefined?(b.revisado?1:0):a.revisado;
      db.prepare('UPDATE assuntos SET estudado=?,revisado=? WHERE id=?').run(estudado,revisado,mm[1]);
      if(estudado&&!a.estudado) addXP('assunto',15);
      return json(res,200,{ok:true,estudado,revisado}); }
    if(p==='/api/aulas'){ let sql='SELECT * FROM aulas WHERE 1=1', args=[];
      if(q.get('disciplina')){sql+=' AND disciplina=?';args.push(q.get('disciplina'));}
      if(q.get('busca')){sql+=' AND (titulo LIKE ? OR assunto LIKE ? OR canal LIKE ?)';const t='%'+q.get('busca')+'%';args.push(t,t,t);}
      if(q.get('status')){sql+=' AND status=?';args.push(q.get('status'));}
      return json(res,200,db.prepare(sql+' ORDER BY complementar,disciplina,titulo').all(...args)); }
    if((mm=p.match(/^\/api\/aulas\/(\d+)\/status$/))&&m==='POST'){ const b=await lerBody(req);
      if(!['nao_iniciada','em_andamento','concluida'].includes(b.status)) return json(res,400,{erro:'status inválido'});
      const a=db.prepare('SELECT * FROM aulas WHERE id=?').get(mm[1]); if(!a) return json(res,404,{erro:'aula não encontrada'});
      db.prepare('UPDATE aulas SET status=? WHERE id=?').run(b.status,mm[1]);
      if(b.status==='concluida'&&a.status!=='concluida') addXP('aula',20);
      return json(res,200,{ok:true}); }
    if(p==='/api/questoes/filtros') return json(res,200,{
      disciplinas:db.prepare('SELECT DISTINCT disciplina FROM questoes ORDER BY disciplina').all().map(r=>r.disciplina),
      assuntos:db.prepare('SELECT DISTINCT disciplina,assunto FROM questoes ORDER BY disciplina,assunto').all(),
      total:db.prepare('SELECT COUNT(*) c FROM questoes').get().c });
    if(p==='/api/questoes'){ const modo=q.get('modo')||'aleatorias', limite=Math.min(Number(q.get('limite')||10),100);
      let rows;
      if(modo==='erradas') rows=db.prepare(`SELECT q.* FROM questoes q WHERE q.id IN (SELECT questao_id FROM respostas WHERE acertou=0) AND q.id NOT IN (SELECT questao_id FROM respostas WHERE acertou=1 AND criado_em>(SELECT MAX(criado_em) FROM respostas r2 WHERE r2.questao_id=questoes.id AND r2.acertou=0)) ORDER BY RANDOM() LIMIT ?`).all(limite);
      else { let sql='SELECT * FROM questoes WHERE 1=1',args=[];
        if(modo==='disciplina'&&q.get('disciplina')){sql+=' AND disciplina=?';args.push(q.get('disciplina'));}
        if(modo==='assunto'&&q.get('assunto')){sql+=' AND assunto=?';args.push(q.get('assunto'));}
        if(q.get('perfil')&&q.get('perfil')!=='ambos'){sql+=" AND perfil IN ('geral',?)";args.push(q.get('perfil'));}
        rows=db.prepare(sql+' ORDER BY RANDOM() LIMIT ?').all(...args,limite); }
      return json(res,200,rows.map(semGabarito)); }
    if(p==='/api/respostas'&&m==='POST'){ const b=await lerBody(req);
      const quest=db.prepare('SELECT * FROM questoes WHERE id=?').get(b.questao_id);
      if(!quest) return json(res,404,{erro:'questão não encontrada'});
      const acertou=Number(b.escolha)===quest.correta?1:0;
      db.prepare('INSERT INTO respostas(questao_id,escolha,acertou,modo) VALUES (?,?,?,?)').run(quest.id,Number(b.escolha),acertou,b.modo||'treino');
      addXP('questao',acertou?10:3);
      return json(res,200,{acertou:!!acertou,correta:quest.correta,explicacao:quest.explicacao,distratores:quest.distratores,origem:quest.origem}); }
    if(p==='/api/historico') return json(res,200,db.prepare(`SELECT r.*,q.disciplina,q.assunto,q.enunciado FROM respostas r JOIN questoes q ON q.id=r.questao_id ORDER BY r.id DESC LIMIT 100`).all());
    if(p==='/api/simulado/novo'&&m==='POST'){ const b=await lerBody(req); const perfil=b.perfil||getSettings().perfil_alvo;
      const total=Math.min(Number(b.total||60),200);
      let rows;
      if(perfil==='ambos') rows=db.prepare('SELECT * FROM questoes ORDER BY RANDOM() LIMIT ?').all(total);
      else rows=db.prepare("SELECT * FROM questoes WHERE perfil IN ('geral',?) ORDER BY RANDOM() LIMIT ?").all(perfil,total);
      return json(res,200,{perfil,questoes:rows.map(semGabarito)}); }
    if(p==='/api/simulado/finalizar'&&m==='POST'){ const b=await lerBody(req); const respostas=b.respostas||{};
      let acertos=0; const porDisc={};
      for(const [qid,escolha] of Object.entries(respostas)){ const quest=db.prepare('SELECT * FROM questoes WHERE id=?').get(qid); if(!quest) continue;
        const ok=Number(escolha)===quest.correta?1:0; acertos+=ok;
        porDisc[quest.disciplina]=porDisc[quest.disciplina]||{total:0,acertos:0}; porDisc[quest.disciplina].total++; porDisc[quest.disciplina].acertos+=ok;
        db.prepare('INSERT INTO respostas(questao_id,escolha,acertou,modo) VALUES (?,?,?,?)').run(quest.id,Number(escolha),ok,'simulado'); }
      const total=Object.keys(respostas).length;
      const r=db.prepare('INSERT INTO simulados(perfil,total,acertos,duracao_seg,detalhe) VALUES (?,?,?,?,?)')
        .run(b.perfil||'ambos',total,acertos,Number(b.duracao_seg||0),JSON.stringify(porDisc));
      addXP('simulado',50+acertos*2);
      const anteriores=db.prepare('SELECT * FROM simulados WHERE id<>? ORDER BY id DESC LIMIT 5').all(r.lastInsertRowid);
      // gabarito comentado
      const gabarito=Object.entries(respostas).map(([qid,escolha])=>{const quest=db.prepare('SELECT * FROM questoes WHERE id=?').get(qid);
        return quest?{id:quest.id,disciplina:quest.disciplina,assunto:quest.assunto,enunciado:quest.enunciado,alternativas:JSON.parse(quest.alternativas),correta:quest.correta,escolha:Number(escolha),explicacao:quest.explicacao}:null;}).filter(Boolean);
      return json(res,200,{id:r.lastInsertRowid,total,acertos,pct:total?Math.round(100*acertos/total):0,porDisciplina:porDisc,anteriores,gabarito}); }
    if(p==='/api/simulados') return json(res,200,db.prepare('SELECT * FROM simulados ORDER BY id DESC LIMIT 20').all());
    if(p==='/api/flashcards'){ const fila=q.get('fila')==='hoje';
      return json(res,200,db.prepare(`SELECT * FROM flashcards ${fila?"WHERE proxima_revisao<=date('now','localtime')":''} ORDER BY proxima_revisao,erros DESC LIMIT 200`).all()); }
    if(p==='/api/flashcards'&&m==='POST'){ const b=await lerBody(req);
      if(!b.frente||!b.verso) return json(res,400,{erro:'frente e verso são obrigatórios'});
      const r=db.prepare('INSERT INTO flashcards(disciplina,assunto,frente,verso) VALUES (?,?,?,?)').run(b.disciplina||'',b.assunto||'',b.frente,b.verso);
      return json(res,200,{id:r.lastInsertRowid}); }
    if(p==='/api/flashcards/importar'&&m==='POST'){ const b=await lerBody(req); let n=0;
      const ins=db.prepare('INSERT INTO flashcards(disciplina,assunto,frente,verso) VALUES (?,?,?,?)');
      for(const linha of String(b.texto||'').split('\n')){ const [f,v]=linha.split(';').map(s=>(s||'').trim()); if(f&&v){ins.run(b.disciplina||'',b.assunto||'',f,v);n++;} }
      return json(res,200,{importados:n}); }
    if((mm=p.match(/^\/api\/flashcards\/(\d+)\/revisar$/))&&m==='POST'){ const b=await lerBody(req);
      const card=db.prepare('SELECT * FROM flashcards WHERE id=?').get(mm[1]); if(!card) return json(res,404,{erro:'card não encontrado'});
      const qualidade={errei:0,dificil:3,medio:4,facil:5}[b.avaliacao]; if(qualidade===undefined) return json(res,400,{erro:'avaliação inválida'});
      const r=sm2({ef:card.ef,repeticoes:card.repeticoes,intervalo:card.intervalo},qualidade);
      const prox=new Date(); prox.setDate(prox.getDate()+r.intervalo);
      db.prepare('UPDATE flashcards SET ef=?,repeticoes=?,intervalo=?,proxima_revisao=?,erros=erros+?,revisoes=revisoes+1 WHERE id=?')
        .run(r.ef,r.repeticoes,r.intervalo,prox.toLocaleDateString('en-CA'),qualidade<3?1:0,mm[1]);
      addXP('flashcard',qualidade<3?2:5);
      return json(res,200,{...r,proxima_revisao:prox.toLocaleDateString('en-CA')}); }
    if(p==='/api/cronograma') return json(res,200,db.prepare('SELECT * FROM cronograma ORDER BY data,id').all());
    if(p==='/api/cronograma/gerar'&&m==='POST'){ const b=await lerBody(req); const s=getSettings();
      const horas=Number(b.horas_dia||s.horas_dia||2), dias=(b.dias_semana||s.dias_semana||'1,2,3,4,5').toString().split(',').map(Number);
      const perfis=perfisDoAlvo(s.perfil_alvo); const ph=perfis.map(()=>'?').join(',');
      const assuntos=db.prepare(`SELECT a.id,a.nome,a.estudado,d.nome disciplina,d.peso FROM assuntos a JOIN disciplinas d ON d.id=a.disciplina_id WHERE d.perfil IN (${ph}) ORDER BY d.peso DESC,d.ordem,a.ordem`).all(...perfis);
      const tarefas=gerarPlano({assuntos,horasDia:horas,diasSemana:dias});
      db.prepare('DELETE FROM cronograma WHERE feito=0').run();
      const ins=db.prepare('INSERT INTO cronograma(data,tipo,titulo,disciplina,assunto_id) VALUES (?,?,?,?,?)');
      tarefas.forEach(t=>ins.run(t.data,t.tipo,t.titulo,t.disciplina,t.assunto_id));
      return json(res,200,{tarefas:tarefas.length}); }
    if((mm=p.match(/^\/api\/cronograma\/(\d+)$/))&&m==='POST'){ const b=await lerBody(req);
      db.prepare('UPDATE cronograma SET feito=? WHERE id=?').run(b.feito?1:0,mm[1]);
      if(b.feito) addXP('cronograma',5);
      return json(res,200,{ok:true}); }
    if(p==='/api/estatisticas'){
      const porDisc=db.prepare(`SELECT q.disciplina,COUNT(*) total,SUM(r.acertou) acertos FROM respostas r JOIN questoes q ON q.id=r.questao_id GROUP BY q.disciplina ORDER BY total DESC`).all();
      const porAssunto=db.prepare(`SELECT q.disciplina,q.assunto,COUNT(*) total,SUM(r.acertou) acertos FROM respostas r JOIN questoes q ON q.id=r.questao_id GROUP BY q.disciplina,q.assunto ORDER BY total DESC LIMIT 40`).all();
      const evolucao=db.prepare(`SELECT date(criado_em) dia,COUNT(*) total,SUM(acertou) acertos FROM respostas WHERE criado_em>=date('now','localtime','-13 days') GROUP BY dia ORDER BY dia`).all();
      return json(res,200,{porDisciplina:porDisc,porAssunto,evolucao}); }
    if(p==='/api/biblioteca'){ const ler=f=>{try{return JSON.parse(fs.readFileSync(path.join(__dirname,'seed',f),'utf8'))}catch{return[]}};
      return json(res,200,{links:ler('biblioteca.json'),github:ler('github.json')}); }
    if(p==='/api/professor/status') return json(res,200,{configurado:!!process.env.OPENAI_API_KEY,modelo:process.env.OPENAI_MODEL||'gpt-4o-mini',
      historico:db.prepare('SELECT * FROM chat ORDER BY id DESC LIMIT 50').all().reverse()});
    if(p==='/api/professor'&&m==='POST'){ const b=await lerBody(req);
      if(!process.env.OPENAI_API_KEY) return json(res,400,{erro:'Professor de IA não configurado: defina OPENAI_API_KEY no arquivo .env (veja .env.example) e reinicie o servidor.'});
      if(!b.mensagem) return json(res,400,{erro:'mensagem vazia'});
      db.prepare('INSERT INTO chat(role,content) VALUES (?,?)').run('user',b.mensagem);
      const hist=db.prepare('SELECT role,content FROM chat ORDER BY id DESC LIMIT 12').all().reverse();
      const base=(process.env.OPENAI_BASE_URL||'https://api.openai.com/v1').replace(/\/$/,'');
      const resp=await fetch(base+'/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+process.env.OPENAI_API_KEY},
        body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-4o-mini',messages:[{role:'system',content:'Você é professor preparatório para o concurso de TI do Banco do Nordeste (BNB). Edital 2027 (FGV) ainda não publicado; referência histórica é o edital 1/2022 Cebraspe (perfis Desenvolvimento de Sistemas e Infraestrutura/Segurança). Responda em pt-BR, didático, sem inventar dados do edital novo.'},...hist]})});
      if(!resp.ok) return json(res,502,{erro:'Falha na API de IA: HTTP '+resp.status});
      const dados=await resp.json(); const texto=dados.choices?.[0]?.message?.content||'(sem resposta)';
      db.prepare('INSERT INTO chat(role,content) VALUES (?,?)').run('assistant',texto);
      return json(res,200,{resposta:texto}); }
    if(p==='/api/backup'){ const dump={exportado_em:new Date().toISOString(),settings:getSettings(),
      assuntos:db.prepare('SELECT a.nome,d.nome disciplina,a.estudado,a.revisado FROM assuntos a JOIN disciplinas d ON d.id=a.disciplina_id').all(),
      aulas:db.prepare('SELECT titulo,url,status FROM aulas').all(),
      respostas:db.prepare('SELECT * FROM respostas').all(), simulados:db.prepare('SELECT * FROM simulados').all(),
      flashcards:db.prepare('SELECT * FROM flashcards').all(), cronograma:db.prepare('SELECT * FROM cronograma').all(),
      xp:db.prepare('SELECT * FROM xp').all()};
      res.writeHead(200,{'Content-Type':'application/json','Content-Disposition':'attachment; filename="bnb-ti-master-backup.json"'});
      return res.end(JSON.stringify(dump,null,2)); }
    if(p==='/api/reset'&&m==='POST'){ const b=await lerBody(req);
      if(b.confirmar!=='RESETAR') return json(res,400,{erro:'confirmação inválida'});
      db.exec(`DELETE FROM respostas;DELETE FROM simulados;DELETE FROM cronograma;DELETE FROM xp;DELETE FROM chat;DELETE FROM atividade;
        UPDATE assuntos SET estudado=0,revisado=0;UPDATE aulas SET status='nao_iniciada';
        UPDATE flashcards SET ef=2.5,repeticoes=0,intervalo=0,erros=0,revisoes=0,proxima_revisao=date('now','localtime');`);
      return json(res,200,{ok:true}); }
    if(p==='/api/saude') return json(res,200,{ok:true,disciplinas:db.prepare('SELECT COUNT(*) c FROM disciplinas').get().c,
      assuntos:db.prepare('SELECT COUNT(*) c FROM assuntos').get().c,aulas:db.prepare('SELECT COUNT(*) c FROM aulas').get().c,
      questoes:db.prepare('SELECT COUNT(*) c FROM questoes').get().c,flashcards:db.prepare('SELECT COUNT(*) c FROM flashcards').get().c});
    return json(res,404,{erro:'rota não encontrada'});
  }catch(e){ console.error(e); return json(res,500,{erro:String(e.message||e)}); }
}
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((req,res)=>{ const url=new URL(req.url,'http://x');
  if(url.pathname.startsWith('/api/')) return api(req,res,url);
  let arquivo=url.pathname==='/'?'index.html':url.pathname.slice(1);
  const caminho=path.join(__dirname,'public',arquivo);
  if(!caminho.startsWith(path.join(__dirname,'public'))||!fs.existsSync(caminho)||fs.statSync(caminho).isDirectory()){
    res.writeHead(200,{'Content-Type':MIME['.html']}); return res.end(fs.readFileSync(path.join(__dirname,'public','index.html'))); }
  res.writeHead(200,{'Content-Type':MIME[path.extname(caminho)]||'application/octet-stream'}); res.end(fs.readFileSync(caminho)); });
if(require.main===module) server.listen(PORT,()=>console.log(`BNB TI MASTER em http://localhost:${PORT} (banco: ${DB_PATH})`));
module.exports={server,db};
