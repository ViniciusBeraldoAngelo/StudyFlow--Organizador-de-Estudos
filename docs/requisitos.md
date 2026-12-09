# Documento de Requisitos — StudyFlow

Versão aprovada em 09/12/2026 · Product owner: Vinicius Beraldo Angelo

## Visão geral

O StudyFlow organiza cursos online, cronometra o tempo de estudo e mostra o progresso num painel. Ele também serve de projeto de portfólio backend em Java/Spring Boot.

**Problema:** quem estuda vários cursos ao mesmo tempo (CS50 de Harvard, Cisco etc.) perde a noção de quanto avançou em cada um, de quanto tempo dedica e de se vai terminar no prazo.

**Escopo da versão 1:** cursos e módulos, cronômetro de estudo, anotações, metas, agenda semanal, painel de progresso, lembretes push e um plano semanal gerado por IA.

**Fora do escopo da v1:** integração automática com plataformas de curso (edX, Cisco NetAcad), app nativo nas lojas, recursos sociais (amigos, ranking).

| Stakeholder | Papel |
| --- | --- |
| Vinicius | Usuário principal, product owner e revisor do código |
| Futuros usuários | Estudantes que se cadastrarem depois; o sistema já nasce multiusuário |
| Recrutadores | Avaliam o repositório como portfólio |

**Contexto de uso:** celular e computador, com sessões curtas nos dias úteis e blocos longos nos fins de semana.

## Requisitos funcionais

São 17 requisitos: 9 obrigatórios (Must) formam o MVP, e os demais entram nas releases seguintes.

| ID | Requisito | Prioridade | Release |
| --- | --- | --- | --- |
| RF01 | Cadastro e login com e-mail e senha; cada usuário vê só os próprios dados | Must | R1 |
| RF02 | Cadastrar curso: nome, instituição, link, cor, status (fila, ativo, pausado, concluído) e data-alvo opcional | Must | R1 |
| RF03 | Importar módulos colando o índice do curso (uma aula por linha), com pré-visualização antes de salvar; editar, reordenar e excluir módulos depois | Must | R1 |
| RF04 | Marcar módulo como concluído e ver o % de conclusão do curso | Must | R1 |
| RF05 | Cronômetro iniciar / pausar / parar, vinculado a um curso (e opcionalmente a um módulo), que continua contando se a aba for fechada ou o celular bloqueado | Must | R1 |
| RF06 | Ao parar o cronômetro, registrar a sessão de estudo (início, fim, duração) | Must | R1 |
| RF07 | Editar e excluir sessões, e lançar uma sessão manualmente para corrigir esquecimentos | Must | R1 |
| RF08 | Anotação opcional sobre a aula: oferecida ao parar o cronômetro e editável depois, ligada ao módulo | Should | R1 |
| RF09 | Painel inicial com horas da semana × meta, sequência de dias, progresso e prazo de cada curso, horas por dia e próximo bloco da agenda | Must | R1 |
| RF10 | Tema claro e escuro, seguindo o sistema, com botão para alternar | Must | R1 |
| RF11 | Configuração opcional do número máximo de cursos ativos ao mesmo tempo (padrão: sem limite) | Should | R2 |
| RF12 | Meta de horas semanais com barra de progresso | Should | R2 |
| RF13 | Prazo por curso: ritmo necessário (módulos por semana) e indicador "no ritmo" / "atrasado" | Should | R2 |
| RF14 | Agenda semanal: blocos com dia, horário, duração e curso | Should | R2 |
| RF15 | Lembretes por notificação push (app instalável, PWA) antes de cada bloco da agenda, com antecedência configurável | Should | R3 |
| RF16 | Plano semanal gerado por IA a partir da agenda, das metas, dos prazos e do progresso; o usuário revisa e aceita antes de aplicar | Could | R3 |
| RF17 | Modo Pomodoro no cronômetro: ciclos de foco e pausa (padrão 25 min de foco, 5 min de pausa curta e 15 min de pausa longa a cada 4 pomodoros), com durações configuráveis, som e vibração no fim de cada fase e opção de iniciar a próxima fase sozinho | Should | R1 |

## Regras de negócio

As regras ficam na camada de serviço do backend, com testes unitários próprios.

