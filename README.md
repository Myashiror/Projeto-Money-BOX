# MoneyBox

**Controle financeiro na palma da sua mão.**

MoneyBox é um site + aplicativo bancário **demonstrativo** feito com HTML, CSS e JavaScript puro (sem frameworks, sem servidor). Tem página institucional, cadastro em etapas, login e um app bancário interativo com saldo, Pix, transferências, boletos, cofrinhos (metas de economia) e cartão.

> ⚠️ Projeto de estudo: nenhuma operação financeira é real. Os dados ficam salvos só no `localStorage` do seu navegador.

## Como usar

1. Baixe ou clone o repositório.
2. Abra o arquivo `index.html` no navegador (duplo clique já funciona).
3. Clique em **Cadastre-se** para criar sua conta, ou em **Entrar** e use a conta de demonstração:
   - E-mail: `demo@moneybox.com`
   - Senha: `123456`

## Páginas

| Arquivo | O que é |
|---|---|
| `index.html` | Site institucional: hero, recursos, passo a passo, simulador de economia, cartão 3D, FAQ |
| `cadastro.html` | Cadastro em 3 etapas com validação (CPF, idade, e-mail, celular, força da senha) |
| `login.html` | Login, com botão para preencher a conta demo |
| `app.html` | Aplicativo bancário (só abre com sessão ativa) |

## O que dá para fazer no app

- **Início:** saldo (com botão de ocultar valores), entradas/saídas dos últimos 30 dias, gráfico de gastos por categoria, últimas movimentações e resumo dos cofrinhos.
- **Pix:** contatos recentes, chave, valor, confirmação e comprovante.
- **Transferir (TED), Pagar boleto** (com leitura de boleto de exemplo), **Depositar** (gera Pix de cobrança e simula o recebimento) e **Recarga de celular**.
- **Cofrinhos:** criar metas com ícone, guardar, resgatar e excluir; aviso quando a meta é atingida.
- **Cartão:** cartão que vira ao clicar, mostrar/copiar dados, fatura e limite, pagar fatura, simular compra, bloquear, compras online e aproximação.
- **Extrato:** filtros (todas/entradas/saídas) e busca, agrupado por dia.
- **Perfil:** dados da conta, copiar chave Pix, reiniciar a demonstração e sair.
- Notificações, comprovantes com código de autenticação, layout responsivo (no celular vira app com menu inferior e telas que sobem de baixo).

## Estrutura

```
MoneyBox/
├── index.html
├── cadastro.html
├── login.html
├── app.html
└── assets/
    ├── css/
    │   ├── base.css      # cores, botões, formulários (compartilhado)
    │   ├── site.css      # site institucional + cadastro/login
    │   └── app.css       # aplicativo bancário
    ├── js/
    │   ├── storage.js    # "backend" simulado com localStorage
    │   ├── site.js       # menu, animações, simulador, cartão 3D
    │   ├── auth.js       # cadastro e login
    │   └── app.js        # telas e operações do app
    └── img/
        ├── logo-moneybox.png
        ├── fundo-moneybox.png
        ├── icone-moneybox.svg
        ├── ilustracao-cofre.svg
        ├── ilustracao-pix.svg
        ├── ilustracao-metas.svg
        ├── ilustracao-seguranca.svg
        └── cartao-moneybox.svg
```

## Tecnologias

- HTML5
- CSS3 (Grid, Flexbox, animações, responsivo)
- JavaScript (sem bibliotecas)
- Fonte Poppins (Google Fonts)

## Contribuindo

Contribuições são bem-vindas! Abra um pull request.

---

Divirta-se explorando o MoneyBox! 🌱
