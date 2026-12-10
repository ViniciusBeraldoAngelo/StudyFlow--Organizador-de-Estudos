# StudyFlow

[![CI](https://github.com/ViniciusBeraldoAngelo/StudyFlow--Organizador-de-Estudos/actions/workflows/ci.yml/badge.svg)](https://github.com/ViniciusBeraldoAngelo/StudyFlow--Organizador-de-Estudos/actions/workflows/ci.yml)

Organizador de estudos para quem faz vários cursos online ao mesmo tempo: cadastre os cursos colando o índice das aulas, cronometre suas sessões de estudo e acompanhe horas, progresso e prazos num painel.

> **Status:** em desenvolvimento. Release atual: **R0 — Fundação** (estrutura do projeto, CI e documentação).

## Funcionalidades planejadas

- Cursos e módulos importados a partir da lista de aulas
- Cronômetro de estudo que continua contando mesmo com a aba fechada
- Anotações sobre cada aula
- Painel com horas da semana, sequência de dias, progresso e prazo de cada curso
- Metas semanais, agenda e lembretes por notificação push (PWA)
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

Pré-requisitos: Docker, Java 21 e Node.js 22 ou mais recente.

```bash
# 1. Banco de dados
docker compose up -d db

# 2. API (http://localhost:8080/actuator/health)
cd backend
./mvnw spring-boot:run

# 3. Front-end (http://localhost:5173)
cd frontend
npm install
npm run dev
```

Para subir banco e API juntos em contêineres: `docker compose up --build`.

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
