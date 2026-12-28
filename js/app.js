/* =========================================================
   CONFIGURAÇÃO GLOBAL, DADOS E UTILITÁRIOS
   ========================================================= */
const ZAP = '5500000000000'; // troque pelo seu WhatsApp: 55 + DDD + número
const INSTA = 'https://instagram.com/house3.d';
const $ = id => document.getElementById(id);
const calmo = false;
const enviar = t => window.open('https://wa.me/' + ZAP + '?text=' + encodeURIComponent(t), '_blank');
const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const CORES = [
  ['Verde-limão', '#c6ff00'], ['Branco', '#ffffff'], ['Preto', '#3a3a3a'], ['Cinza', '#999999'],
  ['Vermelho', '#ff2d2d'], ['Laranja', '#ff8a00'], ['Amarelo', '#ffe000'], ['Verde', '#00b050'],
  ['Turquesa', '#00d5c8'], ['Azul', '#1e6bff'], ['Roxo', '#8b3dff'], ['Rosa', '#ff4fa3'],
  ['Marrom', '#9a5b34'], ['Dourado', '#d4af37'], ['Prata', '#c8ced6']
];

const PRODUTOS = [
  ['Vaso facetado', 'Decoração', 49.9, 'M60 40H140L160 90L130 160H70L40 90ZM40 90L80 75L100 160L120 75L160 90M60 40L80 75L100 40L120 75L140 40'],
  ['Luminária espiral', 'Decoração', 119.9, 'M70 160H130L120 145H80ZM80 145C30 110 45 40 100 25C155 40 170 110 120 145M80 145C80 90 110 50 100 25M120 145C150 100 120 60 100 25'],
  ['Suporte de headset', 'Setup', 69.9, 'M55 160H145V145H108V55Q108 40 135 40V25H65V40Q92 40 92 55V145H55Z'],
  ['Suporte de celular', 'Setup', 29.9, 'M45 150H155L140 125H120L150 45H105L80 125H60Z'],
  ['Chaveiro com nome', 'Presentes', 19.9, 'M60 70H160Q175 70 175 95T160 120H60L30 95ZM55 95a6 6 0 1 0 .1 0M80 95H150'],
  ['Dragão articulado', 'Presentes', 59.9, 'M30 130Q50 80 80 110T130 100Q140 50 170 55L160 70L180 80L150 90Q150 140 100 140T30 130M80 110L75 70L105 95L115 55L130 100'],
  ['Suporte de controle', 'Setup', 54.9, 'M45 150H155L145 120H115L125 65Q125 45 100 45Q75 45 75 65L85 120H55ZM75 85H125'],
  ['Bandeja geométrica', 'Decoração', 44.9, 'M35 120L60 70H140L165 120L140 150H60ZM60 70L75 110H125L140 70M35 120L75 110M165 120L125 110']
];

document.querySelectorAll('.ig').forEach(a => a.href = INSTA);
$('faixa').innerHTML = '<span>Decoração ✦ Setup ✦ Presentes ✦ Laboratório 3D ✦ Sob medida ✦</span>'.repeat(8);
$('cor').innerHTML = CORES.map(([n]) => `<option>${n}</option>`).join('');

/* =========================================================
   NAVEGAÇÃO POR ABAS
   ========================================================= */
