/* ==========================================================
   MoneyBox — interações da página inicial
   ========================================================== */
(function () {
    "use strict";

    const moeda = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

    // ---------- Menu mobile ----------
    const toggle = document.querySelector(".menu-toggle");
    const menu = document.getElementById("menu");
    toggle?.addEventListener("click", () => {
        const aberto = menu.classList.toggle("aberto");
        toggle.setAttribute("aria-expanded", aberto);
        toggle.textContent = aberto ? "✕" : "☰";
    });
    menu?.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
        menu.classList.remove("aberto");
        toggle.textContent = "☰";
        toggle.setAttribute("aria-expanded", "false");
    }));

    // ---------- Sombra no topo ao rolar ----------
    const topo = document.getElementById("topo");
    const aoRolar = () => topo?.classList.toggle("rolou", window.scrollY > 10);
    window.addEventListener("scroll", aoRolar, { passive: true });
    aoRolar();

    // ---------- Revelar ao rolar + contadores ----------
    const contar = (el) => {
        const alvo = Number(el.dataset.contar);
        const pre = el.dataset.prefixo || "";
        const suf = el.dataset.sufixo || "";
        const formatar = (n) => alvo >= 1000000 ? (n / 1000000).toFixed(1).replace(".", ",") + " mi" : Math.round(n).toLocaleString("pt-BR");
        const inicio = performance.now();
        const passo = (t) => {
            const p = Math.min((t - inicio) / 1400, 1);
            const e = 1 - Math.pow(1 - p, 3);
            el.textContent = pre + formatar(alvo * e) + suf;
            if (p < 1) requestAnimationFrame(passo);
        };
        requestAnimationFrame(passo);
    };

    const obs = new IntersectionObserver((entradas) => {
        entradas.forEach(en => {
            if (!en.isIntersecting) return;
            en.target.classList.add("visivel");
            if (en.target.dataset.contar !== undefined) contar(en.target);
            obs.unobserve(en.target);
        });
    }, { threshold: 0.15 });
    document.querySelectorAll(".revelar, [data-contar]").forEach(el => obs.observe(el));

    // ---------- Simulador de economia ----------
    const valor = document.getElementById("sim-valor");
    const meses = document.getElementById("sim-meses");
    const TAXA = 0.009; // 0,9% a.m. (simulação)

    function simular() {
        const v = Number(valor.value);
        const n = Number(meses.value);
        const total = v * ((Math.pow(1 + TAXA, n) - 1) / TAXA);
        const investido = v * n;
        document.getElementById("sim-valor-txt").textContent = moeda(v).replace(",00", "");
        document.getElementById("sim-meses-txt").textContent =
            n >= 12 && n % 12 === 0 ? `${n / 12} ano${n > 12 ? "s" : ""}` : `${n} meses`;
        document.getElementById("sim-total").textContent = moeda(total);
        document.getElementById("sim-investido").textContent = moeda(investido);
        document.getElementById("sim-juros").textContent = "+ " + moeda(total - investido);
    }
    if (valor && meses) {
        valor.addEventListener("input", simular);
        meses.addEventListener("input", simular);
        simular();
    }

    // ---------- Cartão 3D que acompanha o mouse ----------
    const cartao = document.getElementById("cartao-3d");
    const img = cartao?.querySelector("img");
    cartao?.addEventListener("mousemove", (e) => {
        const r = cartao.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        img.style.transform = `rotateY(${x * 30}deg) rotateX(${-y * 20}deg)`;
    });
    cartao?.addEventListener("mouseleave", () => { img.style.transform = ""; });

    // ---------- Ano no rodapé ----------
    const ano = document.getElementById("ano");
    if (ano) ano.textContent = new Date().getFullYear();
})();
