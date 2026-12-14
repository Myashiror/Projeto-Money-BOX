/* ==========================================================
   MoneyBox — dados locais (simulação de backend com localStorage)
   Projeto demonstrativo: nada aqui é uma operação financeira real.
   ========================================================== */
(function () {
    "use strict";

    const CHAVE_USUARIOS = "mb_usuarios";
    const CHAVE_SESSAO = "mb_sessao";
    const PREFIXO_DADOS = "mb_dados_";

    const ler = (chave, padrao) => {
        try { return JSON.parse(localStorage.getItem(chave)) ?? padrao; }
        catch { return padrao; }
    };
    const gravar = (chave, valor) => localStorage.setItem(chave, JSON.stringify(valor));

    // Hash simples só para não guardar a senha em texto puro na demo.
    // Em um sistema real, a senha seria tratada no servidor.
    function hashSenha(senha) {
        let h = 5381;
        for (let i = 0; i < senha.length; i++) h = ((h << 5) + h + senha.charCodeAt(i)) >>> 0;
        return "h" + h.toString(16);
    }

    const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const numeroAleatorio = (digitos) => Array.from({ length: digitos }, () => Math.floor(Math.random() * 10)).join("");
    const diasAtras = (n, hora = 12) => {
        const d = new Date(); d.setDate(d.getDate() - n); d.setHours(hora, Math.floor(Math.random() * 59)); return d.toISOString();
    };

    function dadosIniciais(nome) {
        const primeiro = nome.split(" ")[0];
        const validade = new Date(); validade.setFullYear(validade.getFullYear() + 5);
        return {
            saldo: 2847.35,
            saldoOculto: false,
            transacoes: [
                { id: id(), tipo: "entrada", descricao: "Bônus de boas-vindas MoneyBox", categoria: "Bônus", valor: 50, data: diasAtras(0, 9) },
                { id: id(), tipo: "saida", descricao: "Mercado Bom Preço", categoria: "Mercado", valor: 186.4, data: diasAtras(1, 18) },
                { id: id(), tipo: "saida", descricao: "Pix para Ana Souza", categoria: "Pix", valor: 45, data: diasAtras(2, 13) },
                { id: id(), tipo: "saida", descricao: "Conta de luz", categoria: "Contas", valor: 132.9, data: diasAtras(3, 10) },
                { id: id(), tipo: "saida", descricao: "Restaurante Sabor Verde", categoria: "Alimentação", valor: 58.7, data: diasAtras(4, 20) },
                { id: id(), tipo: "entrada", descricao: "Salário", categoria: "Salário", valor: 3200, data: diasAtras(5, 8) },
                { id: id(), tipo: "saida", descricao: "Uber", categoria: "Transporte", valor: 23.5, data: diasAtras(6, 22) },
                { id: id(), tipo: "saida", descricao: "Streaming de música", categoria: "Lazer", valor: 21.9, data: diasAtras(7, 7) },
                { id: id(), tipo: "saida", descricao: "Farmácia Saúde+", categoria: "Saúde", valor: 64.25, data: diasAtras(9, 16) },
                { id: id(), tipo: "saida", descricao: "Guardado no cofrinho Reserva", categoria: "Cofrinho", valor: 200, data: diasAtras(10, 9) },
                { id: id(), tipo: "saida", descricao: "Posto Ipê", categoria: "Transporte", valor: 150, data: diasAtras(12, 17) },
                { id: id(), tipo: "entrada", descricao: "Pix de " + primeiro + " (outra conta)", categoria: "Pix", valor: 400, data: diasAtras(14, 11) },
            ],
            cofrinhos: [
                { id: id(), nome: "Reserva de emergência", emoji: "💰", meta: 10000, guardado: 4200 },
                { id: id(), nome: "Viagem dos sonhos", emoji: "✈️", meta: 4500, guardado: 3240 },
                { id: id(), nome: "Notebook novo", emoji: "💻", meta: 5000, guardado: 850 },
            ],
            cartao: {
                numero: "5" + numeroAleatorio(15),
                validade: String(validade.getMonth() + 1).padStart(2, "0") + "/" + String(validade.getFullYear()).slice(2),
                cvv: numeroAleatorio(3),
                bloqueado: false,
                limite: 2500,
                usado: 642.8,
                compraOnline: true,
                aproximacao: true,
            },
            contatos: [
                { nome: "Ana Souza", chave: "ana.souza@email.com" },
                { nome: "Carlos Lima", chave: "(11) 98888-7777" },
                { nome: "Mariana Rocha", chave: "123.456.789-00" },
            ],
            notificacoes: [
                { id: id(), texto: "Bem-vindo(a) ao MoneyBox, " + primeiro + "! Você ganhou R$ 50,00 de bônus. 🎉", lida: false, data: diasAtras(0, 9) },
                { id: id(), texto: "Seu cofrinho Viagem dos sonhos já está em 72% da meta.", lida: false, data: diasAtras(1, 10) },
                { id: id(), texto: "Cartão virtual disponível para compras online.", lida: true, data: diasAtras(3, 15) },
            ],
        };
    }

    const MB = {
        hashSenha,
        id,

        usuarios: () => ler(CHAVE_USUARIOS, []),

        buscarUsuario(email) {
            return this.usuarios().find(u => u.email === email.trim().toLowerCase());
        },

        cadastrar(dados) {
            const usuarios = this.usuarios();
            const email = dados.email.trim().toLowerCase();
            if (usuarios.some(u => u.email === email)) throw new Error("Já existe uma conta com este e-mail.");
            const usuario = {
                nome: dados.nome.trim(),
                email,
                cpf: dados.cpf,
                telefone: dados.telefone,
                nascimento: dados.nascimento,
                senhaHash: hashSenha(dados.senha),
                agencia: "0001",
                conta: numeroAleatorio(7) + "-" + numeroAleatorio(1),
                criadoEm: new Date().toISOString(),
            };
            usuarios.push(usuario);
            gravar(CHAVE_USUARIOS, usuarios);
            gravar(PREFIXO_DADOS + email, dadosIniciais(usuario.nome));
            return usuario;
        },

        entrar(email, senha) {
            const u = this.buscarUsuario(email);
            if (!u || u.senhaHash !== hashSenha(senha)) throw new Error("E-mail ou senha incorretos.");
            gravar(CHAVE_SESSAO, { email: u.email, desde: Date.now() });
            return u;
        },

        sair() { localStorage.removeItem(CHAVE_SESSAO); },

        usuarioLogado() {
            const s = ler(CHAVE_SESSAO, null);
            return s ? this.buscarUsuario(s.email) : null;
        },

        dados(email) { return ler(PREFIXO_DADOS + email, null); },
        salvarDados(email, dados) { gravar(PREFIXO_DADOS + email, dados); },
        reiniciarDados(usuario) {
            const d = dadosIniciais(usuario.nome);
            gravar(PREFIXO_DADOS + usuario.email, d);
            return d;
        },

        // Conta de demonstração para testar sem se cadastrar
        garantirContaDemo() {
            if (!this.buscarUsuario("demo@moneybox.com")) {
                this.cadastrar({
                    nome: "Visitante MoneyBox", email: "demo@moneybox.com", cpf: "000.000.000-00",
                    telefone: "(00) 00000-0000", nascimento: "2000-01-01", senha: "123456",
                });
            }
        },

        // ---------- Formatação ----------
        moeda: (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),

        toast(msg, tipo = "") {
            let area = document.querySelector(".toast-area");
            if (!area) {
                area = document.createElement("div");
                area.className = "toast-area";
                area.setAttribute("role", "status");
                area.setAttribute("aria-live", "polite");
                document.body.appendChild(area);
            }
            const t = document.createElement("div");
            t.className = "toast " + tipo;
            t.textContent = msg;
            area.appendChild(t);
            setTimeout(() => t.remove(), 3100);
        },
    };

    window.MB = MB;
})();
