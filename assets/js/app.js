/* ==========================================================
   MoneyBox — aplicativo bancário (simulação)
   Tudo é salvo no localStorage do navegador: nenhum dinheiro real é movimentado.
   ========================================================== */
(function () {
    "use strict";

    const usuario = MB.usuarioLogado();
    if (!usuario) return; // o <head> já redireciona para o login

    let dados = MB.dados(usuario.email) || MB.reiniciarDados(usuario);
    let viewAtual = "inicio";
    let filtroExtrato = "todas";
    let buscaExtrato = "";

    // ---------- Utilidades ----------
    const $ = (s, el = document) => el.querySelector(s);
    const $$ = (s, el = document) => [...el.querySelectorAll(s)];
    const moeda = MB.moeda;
    const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const dinheiro = (v, sinal = "") => `<span class="dinheiro">${sinal}${moeda(v)}</span>`;
    const iniciais = (nome) => nome.split(" ").filter(Boolean).slice(0, 2).map(p => p[0]).join("").toUpperCase();
    const primeiroNome = usuario.nome.split(" ")[0];
    const lerValor = (input) => Number(input.value.replace(/\D/g, "")) / 100;
    const totalCofres = () => dados.cofrinhos.reduce((s, c) => s + c.guardado, 0);
    const codigoAut = () => Array.from({ length: 4 }, () => Math.random().toString(16).slice(2, 10).toUpperCase()).join("-");

    const ICONES = {
        Pix: "⚡", Transferência: "🏦", Boleto: "🧾", Depósito: "📥", Cofrinho: "🌱", Recarga: "📱",
        Mercado: "🛒", Alimentação: "🍽️", Transporte: "🚗", Contas: "💡", Lazer: "🎧", Saúde: "💊",
        Salário: "💼", Bônus: "🎁", Cartão: "💳", Outros: "•",
    };

    function salvar() {
        MB.salvarDados(usuario.email, dados);
        atualizarTopo();
        render(viewAtual, false);
    }

    function registrar({ tipo, descricao, categoria, valor }) {
        dados.saldo = Math.round((dados.saldo + (tipo === "entrada" ? valor : -valor)) * 100) / 100;
        dados.transacoes.unshift({ id: MB.id(), tipo, descricao, categoria, valor, data: new Date().toISOString() });
    }

    function notificar(texto) {
        dados.notificacoes.unshift({ id: MB.id(), texto, lida: false, data: new Date().toISOString() });
    }

    function formatarData(iso, comHora = false) {
        const d = new Date(iso);
        const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
        const dia = new Date(d); dia.setHours(0, 0, 0, 0);
        const diff = Math.round((hoje - dia) / 864e5);
        const hora = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
        let txt = diff === 0 ? "Hoje" : diff === 1 ? "Ontem" : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
        return comHora ? `${txt}, ${hora}` : txt;
    }

    // ======================================================
    // TOPO (saudação, olho, notificações, sair)
    // ======================================================
    function atualizarTopo() {
        const h = new Date().getHours();
        $("#saudacao-txt").textContent = h < 12 ? "Bom dia," : h < 18 ? "Boa tarde," : "Boa noite,";
        $("#nome-usuario").textContent = primeiroNome;
        $("#avatar").textContent = iniciais(usuario.nome);
        document.body.classList.toggle("ocultar-valores", dados.saldoOculto);
        $("#btn-olho").textContent = dados.saldoOculto ? "🙈" : "👁";
        $("#btn-olho").setAttribute("aria-label", dados.saldoOculto ? "Mostrar valores" : "Ocultar valores");

        const naoLidas = dados.notificacoes.filter(n => !n.lida).length;
        $("#badge-notif").hidden = naoLidas === 0;
        $("#badge-notif").textContent = naoLidas;
        $("#lista-notif").innerHTML = dados.notificacoes.length
            ? dados.notificacoes.slice(0, 20).map(n => `<li class="${n.lida ? "" : "nova"}">${esc(n.texto)}<small>${formatarData(n.data, true)}</small></li>`).join("")
            : `<li>Nenhuma notificação.</li>`;
    }

    $("#btn-olho").addEventListener("click", () => {
        dados.saldoOculto = !dados.saldoOculto;
        MB.salvarDados(usuario.email, dados);
        atualizarTopo();
    });

    const painelNotif = $("#notif-painel");
    $("#btn-notif").addEventListener("click", (e) => {
        e.stopPropagation();
        painelNotif.hidden = !painelNotif.hidden;
        $("#btn-notif").setAttribute("aria-expanded", !painelNotif.hidden);
    });
    $("#ler-todas").addEventListener("click", () => {
        dados.notificacoes.forEach(n => n.lida = true);
        MB.salvarDados(usuario.email, dados);
        atualizarTopo();
    });
    document.addEventListener("click", (e) => {
        if (!painelNotif.hidden && !e.target.closest(".notif-wrap")) painelNotif.hidden = true;
    });

    function sair() {
        MB.sair();
        location.href = "index.html";
    }
    $("#btn-sair").addEventListener("click", () => {
        if (confirm("Deseja sair da sua conta MoneyBox?")) sair();
    });

    // ======================================================
    // NAVEGAÇÃO
    // ======================================================
    $$(".nav-app button").forEach(b => b.addEventListener("click", () => irPara(b.dataset.view)));

    function irPara(view) {
        location.hash = view;
    }
    window.addEventListener("hashchange", () => render(location.hash.slice(1) || "inicio"));

    function render(view, animar = true) {
        if (!VIEWS[view]) view = "inicio";
        viewAtual = view;
        $$(".nav-app button").forEach(b => b.classList.toggle("ativo", b.dataset.view === view));
        const main = $("#view");
        main.innerHTML = VIEWS[view]();
        if (animar) {
            main.style.animation = "none"; void main.offsetWidth; main.style.animation = "";
            window.scrollTo(0, 0);
        }
        DEPOIS[view]?.(main);
    }

    // ======================================================
    // VIEWS
    // ======================================================
    function itemTx(t) {
        const ent = t.tipo === "entrada";
        return `<li class="tx">
            <span class="ic" aria-hidden="true">${ICONES[t.categoria] || "•"}</span>
            <span class="info"><strong>${esc(t.descricao)}</strong><small>${esc(t.categoria)} · ${formatarData(t.data, true)}</small></span>
            <span class="valor ${ent ? "ent" : ""}">${dinheiro(t.valor, ent ? "+ " : "− ")}</span>
        </li>`;
    }

    function gastosPorCategoria() {
        const limite = Date.now() - 30 * 864e5;
        const mapa = {};
        dados.transacoes
            .filter(t => t.tipo === "saida" && t.categoria !== "Cofrinho" && new Date(t.data) >= limite)
            .forEach(t => { mapa[t.categoria] = (mapa[t.categoria] || 0) + t.valor; });
        let lista = Object.entries(mapa).sort((a, b) => b[1] - a[1]);
        if (lista.length > 6) {
            const outros = lista.slice(5).reduce((s, [, v]) => s + v, 0);
            lista = [...lista.slice(0, 5), ["Outros", outros]];
        }
        return lista;
    }

    function resumoMes() {
        const limite = Date.now() - 30 * 864e5;
        let ent = 0, sai = 0;
        dados.transacoes.filter(t => new Date(t.data) >= limite && t.categoria !== "Cofrinho")
            .forEach(t => t.tipo === "entrada" ? ent += t.valor : sai += t.valor);
        return { ent, sai };
    }

    const VIEWS = {
        inicio() {
            const { ent, sai } = resumoMes();
            const gastos = gastosPorCategoria();
            const max = Math.max(...gastos.map(g => g[1]), 1);
            const total = gastos.reduce((s, g) => s + g[1], 0);
            return `
            <section class="saldo-card" aria-label="Saldo">
                <small>Saldo disponível</small>
                <strong class="saldo-valor">${dinheiro(dados.saldo)}</strong>
                <div class="saldo-linha">
                    <div><small>Guardado nos cofrinhos</small><b>${dinheiro(totalCofres())}</b></div>
                    <div><small>Fatura do cartão</small><b>${dinheiro(dados.cartao.usado)}</b></div>
                    <div><small>Agência · Conta</small><b>${usuario.agencia} · ${usuario.conta}</b></div>
                </div>
            </section>

            <div class="acoes">
                <button class="acao" data-acao="pix"><span class="ic">⚡</span>Pix</button>
                <button class="acao" data-acao="transferir"><span class="ic">🏦</span>Transferir</button>
                <button class="acao" data-acao="pagar"><span class="ic">🧾</span>Pagar</button>
                <button class="acao" data-acao="depositar"><span class="ic">📥</span>Depositar</button>
                <button class="acao" data-acao="guardar"><span class="ic">🌱</span>Guardar</button>
                <button class="acao" data-acao="recarga"><span class="ic">📱</span>Recarga</button>
            </div>

            <div class="resumo">
                <div class="painel"><span class="seta ent">↓</span><div><small>Entradas (30 dias)</small><b>${dinheiro(ent)}</b></div></div>
                <div class="painel"><span class="seta sai">↑</span><div><small>Saídas (30 dias)</small><b>${dinheiro(sai)}</b></div></div>
            </div>

            <div class="grade-inicio">
                <section class="painel">
                    <div class="painel-cab"><h2>Últimas movimentações</h2><button class="link-btn" data-ir="extrato">Ver extrato →</button></div>
                    <ul class="lista-tx">${dados.transacoes.slice(0, 6).map(itemTx).join("") || `<li class="vazio">Nenhuma movimentação ainda.</li>`}</ul>
                </section>
                <div style="display:flex;flex-direction:column;gap:1.5rem">
                    <section class="painel">
                        <div class="painel-cab"><h2>Gastos por categoria</h2><small style="color:var(--texto-2)">últimos 30 dias</small></div>
                        ${gastos.length ? `<ul class="graf-barras" aria-label="Gastos por categoria nos últimos 30 dias">
                            ${gastos.map(([cat, v]) => `<li data-tip="${esc(cat)}: ${moeda(v)} · ${Math.round(v / total * 100)}% dos gastos" aria-label="${esc(cat)}: ${moeda(v)}">
                                <span class="rot">${ICONES[cat] || "•"} ${esc(cat)}</span>
                                <span class="trilho"><span class="preench" data-w="${(v / max) * 100}"></span></span>
                                <span class="val">${dinheiro(v)}</span>
                            </li>`).join("")}
                        </ul>` : `<p class="vazio">Sem gastos nos últimos 30 dias. 🌿</p>`}
                    </section>
                    <section class="painel">
                        <div class="painel-cab"><h2>Meus cofrinhos</h2><button class="link-btn" data-ir="cofrinhos">Ver todos →</button></div>
                        <div class="mini-cofres">
                            ${dados.cofrinhos.slice(0, 3).map(c => {
                                const p = Math.min(100, c.guardado / c.meta * 100);
                                return `<div class="mini-cofre">
                                    <span class="emoji">${c.emoji}</span>
                                    <div class="linha"><b>${esc(c.nome)}</b><span>${Math.round(p)}%</span></div>
                                    <div class="progresso"><span style="width:${p}%"></span></div>
                                </div>`;
                            }).join("") || `<p class="vazio">Crie seu primeiro cofrinho!</p>`}
                        </div>
                    </section>
                </div>
            </div>`;
        },

        extrato() {
            return `
            <h1>Extrato</h1>
            <div class="filtros">
                <button class="chip ${filtroExtrato === "todas" ? "ativo" : ""}" data-filtro="todas">Todas</button>
                <button class="chip ${filtroExtrato === "entrada" ? "ativo" : ""}" data-filtro="entrada">Entradas</button>
                <button class="chip ${filtroExtrato === "saida" ? "ativo" : ""}" data-filtro="saida">Saídas</button>
                <input class="busca" type="search" placeholder="🔍 Buscar movimentação" value="${esc(buscaExtrato)}" aria-label="Buscar movimentação">
            </div>
            <section class="painel" id="lista-extrato">${listaExtrato()}</section>`;
        },

        cofrinhos() {
            return `
            <div class="cofre-topo">
                <img src="assets/img/ilustracao-cofre.svg" alt="">
                <div><small>Total guardado</small><strong>${dinheiro(totalCofres())}</strong><small>Rendendo 102% do CDI (simulação)</small></div>
                <button class="btn btn-claro" data-acao="novoCofrinho">+ Novo cofrinho</button>
            </div>
            <div class="grade-cofres">
                ${dados.cofrinhos.map(c => {
                    const p = Math.min(100, c.guardado / c.meta * 100);
                    const ok = c.guardado >= c.meta;
                    return `<article class="painel cofre ${ok ? "concluido" : ""}">
                        <div class="cofre-cab">
                            <span class="emoji">${c.emoji}</span>
                            <div style="flex:1;min-width:0"><strong>${esc(c.nome)}</strong><small>${ok ? "🏆 Meta alcançada!" : `Faltam ${moeda(c.meta - c.guardado)}`}</small></div>
                            <button class="icone-btn" data-excluir="${c.id}" aria-label="Excluir cofrinho ${esc(c.nome)}" title="Excluir">🗑</button>
                        </div>
                        <div class="progresso" role="progressbar" aria-valuenow="${Math.round(p)}" aria-valuemin="0" aria-valuemax="100"><span style="width:${p}%"></span></div>
                        <div class="cofre-valores"><b>${dinheiro(c.guardado)}</b><span style="color:var(--texto-2)">meta ${dinheiro(c.meta)}</span></div>
                        <div class="cofre-botoes">
                            <button class="btn btn-primario" data-acao="guardar" data-cofre="${c.id}">Guardar</button>
                            <button class="btn btn-contorno" data-acao="resgatar" data-cofre="${c.id}" ${c.guardado <= 0 ? "disabled" : ""}>Resgatar</button>
                        </div>
                    </article>`;
                }).join("")}
                <button class="cofre-novo" data-acao="novoCofrinho"><div><span>＋</span>Criar cofrinho</div></button>
            </div>`;
        },

        cartao() {
            const c = dados.cartao;
            const num = c.numero.replace(/(\d{4})/g, "$1 ").trim();
            const pLim = Math.min(100, c.usado / c.limite * 100);
            return `
            <h1>Meu cartão</h1>
            <div class="grade-cartao">
                <div>
                    <div class="cartao-flip ${c.bloqueado ? "cartao-bloqueado" : ""}" id="cartao-flip" role="button" tabindex="0" aria-label="Virar cartão para ver o código de segurança">
                        ${c.bloqueado ? `<span class="selo-bloq">🔒 Bloqueado</span>` : ""}
                        <div class="inner">
                            <div class="cartao-face cartao-frente">
                                <img src="assets/img/cartao-moneybox.svg" alt="">
                                <span class="num" id="num-cartao">•••• •••• •••• ${c.numero.slice(-4)}</span>
                                <div class="dados">
                                    <div><small>Nome</small><b>${esc(usuario.nome.split(" ").slice(0, 2).join(" "))}</b></div>
                                    <div><small>Validade</small><b>${c.validade}</b></div>
                                </div>
                            </div>
                            <div class="cartao-face cartao-verso">
                                <div class="tarja"></div>
                                <div class="assin"><div></div><span id="cvv">•••</span></div>
                                <p>Cartão MoneyBox · uso pessoal e intransferível. Em caso de perda, bloqueie pelo app.</p>
                            </div>
                        </div>
                    </div>
                    <p class="dica-flip">Toque no cartão para virar</p>
                    <div class="botoes-modal" style="max-width:420px;margin:1rem auto 0">
                        <button class="btn btn-contorno" id="mostrar-dados">👁 Mostrar dados</button>
                        <button class="btn btn-contorno" id="copiar-num">📋 Copiar número</button>
                    </div>
                    <span hidden id="num-completo">${num}</span>
                </div>
                <div style="display:flex;flex-direction:column;gap:1.5rem">
                    <section class="painel">
                        <div class="painel-cab"><h2>Fatura atual</h2><button class="link-btn" data-acao="ajustarLimite">Ajustar limite</button></div>
                        <strong style="font-size:1.8rem">${dinheiro(c.usado)}</strong>
                        <div class="limite-barra"><span style="width:${pLim}%"></span></div>
                        <div class="cofre-valores"><span>Limite disponível: <b>${dinheiro(c.limite - c.usado)}</b></span><span style="color:var(--texto-2)">Total ${dinheiro(c.limite)}</span></div>
                        <div class="botoes-modal" style="margin-top:1rem">
                            <button class="btn btn-primario" data-acao="pagarFatura" ${c.usado <= 0 ? "disabled" : ""}>Pagar fatura</button>
                            <button class="btn btn-contorno" data-acao="compra" ${c.bloqueado ? "disabled" : ""}>Simular compra</button>
                        </div>
                    </section>
                    <section class="painel">
                        <h2 style="font-size:1.1rem">Configurações</h2>
                        ${opcao("bloqueado", "Bloquear cartão", "Bloqueio temporário, desfaça quando quiser.", c.bloqueado, true)}
                        ${opcao("compraOnline", "Compras online", "Permitir compras na internet.", c.compraOnline)}
                        ${opcao("aproximacao", "Pagamento por aproximação", "Pagar encostando o cartão na maquininha.", c.aproximacao)}
                    </section>
                </div>
            </div>`;
        },

        perfil() {
            return `
            <div class="painel">
                <div class="perfil-cab">
                    <div class="avatar">${iniciais(usuario.nome)}</div>
                    <div><h1 style="margin:0">${esc(usuario.nome)}</h1><small style="color:var(--texto-2)">Cliente desde ${new Date(usuario.criadoEm).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</small></div>
                </div>
                <div class="dados-lista">
                    <div><small>E-mail</small><b>${esc(usuario.email)}</b></div>
                    <div><small>CPF</small><b>${esc(usuario.cpf)}</b></div>
                    <div><small>Celular</small><b>${esc(usuario.telefone)}</b></div>
                    <div><small>Banco</small><b>MoneyBox (demonstração)</b></div>
                    <div><small>Agência</small><b>${usuario.agencia}</b></div>
                    <div><small>Conta</small><b>${usuario.conta}</b></div>
                </div>
            </div>
            <section class="painel" style="margin-top:1.5rem">
                <h2 style="font-size:1.1rem">Minha chave Pix</h2>
                <div class="opcao"><div><b>${esc(usuario.email)}</b><small>Chave e-mail</small></div><button class="btn btn-contorno" id="copiar-chave">Copiar</button></div>
            </section>
            <section class="painel" style="margin-top:1.5rem">
                <h2 style="font-size:1.1rem">Conta</h2>
                <div class="opcao"><div><b>Reiniciar demonstração</b><small>Volta saldo, extrato e cofrinhos ao estado inicial.</small></div><button class="btn btn-contorno" id="reiniciar">Reiniciar</button></div>
                <div class="opcao"><div><b>Sair do app</b><small>Encerrar a sessão neste navegador.</small></div><button class="btn btn-perigo" id="sair-perfil">Sair</button></div>
            </section>`;
        },
    };

    function opcao(chave, titulo, desc, marcado, perigo = false) {
        return `<div class="opcao"><div><b>${titulo}</b><small>${desc}</small></div>
            <label class="switch ${perigo ? "perigo" : ""}"><input type="checkbox" data-opcao="${chave}" ${marcado ? "checked" : ""} aria-label="${titulo}"><span></span></label></div>`;
    }

    function listaExtrato() {
        const termo = buscaExtrato.trim().toLowerCase();
        const lista = dados.transacoes.filter(t =>
            (filtroExtrato === "todas" || t.tipo === filtroExtrato) &&
            (!termo || t.descricao.toLowerCase().includes(termo) || t.categoria.toLowerCase().includes(termo)));
        if (!lista.length) return `<p class="vazio">Nenhuma movimentação encontrada.</p>`;
        let html = "", diaAnterior = "";
        lista.forEach(t => {
            const dia = formatarData(t.data);
            if (dia !== diaAnterior) {
                html += (diaAnterior ? "</ul>" : "") + `<p class="dia-titulo">${dia}</p><ul class="lista-tx">`;
                diaAnterior = dia;
            }
            html += itemTx(t);
        });
        return html + "</ul>";
    }

    // Comportamentos que rodam depois de desenhar cada view
    const DEPOIS = {
        inicio(main) {
            requestAnimationFrame(() => $$(".preench", main).forEach(b => { b.style.width = b.dataset.w + "%"; }));
            // tooltip do gráfico
            let tip;
            $$(".graf-barras li", main).forEach(li => {
                li.addEventListener("mouseenter", () => {
                    tip = document.createElement("div");
                    tip.className = "graf-tooltip";
                    tip.textContent = dados.saldoOculto ? li.dataset.tip.split(":")[0] : li.dataset.tip;
                    document.body.appendChild(tip);
                });
                li.addEventListener("mousemove", (e) => { if (tip) { tip.style.left = e.clientX + 14 + "px"; tip.style.top = e.clientY - 36 + "px"; } });
                li.addEventListener("mouseleave", () => { tip?.remove(); tip = null; });
            });
        },
        extrato(main) {
            const busca = $(".busca", main);
            busca.addEventListener("input", () => {
                buscaExtrato = busca.value;
                $("#lista-extrato").innerHTML = listaExtrato();
            });
            $$("[data-filtro]", main).forEach(b => b.addEventListener("click", () => {
                filtroExtrato = b.dataset.filtro;
                render("extrato", false);
            }));
        },
        cofrinhos(main) {
            $$("[data-excluir]", main).forEach(b => b.addEventListener("click", () => {
                const c = dados.cofrinhos.find(x => x.id === b.dataset.excluir);
                const msg = c.guardado > 0
                    ? `Excluir "${c.nome}"? ${moeda(c.guardado)} voltarão para o seu saldo.`
                    : `Excluir o cofrinho "${c.nome}"?`;
                if (!confirm(msg)) return;
                if (c.guardado > 0) registrar({ tipo: "entrada", descricao: `Resgate total: ${c.nome}`, categoria: "Cofrinho", valor: c.guardado });
                dados.cofrinhos = dados.cofrinhos.filter(x => x.id !== c.id);
                salvar();
                MB.toast("Cofrinho excluído.");
            }));
        },
        cartao(main) {
            const flip = $("#cartao-flip", main);
            const virar = () => flip.classList.toggle("virado");
            flip.addEventListener("click", virar);
            flip.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); virar(); } });

            let visivel = false;
            $("#mostrar-dados", main).addEventListener("click", (e) => {
                visivel = !visivel;
                $("#num-cartao").textContent = visivel ? $("#num-completo").textContent : "•••• •••• •••• " + dados.cartao.numero.slice(-4);
                $("#cvv").textContent = visivel ? dados.cartao.cvv : "•••";
                e.currentTarget.textContent = visivel ? "🙈 Ocultar dados" : "👁 Mostrar dados";
            });
            $("#copiar-num", main).addEventListener("click", () => copiar(dados.cartao.numero, "Número do cartão copiado!"));

            $$("[data-opcao]", main).forEach(input => input.addEventListener("change", () => {
                const k = input.dataset.opcao;
                dados.cartao[k] = input.checked;
                const msgs = {
                    bloqueado: input.checked ? "🔒 Cartão bloqueado" : "🔓 Cartão desbloqueado",
                    compraOnline: input.checked ? "Compras online ativadas" : "Compras online desativadas",
                    aproximacao: input.checked ? "Aproximação ativada" : "Aproximação desativada",
                };
                if (k === "bloqueado") notificar(msgs.bloqueado + " pelo app.");
                salvar();
                MB.toast(msgs[k]);
            }));
        },
        perfil(main) {
            $("#copiar-chave", main).addEventListener("click", () => copiar(usuario.email, "Chave Pix copiada!"));
            $("#reiniciar", main).addEventListener("click", () => {
                if (!confirm("Reiniciar todos os dados da demonstração?")) return;
                dados = MB.reiniciarDados(usuario);
                salvar();
                MB.toast("Dados reiniciados.");
            });
            $("#sair-perfil", main).addEventListener("click", sair);
        },
    };

    function copiar(texto, msg) {
        (navigator.clipboard?.writeText(texto) || Promise.reject())
            .then(() => MB.toast(msg))
            .catch(() => { prompt("Copie o texto abaixo:", texto); });
    }

    // Cliques gerais: ações rápidas e links internos
    document.addEventListener("click", (e) => {
        const acao = e.target.closest("[data-acao]");
        if (acao && !acao.disabled) { FLUXOS[acao.dataset.acao]?.(acao.dataset.cofre); return; }
        const ir = e.target.closest("[data-ir]");
        if (ir) irPara(ir.dataset.ir);
    });

    // ======================================================
    // MODAL
    // ======================================================
    const fundo = $("#modal-fundo");
    let focoAnterior = null;

    function abrirModal(titulo, html, aoMontar) {
        if (fundo.hidden) focoAnterior = document.activeElement;
        $("#modal-titulo").textContent = titulo;
        $("#modal-corpo").innerHTML = html;
        fundo.hidden = false;
        document.body.style.overflow = "hidden";
        $$("[data-moeda]", fundo).forEach(mascaraMoeda);
        aoMontar?.($("#modal-corpo"));
        setTimeout(() => ($("#modal-corpo input:not([type=hidden]), #modal-corpo select, #modal-corpo button") || $("#modal-fechar")).focus(), 50);
    }
    function fecharModal() {
        fundo.hidden = true;
        document.body.style.overflow = "";
        focoAnterior?.focus?.();
    }
    $("#modal-fechar").addEventListener("click", fecharModal);
    fundo.addEventListener("click", (e) => { if (e.target === fundo) fecharModal(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !fundo.hidden) fecharModal(); });

    function mascaraMoeda(input) {
        input.setAttribute("inputmode", "numeric");
        input.addEventListener("input", () => {
            const n = Number(input.value.replace(/\D/g, "").slice(0, 10)) / 100;
            input.value = n ? moeda(n) : "";
        });
    }

    const campoValor = (rotulo = "Valor", atalhos = [20, 50, 100, 200]) => `
        <div class="campo"><label for="m-valor">${rotulo}</label>
            <input id="m-valor" class="input-valor" data-moeda placeholder="R$ 0,00" autocomplete="off"><span class="erro"></span></div>
        ${atalhos.length ? `<div class="atalhos-valor">${atalhos.map(v => `<button type="button" class="chip" data-atalho="${v}">${moeda(v).replace(",00", "")}</button>`).join("")}</div>` : ""}`;

    function ligarAtalhos(corpo) {
        $$("[data-atalho]", corpo).forEach(b => b.addEventListener("click", () => {
            $("#m-valor").value = moeda(Number(b.dataset.atalho));
        }));
    }

    function erroCampo(input, msg) {
        const campo = input.closest(".campo");
        campo.classList.toggle("invalido", !!msg);
        campo.querySelector(".erro").textContent = msg || "";
        if (msg) input.focus();
        return !msg;
    }

    function validarValor(input, maximo, rotuloMax = "seu saldo") {
        const v = lerValor(input);
        if (!v) return erroCampo(input, "Informe um valor.") && 0;
        if (maximo !== undefined && v > maximo) return erroCampo(input, `Valor maior que ${rotuloMax} (${moeda(maximo)}).`) && 0;
        erroCampo(input, "");
        return v;
    }

    const disponivel = () => `<div class="disp">Saldo disponível: <b>${dinheiro(dados.saldo)}</b></div>`;

    // Tela de confirmação genérica → comprovante
    function confirmar({ titulo, linhas, valor, botao = "Confirmar", executar, voltar }) {
        abrirModal(titulo, `
            <div class="confirmacao">
                ${linhas.map(([k, v]) => `<div class="linha"><span>${k}</span><b>${esc(v)}</b></div>`).join("")}
                <div class="linha total"><span>Valor</span><b>${moeda(valor)}</b></div>
            </div>
            <div class="botoes-modal">
                <button class="btn btn-contorno" id="m-voltar">Voltar</button>
                <button class="btn btn-primario" id="m-confirmar">${botao}</button>
            </div>`, (corpo) => {
            $("#m-voltar", corpo).addEventListener("click", voltar);
            $("#m-confirmar", corpo).addEventListener("click", (e) => {
                const b = e.currentTarget;
                b.disabled = true;
                b.textContent = "Processando…";
                setTimeout(() => {
                    const comp = executar();
                    salvar();
                    comprovante({ titulo: comp?.titulo || "Tudo certo!", valor, linhas });
                }, 800);
            });
        });
    }

    function comprovante({ titulo, valor, linhas }) {
        abrirModal("Comprovante", `
            <div class="comprovante">
                <div class="check">✓</div>
                <h3>${esc(titulo)}</h3>
                <div class="valor-grande">${moeda(valor)}</div>
                <div class="confirmacao">
                    ${linhas.map(([k, v]) => `<div class="linha"><span>${k}</span><b>${esc(v)}</b></div>`).join("")}
                    <div class="linha"><span>Data</span><b>${new Date().toLocaleString("pt-BR")}</b></div>
                    <p class="codigo-aut">Autenticação: ${codigoAut()}</p>
                </div>
                <div class="botoes-modal">
                    <button class="btn btn-contorno" id="m-compartilhar">Compartilhar</button>
                    <button class="btn btn-primario" id="m-ok">Concluir</button>
                </div>
            </div>`, (corpo) => {
            $("#m-ok", corpo).addEventListener("click", fecharModal);
            $("#m-compartilhar", corpo).addEventListener("click", () => {
                const txt = `Comprovante MoneyBox\n${titulo}\nValor: ${moeda(valor)}\n` + linhas.map(([k, v]) => `${k}: ${v}`).join("\n");
                if (navigator.share) navigator.share({ title: "Comprovante MoneyBox", text: txt }).catch(() => {});
                else copiar(txt, "Comprovante copiado!");
            });
        });
    }

    // ======================================================
    // FLUXOS (Pix, transferência, boleto, etc.)
    // ======================================================
    const FLUXOS = {
        pix(estado = {}) {
            if (typeof estado !== "object") estado = {};
            abrirModal("Área Pix", `
                <img src="assets/img/ilustracao-pix.svg" alt="" style="width:110px;margin:0 auto .5rem">
                ${disponivel()}
                <p style="font-weight:600;margin-bottom:.5rem">Contatos recentes</p>
                <div class="contatos">
                    ${dados.contatos.map((c, i) => `<button type="button" class="contato" data-i="${i}"><span class="avatar">${iniciais(c.nome)}</span>${esc(c.nome.split(" ")[0])}</button>`).join("")}
                </div>
                <div class="campo"><label for="m-chave">Chave Pix (CPF, celular, e-mail ou aleatória)</label>
                    <input id="m-chave" placeholder="Digite a chave" value="${esc(estado.chave || "")}"><span class="erro"></span></div>
                <div class="campo"><label for="m-nome">Nome do destinatário</label>
                    <input id="m-nome" placeholder="Para quem você vai enviar?" value="${esc(estado.nome || "")}"><span class="erro"></span></div>
                ${campoValor()}
                <div class="campo"><label for="m-desc">Mensagem (opcional)</label><input id="m-desc" maxlength="60" value="${esc(estado.desc || "")}"></div>
                <button class="btn btn-primario btn-bloco" id="m-continuar">Continuar</button>`, (corpo) => {
                ligarAtalhos(corpo);
                if (estado.valor) $("#m-valor").value = moeda(estado.valor);
                $$(".contato", corpo).forEach(b => b.addEventListener("click", () => {
                    const c = dados.contatos[b.dataset.i];
                    $$(".contato", corpo).forEach(x => x.classList.remove("ativo"));
                    b.classList.add("ativo");
                    $("#m-chave").value = c.chave;
                    $("#m-nome").value = c.nome;
                    $("#m-valor").focus();
                }));
                $("#m-continuar", corpo).addEventListener("click", () => {
                    const chave = $("#m-chave").value.trim(), nome = $("#m-nome").value.trim();
                    if (!erroCampo($("#m-chave"), chave.length >= 5 ? "" : "Informe uma chave Pix válida.")) return;
                    if (!erroCampo($("#m-nome"), nome.length >= 2 ? "" : "Informe o nome do destinatário.")) return;
                    const valor = validarValor($("#m-valor"), dados.saldo);
                    if (!valor) return;
                    const desc = $("#m-desc").value.trim();
                    confirmar({
                        titulo: "Confirme o Pix",
                        linhas: [["Para", nome], ["Chave", chave], ...(desc ? [["Mensagem", desc]] : []), ["Saldo após", moeda(dados.saldo - valor)]],
                        valor, botao: "Enviar Pix",
                        voltar: () => FLUXOS.pix({ chave, nome, valor, desc }),
                        executar: () => {
                            registrar({ tipo: "saida", descricao: `Pix para ${nome}`, categoria: "Pix", valor });
                            if (!dados.contatos.some(c => c.chave === chave)) dados.contatos.unshift({ nome, chave });
                            dados.contatos = dados.contatos.slice(0, 8);
                            notificar(`Pix de ${moeda(valor)} enviado para ${nome}.`);
                            return { titulo: "Pix enviado!" };
                        },
                    });
                });
            });
        },

        transferir() {
            abrirModal("Transferência (TED)", `
                ${disponivel()}
                <div class="campo"><label for="m-banco">Banco</label>
                    <select id="m-banco"><option value="">Selecione</option>
                        <option>001 · Banco do Brasil</option><option>104 · Caixa Econômica</option><option>237 · Bradesco</option>
                        <option>341 · Itaú</option><option>033 · Santander</option><option>260 · Nu Pagamentos</option><option>077 · Inter</option>
                    </select><span class="erro"></span></div>
                <div class="linha-2">
                    <div class="campo"><label for="m-ag">Agência</label><input id="m-ag" inputmode="numeric" maxlength="4" placeholder="0000"><span class="erro"></span></div>
                    <div class="campo"><label for="m-conta">Conta</label><input id="m-conta" inputmode="numeric" maxlength="12" placeholder="00000-0"><span class="erro"></span></div>
                </div>
                <div class="campo"><label for="m-nome">Nome do titular</label><input id="m-nome"><span class="erro"></span></div>
                ${campoValor("Valor", [100, 250, 500, 1000])}
                <button class="btn btn-primario btn-bloco" id="m-continuar">Continuar</button>`, (corpo) => {
                ligarAtalhos(corpo);
                $("#m-continuar", corpo).addEventListener("click", () => {
                    const banco = $("#m-banco").value, ag = $("#m-ag").value.trim(), conta = $("#m-conta").value.trim(), nome = $("#m-nome").value.trim();
                    if (!erroCampo($("#m-banco"), banco ? "" : "Escolha o banco.")) return;
                    if (!erroCampo($("#m-ag"), /^\d{4}$/.test(ag) ? "" : "Agência com 4 dígitos.")) return;
                    if (!erroCampo($("#m-conta"), conta.replace(/\D/g, "").length >= 4 ? "" : "Conta inválida.")) return;
                    if (!erroCampo($("#m-nome"), nome.length >= 2 ? "" : "Informe o titular.")) return;
                    const valor = validarValor($("#m-valor"), dados.saldo);
                    if (!valor) return;
                    confirmar({
                        titulo: "Confirme a transferência",
                        linhas: [["Para", nome], ["Banco", banco], ["Agência / Conta", `${ag} / ${conta}`], ["Tarifa", "Grátis"]],
                        valor, botao: "Transferir",
                        voltar: FLUXOS.transferir,
                        executar: () => {
                            registrar({ tipo: "saida", descricao: `TED para ${nome}`, categoria: "Transferência", valor });
                            notificar(`Transferência de ${moeda(valor)} para ${nome} realizada.`);
                            return { titulo: "Transferência realizada!" };
                        },
                    });
                });
            });
        },

        pagar() {
            abrirModal("Pagar boleto", `
                ${disponivel()}
                <div class="campo"><label for="m-codigo">Código de barras</label>
                    <input id="m-codigo" inputmode="numeric" placeholder="Digite os números do boleto"><span class="erro"></span></div>
                <button type="button" class="btn btn-fantasma" id="m-exemplo" style="margin:-.6rem 0 .8rem;padding:.3em .8em">📷 Ler boleto de exemplo</button>
                <div class="campo"><label for="m-benef">Beneficiário</label><input id="m-benef" placeholder="Empresa ou pessoa"><span class="erro"></span></div>
                ${campoValor("Valor do boleto", [])}
                <button class="btn btn-primario btn-bloco" id="m-continuar">Continuar</button>`, (corpo) => {
                const cod = $("#m-codigo");
                cod.addEventListener("input", () => { cod.value = cod.value.replace(/\D/g, "").slice(0, 48).replace(/(\d{5})(?=\d)/g, "$1 "); });
                $("#m-exemplo", corpo).addEventListener("click", () => {
                    const exemplos = [["Companhia de Energia Verde", 132.9], ["Internet Fibra Rápida", 99.9], ["Escola Pequeno Broto", 680], ["Condomínio Jardim", 420.5]];
                    const [b, v] = exemplos[Math.floor(Math.random() * exemplos.length)];
                    cod.value = Array.from({ length: 47 }, () => Math.floor(Math.random() * 10)).join("").replace(/(\d{5})(?=\d)/g, "$1 ");
                    $("#m-benef").value = b;
                    $("#m-valor").value = moeda(v);
                    MB.toast("Boleto lido com sucesso!");
                });
                $("#m-continuar", corpo).addEventListener("click", () => {
                    const digitos = cod.value.replace(/\D/g, "");
                    if (!erroCampo(cod, digitos.length >= 44 ? "" : "O código precisa ter 44 a 48 números.")) return;
                    const benef = $("#m-benef").value.trim();
                    if (!erroCampo($("#m-benef"), benef ? "" : "Informe o beneficiário.")) return;
                    const valor = validarValor($("#m-valor"), dados.saldo);
                    if (!valor) return;
                    confirmar({
                        titulo: "Confirme o pagamento",
                        linhas: [["Beneficiário", benef], ["Código", digitos.slice(0, 12) + "…"], ["Vencimento", new Date().toLocaleDateString("pt-BR")]],
                        valor, botao: "Pagar",
                        voltar: FLUXOS.pagar,
                        executar: () => {
                            registrar({ tipo: "saida", descricao: `Boleto: ${benef}`, categoria: "Boleto", valor });
                            notificar(`Boleto de ${moeda(valor)} pago (${benef}).`);
                            return { titulo: "Boleto pago!" };
                        },
                    });
                });
            });
        },

        depositar() {
            abrirModal("Depositar", `
                <p style="color:var(--texto-2)">Gere um Pix de cobrança para colocar dinheiro na sua conta MoneyBox.</p>
                ${campoValor("Quanto você quer depositar?", [50, 100, 500, 1000])}
                <button class="btn btn-primario btn-bloco" id="m-gerar">Gerar Pix de depósito</button>`, (corpo) => {
                ligarAtalhos(corpo);
                $("#m-gerar", corpo).addEventListener("click", () => {
                    const valor = validarValor($("#m-valor"), 50000, "o limite de depósito");
                    if (!valor) return;
                    const copiaECola = "00020126MONEYBOX" + usuario.conta.replace(/\D/g, "") + "5204000053039865406" + valor.toFixed(2) + "5802BR" + codigoAut().replace(/-/g, "");
                    abrirModal("Pix de depósito", `
                        <div style="text-align:center">
                            ${qrFalso()}
                            <div class="valor-grande" style="font-size:1.6rem;font-weight:800;color:var(--verde-800);margin:.8rem 0">${moeda(valor)}</div>
                            <p class="codigo-aut" style="background:var(--verde-50);padding:.8rem;border-radius:10px">${copiaECola}</p>
                        </div>
                        <div class="botoes-modal" style="margin-top:1rem">
                            <button class="btn btn-contorno" id="m-copiar">Copiar código</button>
                            <button class="btn btn-primario" id="m-simular">Simular recebimento</button>
                        </div>`, (c2) => {
                        $("#m-copiar", c2).addEventListener("click", () => copiar(copiaECola, "Código Pix copiado!"));
                        $("#m-simular", c2).addEventListener("click", (e) => {
                            e.currentTarget.disabled = true;
                            e.currentTarget.textContent = "Aguardando pagamento…";
                            setTimeout(() => {
                                registrar({ tipo: "entrada", descricao: "Depósito via Pix", categoria: "Depósito", valor });
                                notificar(`Você recebeu um depósito de ${moeda(valor)}.`);
                                salvar();
                                comprovante({ titulo: "Depósito recebido!", valor, linhas: [["Forma", "Pix"], ["Destino", `Ag ${usuario.agencia} · Cc ${usuario.conta}`]] });
                            }, 1300);
                        });
                    });
                });
            });
        },

        guardar(cofreId) {
            if (!dados.cofrinhos.length) { FLUXOS.novoCofrinho(); return; }
            abrirModal("Guardar no cofrinho", `
                ${disponivel()}
                <div class="campo"><label for="m-cofre">Cofrinho</label>
                    <select id="m-cofre">${dados.cofrinhos.map(c => `<option value="${c.id}" ${c.id === cofreId ? "selected" : ""}>${c.emoji} ${esc(c.nome)}</option>`).join("")}</select></div>
                ${campoValor("Quanto guardar?", [50, 100, 200, 500])}
                <button class="btn btn-primario btn-bloco" id="m-ok">Guardar 🌱</button>`, (corpo) => {
                ligarAtalhos(corpo);
                $("#m-ok", corpo).addEventListener("click", () => {
                    const valor = validarValor($("#m-valor"), dados.saldo);
                    if (!valor) return;
                    const c = dados.cofrinhos.find(x => x.id === $("#m-cofre").value);
                    const antes = c.guardado;
                    c.guardado = Math.round((c.guardado + valor) * 100) / 100;
                    registrar({ tipo: "saida", descricao: `Guardado no cofrinho ${c.nome}`, categoria: "Cofrinho", valor });
                    if (antes < c.meta && c.guardado >= c.meta) notificar(`🏆 Parabéns! Você alcançou a meta do cofrinho ${c.nome}!`);
                    salvar();
                    comprovante({ titulo: "Dinheiro guardado!", valor, linhas: [["Cofrinho", `${c.emoji} ${c.nome}`], ["Total no cofrinho", moeda(c.guardado)], ["Progresso", Math.min(100, Math.round(c.guardado / c.meta * 100)) + "% da meta"]] });
                });
            });
        },

        resgatar(cofreId) {
            const c = dados.cofrinhos.find(x => x.id === cofreId);
            if (!c) return;
            abrirModal(`Resgatar de ${c.nome}`, `
                <div class="disp">Disponível no cofrinho: <b>${dinheiro(c.guardado)}</b></div>
                ${campoValor("Quanto resgatar?", [])}
                <button type="button" class="btn btn-fantasma" id="m-tudo" style="margin:-.6rem 0 .8rem;padding:.3em .8em">Resgatar tudo</button>
                <button class="btn btn-primario btn-bloco" id="m-ok">Resgatar para a conta</button>`, (corpo) => {
                $("#m-tudo", corpo).addEventListener("click", () => { $("#m-valor").value = moeda(c.guardado); });
                $("#m-ok", corpo).addEventListener("click", () => {
                    const valor = validarValor($("#m-valor"), c.guardado, "o valor guardado");
                    if (!valor) return;
                    c.guardado = Math.round((c.guardado - valor) * 100) / 100;
                    registrar({ tipo: "entrada", descricao: `Resgate do cofrinho ${c.nome}`, categoria: "Cofrinho", valor });
                    salvar();
                    comprovante({ titulo: "Resgate feito!", valor, linhas: [["Cofrinho", `${c.emoji} ${c.nome}`], ["Restante no cofrinho", moeda(c.guardado)]] });
                });
            });
        },

        novoCofrinho() {
            const emojis = ["💰", "✈️", "🏠", "🚗", "💻", "🎓", "💍", "🎮", "🐶", "🏖️", "🎁", "📈"];
            let escolhido = emojis[0];
            abrirModal("Novo cofrinho", `
                <img src="assets/img/ilustracao-metas.svg" alt="" style="width:110px;margin:0 auto .5rem">
                <div class="campo"><label for="m-nome">Nome do objetivo</label><input id="m-nome" maxlength="30" placeholder="Ex.: Viagem para a praia"><span class="erro"></span></div>
                <p style="font-weight:600;font-size:.9rem;margin-bottom:.4rem">Escolha um ícone</p>
                <div class="emojis">${emojis.map((e, i) => `<button type="button" data-emoji="${e}" class="${i === 0 ? "ativo" : ""}" aria-label="Ícone ${e}">${e}</button>`).join("")}</div>
                ${campoValor("Meta", [1000, 5000, 10000])}
                <button class="btn btn-primario btn-bloco" id="m-ok">Criar cofrinho</button>`, (corpo) => {
                ligarAtalhos(corpo);
                $$("[data-emoji]", corpo).forEach(b => b.addEventListener("click", () => {
                    $$("[data-emoji]", corpo).forEach(x => x.classList.remove("ativo"));
                    b.classList.add("ativo");
                    escolhido = b.dataset.emoji;
                }));
                $("#m-ok", corpo).addEventListener("click", () => {
                    const nome = $("#m-nome").value.trim();
                    if (!erroCampo($("#m-nome"), nome ? "" : "Dê um nome ao seu cofrinho.")) return;
                    const meta = validarValor($("#m-valor"));
                    if (!meta) return;
                    const novo = { id: MB.id(), nome, emoji: escolhido, meta, guardado: 0 };
                    dados.cofrinhos.push(novo);
                    notificar(`Cofrinho ${nome} criado. Bora guardar! 🌱`);
                    fecharModal();
                    salvar();
                    if (viewAtual !== "cofrinhos") irPara("cofrinhos");
                    MB.toast(`Cofrinho "${nome}" criado!`);
                    setTimeout(() => FLUXOS.guardar(novo.id), 400);
                });
            });
        },

        recarga() {
            abrirModal("Recarga de celular", `
                ${disponivel()}
                <div class="campo"><label for="m-tel">Número</label><input id="m-tel" inputmode="numeric" placeholder="(00) 00000-0000" maxlength="15" value="${esc(usuario.telefone)}"><span class="erro"></span></div>
                <div class="campo"><label for="m-op">Operadora</label>
                    <select id="m-op"><option>Operadora A</option><option>Operadora B</option><option>Operadora C</option><option>Operadora D</option></select></div>
                ${campoValor("Valor", [15, 20, 30, 50])}
                <button class="btn btn-primario btn-bloco" id="m-continuar">Continuar</button>`, (corpo) => {
                ligarAtalhos(corpo);
                const tel = $("#m-tel");
                tel.addEventListener("input", () => {
                    tel.value = tel.value.replace(/\D/g, "").slice(0, 11).replace(/^(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d{1,4})$/, "$1-$2");
                });
                $("#m-continuar", corpo).addEventListener("click", () => {
                    if (!erroCampo(tel, tel.value.replace(/\D/g, "").length === 11 ? "" : "Número inválido.")) return;
                    const valor = validarValor($("#m-valor"), dados.saldo);
                    if (!valor) return;
                    const op = $("#m-op").value;
                    confirmar({
                        titulo: "Confirme a recarga",
                        linhas: [["Número", tel.value], ["Operadora", op]],
                        valor, botao: "Recarregar",
                        voltar: FLUXOS.recarga,
                        executar: () => {
                            registrar({ tipo: "saida", descricao: `Recarga ${op} ${tel.value}`, categoria: "Recarga", valor });
                            return { titulo: "Recarga realizada!" };
                        },
                    });
                });
            });
        },

        pagarFatura() {
            const c = dados.cartao;
            abrirModal("Pagar fatura", `
                ${disponivel()}
                <div class="disp">Fatura atual: <b>${dinheiro(c.usado)}</b></div>
                ${campoValor("Valor do pagamento", [])}
                <button type="button" class="btn btn-fantasma" id="m-total" style="margin:-.6rem 0 .8rem;padding:.3em .8em">Pagar valor total</button>
                <button class="btn btn-primario btn-bloco" id="m-ok">Pagar com saldo</button>`, (corpo) => {
                $("#m-valor").value = moeda(Math.min(c.usado, dados.saldo));
                $("#m-total", corpo).addEventListener("click", () => { $("#m-valor").value = moeda(c.usado); });
                $("#m-ok", corpo).addEventListener("click", () => {
                    const valor = validarValor($("#m-valor"), Math.min(c.usado, dados.saldo), c.usado > dados.saldo ? "seu saldo" : "a fatura");
                    if (!valor) return;
                    c.usado = Math.round((c.usado - valor) * 100) / 100;
                    registrar({ tipo: "saida", descricao: "Pagamento da fatura do cartão", categoria: "Cartão", valor });
                    salvar();
                    comprovante({ titulo: "Fatura paga!", valor, linhas: [["Restante da fatura", moeda(c.usado)], ["Limite disponível", moeda(c.limite - c.usado)]] });
                });
            });
        },

        ajustarLimite() {
            const c = dados.cartao;
            abrirModal("Ajustar limite", `
                <p style="color:var(--texto-2)">Escolha o limite ideal para você. Limite máximo aprovado: <b>R$ 10.000,00</b>.</p>
                <div style="text-align:center;font-size:2rem;font-weight:800;color:var(--verde-800);margin:1rem 0" id="m-lim-txt">${moeda(c.limite)}</div>
                <input type="range" id="m-lim" min="${Math.max(500, Math.ceil(c.usado / 100) * 100)}" max="10000" step="100" value="${c.limite}" style="width:100%;accent-color:var(--verde-700)" aria-label="Limite do cartão">
                <button class="btn btn-primario btn-bloco" id="m-ok" style="margin-top:1.5rem">Salvar limite</button>`, (corpo) => {
                const r = $("#m-lim", corpo);
                r.addEventListener("input", () => { $("#m-lim-txt").textContent = moeda(Number(r.value)); });
                $("#m-ok", corpo).addEventListener("click", () => {
                    c.limite = Number(r.value);
                    salvar();
                    fecharModal();
                    MB.toast("Limite atualizado para " + moeda(c.limite));
                });
            });
        },

        compra() {
            const c = dados.cartao;
            const lojas = [["Livraria Folha Nova", "Lazer"], ["Café Grão Verde", "Alimentação"], ["Loja Online Broto", "Outros"], ["Mercado Bom Preço", "Mercado"], ["Farmácia Saúde+", "Saúde"]];
            const [loja, cat] = lojas[Math.floor(Math.random() * lojas.length)];
            const valor = Math.round((15 + Math.random() * 180) * 100) / 100;
            if (valor > c.limite - c.usado) { MB.toast("Compra recusada: limite insuficiente.", "erro"); return; }
            confirmar({
                titulo: "Simular compra no crédito",
                linhas: [["Estabelecimento", loja], ["Categoria", cat], ["Forma", c.aproximacao ? "Aproximação" : "Chip e senha"]],
                valor, botao: "Aprovar compra",
                voltar: fecharModal,
                executar: () => {
                    c.usado = Math.round((c.usado + valor) * 100) / 100;
                    dados.transacoes.unshift({ id: MB.id(), tipo: "saida", descricao: `${loja} (crédito)`, categoria: cat, valor, data: new Date().toISOString() });
                    notificar(`Compra aprovada: ${moeda(valor)} em ${loja}.`);
                    return { titulo: "Compra aprovada!" };
                },
            });
        },
    };

    // QR code ilustrativo (padrão gerado, não é um QR real)
    function qrFalso() {
        const n = 21, t = 8;
        let rects = "";
        const marcador = (x, y) => `<rect x="${x * t}" y="${y * t}" width="${7 * t}" height="${7 * t}" fill="#1f5a1f"/><rect x="${(x + 1) * t}" y="${(y + 1) * t}" width="${5 * t}" height="${5 * t}" fill="#fff"/><rect x="${(x + 2) * t}" y="${(y + 2) * t}" width="${3 * t}" height="${3 * t}" fill="#1f5a1f"/>`;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
            const noCanto = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
            if (!noCanto && Math.random() > 0.5) rects += `<rect x="${x * t}" y="${y * t}" width="${t}" height="${t}" fill="#1f5a1f"/>`;
        }
        return `<svg viewBox="-8 -8 ${n * t + 16} ${n * t + 16}" width="190" height="190" style="margin:0 auto;display:block;background:#fff;border-radius:12px;box-shadow:var(--sombra-sm)" role="img" aria-label="QR Code ilustrativo">
            ${rects}${marcador(0, 0)}${marcador(14, 0)}${marcador(0, 14)}
            <rect x="${8.5 * t}" y="${8.5 * t}" width="${4 * t}" height="${4 * t}" rx="6" fill="#fff"/>
            <image href="assets/img/icone-moneybox.svg" x="${8.75 * t}" y="${8.75 * t}" width="${3.5 * t}" height="${3.5 * t}"/>
        </svg>`;
    }

    // ---------- Início ----------
    atualizarTopo();
    render(location.hash.slice(1) || "inicio");
})();
