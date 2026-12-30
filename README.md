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
- **Estatísticas, Biblioteca, catálogo GitHub e Configurações** com exportação de backup e reset.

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


## Deploy com Docker (um comando)

Na VPS (ou no seu PC), com Docker instalado:

```bash
git clone https://github.com/reinaldorocha/ti-bnb.git && cd ti-bnb && docker compose up -d --build
```

Pronto: acesse `http://IP-DA-VPS:3000`. O progresso fica no volume Docker
`bnb-data` e sobrevive a `docker compose down`, rebuild e atualização
(`git pull && docker compose up -d --build`).

Comandos úteis: `docker compose logs -f` (logs), `docker compose down`
(parar, sem apagar o volume), `docker compose ps` (status/health).

> O sistema não tem login: não deixe a porta 3000 aberta pra internet sem
> proteção. Use um proxy com senha na frente (ex.: Caddy, veja
> `deploy/Caddyfile.example` trocando a porta para 3000), Tailscale/VPN,
> ou troque o mapeamento para `"127.0.0.1:3000:3000"` e acesse via túnel SSH.

## Deploy numa VPS sem Docker (Ubuntu/Debian)

Pré-requisito: Node.js ≥ 22.5 (`node -v`). Se a VPS tiver Node antigo:

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs git
```

Instalação:

```bash
sudo git clone https://github.com/reinaldorocha/ti-bnb.git /opt/ti-bnb
cd /opt/ti-bnb
sudo mkdir -p data
sudo chown -R www-data:www-data /opt/ti-bnb
```

Serviço systemd (sobe no boot e reinicia sozinho se cair):

```bash
sudo cp deploy/bnb-ti-master.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now bnb-ti-master
systemctl status bnb-ti-master
curl http://127.0.0.1:3100/api/saude   # deve responder {"ok":true,...}
```

Domínio + HTTPS + senha (o sistema é de usuário único e **não tem login**,
então não exponha a porta 3100 direto na internet). Com Caddy:

```bash
sudo apt-get install -y caddy   # ou siga caddyserver.com/docs/install
caddy hash-password             # gera o hash da sua senha
# edite deploy/Caddyfile.example (dominio + hash) e copie para /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

Aponte o DNS do (sub)domínio (registro A) para o IP da VPS e acesse
`https://bnb.seudominio.com.br`. Sem domínio, alternativas: acessar só pela
rede da VPS via Tailscale/VPN, ou túnel SSH (`ssh -L 3100:127.0.0.1:3100 usuario@vps`).

Atualizar depois de um novo commit:

```bash
cd /opt/ti-bnb && sudo git pull && sudo systemctl restart bnb-ti-master
```

O progresso fica em `/opt/ti-bnb/data/bnb.db` e **não** é apagado no `git pull`
(está fora do Git). Faça backup desse arquivo de tempos em tempos.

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