| ID | Regra |
| --- | --- |
| RN01 | Sem configuração, o número de cursos ativos é ilimitado. Com um limite N definido, ativar o curso N+1 é bloqueado com uma mensagem que sugere pausar outro curso ou mantê-lo na fila. |
| RN02 | Cada usuário tem no máximo um cronômetro rodando por vez. Iniciar outro exige parar (e salvar) o atual. |
| RN03 | Sessões com menos de 1 minuto não são salvas, e o usuário é avisado. |
| RN04 | Se o cronômetro passar de 4 horas seguidas, o app pergunta se o estudo continua, para evitar cronômetro esquecido. Sem resposta, a sessão é encerrada no momento do aviso. |
| RN05 | Quando todos os módulos de um curso estão concluídos, o app sugere marcar o curso como concluído (não marca sozinho). |
| RN06 | Um dia conta para a sequência (streak) se a soma das sessões do dia for de pelo menos 15 minutos. O mínimo é configurável. |
| RN07 | A semana vai de segunda a domingo, e os dias são calculados no fuso horário do usuário (padrão America/Sao_Paulo). |
| RN08 | O ritmo necessário de um curso = módulos restantes ÷ semanas até a data-alvo. O curso fica "atrasado" quando o ritmo dos últimos 14 dias é menor que o necessário. |
| RN09 | O plano gerado por IA nunca altera a agenda sem a confirmação do usuário. |
| RN10 | Cada usuário só lê e altera os próprios dados. Isso é verificado em toda requisição. |
| RN11 | No modo Pomodoro, só o tempo de foco conta como estudo. As pausas não entram nas horas da semana, na meta nem na sequência de dias. |
| RN12 | Um pomodoro interrompido não conta como concluído, mas os minutos de foco já feitos nele contam como estudo. |
| RN13 | Pomodoros seguidos do mesmo curso formam uma única sessão de estudo, que registra quantos pomodoros foram concluídos. As regras RN02 a RN04 valem também no modo Pomodoro. |

## Requisitos não funcionais

| ID | Categoria | Requisito |
| --- | --- | --- |
| RNF01 | Usabilidade | Iniciar uma sessão de estudo a partir do painel em no máximo 2 toques |
| RNF02 | Usabilidade | Cronômetro em andamento sempre visível numa barra fixa, em qualquer tela |
| RNF03 | Usabilidade | Interface baseada nas 10 heurísticas de Nielsen (ver "Telas e diretrizes de IHC") |
| RNF04 | Responsividade | Layout mobile-first, de 360 px a 1440 px de largura; alvos de toque com no mínimo 44 × 44 px |
| RNF05 | Acessibilidade | WCAG 2.1 nível AA: contraste mínimo de 4,5:1 nos dois temas, navegação completa por teclado, rótulos em todos os campos, informação nunca só por cor |
| RNF06 | Portabilidade | App instalável (PWA) no Android, no iOS 16.4+ e no desktop |
| RNF07 | Desempenho | Painel carregado em até 2 s numa conexão 4G; respostas da API em até 300 ms (p95) |
| RNF08 | Segurança | Senhas com BCrypt, autenticação com JWT, HTTPS em todo o tráfego, chave da API de IA guardada só no backend |
| RNF09 | Privacidade (LGPD) | O usuário pode exportar seus dados e excluir a conta |
| RNF10 | Manutenibilidade | Testes automatizados com cobertura de pelo menos 70% na camada de serviço; migrações versionadas com Flyway |
| RNF11 | Qualidade | Integração contínua no GitHub Actions: build e testes a cada Pull Request |
| RNF12 | Implantação | Aplicação em contêineres Docker, publicada na AWS |
| RNF13 | Idioma | Interface em português do Brasil; código e commits em inglês |

## Histórias de usuário

As sete histórias cobrem os fluxos centrais. Cada critério de aceite vira pelo menos um teste automatizado.

**HU01 — Importar aulas de um curso** (RF02, RF03)
Como estudante, quero colar o índice do curso para não cadastrar cada aula à mão.

- Dado um texto com uma aula por linha, quando eu clico em "Pré-visualizar", vejo a lista numerada antes de salvar.
- Linhas vazias e espaços extras são ignorados.
- Posso remover ou renomear linhas na pré-visualização.
- Ao confirmar, os módulos são criados na ordem colada e o curso mostra 0%.

**HU02 — Cronometrar uma sessão** (RF05, RF06, RN02–RN04)
Como estudante, quero iniciar o cronômetro com um toque para registrar o tempo sem esforço.

- No painel, "Estudar" abre a escolha do curso (o último usado vem pré-selecionado) e inicia a contagem.
- O tempo continua correto se eu fechar a aba ou bloquear o celular e voltar depois.
- Com um cronômetro rodando, não consigo iniciar outro.
- Ao parar, a sessão é salva; se durou menos de 1 minuto, vejo um aviso e nada é salvo.

**HU03 — Anotar o que aprendi** (RF08)
Como estudante, quero escrever o que achei da aula logo depois de estudar.

- Ao parar o cronômetro, aparece um campo opcional de anotação com o botão "Pular".
- A anotação fica ligada ao módulo e pode ser editada depois na tela do curso.

**HU04 — Ver meu progresso** (RF09, RF12, RF13, RN06)
Como estudante, quero abrir o app e entender minha semana num olhar.

