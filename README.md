# BNB TI MASTER

Plataforma pessoal de preparação para o concurso de **Tecnologia da Informação do Banco do Nordeste (BNB)**.

> **Situação do concurso (dez/2026):** novo concurso confirmado para o 1º semestre de 2027, banca **FGV**, cargo **Especialista Técnico – Analista de Sistema** (110 vagas + 330 cadastro de reserva, remuneração a partir de R$ 7.584,43). **O edital ainda não foi publicado.** Por isso, a trilha de estudos usa como referência histórica o **edital nº 1/2022 (Cebraspe)** — perfis Desenvolvimento de Sistemas e Infraestrutura/Segurança — claramente rotulado no sistema. Quando o edital FGV sair, basta atualizar os arquivos em `seed/`.

## O que tem

- **Dashboard** — % do edital, aulas, questões, acerto, sequência de dias, XP/nível, desempenho por disciplina, recomendação de foco e meta do dia.
- **Edital verticalizado** — disciplinas → assuntos dos dois perfis + gerais, marcar estudado/revisado, filtro por perfil-alvo.
- **Videoaulas** — gratuitas do YouTube mapeadas por assunto, com status salvo.
- **Banco de questões** — questões **inéditas elaboradas por IA (estilo FGV)**, nunca atribuídas a banca; correção imediata comentada; modos por disciplina, por assunto, aleatórias e só erradas.
- **Simulados** — modo FGV estimado (múltipla escolha, cronômetro, relatório) + explicação da estrutura Cebraspe 2022 com link para as provas oficiais.
- **Flashcards** — repetição espaçada SM-2, criação manual e importação (`frente;verso` por linha).
- **Cronograma inteligente** — gera a semana a partir das suas horas/dias, com revisões e simulado; reorganiza mantendo o que já foi feito.
- **Estatísticas, Biblioteca, catálogo GitHub, Professor de IA (opcional) e Configurações** com exportação de backup e reset.

## Como rodar

Pré-requisito: **Node.js ≥ 22.5** (usa o SQLite embutido `node:sqlite`). **Zero dependências** — nada de `npm install`.

```bash
node server.js
# abra http://localhost:3000
```

O banco é criado e semeado automaticamente na primeira execução em `data/bnb.db`. Seu progresso persiste entre reinicializações.

Testes: `npm test` (ou `node --test`).

## Configuração (`.env`)

Copie `.env.example` para `.env` (tudo opcional):

| Variável | Padrão | Uso |
|---|---|---|
| `PORT` | `3000` | porta do servidor |
| `DB_PATH` | `./data/bnb.db` | arquivo do banco SQLite |
| `OPENAI_API_KEY` | — | ativa o Professor de IA (OpenAI ou API compatível) |
| `OPENAI_MODEL` | `gpt-4o-mini` | modelo do Professor de IA |
| `OPENAI_BASE_URL` | `https://api.openai.com/v1` | base da API compatível |

Sem `OPENAI_API_KEY`, a tela do Professor de IA mostra as instruções de configuração e não finge responder.

## Deploy numa VPS

```bash
git clone <seu-repo> ti-bnb && cd ti-bnb
cp .env.example .env   # ajuste PORT e, se quiser, a chave de IA
node server.js
```

Para manter no ar, use um gerenciador de processos (ex.: `pm2 start server.js --name bnb-ti-master`) ou um serviço systemd, e coloque um proxy reverso (Nginx/Caddy) na frente com HTTPS. Como é um sistema pessoal de usuário único, **não exponha publicamente sem autenticação** — prefira acesso via VPN/Tailscale ou proteção no proxy.

## Backup

- Pela interface: **Configurações → Exportar backup (JSON)**.
- Arquivo completo: copie `data/bnb.db` (com o servidor parado, ou use `sqlite3 data/bnb.db ".backup backup.db"`).

## Estrutura

```
server.js          servidor HTTP + API REST + seed automático
lib/sm2.js         algoritmo de repetição espaçada SM-2
lib/plano.js       gerador do cronograma semanal
public/            SPA (index.html, styles.css, app.js) — tema claro/escuro, responsivo
seed/              disciplinas.json, aulas.json, questoes.json, flashcards.json,
                   biblioteca.json, github.json  (edite e apague data/bnb.db para re-semear)
test/              testes automatizados (node:test)
data/              banco SQLite (gerado; fora do Git)
```

## Avisos de honestidade

- Questões do banco são **inéditas de IA**, rotuladas como tal — não são de banca nenhuma.
- O simulado "FGV" é **estimativa** enquanto o edital 2027 não sai; a estrutura 2022 é histórica.
- Videoaulas são de canais de terceiros; se um link sair do ar, troque em `seed/aulas.json`.
