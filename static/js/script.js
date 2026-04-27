// ── Navegação entre seções ───────────────────────────────────────────────────
document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.card').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.target).classList.add('active');
    });
});

// ── Helpers ──────────────────────────────────────────────────────────────────
async function post(endpoint, body) {
    const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    return res.json();
}

function showResult(id) {
    const el = document.getElementById(id);
    el.classList.add('show');
    return el;
}

function brl(n) {
    return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function resultItem(label, value, cls = '') {
    return `
        <div class="result-item">
            <div class="label">${label}</div>
            <div class="value ${cls}">${value}</div>
        </div>`;
}

async function calcFornecedor() {
    const preco    = document.getElementById('f-preco').value;
    const qualidade = document.getElementById('f-qualidade').value;
    const entrega  = document.getElementById('f-entrega').value;

    if (!preco || !qualidade || !entrega) return alert('Preencha todos os campos.');

    const d = await post('/api/fornecedor', { preco, qualidade, entrega });
    const el = showResult('r-fornecedor');

    const statusCls = d.media >= 8 ? 'accent' : d.media >= 6 ? 'blue' : d.media >= 4 ? 'warn' : 'danger';

    el.innerHTML = `
        <div class="result-grid">
            ${resultItem('Média Ponderada', d.media.toFixed(2), statusCls)}
            ${resultItem('Classificação', d.status, statusCls)}
            ${resultItem('Preço × 0,40', d.detalhes.preco_pond)}
            ${resultItem('Qualidade × 0,35', d.detalhes.qualidade_pond)}
            ${resultItem('Entrega × 0,25', d.detalhes.entrega_pond)}
        </div>
        <div class="alert ${d.media >= 6 ? 'ok' : 'bad'}">
            ${d.media >= 6
                ? ` Fornecedor aprovado com média ${d.media.toFixed(2)}`
                : ` Fornecedor reprovado — média abaixo de 6,0`}
        </div>`;
}

async function calcFinanceiro() {
    const capital = document.getElementById('fi-capital').value;
    const taxa    = document.getElementById('fi-taxa').value;
    const periodo = document.getElementById('fi-periodo').value;

    if (!capital || !taxa || !periodo) return alert('Preencha todos os campos.');

    const d = await post('/api/financeiro', { capital, taxa, periodo });
    const el = showResult('r-financeiro');

    el.innerHTML = `
        <div class="result-grid">
            ${resultItem('Montante Final', brl(d.montante), 'accent')}
            ${resultItem('Juros Totais', brl(d.juros), 'warn')}
            ${resultItem('Taxa Informada', d.taxa_informada + '% a.a.')}
            ${resultItem('Taxa Máxima', d.taxa_maxima + '% a.a.')}
        </div>
        <div class="alert ${d.viavel ? 'ok' : 'bad'}">
            ${d.viavel
                ? `✔ Investimento viável — taxa dentro do limite de 8% a.a.`
                : `✘ Investimento inviável — taxa de ${d.taxa_informada}% supera o limite de 8% a.a.`}
        </div>`;
}

async function calcSensor() {
    const valor = document.getElementById('s-valor').value;
    if (valor === '') return alert('Informe um valor entre 0 e 255.');

    const d = await post('/api/sensor', { valor });
    if (d.erro) return alert(d.erro);

    const el = showResult('r-sensor');

    const bits = d.binario.split('').map(b =>
        `<span class="${b === '1' ? 'one' : 'zero'}">${b}</span>`
    ).join('');

    el.innerHTML = `
        <div class="binary-display">${bits}</div>
        <div class="result-grid">
            ${resultItem('Decimal', d.decimal)}
            ${resultItem('Binário (8 bits)', d.binario, 'accent')}
            ${resultItem('Hexadecimal', d.hex, 'blue')}
            ${resultItem('Intensidade', d.percentual + '%')}
        </div>
        <div style="margin-bottom:12px">
            <div class="label" style="font-size:11px;color:var(--muted);margin-bottom:6px">NÍVEL DE INTENSIDADE</div>
            <div class="progress-bar-wrap">
                <div class="progress-bar" style="width:${d.percentual}%"></div>
            </div>
        </div>
        <div class="alert info">⚙ ${d.estado}</div>`;
}

document.getElementById('s-valor')?.addEventListener('input', function () {
    const r = document.getElementById('s-range');
    if (r && this.value >= 0 && this.value <= 255) r.value = this.value;
});

async function calcTemperatura() {
    const valor  = document.getElementById('t-valor').value;
    const origem = document.getElementById('t-escala').value;

    if (valor === '') return alert('Informe um valor de temperatura.');

    const d = await post('/api/temperatura', { valor, origem });
    if (d.erro) return alert(d.erro);

    const el = showResult('r-temperatura');

    el.innerHTML = `
        <div class="result-grid">
            ${resultItem('Celsius (°C)',    d.celsius + ' °C',    'accent')}
            ${resultItem('Kelvin (K)',      d.kelvin + ' K',      'blue')}
            ${resultItem('Fahrenheit (°F)', d.fahrenheit + ' °F', 'warn')}
        </div>
        <div class="alert info">
            Fórmulas: K = °C + 273,15 &nbsp;|&nbsp; °F = °C × 9/5 + 32
        </div>`;
}

let resCount = 2;

function addResistencia() {
    resCount++;
    const wrap = document.getElementById('res-inputs');
    const div  = document.createElement('div');
    div.className = 'field res-field';
    div.innerHTML = `
        <label>R${resCount} (Ω)</label>
        <input type="number" class="res-val" placeholder="Ex: 100" min="0" />`;
    wrap.appendChild(div);
}

function removeResistencia() {
    if (resCount <= 2) return;
    const wrap = document.getElementById('res-inputs');
    wrap.removeChild(wrap.lastElementChild);
    resCount--;
}

async function calcResistencia() {
    const tipo = document.querySelector('input[name="tipo"]:checked').value;
    const resistencias = [...document.querySelectorAll('.res-val')]
        .map(i => i.value)
        .filter(v => v !== '');

    if (resistencias.length === 0) return alert('Informe ao menos uma resistência.');

    const d = await post('/api/resistencia', { tipo, resistencias });
    if (d.erro) return alert(d.erro);

    const el = showResult('r-resistencia');

    const formula = tipo === 'serie'
        ? 'Req = R1 + R2 + ... + Rn'
        : 'Req = 1 / (1/R1 + 1/R2 + ... + 1/Rn)';

    const listaRes = d.valores.map((v, i) =>
        resultItem(`R${i + 1}`, v + ' Ω')
    ).join('');

    el.innerHTML = `
        <div class="result-grid">
            ${resultItem('Resistência Equiv.', d.equivalente + ' Ω', 'accent')}
            ${resultItem('Tipo', tipo === 'serie' ? 'Série' : 'Paralelo', 'blue')}
            ${resultItem('Qtd. Resistores', d.quantidade)}
            ${listaRes}
        </div>
        <div class="alert info">📐 ${formula}</div>`;
}