- O painel mostra horas da semana × meta, sequência de dias, % e situação de prazo ("no ritmo" / "atrasado") de cada curso ativo, um gráfico de horas por dia e o próximo bloco da agenda.
- Sem dados, cada cartão mostra um estado vazio que diz o que fazer primeiro.

**HU05 — Limitar cursos ativos** (RF11, RN01)
Como estudante, quero definir quantos cursos posso ter ativos, para não me dispersar.

- Com o limite em 2 e dois cursos ativos, ao ativar um terceiro vejo uma mensagem com as opções "Pausar outro curso" e "Deixar na fila".
- Sem limite configurado, nenhum bloqueio acontece.

**HU06 — Receber um plano semanal da IA** (RF16, RN09)
Como estudante, quero que a IA monte minha semana com base no meu tempo e nos meus prazos.

- Ao pedir o plano, vejo a proposta de blocos com a justificativa de cada curso.
- Posso aceitar tudo, editar ou descartar; nada muda na agenda sem eu aceitar.
- Se a IA falhar, vejo uma mensagem clara e a agenda atual continua igual.

**HU07 — Estudar em pomodoros** (RF17, RN11–RN13)
Como estudante, quero estudar em ciclos de foco e pausa para manter a concentração sem me cansar.

- Em "Estudar", escolho entre o modo Livre e o Pomodoro; o app lembra o último modo usado.
- No fim de cada fase, ouço um som e o celular vibra; a próxima fase começa sozinha se eu tiver ativado essa opção.
- A cada 4 pomodoros, a pausa é longa.
- Se eu interromper um pomodoro, ele não conta como concluído, mas os minutos de foco entram nas minhas horas.
- Ao encerrar, a sessão mostra quantos pomodoros concluí e só o tempo de foco.

## Telas e diretrizes de IHC

O app tem 7 telas, com navegação por barra inferior no celular e lateral no computador; o estilo é minimalista e focado.

| Tela | Conteúdo principal |
| --- | --- |
| Painel (inicial) | Cartões: horas da semana × meta, sequência de dias, cursos ativos com % e prazo, gráfico de horas por dia, próximo bloco da agenda; botão "Estudar" em destaque |
| Cursos | Lista por status (ativos, fila, pausados, concluídos); botão "Novo curso" |
| Detalhe do curso | Módulos com checkbox, % e ritmo, anotações por módulo, histórico de sessões |
| Agenda | Semana em colunas (desktop) ou dia a dia (celular); botão "Gerar plano com IA" |
| Sessões | Histórico com edição, exclusão e lançamento manual |
| Configurações | Meta semanal, limite de cursos ativos, mínimo do streak, durações do Pomodoro, lembretes, tema, exportar dados, excluir conta |
| Pomodoro | Tela de foco: anel com o tempo restante, fase atual (foco, pausa curta ou longa), os 4 ciclos, e botões para pausar, pular a pausa, interromper e encerrar a sessão |

**Heurísticas de Nielsen aplicadas:**

1. **Visibilidade do status do sistema:** barra fixa com o cronômetro rodando; carregamentos e salvamentos sempre sinalizados.
2. **Correspondência com o mundo real:** termos do estudante ("aula", "curso", "semana"), sem jargão técnico.
3. **Controle e liberdade:** "Desfazer" por alguns segundos após concluir módulo ou excluir sessão.
4. **Consistência e padrões:** um botão principal por tela, sempre na mesma posição e cor.
5. **Prevenção de erros:** pré-visualização na importação de aulas, confirmação antes de excluir, aviso de cronômetro esquecido.
6. **Reconhecimento em vez de memorização:** último curso usado pré-selecionado; cor de cada curso repetida em todas as telas.
7. **Flexibilidade e eficiência:** atalhos de teclado no desktop (ex.: espaço inicia ou pausa o cronômetro).
8. **Estética minimalista:** só o essencial em cada cartão; detalhes ficam a um toque.
9. **Ajuda a reconhecer e corrigir erros:** mensagens em português claro, dizendo o que houve e como resolver.
10. **Ajuda e documentação:** estados vazios que explicam o primeiro passo em cada tela.

**Validação:** protótipos das telas aprovados antes de codificar o front-end; depois da R1, teste de usabilidade com 3 tarefas (importar um curso, cronometrar uma sessão, achar o curso atrasado).

## Modelo conceitual de dados

São 10 entidades, todas ligadas ao usuário. O estado do cronômetro fica no servidor, e é por isso que ele sobrevive ao fechamento da aba (RF05).

