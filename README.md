# StudyFlow

[![CI](https://github.com/ViniciusBeraldoAngelo/StudyFlow--Organizador-de-Estudos/actions/workflows/ci.yml/badge.svg)](https://github.com/ViniciusBeraldoAngelo/StudyFlow--Organizador-de-Estudos/actions/workflows/ci.yml)

Organizador de estudos para quem faz vários cursos online ao mesmo tempo: cadastre os cursos colando o índice das aulas, cronometre suas sessões de estudo e acompanhe horas, progresso e prazos num painel.

> **Status:** em desenvolvimento. Release atual: **R0 — Fundação** (estrutura do projeto, CI e documentação).

## Funcionalidades

Prontas:

- Conta com e-mail e senha, sessão em cookie HttpOnly
- Cursos e aulas importadas colando a lista de aulas do site do curso
- Cronômetro que continua contando com a aba fechada, no modo livre ou Pomodoro
- Histórico de sessões, com lançamento e correção manual
- Anotações sobre cada aula
- Painel com horas da semana, sequência de dias, horas por dia e o ritmo de cada curso

Planejadas:

- Tema claro e escuro e instalação como app (PWA)
- Metas semanais, agenda e lembretes por notificação push
- Plano semanal gerado por IA (Google Gemini), sempre revisado pelo usuário antes de aplicar

Requisitos completos, regras de negócio e decisões de arquitetura: [`docs/requisitos.md`](docs/requisitos.md).

## Stack

| Camada | Tecnologia |
| --- | --- |
| Backend | Java 21, Spring Boot 4, Spring Data JPA, Flyway |
| Banco de dados | PostgreSQL 17 |
| Front-end | React, TypeScript, Vite, Tailwind CSS, TanStack Query, React Router |
| Testes | JUnit, Testcontainers, Vitest, Testing Library |
| Infraestrutura | Docker, GitHub Actions, AWS |

## Estrutura do repositório

```
backend/    API REST em Spring Boot
frontend/   App web em React + TypeScript
docs/       Requisitos e decisões do projeto
```

## Como rodar localmente

### Jeito mais fácil: só com o Docker

Pré-requisito: [Docker Desktop](https://www.docker.com/products/docker-desktop/) (ou Docker Engine com o Compose).

```bash
docker compose up --build
```

Na primeira vez demora alguns minutos, porque as imagens são montadas. Depois, abra **http://localhost:8080**.

No Windows, dá para fazer tudo com dois cliques: **`iniciar.bat`** abre o Docker Desktop se precisar, sobe tudo, espera a API ficar pronta e abre o navegador. **`parar.bat`** desliga.

Já existe uma **conta de demonstração** com os quatro cursos, algumas aulas concluídas e uma semana de sessões:

| E-mail | Senha |
| --- | --- |
| `demo@studyflow.app` | `estudar123` |

Você também pode criar a sua própria conta na tela de cadastro.

- Para parar: `Ctrl+C` e depois `docker compose down` (os dados continuam salvos).
- Para começar do zero, apagando os dados: `docker compose down -v`.
- Para subir sem a conta de demonstração: `STUDYFLOW_DEMO=false docker compose up --build` (no PowerShell: `$env:STUDYFLOW_DEMO="false"; docker compose up --build`).

### Testar no celular (mesma rede Wi-Fi)

1. Descubra o IP do computador na rede (Windows: `ipconfig`, procure "Endereço IPv4"; macOS/Linux: `ipconfig getifaddr en0` ou `hostname -I`).
2. No celular, abra `http://SEU-IP:8080` (por exemplo, `http://192.168.0.15:8080`).
3. Se não abrir, libere a porta 8080 no firewall do computador.

Isso funciona porque o ambiente local usa o cookie de sessão sem a exigência de HTTPS. Instalar como app na tela inicial e as notificações só funcionam com HTTPS, então ficam para quando o app estiver publicado.

### Roteiro de teste

Com a conta de demonstração:

1. **Painel:** confira as horas da semana, a sequência de 5 dias (com o aviso para estudar hoje) e os cursos "No ritmo" e "Atrasado".
2. **Importar aulas:** abra *Conceitos Básicos de Redes*, toque em *Importar aulas* e cole o índice de módulos copiado do site da Cisco. Revise, remova o que não for aula e crie.
3. **Cronômetro livre:** no painel, *Estudar agora* → escolha um curso → *Começar*. Feche a aba, abra de novo: o tempo continua certo. Pause, retome e pare.
4. **Anotação:** ao parar, escreva o que aprendeu e marque a aula como concluída. Veja a anotação na tela do curso.
5. **Pomodoro:** *Estudar agora* → *Pomodoro* → *Ajustar* (coloque 5 min de foco e 1 de pausa para testar rápido) → *Começar*. Espere o fim da fase: som, vibração e a mensagem da pausa.
6. **Sessões:** lance uma sessão que você "esqueceu" de cronometrar, corrija o curso de outra e exclua uma (teste o *Desfazer*).
7. **Cursos:** ative o curso da fila, edite um prazo, conclua todas as aulas de um curso e veja a sugestão de concluí-lo.
8. **Sair e entrar de novo:** a sessão continua até você sair.

Encontrou algo estranho? Anote a tela, o que fez e o que esperava.

### Para desenvolver (sem Docker para a API e o front-end)

Pré-requisitos: Docker (só para o banco), Java 21 e Node.js 22 ou mais recente.

```bash
# 1. Banco de dados
docker compose up -d db

# 2. API (http://localhost:8080/actuator/health)
cd backend
SESSION_COOKIE_SECURE=false STUDYFLOW_DEMO=true ./mvnw spring-boot:run

# 3. Front-end (http://localhost:5173), que encaminha /api para a porta 8080
cd frontend
npm install
npm run dev
```

## API

| Método | Rota | Sessão | Descrição |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | — | Cria a conta e abre a sessão |
| `POST` | `/api/v1/auth/login` | — | Entra com e-mail e senha e abre a sessão |
| `POST` | `/api/v1/auth/logout` | — | Encerra a sessão (apaga o cookie) |
| `GET` | `/api/v1/users/me` | Cookie | Dados da conta conectada |
| `GET` | `/api/v1/courses?status=ACTIVE` | Cookie | Cursos do usuário (filtro de status opcional) |
| `POST` | `/api/v1/courses` | Cookie | Cadastra um curso (só o nome é obrigatório) |
| `GET` | `/api/v1/courses/{id}` | Cookie | Um curso |
| `PUT` | `/api/v1/courses/{id}` | Cookie | Altera nome, instituição, link, cor e data-alvo |
| `PATCH` | `/api/v1/courses/{id}/status` | Cookie | Muda o status: `QUEUED`, `ACTIVE`, `PAUSED` ou `COMPLETED` |
| `DELETE` | `/api/v1/courses/{id}` | Cookie | Exclui um curso |
| `GET` | `/api/v1/courses/{id}/lessons` | Cookie | Aulas do curso, em ordem |
| `POST` | `/api/v1/courses/{id}/lessons/preview` | Cookie | Lê um índice colado e mostra as aulas, sem salvar |
| `POST` | `/api/v1/courses/{id}/lessons/import` | Cookie | Cria as aulas revisadas, depois das que já existem |
| `PATCH` | `/api/v1/courses/{id}/lessons/{lessonId}` | Cookie | Renomeia uma aula |
| `PUT` | `/api/v1/courses/{id}/lessons/order` | Cookie | Reordena as aulas |
| `DELETE` | `/api/v1/courses/{id}/lessons/{lessonId}` | Cookie | Exclui uma aula |
| `PUT` / `DELETE` | `/api/v1/courses/{id}/lessons/{lessonId}/completion` | Cookie | Marca ou desmarca a aula como concluída |
| `PUT` | `/api/v1/courses/{id}/lessons/{lessonId}/note` | Cookie | Escreve, troca ou (com texto vazio) apaga a anotação da aula |
| `GET` | `/api/v1/timer` | Cookie | Cronômetro em andamento (ou nenhum) |
| `POST` | `/api/v1/timer` | Cookie | Inicia o cronômetro num curso (aula opcional), no modo `FREE` ou `POMODORO`; só um por vez |
| `POST` | `/api/v1/timer/pause` · `/resume` | Cookie | Pausa e retoma (pausas não contam como estudo) |
| `POST` | `/api/v1/timer/skip-break` · `/interrupt` | Cookie | Pomodoro: pula a pausa · interrompe o pomodoro (não conta como concluído, mas os minutos contam) |
| `POST` | `/api/v1/timer/confirm` | Cookie | Responde "ainda estudando?" depois de 4 horas |
| `POST` | `/api/v1/timer/stop` | Cookie | Para e salva a sessão (menos de 1 minuto não é salva) |
| `DELETE` | `/api/v1/timer` | Cookie | Descarta o cronômetro sem salvar |
| `GET` | `/api/v1/sessions?from=&to=&courseId=` | Cookie | Sessões de estudo (padrão: últimos 30 dias, no fuso do usuário) |
| `POST` | `/api/v1/sessions` | Cookie | Lança uma sessão manualmente |
| `PUT` / `DELETE` | `/api/v1/sessions/{id}` | Cookie | Corrige ou exclui uma sessão |
| `GET` / `PUT` | `/api/v1/settings/study` | Cookie | Durações do Pomodoro, início automático da próxima fase, mínimo do dia para a sequência e último modo usado |
| `GET` | `/api/v1/dashboard` | Cookie | Painel: horas da semana e da anterior, horas por dia, sequência de dias e cursos ativos com ritmo |

**Sessão:** o JWT fica num cookie `HttpOnly`, `Secure` e `SameSite=Strict`, que o JavaScript da página não consegue ler. Toda requisição que altera dados precisa do cabeçalho `X-Requested-With`, a segunda camada contra CSRF. Por exemplo, com `curl`:

```bash
curl -c cookies.txt -X POST localhost:8080/api/v1/auth/login \
  -H 'Content-Type: application/json' -H 'X-Requested-With: curl' \
  -d '{"email":"voce@example.com","password":"sua-senha"}'
curl -b cookies.txt localhost:8080/api/v1/users/me
```

Erros seguem o padrão [Problem Details (RFC 9457)](https://www.rfc-editor.org/rfc/rfc9457), com mensagens em português prontas para exibir.

**Configuração:**

- `JWT_SECRET`: em produção, defina com uma chave Base64 de pelo menos 32 bytes (`openssl rand -base64 32`). O valor padrão do `application.yml` serve só para desenvolvimento.
- `SESSION_COOKIE_SECURE`: deixe `true` (padrão). Use `false` só em desenvolvimento por HTTP, se o seu navegador não guardar cookies `Secure` em `localhost`.

## Testes

```bash
cd backend && ./mvnw verify        # usa Testcontainers: precisa do Docker rodando
cd frontend && npm test
```

## Como o projeto é desenvolvido

Cada funcionalidade é entregue num Pull Request próprio, ligado aos requisitos (RF, RN, RNF) do documento de requisitos, e só entra na branch `main` depois de revisada e com o CI verde.

## Licença

[MIT](LICENSE)
