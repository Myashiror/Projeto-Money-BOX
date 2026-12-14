<h1 align="center">
  <img src="assets/img/icone-moneybox.svg" width="56" alt=""><br>
  MoneyBox
</h1>

<p align="center">
  <b>Controle financeiro na palma da sua mão.</b><br>
  Site institucional + aplicativo de banco digital, feitos com HTML, CSS e JavaScript puro.
</p>

<p align="center">
  <a href="https://myashiror.github.io/Projeto-Money-BOX/"><b>🔗 Ver demonstração ao vivo</b></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white" alt="CSS3">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black" alt="JavaScript">
  <img src="https://img.shields.io/badge/responsivo-mobile%20first-2f7d32?style=flat" alt="Responsivo">
  <img src="https://img.shields.io/badge/dependências-zero-1f5a1f?style=flat" alt="Zero dependências">
</p>

<p align="center">
  <img src="docs/img/home.png" alt="Página inicial do MoneyBox" width="900">
</p>

---

## Sobre o projeto

O **MoneyBox** é um banco digital fictício. O projeto começou como uma tela de apresentação estática e virou uma experiência completa: a pessoa conhece o produto no site, cria a conta num cadastro em etapas e usa um app bancário funcional, com saldo, Pix, cofrinhos e cartão.

Tudo roda no navegador, sem framework e sem servidor. Os dados ficam no `localStorage`, que faz o papel de um back-end simulado.

> **Teste rápido:** em **Entrar**, use `demo@moneybox.com` com a senha `123456`. Ou crie a sua própria conta em **Cadastre-se**.

## Telas

| Aplicativo (desktop) | Cadastro em etapas |
|---|---|
| <img src="docs/img/app.png" alt="Painel do app bancário"> | <img src="docs/img/cadastro.png" alt="Tela de cadastro"> |

<p align="center">
  <img src="docs/img/mobile.png" alt="App no celular: início, cofrinhos e cartão" width="900"><br>
  <sub>No celular o app ganha menu inferior e janelas que sobem de baixo, como num app nativo.</sub>
</p>

## Funcionalidades

**Site institucional**
- Hero animado, seção de recursos e passo a passo
- Simulador de economia com juros compostos, que atualiza enquanto você mexe nos controles
- Cartão 3D que acompanha o mouse, perguntas frequentes em acordeão e animações ao rolar a página

**Cadastro e login**
- Cadastro em 3 etapas com barra de progresso
- Validação de CPF pelos dígitos verificadores, idade mínima, e-mail único e celular
- Máscaras de CPF e telefone e medidor de força da senha
- Sessão salva no navegador: o app só abre para quem está logado

**Aplicativo bancário**
- **Início:** saldo com botão para ocultar valores, entradas e saídas dos últimos 30 dias, gráfico de gastos por categoria e últimas movimentações
- **Pix:** contatos recentes, tela de confirmação e comprovante com código de autenticação
- **Transferência (TED), pagamento de boleto, depósito com QR Code e recarga de celular**
- **Cofrinhos:** metas com ícone e barra de progresso, guardar e resgatar dinheiro, aviso quando a meta é atingida
- **Cartão:** vira com um clique para mostrar o verso, revela e copia o número, mostra fatura e limite, simula compras e permite bloquear o cartão
- **Extrato:** filtros por entrada e saída, busca e agrupamento por dia
- **Notificações e perfil:** central de notificações, chave Pix, reiniciar a demonstração e sair

## O que este projeto demonstra

- **JavaScript sem bibliotecas:** navegação entre telas por `hash` (estilo SPA), telas desenhadas a partir do estado e fluxos de várias etapas (formulário → confirmação → comprovante)
- **Camada de dados isolada** ([`storage.js`](assets/js/storage.js)): cadastro, sessão e persistência num só módulo, fácil de trocar por uma API real
- **Validação de formulários de verdade:** algoritmo de CPF, máscaras de entrada e mensagens de erro em cada campo
- **CSS organizado com variáveis de design** (cores, raios, sombras), Grid e Flexbox, e layout que se adapta do desktop ao celular
- **Acessibilidade:** HTML semântico, atributos `aria`, foco visível, navegação por teclado (Esc fecha janelas, Enter avança etapas) e respeito a `prefers-reduced-motion`
- **Identidade visual própria:** ícone, ilustrações e cartão desenhados em SVG a partir do logo do MoneyBox
- **Segurança básica no front-end:** todo texto digitado pelo usuário é escapado antes de aparecer na tela

## Como rodar

Não precisa instalar nada.

```bash
git clone https://github.com/Myashiror/Projeto-Money-BOX.git
```

Depois abra o `index.html` no navegador.

## Estrutura

```
├── index.html          # site institucional
├── cadastro.html       # cadastro em 3 etapas
├── login.html          # login
├── app.html            # aplicativo bancário
├── assets/
│   ├── css/            # base.css (design), site.css, app.css
│   ├── js/             # storage.js (dados), site.js, auth.js, app.js
│   └── img/            # logo, fundo e ilustrações SVG
└── docs/img/           # capturas de tela deste README
```

## Aviso

Projeto de estudo e portfólio. O MoneyBox não é um banco real e nenhuma operação movimenta dinheiro. As senhas são salvas no navegador apenas de forma simplificada, como demonstração.

## Autor

Feito por **Leonardo Barros**. [GitHub](https://github.com/Myashiror)
