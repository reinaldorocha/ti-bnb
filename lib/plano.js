// Gera plano semanal: distribui assuntos pendentes (específicas têm peso maior),
// intercala revisões e um simulado no último dia de estudo da semana.
function gerarPlano({ assuntos = [], horasDia = 2, diasSemana = [1,2,3,4,5], hoje = new Date() }) {
  const dias = [...diasSemana].sort((a,b)=>a-b);
  if (!dias.length) return [];
  // Língua Portuguesa é prioridade do aluno: entra primeiro, depois as específicas por peso
  const prio = a => a.disciplina==='Língua Portuguesa' ? 0 : 1;
  const pendentes = [...assuntos].filter(a=>!a.estudado)
    .sort((a,b)=>prio(a)-prio(b) || (b.peso||1)-(a.peso||1) || a.id-b.id);
  const blocosPorDia = Math.max(1, Math.round(horasDia)); // ~1 bloco de 1h por assunto
  const tarefas = [];
  let idx = 0;
  // próximos 7 dias a partir de hoje, só dias escolhidos
  const datas = [];
  for (let i=0;i<14 && datas.length<Math.max(dias.length,1);i++){
    const d = new Date(hoje); d.setDate(d.getDate()+i);
    if (dias.includes(d.getDay())) datas.push(d);
  }
  datas.forEach((d, di) => {
    const iso = d.toLocaleDateString('en-CA'); // data local, não UTC
    const ultimo = di === datas.length-1;
    const blocos = ultimo ? Math.max(0, blocosPorDia-1) : blocosPorDia;
    for (let b=0;b<blocos && idx<pendentes.length;b++,idx++){
      const a = pendentes[idx];
      tarefas.push({ data: iso, tipo:'estudo', titulo:`Estudar: ${a.disciplina} — ${a.nome}`, disciplina:a.disciplina, assunto_id:a.id });
      tarefas.push({ data: iso, tipo:'questoes', titulo:`Questões: ${a.nome} (meta do dia)`, disciplina:a.disciplina, assunto_id:a.id });
    }
    tarefas.push({ data: iso, tipo:'revisao', titulo:'Revisão: flashcards do dia + questões erradas', disciplina:'', assunto_id:null });
    if (ultimo) tarefas.push({ data: iso, tipo:'simulado', titulo:'Simulado semanal (modo FGV estimado)', disciplina:'', assunto_id:null });
  });
  return tarefas;
}
module.exports = { gerarPlano };
