// SM-2 (SuperMemo 2) adaptado: qualidade 0=errei, 3=difícil, 4=médio, 5=fácil
function sm2({ ef = 2.5, repeticoes = 0, intervalo = 0 } = {}, qualidade) {
  let novoEf = ef + (0.1 - (5 - qualidade) * (0.08 + (5 - qualidade) * 0.02));
  if (novoEf < 1.3) novoEf = 1.3;
  let reps, dias;
  if (qualidade < 3) { reps = 0; dias = 1; }
  else {
    reps = repeticoes + 1;
    if (reps === 1) dias = 1;
    else if (reps === 2) dias = 6;
    else dias = Math.round(intervalo * novoEf);
    if (qualidade === 5) dias = Math.max(dias, Math.round(dias * 1.15));
  }
  return { ef: Math.round(novoEf * 100) / 100, repeticoes: reps, intervalo: dias };
}
module.exports = { sm2 };
