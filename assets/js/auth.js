/* ==========================================================
   MoneyBox — cadastro e login
   ========================================================== */
(function () {
    "use strict";

    // ---------- Utilidades ----------
    const $ = (s, el = document) => el.querySelector(s);

    function marcarErro(input, msg) {
        const campo = input.closest(".campo");
        campo.classList.toggle("invalido", !!msg);
        const span = campo.querySelector(".erro");
        if (span) span.textContent = msg || "";
        return !msg;
    }

    const mascaraCPF = (v) => v.replace(/\D/g, "").slice(0, 11)
        .replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
    const mascaraTel = (v) => v.replace(/\D/g, "").slice(0, 11)
        .replace(/^(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d{1,4})$/, "$1-$2");

    function cpfValido(cpf) {
        const n = cpf.replace(/\D/g, "");
        if (n.length !== 11 || /^(\d)\1+$/.test(n)) return false;
        for (let t = 9; t < 11; t++) {
            let soma = 0;
            for (let i = 0; i < t; i++) soma += Number(n[i]) * (t + 1 - i);
            if (((soma * 10) % 11) % 10 !== Number(n[t])) return false;
        }
        return true;
    }

    // Mostrar/ocultar senha
    document.querySelectorAll(".ver-senha").forEach(btn => btn.addEventListener("click", () => {
        const input = btn.previousElementSibling;
        const mostrar = input.type === "password";
        input.type = mostrar ? "text" : "password";
        btn.textContent = mostrar ? "🙈" : "👁";
        btn.setAttribute("aria-label", mostrar ? "Ocultar senha" : "Mostrar senha");
    }));

    // ======================================================
    // CADASTRO
    // ======================================================
    const formCad = $("#form-cadastro");
    if (formCad) {
        let etapa = 1;
        const legendas = ["Seus dados", "Contato", "Segurança"];
        const cpf = $("#cpf"), tel = $("#telefone"), senha = $("#senha");

        cpf.addEventListener("input", () => { cpf.value = mascaraCPF(cpf.value); });
        tel.addEventListener("input", () => { tel.value = mascaraTel(tel.value); });

        senha.addEventListener("input", () => {
            const s = senha.value;
            let pontos = 0;
            if (s.length >= 6) pontos++;
            if (s.length >= 10) pontos++;
            if (/[A-Z]/.test(s) && /[a-z]/.test(s)) pontos++;
            if (/\d/.test(s)) pontos++;
            if (/[^A-Za-z0-9]/.test(s)) pontos++;
            const niveis = [
                ["0%", "#c62828", "Use letras, números e símbolos."],
                ["25%", "#c62828", "Senha fraca"],
                ["50%", "#ef8f00", "Senha razoável"],
                ["75%", "#7cb342", "Senha boa"],
                ["90%", "#2e7d32", "Senha forte"],
                ["100%", "#1f5a1f", "Senha muito forte 💪"],
            ];
            const [w, cor, txt] = niveis[s ? pontos : 0];
            $("#forca-barra").style.width = w;
            $("#forca-barra").style.background = cor;
            $("#forca-txt").textContent = txt;
        });

        function validarEtapa(n) {
            let ok = true;
            if (n === 1) {
                const nome = $("#nome").value.trim();
                ok = marcarErro($("#nome"), nome.split(/\s+/).length < 2 ? "Informe nome e sobrenome." : "") && ok;
                ok = marcarErro(cpf, cpfValido(cpf.value) ? "" : "CPF inválido.") && ok;
                const nasc = $("#nascimento").value;
                let msg = "";
                if (!nasc) msg = "Informe sua data de nascimento.";
                else {
                    const idade = (Date.now() - new Date(nasc)) / (365.25 * 864e5);
                    if (idade < 18) msg = "É preciso ter 18 anos ou mais.";
                    else if (idade > 120) msg = "Data inválida.";
                }
                ok = marcarErro($("#nascimento"), msg) && ok;
            }
            if (n === 2) {
                const email = $("#email").value.trim();
                let msg = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "" : "E-mail inválido.";
                if (!msg && MB.buscarUsuario(email)) msg = "Já existe uma conta com este e-mail.";
                ok = marcarErro($("#email"), msg) && ok;
                ok = marcarErro(tel, tel.value.replace(/\D/g, "").length === 11 ? "" : "Celular inválido.") && ok;
            }
            if (n === 3) {
                ok = marcarErro(senha, senha.value.length >= 6 ? "" : "A senha precisa ter ao menos 6 caracteres.") && ok;
                ok = marcarErro($("#senha2"), $("#senha2").value === senha.value && senha.value ? "" : "As senhas não coincidem.") && ok;
                const termos = $("#termos").checked;
                $("#erro-termos").textContent = termos ? "" : "Você precisa aceitar os termos.";
                ok = termos && ok;
            }
            if (!ok) formCad.querySelector(`.etapa[data-etapa="${n}"] .invalido input`)?.focus();
            return ok;
        }

        function irPara(n) {
            etapa = n;
            formCad.querySelectorAll(".etapa").forEach(f => f.classList.toggle("ativa", Number(f.dataset.etapa) === n));
            formCad.querySelectorAll(".etapas span").forEach((s, i) => s.classList.toggle("ativa", i < n));
            $("#etapa-legenda").textContent = `Etapa ${n} de 3 · ${legendas[n - 1]}`;
            formCad.querySelector(`.etapa[data-etapa="${n}"] input`)?.focus();
        }

        formCad.addEventListener("click", (e) => {
            if (e.target.matches("[data-proxima]") && validarEtapa(etapa)) irPara(etapa + 1);
            if (e.target.matches("[data-anterior]")) irPara(etapa - 1);
        });

        // Enter avança de etapa em vez de enviar
        formCad.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && etapa < 3 && e.target.tagName === "INPUT") {
                e.preventDefault();
                if (validarEtapa(etapa)) irPara(etapa + 1);
            }
        });

        formCad.addEventListener("submit", (e) => {
            e.preventDefault();
            if (!validarEtapa(3)) return;
            const btn = formCad.querySelector("[type=submit]");
            btn.disabled = true;
            btn.textContent = "Criando conta…";
            setTimeout(() => {
                try {
                    const u = MB.cadastrar({
                        nome: $("#nome").value, cpf: cpf.value, nascimento: $("#nascimento").value,
                        email: $("#email").value, telefone: tel.value, senha: senha.value,
                    });
                    MB.entrar(u.email, senha.value);
                    formCad.hidden = true;
                    $("#sucesso").hidden = false;
                    $("#sucesso-nome").textContent = u.nome.split(" ")[0];
                    $("#sucesso-conta").textContent = `Agência ${u.agencia} · Conta ${u.conta}`;
                } catch (err) {
                    MB.toast(err.message, "erro");
                    btn.disabled = false;
                    btn.textContent = "Criar minha conta";
                }
            }, 900);
        });
    }

    // ======================================================
    // LOGIN
    // ======================================================
    const formLogin = $("#form-login");
    if (formLogin) {
        MB.garantirContaDemo();
        if (MB.usuarioLogado()) location.href = "app.html";

        $("#usar-demo").addEventListener("click", () => {
            $("#login-email").value = "demo@moneybox.com";
            $("#login-senha").value = "123456";
        });

        formLogin.addEventListener("submit", (e) => {
            e.preventDefault();
            const email = $("#login-email"), senha = $("#login-senha");
            let ok = marcarErro(email, email.value.trim() ? "" : "Informe seu e-mail.");
            ok = marcarErro(senha, senha.value ? "" : "Informe sua senha.") && ok;
            if (!ok) return;
            const btn = formLogin.querySelector("[type=submit]");
            btn.disabled = true;
            btn.textContent = "Entrando…";
            setTimeout(() => {
                try {
                    MB.entrar(email.value, senha.value);
                    location.href = "app.html";
                } catch (err) {
                    marcarErro(senha, err.message);
                    btn.disabled = false;
                    btn.textContent = "Entrar";
                }
            }, 600);
        });
    }
})();
