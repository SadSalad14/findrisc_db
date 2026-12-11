# FindRisc — Aplicativo de Saúde Preventiva

Projeto acadêmico em grupo, desenvolvido durante o curso de Análise e Desenvolvimento de Sistemas da UNINASSAU, voltado à prevenção do diabetes tipo 2.

## Sobre o projeto

O aplicativo calcula o risco de desenvolvimento de diabetes tipo 2 por meio do método científico FINDRISC, que considera fatores como histórico familiar e de saúde, prática de exercícios, índice de massa corporal (IMC) e circunferência da cintura. A partir do resultado, uma inteligência artificial explica ao usuário, em linguagem acessível, os fatores por trás da pontuação obtida e o que pode ser feito para reduzi-la.

O usuário pode acompanhar a evolução das suas avaliações ao longo do tempo, com histórico e estatísticas, além de recursos complementares como contador de passos.

## Arquitetura

O projeto segue a mesma arquitetura do Descarte Consciente, com propósito completamente diferente: o aplicativo móvel nunca acessa diretamente o banco de dados nem a inteligência artificial. Todas as operações passam pelo servidor, que concentra autenticação, regras de negócio e integrações externas.

- `mobile/` — aplicativo em React Native (Expo), com telas de login, cálculo de risco, estatísticas e onboarding.
- `backend/` — servidor em Python e Flask, publicado no Render, responsável pela autenticação com JWT, pelo cálculo e registro das avaliações e pela integração com a LLM via Groq.
- `database/` — schema do banco de dados PostgreSQL, hospedado no Supabase, com as tabelas de usuários e avaliações.
- `docs/` — documentação do método FINDRISC utilizada como referência.

As senhas são armazenadas com hash, e as credenciais de acesso ao banco e à IA são lidas de variáveis de ambiente, nunca do código-fonte.

## Tecnologias

React Native (Expo) · Python · Flask · PostgreSQL (Supabase) · JWT · Groq API · Render
