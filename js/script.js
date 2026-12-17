document.documentElement.classList.remove('no-js');

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* =========================================================
   Header: menu mobile, sombra ao rolar, link ativo
   ========================================================= */
const header = document.getElementById('header');
const nav = document.getElementById('nav');
const menuToggle = document.getElementById('menu-toggle');

function setMenu(open) {
    nav.classList.toggle('open', open);
    menuToggle.classList.toggle('active', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
}

menuToggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
window.addEventListener('resize', () => { if (window.innerWidth >= 900) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 10);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

const navLinks = [...nav.querySelectorAll('a[href^="#"]')];
const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${entry.target.id}`));
    });
}, { rootMargin: '-45% 0px -50% 0px' });
document.querySelectorAll('main section[id]').forEach((s) => sectionObserver.observe(s));

/* =========================================================
   Animação de entrada
   ========================================================= */
const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

/* =========================================================
   Terminal do hero: log de um agente em execução
   ========================================================= */
const terminalLines = [
    ['t-dim', '$ docker compose up agent-runtime'],
    ['t-ok', '✓ n8n · postgres · agent prontos'],
    ['', ''],
    ['t-step', '→ webhook   ', 'POST /whatsapp/inbound  200'],
    ['t-step', '→ sanitize  ', 'payload.schema ok · session#4821 locked'],
    ['t-step', '→ memory    ', '12 mensagens carregadas (supabase)'],
    ['t-step', '→ rag       ', 'top_k=4 · rerank · score 0.91'],
    ['t-step', '→ agent     ', 'tool_call: verificar_disponibilidade'],
    ['t-key',  '            ', '{ "data": "2026-11-14", "periodo": "manha" }'],
    ['t-step', '→ api       ', 'GET /agenda  200 · 284ms'],
    ['t-step', '→ guardrail ', 'resposta ancorada no contexto · schema ok'],
    ['t-step', '→ agent     ', 'tool_call: confirmar_agendamento'],
    ['t-step', '→ db        ', 'INSERT agendamentos  1 row'],
    ['t-ok',   '✓ resposta enviada ao cliente · 1.9s total'],
];

const terminal = document.getElementById('terminal-body');

function renderLine([cls, a, b]) {
    const line = document.createElement('div');
    if (b !== undefined) {
        const label = document.createElement('span');
        label.className = cls;
        label.textContent = a;
        line.append(label, document.createTextNode(b));
    } else {
        line.className = cls;
        line.textContent = a || ' ';
    }
    return line;
}

function runTerminal() {
    terminal.textContent = '';
    if (prefersReducedMotion) {
        terminalLines.forEach((l) => terminal.append(renderLine(l)));
        return;
    }
    const cursor = document.createElement('span');
    cursor.className = 'cursor';
    let i = 0;
    const next = () => {
        cursor.remove();
        if (i < terminalLines.length) {
            terminal.append(renderLine(terminalLines[i++]));
            terminal.append(cursor);
            setTimeout(next, i === 1 ? 700 : 380 + Math.random() * 320);
        } else {
            terminal.append(cursor);
            setTimeout(runTerminal, 5000);
        }
    };
    next();
}

if (terminal) runTerminal();

/* =========================================================
   Fluxo interativo: "O caminho do dado"
   ========================================================= */
const flowSteps = [
    {
        icon: 'bx-broadcast',
        label: 'Webhook',
        title: 'Ingestão event-driven',
        text: 'Mensagens chegam em tempo real via webhooks do WhatsApp Business API, Teams, Slack ou de um sistema interno. Nada de polling: cada evento dispara o fluxo na hora.',
        rule: 'Responder 200 rápido e processar de forma assíncrona — o canal nunca fica esperando.',
        code: '<span class="c">// evento recebido</span>\n{ <span class="k">"from"</span>: <span class="s">"5562..."</span>, <span class="k">"type"</span>: <span class="s">"text"</span>,\n  <span class="k">"text"</span>: <span class="s">"Tem horário sábado de manhã?"</span> }',
        tags: ['Webhooks', 'WhatsApp Business API', 'Filas', 'n8n'],
    },
    {
        icon: 'bx-filter-alt',
        label: 'Sanitização',
        title: 'Sanitização em JS / Python',
        text: 'O payload bruto é validado contra um schema, normalizado e deduplicado. Controle de concorrência por sessão evita que duas mensagens seguidas gerem respostas cruzadas.',
        rule: 'Dado sujo nunca chega ao LLM nem ao banco.',
        code: '<span class="k">const</span> msg = schema.parse(body)\n<span class="k">if</span> (<span class="k">await</span> lock.isBusy(msg.from)) <span class="k">return</span> queue.push(msg)',
        tags: ['JavaScript', 'Python', 'Schemas', 'Locks de sessão'],
    },
    {
        icon: 'bx-data',
        label: 'Memória',
        title: 'Memória em PostgreSQL',
        text: 'Histórico, estado da conversa e dados do cliente ficam persistidos no PostgreSQL/Supabase. O agente sempre recebe o contexto certo — e o time consegue auditar cada conversa.',
        rule: 'Estado fora do LLM: o modelo é stateless, o banco é a fonte da verdade.',
        code: '<span class="k">select</span> role, content <span class="k">from</span> messages\n<span class="k">where</span> session_id = $1 <span class="k">order by</span> created_at <span class="k">desc limit</span> 12',
        tags: ['PostgreSQL', 'Supabase', 'RLS', 'pgvector'],
    },
    {
        icon: 'bx-brain',
        label: 'Agente LLM',
        title: 'Agente com Tool Calling + RAG',
        text: 'O LLM interpreta a intenção e decide qual ferramenta chamar. Quando precisa de conhecimento, busca trechos relevantes via RAG (embeddings, busca semântica e re-ranking) em vez de inventar.',
        rule: 'A IA decide a rota — mas só pode agir através de ferramentas com contrato definido.',
        code: '<span class="c">// o modelo escolhe a ferramenta</span>\ntool_call: <span class="s">"verificar_disponibilidade"</span>\nargs: { <span class="k">"data"</span>: <span class="s">"2026-11-14"</span>, <span class="k">"periodo"</span>: <span class="s">"manha"</span> }',
        tags: ['OpenAI', 'Claude', 'Gemini', 'MCP', 'RAG', 'Guardrails'],
    },
    {
        icon: 'bx-transfer-alt',
        label: 'API externa',
        title: 'Execução em sistemas reais',
        text: 'Cada ferramenta é uma chamada HTTP REST para CRM, ERP, agenda ou ITSM. Argumentos são validados antes da chamada; falhas acionam retry e, se persistirem, escalam para um humano.',
        rule: 'Código determinístico valida e grava. O LLM nunca escreve direto no banco.',
        code: 'POST /agendamentos  <span class="s">201</span>\n<span class="c">// erro? → Error Trigger → retry(3, backoff) → escalar_atendimento</span>',
        tags: ['APIs REST', 'Microsoft Graph', 'CRM / ERP', 'ITSM', 'Error Triggers'],
    },
    {
        icon: 'bx-line-chart',
        label: 'Observabilidade',
        title: 'Resposta & observabilidade',
        text: 'A resposta volta ao cliente e cada etapa gera log estruturado. Dashboards em SQL e Looker Studio mostram volumetria, latência, conversão e a saúde de cada integração.',
        rule: 'O que não é medido não melhora — e não se defende numa reunião de ROI.',
        code: '<span class="k">select</span> date_trunc(<span class="s">\'hour\'</span>, created_at), <span class="k">avg</span>(latency_ms)\n<span class="k">from</span> agent_runs <span class="k">group by</span> 1',
        tags: ['SQL', 'Looker Studio', 'Logs', 'Docker', 'VPS'],
    },
];

const flow = document.querySelector('.flow');
const flowPanel = document.getElementById('flow-panel');

function renderFlowPanel(i) {
    const s = flowSteps[i];
    flowPanel.innerHTML = `
        <h3><i class='bx ${s.icon}'></i> ${s.title}</h3>
        <p>${s.text}</p>
        <p class="fp-rule"><i class='bx bx-bulb'></i><span>${s.rule}</span></p>
        <pre><code>${s.code}</code></pre>
        <ul class="chips">${s.tags.map((t) => `<li>${t}</li>`).join('')}</ul>`;
    flowPanel.setAttribute('aria-labelledby', `flow-tab-${i}`);
}

function selectFlowStep(i, focus = false) {
    flow.querySelectorAll('.flow-node').forEach((btn, j) => {
        const selected = i === j;
        btn.setAttribute('aria-selected', String(selected));
        btn.tabIndex = selected ? 0 : -1;
        if (selected && focus) btn.focus();
    });
    renderFlowPanel(i);
}

if (flow && flowPanel) {
    flowSteps.forEach((s, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'flow-node';
        btn.id = `flow-tab-${i}`;
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-controls', 'flow-panel');
        btn.innerHTML = `
            <span class="fn-icon"><i class='bx ${s.icon}'></i></span>
            <span class="fn-text"><span class="fn-step">0${i + 1}</span><span class="fn-label">${s.label}</span></span>`;
        btn.addEventListener('click', () => selectFlowStep(i));
        flow.append(btn);
    });

    // navegação por teclado entre as abas
    flow.addEventListener('keydown', (e) => {
        const current = flowSteps.findIndex((_, j) => flow.children[j].getAttribute('aria-selected') === 'true');
        let next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (current + 1) % flowSteps.length;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (current - 1 + flowSteps.length) % flowSteps.length;
        if (next !== null) { e.preventDefault(); selectFlowStep(next, true); }
    });

    selectFlowStep(0);
}

/* =========================================================
   Demo ao vivo do clinic-agent
   ========================================================= */
const DEMO_URL = 'https://clinic-agent-gvjh.onrender.com';
const demoDialog = document.getElementById('demo-dialog');

if (demoDialog) {
    const frame = document.getElementById('demo-frame');
    const loading = document.getElementById('demo-loading');

    // O servidor gratuito dorme sem uso: acorda ao carregar a página, antes do clique.
    fetch(`${DEMO_URL}/health`, { mode: 'no-cors' }).catch(() => {});

    document.querySelectorAll('[data-demo-open]').forEach((btn) => btn.addEventListener('click', (e) => {
        // No celular a demo fica apertada num painel: abre em nova aba (um link já faz isso sozinho).
        if (window.matchMedia('(max-width: 768px)').matches || typeof demoDialog.showModal !== 'function') {
            if (btn.tagName !== 'A') window.open(DEMO_URL, '_blank', 'noopener');
            return;
        }
        e.preventDefault();
        if (!frame.src) {
            frame.addEventListener('load', () => { loading.hidden = true; }, { once: true });
            frame.src = `${DEMO_URL}/?embed=1`;
        }
        demoDialog.showModal();
    }));

    demoDialog.querySelector('[data-demo-close]').addEventListener('click', () => demoDialog.close());
    // fechar ao clicar fora do painel
    demoDialog.addEventListener('click', (e) => { if (e.target === demoDialog) demoDialog.close(); });
}

/* =========================================================
   Ano no rodapé
   ========================================================= */
const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();
