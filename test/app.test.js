const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(),'bnb-')),'test.db');
const { sm2 } = require('../lib/sm2');
const { gerarPlano } = require('../lib/plano');
let server, base;
before(async()=>{ ({server}=require('../server')); await new Promise(r=>server.listen(0,r)); base='http://127.0.0.1:'+server.address().port; });
after(()=>server.close());
const get=async u=>(await fetch(base+u)).json();
const post=async(u,b)=>(await fetch(base+u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)})).json();

test('SM-2: acertos aumentam intervalo, erro reseta',()=>{
  let c={ef:2.5,repeticoes:0,intervalo:0};
  c=sm2(c,4); assert.equal(c.intervalo,1);
  c=sm2(c,4); assert.equal(c.intervalo,6);
  const c3=sm2(c,5); assert.ok(c3.intervalo>6);
  const erro=sm2(c3,0); assert.equal(erro.repeticoes,0); assert.equal(erro.intervalo,1); assert.ok(erro.ef>=1.3);
});
test('cronograma distribui pendentes e inclui simulado',()=>{
  const assuntos=Array.from({length:20},(_,i)=>({id:i+1,nome:'A'+i,disciplina:'D',peso:i<10?3:1,estudado:0}));
  const t=gerarPlano({assuntos,horasDia:2,diasSemana:[1,2,3,4,5],hoje:new Date('2026-12-28T12:00')});
  assert.ok(t.some(x=>x.tipo==='simulado')); assert.ok(t.some(x=>x.tipo==='revisao'));
  assert.ok(t.filter(x=>x.tipo==='estudo').length>=5);
});
test('seed mínimo',async()=>{ const s=await get('/api/saude');
  assert.ok(s.disciplinas>=6, JSON.stringify(s)); assert.ok(s.assuntos>=40);
  assert.ok(s.questoes>=72); assert.ok(s.flashcards>=60); assert.ok(s.aulas>=20); });
test('questões sem gabarito exposto e correção salva',async()=>{
  const qs=await get('/api/questoes?modo=aleatorias&limite=5'); assert.equal(qs.length,5);
  assert.equal(qs[0].correta,undefined); assert.equal(qs[0].alternativas.length,5);
  const r=await post('/api/respostas',{questao_id:qs[0].id,escolha:0});
  assert.equal(typeof r.acertou,'boolean'); assert.ok(r.explicacao);
  const d=await get('/api/dashboard'); assert.ok(d.questoesRespondidas>=1); assert.ok(d.xp>0); });
test('simulado completo salva e relatório',async()=>{
  const novo=await post('/api/simulado/novo',{perfil:'ambos',total:10}); assert.equal(novo.questoes.length,10);
  const respostas=Object.fromEntries(novo.questoes.map(q=>[q.id,0]));
  const r=await post('/api/simulado/finalizar',{perfil:'ambos',respostas,duracao_seg:120});
  assert.equal(r.total,10); assert.ok(r.gabarito.length===10);
  const lista=await get('/api/simulados'); assert.ok(lista.length>=1); });
test('flashcard revisar agenda próxima revisão',async()=>{
  const fila=await get('/api/flashcards?fila=hoje'); assert.ok(fila.length>=1);
  const r=await post(`/api/flashcards/${fila[0].id}/revisar`,{avaliacao:'facil'});
  assert.ok(r.intervalo>=1); assert.ok(r.proxima_revisao); });
test('cronograma via API e edital',async()=>{
  const r=await post('/api/cronograma/gerar',{horas_dia:2,dias_semana:'1,2,3,4,5'}); assert.ok(r.tarefas>0);
  const ed=await get('/api/edital'); assert.ok(ed.length>=6); assert.ok(ed[0].assuntos.length>=1); });
test('backup exporta progresso em JSON',async()=>{
  const r=await fetch(base+'/api/backup'); assert.equal(r.status,200);
  const dump=await r.json(); assert.ok(dump.settings); assert.ok(Array.isArray(dump.respostas)); });
test('regressões da auditoria 30/12: erradas, flashcard manual, simulado vazio, dias inválidos, CSRF',async()=>{
  const erradas=await get('/api/questoes?modo=erradas&limite=5'); assert.ok(Array.isArray(erradas));
  const antes=(await get('/api/flashcards')).length;
  const criado=await post('/api/flashcards',{frente:'Frente teste auditoria?',verso:'Verso; com ponto e vírgula'});
  assert.ok(criado.id); assert.equal((await get('/api/flashcards')).length,antes+1);
  const vazio=await fetch(base+'/api/simulado/finalizar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({respostas:{}})});
  assert.equal(vazio.status,400);
  await post('/api/cronograma/gerar',{horas_dia:2,dias_semana:'1,2,3,4,5'});
  const qtd=(await get('/api/cronograma')).length; assert.ok(qtd>0);
  const invalido=await fetch(base+'/api/cronograma/gerar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({dias_semana:'9'})});
  assert.equal(invalido.status,400); assert.equal((await get('/api/cronograma')).length,qtd);
  const csrf=await fetch(base+'/api/reset',{method:'POST',headers:{'Content-Type':'text/plain'},body:'x'});
  assert.equal(csrf.status,415);
  const imp=await post('/api/flashcards/importar',{texto:'Frente importada;parte1;parte2'});
  assert.equal(imp.importados,1);
  const cards=await get('/api/flashcards');
  assert.equal(cards.find(c=>c.frente==='Frente importada').verso,'parte1;parte2');
});
