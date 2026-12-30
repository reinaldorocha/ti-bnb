// Plano para ZERAR o edital: distribui TODOS os assuntos pendentes a partir de hoje,
// nos dias de estudo escolhidos, até acabar. Específicas (peso maior) primeiro,
// revisão todo dia de estudo e simulado no último dia de estudo de cada semana.
function gerarPlano({ assuntos = [], horasDia = 2, diasSemana = [1,2,3,4,5], hoje = new Date() }) {
  const dias = [...diasSemana].sort((a,b)=>a-b);
  if (!dias.length) return [];
  const pendentes = [...assuntos].filter(a=>!a.estudado)
    .sort((a,b)=>(b.peso||1)-(a.peso||1) || a.id-b.id);
  const blocosPorDia = Math.max(1, Math.round(horasDia)); // ~1 bloco de 1h por assunto
  const tarefas = [];
  let idx = 0;
  const d = new Date(hoje); d.setHours(12,0,0,0);
  let guarda = 0;
  while (idx < pendentes.length && guarda++ < 1500) {
    if (dias.includes(d.getDay())) {
      const iso = d.toLocaleDateString('en-CA'); // data local, não UTC
      // último dia de estudo da semana? (nenhum outro dia escolhido depois dele nesta semana)
      const ultimoDaSemana = !dias.some(x => x > d.getDay());
      const blocos = ultimoDaSemana ? Math.max(0, blocosPorDia-1) : blocosPorDia;
      let estudouHoje = false;
      for (let b=0;b<blocos && idx<pendentes.length;b++,idx++){
        const a = pendentes[idx]; estudouHoje = true;
        tarefas.push({ data: iso, tipo:'estudo', titulo:`Estudar: ${a.disciplina} — ${a.nome}`, disciplina:a.disciplina, assunto_id:a.id });
        tarefas.push({ data: iso, tipo:'questoes', titulo:`Questões: ${a.nome} (meta do dia)`, disciplina:a.disciplina, assunto_id:a.id });
      }
      if (estudouHoje || ultimoDaSemana) {
        tarefas.push({ data: iso, tipo:'revisao', titulo:'Revisão: flashcards do dia + questões erradas', disciplina:'', assunto_id:null });
        if (ultimoDaSemana) tarefas.push({ data: iso, tipo:'simulado', titulo:'Simulado semanal (modo FGV estimado)', disciplina:'', assunto_id:null });
      }
      // se blocos=0 (1h/dia no dia do simulado), a semana só tem revisão+simulado e o plano segue
      if (!estudouHoje && !ultimoDaSemana) break; // segurança contra loop infinito
    }
    d.setDate(d.getDate()+1);
  }
  return tarefas;
}
module.exports = { gerarPlano };
