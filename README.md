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
| Front-end | React, TypeScript, Vite, Tailwind CSS |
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

| Método | Rota | Autenticação | Descrição |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | — | Cria a conta e devolve um token JWT |
| `POST` | `/api/v1/auth/login` | — | Entra com e-mail e senha e devolve um token JWT |
| `GET` | `/api/v1/users/me` | Bearer | Dados da conta do token |

Erros seguem o padrão [Problem Details (RFC 9457)](https://www.rfc-editor.org/rfc/rfc9457), com mensagens em português prontas para exibir.

Em produção, defina `JWT_SECRET` com uma chave Base64 de pelo menos 32 bytes (`openssl rand -base64 32`). O valor padrão do `application.yml` serve só para desenvolvimento.

## Testes

```bash
cd backend && ./mvnw verify        # usa Testcontainers: precisa do Docker rodando
cd frontend && npm test
```

## Como o projeto é desenvolvido

Cada funcionalidade é entregue num Pull Request próprio, ligado aos requisitos (RF, RN, RNF) do documento de requisitos, e só entra na branch `main` depois de revisada e com o CI verde.

## Licença

[MIT](LICENSE)