| Entidade | Campos principais | Relações |
| --- | --- | --- |
| Usuario | nome, email, senhaHash, fusoHorario, tema | 1:1 Configuracao; 1:N Curso, SessaoEstudo, BlocoAgenda |
| Configuracao | metaHorasSemana, limiteCursosAtivos (opcional), streakMinimoMin, antecedenciaLembreteMin, focoMin, pausaCurtaMin, pausaLongaMin, ciclosAtePausaLonga, iniciarProximaFase | pertence a Usuario |
| Curso | nome, instituicao, link, cor, status, dataAlvo, posicaoFila | 1:N Modulo, SessaoEstudo |
| Modulo | titulo, ordem, concluidoEm | pertence a Curso; 1:N Anotacao |
| SessaoEstudo | inicio, fim, duracaoSeg (só foco), origem (cronometro, pomodoro ou manual), pomodorosConcluidos | pertence a Usuario e Curso; Modulo opcional |
| CronometroAtivo | iniciadoEm, pausadoEm, segundosPausados, modo, fase, cicloAtual | no máximo 1 por Usuario (RN02); aponta para Curso e Modulo |
| Anotacao | texto, criadaEm, atualizadaEm | pertence a Modulo; SessaoEstudo opcional |
| BlocoAgenda | diaSemana, horaInicio, duracaoMin, origem (manual ou IA) | pertence a Usuario e Curso |
| PlanoIA | semanaInicio, propostaJson, status (pendente, aceito, descartado) | pertence a Usuario; ao ser aceito, gera BlocoAgenda |
| AssinaturaPush | endpoint, chaves, dispositivo | pertence a Usuario |

## Arquitetura e stack

A arquitetura é um monólito em camadas: o app só fala com a API, e a chave da IA e as regras de negócio ficam no backend, onde são testadas.

```mermaid
flowchart LR
    app["App web (PWA)<br/>React + TypeScript"]
    subgraph api["API Spring Boot 4 · Java 21"]
        ctrl["Controllers REST<br/>JWT com Spring Security"]
        svc["Serviços de negócio<br/>Regras RN01 a RN10"]
        repo["Repositórios JPA<br/>Spring Data JPA + Flyway"]
        sched["Agendador de lembretes<br/>Web Push (VAPID)"]
        ctrl --> svc --> repo
    end
    gemini["API do Google Gemini<br/>Gera o plano semanal"]
    db[("PostgreSQL")]
    push["Serviço de push<br/>do navegador ou celular"]

    app -- REST --> ctrl
    svc --> gemini
    repo --> db
    sched --> push
    push -- notificação --> app
```

| Camada | Tecnologia |
| --- | --- |
| Backend | Java 21, Spring Boot 4, Spring Security (JWT), Spring Data JPA, Bean Validation |
| Banco de dados | PostgreSQL, com migrações Flyway |
| Front-end | React + TypeScript, Vite, Tailwind CSS, PWA com service worker |
| Testes | JUnit, Mockito e Testcontainers no backend; Vitest e Testing Library no front |
| Documentação da API | OpenAPI / Swagger (springdoc) |
| IA | Google Gemini API (camada gratuita), atrás de uma interface que permite trocar de provedor |
| Infraestrutura | Docker Compose no ambiente local, AWS em produção, GitHub Actions para CI |

## Plano de entregas

Cada funcionalidade vira um Pull Request que só entra na branch principal depois da revisão do product owner.

1. **R0 — Fundação:** estrutura do repositório, README, Docker Compose com PostgreSQL, CI no GitHub Actions, este documento e os protótipos das telas.
2. **R1 — MVP utilizável:** RF01 a RF10, mais o modo Pomodoro (RF17).
3. **R2 — Planejamento:** RF11 a RF14 (limite de cursos, metas, prazos e agenda).
4. **R3 — Lembretes e IA:** RF15 e RF16, mais o deploy na AWS.

Ordem dos Pull Requests na R1: autenticação → cursos → importação de módulos → cronômetro e sessões → modo Pomodoro → anotações → painel → tema e PWA.

## Premissas

- O código é escrito com assistência de IA (Claude) e revisado pelo product owner, um Pull Request por funcionalidade.
- No iOS, a notificação push só funciona com o app adicionado à tela inicial (limitação da Apple para PWAs).
- O plano por IA usa a camada gratuita do Gemini, que tem limites de uso, e nela o Google pode usar os dados enviados para melhorar seus produtos. Antes de abrir o app para outras pessoas, isso entra no aviso de privacidade ou o app passa para a camada paga.

## Dados iniciais (cursos do product owner)

| Curso | Instituição | Link |
| --- | --- | --- |
| CS50's Introduction to Computer Science | HarvardX (edX) | — |
| CS50's Introduction to Artificial Intelligence with Python | HarvardX (edX) | [edX](https://learning.edx.org/course/course-v1:HarvardX+CS50AI+1T2020/home) |
| CS50's Introduction to Databases with SQL | HarvardX (edX) | [edX](https://learning.edx.org/course/course-v1:HarvardX+CS50SQL+SQL/home) |
| Conceitos Básicos de Redes | Cisco Networking Academy | — |