(() => {
  const q = s => [...document.querySelectorAll(s)];
  function abrir() {
    let a = location.hash.slice(1);
    if (!q('.abas a').some(l => l.hash === '#' + a)) a = 'inicio';
    q('[data-aba]').forEach(e => e.hidden = !e.dataset.aba.split(' ').includes(a));
    q('.abas a').forEach(l => l.hash === '#' + a ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current'));
    requestAnimationFrame(() => scrollTo({ top: 0, behavior: 'instant' }));
  }
  addEventListener('hashchange', abrir);
  abrir();
})();

/* =========================================================
   LOJA & CARRINHO (SUPORTA CATÁLOGO E PEÇAS PERSONALIZADAS)
   ========================================================= */
let carrinho = [];

function atualizarCarrinho() {
  $('qtd').textContent = carrinho.length;
  $('lista').innerHTML = carrinho.map((item, n) => `
    <p>
      <span>
        <b>${item.nome}</b>
        ${item.detalhe ? `<small>${item.detalhe}</small>` : ''}
        ${brl(item.preco)}
      </span>
      <button data-r="${n}">Remover</button>
    </p>
  `).join('') || '<p>Adicione um produto para começar.</p>';
  $('total').textContent = 'Total: ' + brl(carrinho.reduce((s, x) => s + x.preco, 0));
}

function voarParaCarrinho(origemEl) {
  if (calmo || !origemEl) return;
  const a = origemEl.getBoundingClientRect();
  const b = $('abrir').getBoundingClientRect();
  const d = document.createElement('i');
  d.className = 'voa';
  d.style.left = a.left + 'px';
  d.style.top = a.top + 'px';
  document.body.append(d);
  d.animate([{}, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) rotate(360deg) scale(.4)` }], { duration: 650, easing: 'ease-in' }).onfinish = () => d.remove();
}

function mostrarProdutos(cat) {
  $('grade').innerHTML = PRODUTOS.map((p, i) => cat !== 'Todos' && p[1] !== cat ? '' : `
    <article class="item">
      <svg viewBox="0 0 200 180" aria-hidden="true"><path d="${p[3]}"/></svg>
      <h3>${p[0]}</h3>
      <p>${p[1]}</p>
      <div><b>${brl(p[2])}</b><button class="btn sm" data-i="${i}">Adicionar</button></div>
    </article>
  `).join('');
  [...$('filtros').children].forEach(b => b.setAttribute('aria-pressed', b.textContent === cat));
}
['Todos', 'Decoração', 'Setup', 'Presentes'].forEach(c => {
  const b = document.createElement('button');
  b.className = 'btn';
  b.textContent = c;
  b.onclick = () => mostrarProdutos(c);
  $('filtros').append(b);
});
mostrarProdutos('Todos');
atualizarCarrinho();

document.addEventListener('click', e => {
  const { i, r } = e.target.dataset;
  if (i != null) {
    const p = PRODUTOS[+i];
    carrinho.push({ nome: p[0], preco: p[2], detalhe: p[1] });
    atualizarCarrinho();
    voarParaCarrinho(e.target);
    e.target.textContent = 'Adicionado';
    setTimeout(() => e.target.textContent = 'Adicionar', 900);
  }
  if (r != null) {
    carrinho.splice(+r, 1);
    atualizarCarrinho();
  }
});
$('abrir').onclick = () => $('carrinho').classList.add('aberto');
$('fechar').onclick = () => $('carrinho').classList.remove('aberto');
$('finalizar').onclick = () => carrinho.length && enviar(
  'Olá! Quero pedir:\n' +
  carrinho.map(x => `- ${x.nome}${x.detalhe ? ' (' + x.detalhe + ')' : ''} — ${brl(x.preco)}`).join('\n') +
  '\n' + $('total').textContent
);
$('form').onsubmit = e => {
  e.preventDefault();
  enviar(`Olá, sou ${$('nome').value}. Quero uma peça sob medida.\nCor: ${$('cor').value}\nMaterial: ${$('mat-pedido').value}\nIdeia: ${$('ideia').value}`);
};

if (!calmo) {
  document.addEventListener('pointermove', e => {
    const c = e.target.closest('.item');
    if (!c || e.pointerType !== 'mouse') return;
    const r = c.getBoundingClientRect();
    c.style.transform = `perspective(600px) rotateY(${((e.clientX - r.left) / r.width - .5) * 14}deg) rotateX(${(.5 - (e.clientY - r.top) / r.height) * 14}deg)`;
  });
  document.addEventListener('pointerout', e => {
    const c = e.target.closest('.item');
    if (c && !c.contains(e.relatedTarget)) c.style.transform = '';
  });
}


/* =========================================================
   VITRINE 3D, TORRE DE CAMADAS, ANIMAÇÃO DE SCROLL E FUNDO
   ========================================================= */
(() => {
  const step = 360 / PRODUTOS.length;
  $('roda').innerHTML = PRODUTOS.map((p, i) => `
    <a href="#loja" draggable="false" style="transform:rotateY(${i * step}deg) translateZ(245px)">
      <svg viewBox="0 0 200 180" aria-hidden="true"><path d="${p[3]}"/></svg>
      ${p[0]}
    </a>
  `).join('');

  const area = $('cena3d');
  let ang = 0, x = null, andou = 0, sobre = false, pausada = false;
  area.onpointerdown = e => { x = e.clientX; andou = 0; };
  addEventListener('pointermove', e => {
    if (x === null) return;
    const d = e.clientX - x;
    x = e.clientX;
    andou += Math.abs(d);
    ang += d * .4;
  });
  addEventListener('pointerup', () => x = null);
  addEventListener('pointercancel', () => x = null);
  area.onclick = e => { if (andou > 8) e.preventDefault(); };
  area.onpointerenter = e => sobre = e.pointerType === 'mouse';
  area.onpointerleave = () => sobre = false;
  $('pausa').onclick = () => {
    pausada = !pausada;
    $('pausa').textContent = pausada ? 'Girar vitrine' : 'Pausar vitrine';
  };
  (function gira() {
    if (!pausada && x === null) ang += .35;
    $('roda').style.transform = `translateZ(-245px) rotateY(${ang}deg)`;
    requestAnimationFrame(gira);
  })();

  // Índice editorial interativo "O que dá para imprimir"
  const IDEIAS_DATA = [
    {
      num: '01', titulo: 'Para a casa', mini: 'Vasos · Luminárias · Organizadores',
      desc: 'Peças de decoração com geometria paramétrica, textura em camadas e acabamento fosco ou Silk para renovar qualquer ambiente.',
      cta: 'Ver decoração na loja', href: '#loja',
      svg: '<svg viewBox="0 0 200 200"><path d="M62 38H138L162 96L132 168H68L38 96Z"/><path d="M38 96L78 82L100 168L122 82L162 96"/><path d="M62 38L78 82L100 38L122 82L138 38"/><ellipse cx="100" cy="38" rx="38" ry="8"/></svg>'
    },
    {
      num: '02', titulo: 'Para o setup', mini: 'Headset · Controles · Celular · Cabos',
      desc: 'Suportes ergonômicos e organizadores feitos sob medida para deixar sua mesa limpa, funcional e combinando com a cor do seu setup.',
      cta: 'Ver itens de setup', href: '#loja',
      svg: '<svg viewBox="0 0 200 200"><path d="M52 166H148V150H110V62Q110 42 140 42V28H60V42Q90 42 90 62V150H52Z"/><path d="M66 150H134"/><path d="M72 42H128"/></svg>'
    },
    {
      num: '03', titulo: 'Para presentear', mini: 'Chaveiros · Placas LED · Esculturas de Pets',
      desc: 'Presentes únicos personalizados com nome, logo ou a escultura 3D da raça do pet — criados na hora aqui no site.',
      cta: 'Personalizar presente', href: '#laboratorio',
      svg: '<svg viewBox="0 0 200 200"><rect x="44" y="64" width="112" height="72" rx="36"/><circle cx="72" cy="100" r="11"/><circle cx="34" cy="100" r="18"/><path d="M96 100H136"/><path d="M96 90H126"/><path d="M96 110H120"/></svg>'
    },
    {
      num: '04', titulo: 'Para o seu negócio', mini: 'Displays · Placas QR Code · Brindes com logo',
      desc: 'Lotes personalizados com a sua marca para balcão, eventos, cafeterias e equipes — com condições especiais para quantidade.',
      cta: 'Solicitar lote corporativo', href: '#sob-medida',
      svg: '<svg viewBox="0 0 200 200"><rect x="48" y="34" width="104" height="120" rx="12"/><path d="M36 168H164L154 154H46Z"/><rect x="68" y="54" width="26" height="26"/><rect x="106" y="54" width="26" height="26"/><rect x="68" y="92" width="26" height="26"/><path d="M108 94H130V116H108M118 104H130"/></svg>'
    },
    {
      num: '05', titulo: 'Para consertar', mini: 'Engrenagens · Encaixes · Peças de reposição',
      desc: 'Quebrou uma peça difícil de encontrar? Modelamos e imprimimos em PETG resistente pelas medidas exatas do original.',
      cta: 'Testar engrenagem no Lab 3D', href: '#laboratorio',
      svg: '<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="24"/><circle cx="100" cy="100" r="48"/><path d="M92 34H108L112 52L126 57L140 46L152 58L142 72L147 86L166 90V106L147 110L142 124L152 138L140 150L126 140L112 145L108 164H92L88 145L74 140L60 150L48 138L58 124L53 110L34 106V90L53 86L58 72L48 58L60 46L74 57L88 52Z"/></svg>'
    },
    {
      num: '06', titulo: 'Para a festa', mini: 'Topos de bolo · Lembrancinhas · Enfeites',
      desc: 'Topos com nome, idade ou tema e lembrancinhas em série com acabamento limpo e cores que combinam com a decoração.',
      cta: 'Pedir sob medida', href: '#sob-medida',
      svg: '<svg viewBox="0 0 200 200"><path d="M100 28L112 58L144 62L120 84L126 116L100 100L74 116L80 84L56 62L88 58Z"/><path d="M100 100V174"/><path d="M70 174H130"/></svg>'
    }
  ];
  const listaIdeias = $('ideias-lista');
  function ativaIdeia(idx) {
    const it = IDEIAS_DATA[idx];
    $('ideia-art').innerHTML = it.svg;
    $('ideia-titulo').textContent = it.titulo;
    $('ideia-desc').textContent = it.desc;
    $('ideia-cta').textContent = it.cta;
    $('ideia-cta').href = it.href;
    [...listaIdeias.children].forEach((b, i) => b.setAttribute('aria-selected', i === idx));
  }
  IDEIAS_DATA.forEach((it, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ideia-row';
    b.setAttribute('role', 'tab');
    b.innerHTML = `<span class="n">${it.num}</span><span><h3>${it.titulo}</h3><span class="mini">${it.mini}</span></span><span class="seta">→</span>`;
    b.onmouseenter = () => ativaIdeia(i);
    b.onclick = () => ativaIdeia(i);
    listaIdeias.append(b);
  });
  ativaIdeia(0);

  const torre = $('torre');
  [90, 120, 150, 170, 180, 170, 145, 115, 90, 75, 70, 80, 100, 125].forEach((w, i) => {
    const b = document.createElement('i');
    b.style.width = w + 'px';
    b.style.animationDelay = i * .22 + 's';
    torre.append(b);
  });

  if (!calmo) {
    const ob = new IntersectionObserver(l => l.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visto'); ob.unobserve(e.target); }
    }));
    document.querySelectorAll('.ideias div, .mat-card, .depo-card, .nasce h2, .insta h2, .chamada h2').forEach(e => {
      e.classList.add('surge');
      ob.observe(e);
    });
  }

  const c = $('fundo'), ctx = c.getContext('2d');
  const pecas = Array.from({ length: 22 }, () => ({
    x: Math.random(), y: Math.random(), r: 12 + Math.random() * 34, v: .15 + Math.random() * .5, a: Math.random() * 6
  }));
  let fw = 0, fh = 0, fdpr = 1;
  function ajustaFundo() {
    const nw = window.innerWidth, nh = window.innerHeight;
    const ndpr = Math.min(window.devicePixelRatio || 1, 2);
    if (nw !== fw || nh !== fh || ndpr !== fdpr) {
      fw = nw; fh = nh; fdpr = ndpr;
      c.width = Math.floor(fw * fdpr);
      c.height = Math.floor(fh * fdpr);
      ctx.setTransform(fdpr, 0, 0, fdpr, 0, 0);
    }
  }
  function desenha() {
    ajustaFundo();
    ctx.clearRect(0, 0, fw, fh);
    const mobile = fw <= 800;
    ctx.strokeStyle = mobile ? 'rgba(198,255,0,.14)' : 'rgba(198,255,0,.09)';
    ctx.lineWidth = mobile ? 1.2 : 1;
    pecas.forEach(p => {
      if (!calmo) {
        p.y -= (p.v * .45) / Math.max(fh, 1);
        p.x += (p.v * .18) / Math.max(fw, 1);
        p.a += .0018;
        if (p.y < -.1) p.y = 1.1;
        if (p.x > 1.1) p.x = -.1;
      }
      ctx.save();
      ctx.translate(p.x * fw, p.y * fh);
      ctx.rotate(p.a);
      for (let k = 0; k < 3; k++) ctx.strokeRect(-p.r / 2 + k * 6, -p.r / 2 - k * 6, p.r, p.r);
      ctx.restore();
    });
    if (!calmo) requestAnimationFrame(desenha);
  }
  desenha();
})();

