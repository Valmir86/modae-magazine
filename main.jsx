import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ShoppingBag,
  Search,
  User,
  Menu,
  X,
  Plus,
  Minus,
  Trash2,
  ShieldCheck,
  Package,
  Tag,
  LogOut,
  LayoutDashboard,
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Copy,
  Check,
  CreditCard,
  QrCode,
  MessageCircle,
  Mail,
  KeyRound,
  RefreshCw
} from 'lucide-react';
import './style.css';

// ============================================================================
// CONFIGURAÇÕES DA LOJA E E-MAIL ADMIN (PREENCHA AQUI)
// ============================================================================
const STORE_CONFIG = {
  whatsapp: '5511999999999', // DDI (55) + DDD + Número (somente números)
  pixKey: '12345678000199',   // Sua chave Pix (CPF, CNPJ, E-mail, Telefone ou Aleatória)
  merchantName: 'MODA E MAGAZINE', // Máx. 25 caracteres, sem acentos
  merchantCity: 'SAO PAULO',       // Máx. 15 caracteres, sem acentos

 // E-mails autorizados a entrar na área administrativa
  allowedAdmins: ['valmir.pereira86@hotmail.com'],

  // Configuração do EmailJS (Service ID já preenchido)
  emailjs: {
    serviceId: 'service_jalungp',
    templateId: '', // Cole aqui o Template ID (ex: 'template_xxxxxxx')
    publicKey: ''   // Cole aqui a Public Key (ex: 'xxxxxxxxxxxxxxx')
  }
};

// Gera payload Pix Copia e Cola válido (Padrão Banco Central BR Code / EMV)
function generatePixPayload({ key, name, city, amount, txid = '***' }) {
  const formatField = (id, value) => {
    const str = String(value);
    return id + str.length.toString().padStart(2, '0') + str;
  };

  const cleanText = (str, max) =>
    str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9 ]/g, '')
      .toUpperCase()
      .slice(0, max);

  const gui = formatField('00', 'br.gov.bcb.pix');
  const pixKeyField = formatField('01', key.trim());
  const merchantAccount = formatField('26', gui + pixKeyField);

  const payloadWithoutCRC = [
    formatField('00', '01'),
    merchantAccount,
    formatField('52', '0000'),
    formatField('53', '986'),
    amount > 0 ? formatField('54', Number(amount).toFixed(2)) : '',
    formatField('58', 'BR'),
    formatField('59', cleanText(name || 'LOJA', 25)),
    formatField('60', cleanText(city || 'BRASIL', 15)),
    formatField('62', formatField('05', cleanText(txid, 25) || '***')),
    '6304'
  ].join('');

  let crc = 0xffff;
  for (let i = 0; i < payloadWithoutCRC.length; i++) {
    crc ^= payloadWithoutCRC.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = (crc & 0x8000) !== 0 ? (crc << 1) ^ 0x1021 : crc << 1;
    }
  }
  const crcHex = (crc & 0xffff).toString(16).toUpperCase().padStart(4, '0');
  return payloadWithoutCRC + crcHex;
}

const seed = [
  { id: 1, name: 'Camisa Polo Litoral Surf', category: 'Moda masculina', price: 59.90, old: 79.90, colors: ['Preto', 'Branco', 'Azul'], sizes: ['P', 'M', 'G', 'GG'], stock: 24, description: 'Camisa polo casual, confortável e versátil.', emoji: '👕', image: '', offer: true },
  { id: 2, name: 'Camiseta Básica Premium', category: 'Moda masculina', price: 39.90, old: 49.90, colors: ['Preto', 'Branco', 'Cinza'], sizes: ['P', 'M', 'G', 'GG'], stock: 32, description: 'Peça essencial para o dia a dia.', emoji: '👔', image: '', offer: true },
  { id: 3, name: 'Bolsa Urbana', category: 'Acessórios', price: 89.90, old: 0, colors: ['Preto', 'Caramelo'], sizes: ['Único'], stock: 12, description: 'Bolsa prática para acompanhar sua rotina.', emoji: '👜', image: '' },
  { id: 4, name: 'Mochila Escolar', category: 'Papelaria', price: 74.90, old: 89.90, colors: ['Roxo', 'Preto', 'Rosa'], sizes: ['Único'], stock: 18, description: 'Mochila espaçosa para estudos e trabalho.', emoji: '🎒', image: '', offer: true },
  { id: 5, name: 'Kit Caderno + Canetas', category: 'Papelaria', price: 29.90, old: 0, colors: ['Colorido'], sizes: ['Único'], stock: 40, description: 'Kit para organizar ideias e tarefas.', emoji: '📚', image: '' },
  { id: 6, name: 'Relógio Casual', category: 'Acessórios', price: 99.90, old: 119.90, colors: ['Preto', 'Dourado'], sizes: ['Único'], stock: 9, description: 'Design moderno para diferentes ocasiões.', emoji: '⌚', image: '', offer: true },
  { id: 7, name: 'Tênis Casual', category: 'Calçados', price: 129.90, old: 0, colors: ['Branco', 'Preto'], sizes: ['37', '38', '39', '40', '41', '42'], stock: 15, description: 'Conforto e estilo para todos os dias.', emoji: '👟', image: '' },
  { id: 8, name: 'Estojo Escolar', category: 'Papelaria', price: 19.90, old: 0, colors: ['Roxo', 'Azul', 'Rosa'], sizes: ['Único'], stock: 26, description: 'Estojo compacto para seus materiais.', emoji: '✏️', image: '' }
];

const money = n => Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const read = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } };

const ProductVisual = ({ item, className = '', imgStyle = {} }) => {
  if (item?.image) {
    return (
      <img
        src={item.image}
        alt={item.name}
        className={className}
        style={{ width: '100%', height: '100%', objectFit: 'cover', ...imgStyle }}
      />
    );
  }
  return <span className={className}>{item?.emoji || '🛍️'}</span>;
};

function App() {
  const [products, setProducts] = useState(() => read('mm_products', seed));
  const [cart, setCart] = useState(() => read('mm_cart', []));
  const [category, setCategory] = useState('Todos');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [drawer, setDrawer] = useState(false);
  const [view, setView] = useState('store');
  const [admin, setAdmin] = useState(() => read('mm_admin', false));

  // Estados do Login Admin por Código no E-mail (OTP)
  const [adminEmail, setAdminEmail] = useState('');
  const [otpStep, setOtpStep] = useState('email'); // 'email' | 'code'
  const [otpInput, setOtpInput] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState({ code: '', expiresAt: 0, demoVisible: false });
  const [sendingCode, setSendingCode] = useState(false);

  const [customer, setCustomer] = useState(() => read('mm_customer', null));
  const [custForm, setCustForm] = useState({ name: '', email: '', phone: '' });
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(null);
  const [previewImg, setPreviewImg] = useState('');
  const [orders, setOrders] = useState(() => read('mm_orders', []));

  // Estados de pagamento e modal pós-compra
  const [paymentMethod, setPaymentMethod] = useState('pix'); // 'pix' | 'card_store'
  const [activeOrderModal, setActiveOrderModal] = useState(null);
  const [copiedPix, setCopiedPix] = useState(false);

  useEffect(() => localStorage.setItem('mm_products', JSON.stringify(products)), [products]);
  useEffect(() => localStorage.setItem('mm_cart', JSON.stringify(cart)), [cart]);
  useEffect(() => localStorage.setItem('mm_orders', JSON.stringify(orders)), [orders]);
  useEffect(() => localStorage.setItem('mm_admin', JSON.stringify(admin)), [admin]);
  useEffect(() => localStorage.setItem('mm_customer', JSON.stringify(customer)), [customer]);

  useEffect(() => {
    setPreviewImg(editing?.image || '');
  }, [editing]);

  const categories = ['Todos', 'Moda masculina', 'Moda feminina', 'Calçados', 'Acessórios', 'Papelaria'];
  const filtered = useMemo(
    () => products.filter(p => (category === 'Todos' || p.category === category) && p.name.toLowerCase().includes(query.toLowerCase())),
    [products, category, query]
  );

  const total = cart.reduce((s, x) => s + x.price * x.qty, 0);
  const say = t => { setNotice(t); setTimeout(() => setNotice(''), 3200); };

  function add(p, variant = { color: p.colors?.[0] || 'Único', size: p.sizes?.[0] || 'Único' }) {
    setCart(c => {
      let found = c.find(x => x.id === p.id && x.color === variant.color && x.size === variant.size);
      return found
        ? c.map(x => x === found ? { ...x, qty: Math.min(x.qty + 1, p.stock) } : x)
        : [...c, { ...p, ...variant, qty: 1 }];
    });
    setDrawer(true);
    setSelected(null);
  }

  function qty(i, d) {
    setCart(c => c.map((x, n) => n === i ? { ...x, qty: Math.max(1, Math.min(x.qty + d, products.find(p => p.id === x.id)?.stock || 99)) } : x));
  }

  // Envia código de 6 dígitos para o e-mail do administrador via EmailJS
  async function handleSendAdminCode(e) {
    if (e) e.preventDefault();
    const normalizedEmail = adminEmail.trim().toLowerCase();

    if (!STORE_CONFIG.allowedAdmins.map(m => m.toLowerCase()).includes(normalizedEmail)) {
      say('Este e-mail não tem permissão de administrador.');
      return;
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 5 * 60 * 1000; // Válido por 5 minutos
    setSendingCode(true);

    const { serviceId, templateId, publicKey } = STORE_CONFIG.emailjs;
    const hasEmailJs = serviceId && templateId && publicKey;

    if (hasEmailJs) {
      try {
        const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            service_id: serviceId,
            template_id: templateId,
            user_id: publicKey,
            template_params: {
              to_email: normalizedEmail,
              code,
              store_name: 'Moda & Magazine'
            }
          })
        });
        if (!res.ok) throw new Error('Falha no disparo');
        setGeneratedOtp({ code, expiresAt, demoVisible: false });
        setOtpStep('code');
        setOtpInput('');
        say(`Código enviado para ${normalizedEmail}!`);
      } catch {
        say('Erro ao enviar e-mail. Verifique Template ID e Public Key.');
      } finally {
        setSendingCode(false);
      }
    } else {
      // Fallback caso templateId ou publicKey ainda não tenham sido preenchidos
      setTimeout(() => {
        setGeneratedOtp({ code, expiresAt, demoVisible: true });
        setOtpStep('code');
        setOtpInput('');
        setSendingCode(false);
        say('Código gerado em modo demonstração!');
      }, 500);
    }
  }

  function handleVerifyAdminCode(e) {
    e.preventDefault();
    if (!generatedOtp.code) return;

    if (Date.now() > generatedOtp.expiresAt) {
      say('Código expirado. Solicite um novo código.');
      setOtpStep('email');
      return;
    }

    if (otpInput.trim() === generatedOtp.code) {
      setAdmin(true);
      setView('admin');
      setOtpStep('email');
      setOtpInput('');
      setGeneratedOtp({ code: '', expiresAt: 0, demoVisible: false });
      say('Acesso administrativo liberado!');
    } else {
      say('Código incorreto. Tente novamente.');
    }
  }

  function buildWhatsAppUrl(order) {
    const itemsText = order.items
      .map(item => `• ${item.qty}x ${item.name} (${item.color} | ${item.size}) — ${money(item.price * item.qty)}`)
      .join('\n');

    const paymentText =
      order.paymentMethod === 'pix'
        ? `💳 *Forma de pagamento:* Pix (Código gerado no site)\n📌 *Status:* Aguardando comprovante Pix`
        : `💳 *Forma de pagamento:* Cartão na loja\n📌 *Status:* Pedido SEPARADO para retirada/pagamento na loja`;

    const message = [
      `🛍️ *NOVO PEDIDO - MODA & MAGAZINE*`,
      `*Pedido:* #${order.id}`,
      `*Cliente:* ${order.customer.name}`,
      order.customer.phone ? `*Telefone:* ${order.customer.phone}` : '',
      ``,
      `*Itens do pedido:*`,
      itemsText,
      ``,
      `💰 *Total:* ${money(order.total)}`,
      paymentText
    ]
      .filter(Boolean)
      .join('\n');

    return `https://wa.me/${STORE_CONFIG.whatsapp}?text=${encodeURIComponent(message)}`;
  }

  function checkout() {
    if (!cart.length) return;
    if (!customer) {
      setView('customer');
      setDrawer(false);
      say('Preencha seus dados para finalizar o pedido.');
      return;
    }

    const orderId = 'MM' + Date.now().toString().slice(-6);
    const isPix = paymentMethod === 'pix';

    const pixCode = isPix
      ? generatePixPayload({
          key: STORE_CONFIG.pixKey,
          name: STORE_CONFIG.merchantName,
          city: STORE_CONFIG.merchantCity,
          amount: total,
          txid: orderId
        })
      : '';

    const order = {
      id: orderId,
      date: new Date().toLocaleString('pt-BR'),
      customer,
      items: cart,
      total,
      paymentMethod,
      pixCode,
      status: isPix ? 'Aguardando Pix' : 'Separado (Pagar na loja)'
    };

    // Abate o estoque dos itens para garantir a separação
    setProducts(prev =>
      prev.map(prod => {
        const boughtQty = cart
          .filter(c => c.id === prod.id)
          .reduce((sum, c) => sum + c.qty, 0);
        return boughtQty > 0 ? { ...prod, stock: Math.max(0, prod.stock - boughtQty) } : prod;
      })
    );

    setOrders(o => [order, ...o]);
    setCart([]);
    setDrawer(false);
    setCopiedPix(false);
    setActiveOrderModal(order);

    window.open(buildWhatsAppUrl(order), '_blank', 'noopener,noreferrer');
  }

  function copyPixCode(code) {
    navigator.clipboard.writeText(code);
    setCopiedPix(true);
    say('Código Pix copiado!');
    setTimeout(() => setCopiedPix(false), 3000);
  }

  function updateOrderStatus(orderId, newStatus) {
    setOrders(prev => prev.map(o => (o.id === orderId ? { ...o, status: newStatus } : o)));
    say('Status do pedido atualizado.');
  }

  function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxSize = 600;
        let width = img.width;
        let height = img.height;

        if (width > height && width > maxSize) {
          height *= maxSize / width;
          width = maxSize;
        } else if (height > maxSize) {
          width *= maxSize / height;
          height = maxSize;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        setPreviewImg(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  }

  function saveProduct(e) {
    e.preventDefault();
    let f = new FormData(e.currentTarget);
    let p = {
      id: editing?.id || Date.now(),
      name: f.get('name'),
      category: f.get('category'),
      price: Number(f.get('price')),
      old: Number(f.get('old') || 0),
      stock: Number(f.get('stock')),
      description: f.get('description'),
      colors: f.get('colors').split(',').map(x => x.trim()).filter(Boolean),
      sizes: f.get('sizes').split(',').map(x => x.trim()).filter(Boolean),
      emoji: f.get('emoji') || '🛍️',
      image: previewImg,
      offer: f.get('offer') === 'on'
    };
    setProducts(ps => editing?.id ? ps.map(x => x.id === editing.id ? p : x) : [p, ...ps]);
    setEditing(null);
    setPreviewImg('');
    say('Produto salvo neste navegador.');
  }

  const Header = () => (
    <header className="header">
      <button className="icon-btn mobile" onClick={() => setView('menu')}><Menu /></button>
      <button className="brand" onClick={() => { setView('store'); setCategory('Todos'); }}>
        <span className="brandmark">M<span>+</span></span>
        <span>MODA <b>&</b> MAGAZINE<small>ESTILO • ACESSÓRIOS • PAPELARIA</small></span>
      </button>
      <div className="search">
        <Search size={18} />
        <input placeholder="O que você está procurando?" value={query} onChange={e => setQuery(e.target.value)} />
      </div>
      <nav>
        <button onClick={() => setView('customer')}><User size={18} /> Minha conta</button>
        <button onClick={() => setDrawer(true)}>
          <ShoppingBag size={18} /> Sacola <b className="count">{cart.reduce((s, x) => s + x.qty, 0)}</b>
        </button>
      </nav>
    </header>
  );

  return (
    <>
      <Header />

      {view === 'store' && (
        <>
          <div className="hero">
            <div>
              <span className="eyebrow">NOVIDADES E OFERTAS</span>
              <h1>Seu estilo.<br /><em>Suas escolhas.</em></h1>
              <p>Moda, acessórios e papelaria para todos os momentos.</p>
              <button className="yellow-btn" onClick={() => document.getElementById('catalogo').scrollIntoView({ behavior: 'smooth' })}>
                Explorar produtos <span>→</span>
              </button>
            </div>
            <div className="hero-art">
              <div className="orbit">M<span>+</span></div>
              <div className="hero-sticker">OFERTAS<br /><b>ESPECIAIS</b></div>
              <div className="hero-emoji">🛍️</div>
            </div>
          </div>

          <section className="benefits">
            <span>✓ Compra fácil pelo WhatsApp</span>
            <span>✓ Pague via Pix ou na loja</span>
            <span>✓ Separação rápida</span>
          </section>

          <main id="catalogo" className="catalog">
            <div className="section-head">
              <div>
                <span className="eyebrow purple">ESCOLHA O SEU FAVORITO</span>
                <h2>Encontre o que combina com você</h2>
              </div>
              <span className="muted">{filtered.length} produtos</span>
            </div>

            <div className="chips">
              {categories.map(c => (
                <button className={category === c ? 'chip active' : 'chip'} onClick={() => setCategory(c)} key={c}>{c}</button>
              ))}
            </div>

            <div className="products">
              {filtered.map(p => (
                <article className="product" key={p.id}>
                  <button className="product-image" onClick={() => setSelected(p)} style={{ overflow: 'hidden', padding: p.image ? 0 : undefined }}>
                    <ProductVisual item={p} className="product-emoji" />
                    {p.offer && <b className="sale">OFERTA</b>}
                  </button>
                  <div className="product-info">
                    <small>{p.category}</small>
                    <h3>{p.name}</h3>
                    <p>{p.description}</p>
                    <div className="price">
                      {money(p.price)} {p.old > p.price && <del>{money(p.old)}</del>}
                    </div>
                    <button className="add-btn" disabled={!p.stock} onClick={() => setSelected(p)}>
                      {p.stock ? <>Ver opções <Plus size={16} /></> : 'Esgotado'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
            {!filtered.length && <p className="empty">Nenhum produto encontrado.</p>}
          </main>

          <footer>
            <div className="footer-brand">MODA <b>&</b> MAGAZINE</div>
            <p>Moda, acessórios e papelaria em um só lugar.</p>
            <small>© {new Date().getFullYear()} Moda & Magazine. Todos os direitos reservados.</small>
            <button onClick={() => { setOtpStep('email'); setView(admin ? 'admin' : 'adminLogin'); }}>
              Acesso administrativo
            </button>
          </footer>
        </>
      )}

      {view === 'customer' && (
        <main className="panel narrow">
          <button className="back" onClick={() => setView('store')}><ArrowLeft size={16} /> Voltar à loja</button>
          <h2>Minha conta</h2>
          {customer ? (
            <>
              <p>Olá, <b>{customer.name}</b>!</p>
              <p>{customer.email} {customer.phone && `• ${customer.phone}`}</p>
              <button className="primary" onClick={() => setView('orders')}>Meus pedidos</button>
              <button className="text-btn" onClick={() => { setCustomer(null); say('Você saiu da conta.'); }}>Sair</button>
            </>
          ) : (
            <form className="form" onSubmit={e => {
              e.preventDefault();
              setCustomer(custForm);
              if (cart.length) {
                setDrawer(true);
                setView('store');
                say('Dados salvos! Agora finalize sua sacola.');
              } else {
                setView('store');
                say('Cadastro salvo neste navegador.');
              }
            }}>
              <p>Informe seus dados para enviarmos o pedido pelo WhatsApp e separarmos suas peças.</p>
              <label>Nome completo<input required value={custForm.name} onChange={e => setCustForm({ ...custForm, name: e.target.value })} /></label>
              <label>WhatsApp / Telefone<input required placeholder="(11) 99999-9999" value={custForm.phone} onChange={e => setCustForm({ ...custForm, phone: e.target.value })} /></label>
              <label>E-mail<input required type="email" value={custForm.email} onChange={e => setCustForm({ ...custForm, email: e.target.value })} /></label>
              <button className="primary">Salvar e continuar</button>
            </form>
          )}
        </main>
      )}

      {view === 'orders' && (
        <main className="panel">
          <button className="back" onClick={() => setView('store')}><ArrowLeft size={16} /> Voltar à loja</button>
          <h2>Meus pedidos</h2>
          {orders.filter(o => customer && o.customer.email === customer.email).map(o => (
            <div className="order" key={o.id} style={{ flexWrap: 'wrap', gap: 10 }}>
              <b>#{o.id}</b>
              <span>{o.date}</span>
              <span>{o.paymentMethod === 'pix' ? 'Pix' : 'Cartão na loja'}</span>
              <span>{money(o.total)}</span>
              <span style={{ fontWeight: 600, color: o.status.includes('Separado') ? '#2e7d32' : '#6a1b9a' }}>{o.status}</span>
              <button className="add-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setActiveOrderModal(o)}>
                Ver detalhes / WhatsApp
              </button>
            </div>
          ))}
          {!orders.filter(o => customer && o.customer.email === customer.email).length && (
            <p className="muted">Seus pedidos aparecerão aqui.</p>
          )}
        </main>
      )}

      {view === 'adminLogin' && (
        <main className="panel narrow">
          <button className="back" onClick={() => setView('store')}><ArrowLeft size={16} /> Voltar à loja</button>
          <div className="admin-mark"><ShieldCheck size={30} /></div>
          <h2>Área administrativa</h2>
          <p className="muted">Acesso protegido por código de verificação enviado ao e-mail do administrador.</p>

          {otpStep === 'email' ? (
            <form className="form" onSubmit={handleSendAdminCode}>
              <label>
                E-mail do administrador
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <Mail size={16} style={{ position: 'absolute', left: 12, color: '#888' }} />
                  <input
                    type="email"
                    required
                    placeholder="admin@modamagazine.com"
                    value={adminEmail}
                    onChange={e => setAdminEmail(e.target.value)}
                    style={{ paddingLeft: 36, width: '100%' }}
                  />
                </div>
              </label>
              <button className="primary" disabled={sendingCode}>
                {sendingCode ? 'Enviando código...' : 'Enviar código de acesso'}
              </button>
              <small>Autorizado: {STORE_CONFIG.allowedAdmins.join(', ')}</small>
            </form>
          ) : (
            <form className="form" onSubmit={handleVerifyAdminCode}>
              <p style={{ fontSize: 14, margin: 0 }}>
                Enviamos um código de 6 dígitos para <b>{adminEmail}</b>.
              </p>

              {generatedOtp.demoVisible && (
                <div style={{ background: '#fff8e1', border: '1px solid #ffe082', padding: 12, borderRadius: 8, fontSize: 13 }}>
                  <b style={{ color: '#f57f17', display: 'block', marginBottom: 2 }}>Modo Demonstração (preencha Template ID e Public Key)</b>
                  Seu código de acesso é: <b style={{ fontSize: 18, letterSpacing: 2, color: '#111' }}>{generatedOtp.code}</b>
                </div>
              )}

              <label>
                Código de 6 dígitos
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <KeyRound size={16} style={{ position: 'absolute', left: 12, color: '#888' }} />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    placeholder="000000"
                    value={otpInput}
                    onChange={e => setOtpInput(e.target.value.replace(/\D/g, ''))}
                    style={{ paddingLeft: 36, letterSpacing: 4, fontWeight: 700, fontSize: 18, width: '100%' }}
                  />
                </div>
              </label>

              <button className="primary">Validar e entrar</button>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
                <button
                  type="button"
                  className="text-btn"
                  onClick={() => { setOtpStep('email'); setOtpInput(''); }}
                  style={{ fontSize: 13 }}
                >
                  Trocar e-mail
                </button>
                <button
                  type="button"
                  className="text-btn"
                  disabled={sendingCode}
                  onClick={() => handleSendAdminCode()}
                  style={{ fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  <RefreshCw size={13} /> Reenviar código
                </button>
              </div>
            </form>
          )}
        </main>
      )}

      {view === 'admin' && admin && (
        <main className="admin">
          <aside>
            <div className="admin-logo">M+ <b>ADMIN</b></div>
            <button className="side-active"><LayoutDashboard size={17} /> Visão geral</button>
            <button onClick={() => setEditing({})}><Plus size={17} /> Novo produto</button>
            <button onClick={() => setView('store')}><ShoppingBag size={17} /> Ver loja</button>
            <button onClick={() => { setAdmin(false); setView('store'); }}><LogOut size={17} /> Sair</button>
          </aside>
          <section className="admin-content">
            <div className="admin-top">
              <div>
                <span className="eyebrow purple">PAINEL DE CONTROLE</span>
                <h2>Olá, administrador</h2>
              </div>
              <button className="primary small" onClick={() => setEditing({})}><Plus size={16} /> Novo produto</button>
            </div>
            <div className="stats">
              <div><Package /><small>Produtos</small><b>{products.length}</b></div>
              <div><ShoppingBag /><small>Pedidos</small><b>{orders.length}</b></div>
              <div><Tag /><small>Itens em estoque</small><b>{products.reduce((s, p) => s + p.stock, 0)}</b></div>
              <div><CheckCircle2 /><small>Vendas registradas</small><b>{money(orders.reduce((s, o) => s + o.total, 0))}</b></div>
            </div>

            <h3 className="orders-title">Pedidos e Separação</h3>
            {!orders.length && <p className="muted" style={{ marginBottom: 20 }}>Nenhum pedido recebido ainda.</p>}
            {orders.map(o => (
              <div className="order" key={o.id} style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <b>#{o.id}</b> — <span>{o.customer.name}</span> {o.customer.phone && <small>({o.customer.phone})</small>}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <b>{money(o.total)}</b>
                    <select
                      value={o.status}
                      onChange={e => updateOrderStatus(o.id, e.target.value)}
                      style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #ccc', fontWeight: 600 }}
                    >
                      <option value="Aguardando Pix">Aguardando Pix</option>
                      <option value="Pix Pago - Separado">Pix Pago - Separado</option>
                      <option value="Separado (Pagar na loja)">Separado (Pagar na loja)</option>
                      <option value="Entregue / Concluído">Entregue / Concluído</option>
                    </select>
                  </div>
                </div>
                <small style={{ color: '#555' }}>
                  Pagamento: <b>{o.paymentMethod === 'pix' ? 'Pix' : 'Cartão na loja'}</b> • Itens: {o.items.map(i => `${i.qty}x ${i.name} (${i.color}/${i.size})`).join(', ')}
                </small>
              </div>
            ))}

            <div className="table-head" style={{ marginTop: 24 }}>
              <h3>Produtos cadastrados</h3>
              <span>{products.length} itens</span>
            </div>
            <div className="admin-list">
              {products.map(p => (
                <div className="admin-row" key={p.id}>
                  <span className="row-emoji" style={{ width: 42, height: 42, borderRadius: 8, overflow: 'hidden', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                    <ProductVisual item={p} />
                  </span>
                  <div className="row-name">
                    <b>{p.name}</b>
                    <small>{p.category} • Estoque: {p.stock}</small>
                  </div>
                  <b>{money(p.price)}</b>
                  <button onClick={() => setEditing(p)}>Editar</button>
                  <button className="danger" onClick={() => setProducts(ps => ps.filter(x => x.id !== p.id))}>Excluir</button>
                </div>
              ))}
            </div>
          </section>
        </main>
      )}

      {editing && (
        <div className="modal-bg">
          <form className="modal form" onSubmit={saveProduct}>
            <button type="button" className="close" onClick={() => setEditing(null)}><X /></button>
            <h2>{editing.id ? 'Editar produto' : 'Novo produto'}</h2>

            <label>
              Foto do produto
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '6px' }}>
                <div style={{
                  width: 72,
                  height: 72,
                  borderRadius: 10,
                  border: '1px dashed #ccc',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  background: '#f9f9fb',
                  flexShrink: 0
                }}>
                  {previewImg ? (
                    <img src={previewImg} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <ImagePlus size={24} color="#888" />
                  )}
                </div>
                <div style={{ flex: 1 }}>
                  <input type="file" accept="image/*" onChange={handleImageUpload} />
                  {previewImg && (
                    <button
                      type="button"
                      className="text-btn"
                      onClick={() => setPreviewImg('')}
                      style={{ marginTop: 4, fontSize: 12, color: '#d32f2f' }}
                    >
                      Remover foto
                    </button>
                  )}
                </div>
              </div>
            </label>

            <label>Nome<input name="name" required defaultValue={editing.name || ''} /></label>
            <label>Categoria
              <select name="category" defaultValue={editing.category || 'Moda masculina'}>
                {categories.filter(x => x !== 'Todos').map(c => <option key={c}>{c}</option>)}
              </select>
            </label>
            <div className="two">
              <label>Preço<input name="price" type="number" step="0.01" required defaultValue={editing.price || ''} /></label>
              <label>Preço anterior<input name="old" type="number" step="0.01" defaultValue={editing.old || ''} /></label>
            </div>
            <div className="two">
              <label>Estoque<input name="stock" type="number" required defaultValue={editing.stock ?? 0} /></label>
              <label>Emoji (se sem foto)<input name="emoji" defaultValue={editing.emoji || '🛍️'} /></label>
            </div>
            <label>Cores (separadas por vírgula)<input name="colors" defaultValue={(editing.colors || ['Único']).join(', ')} /></label>
            <label>Tamanhos (separados por vírgula)<input name="sizes" defaultValue={(editing.sizes || ['Único']).join(', ')} /></label>
            <label>Descrição<textarea name="description" defaultValue={editing.description || ''} /></label>
            <label className="check"><input type="checkbox" name="offer" defaultChecked={editing.offer || false} /> Marcar como oferta</label>
            <button className="primary">Salvar produto</button>
          </form>
        </div>
      )}

      {selected && (
        <div className="modal-bg" onClick={() => setSelected(null)}>
          <div className="modal product-modal" onClick={e => e.stopPropagation()}>
            <button className="close" onClick={() => setSelected(null)}><X /></button>
            <div className="detail-emoji" style={selected.image ? { width: '100%', height: 220, borderRadius: 12, overflow: 'hidden', marginBottom: 12 } : undefined}>
              <ProductVisual item={selected} />
            </div>
            <small>{selected.category}</small>
            <h2>{selected.name}</h2>
            <p>{selected.description}</p>
            <b className="price">{money(selected.price)}</b>
            <label>Cor<select id="color">{selected.colors.map(c => <option key={c}>{c}</option>)}</select></label>
            <label>Tamanho<select id="size">{selected.sizes.map(s => <option key={s}>{s}</option>)}</select></label>
            <p className="muted">Disponível: {selected.stock} unidades</p>
            <button className="primary" disabled={!selected.stock} onClick={() => add(selected, { color: document.getElementById('color').value, size: document.getElementById('size').value })}>
              Adicionar à sacola
            </button>
          </div>
        </div>
      )}

      {activeOrderModal && (
        <div className="modal-bg" onClick={() => setActiveOrderModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 440 }}>
            <button className="close" onClick={() => setActiveOrderModal(null)}><X /></button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#2e7d32', marginBottom: 6 }}>
              <CheckCircle2 size={24} />
              <h2 style={{ margin: 0 }}>Pedido #{activeOrderModal.id}</h2>
            </div>

            {activeOrderModal.paymentMethod === 'pix' ? (
              <>
                <p style={{ fontSize: 14, color: '#444' }}>
                  Copie o código <b>Pix Copia e Cola</b> abaixo para pagar no app do seu banco e envie o comprovante no WhatsApp da loja.
                </p>

                <div style={{ background: '#f5f6fa', padding: 12, borderRadius: 10, border: '1px solid #e0e0e0', margin: '12px 0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <small style={{ fontWeight: 700, color: '#555' }}>PIX COPIA E COLA</small>
                    <b style={{ color: '#111' }}>{money(activeOrderModal.total)}</b>
                  </div>
                  <textarea
                    readOnly
                    value={activeOrderModal.pixCode}
                    rows={3}
                    style={{ width: '100%', fontSize: 12, padding: 8, borderRadius: 6, border: '1px solid #ccc', resize: 'none', fontFamily: 'monospace' }}
                  />
                  <button
                    type="button"
                    className="primary full"
                    onClick={() => copyPixCode(activeOrderModal.pixCode)}
                    style={{ marginTop: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                  >
                    {copiedPix ? <><Check size={16} /> Código Pix copiado!</> : <><Copy size={16} /> Copiar código Pix</>}
                  </button>
                </div>
              </>
            ) : (
              <div style={{ background: '#e8f5e9', padding: 14, borderRadius: 10, border: '1px solid #c8e6c9', margin: '12px 0' }}>
                <b style={{ color: '#1b5e20', display: 'block', marginBottom: 4 }}>
                  ✓ Pedido marcado como SEPARADO!
                </b>
                <p style={{ margin: 0, fontSize: 14, color: '#2e7d32' }}>
                  Suas peças já foram reservadas no estoque. Basta comparecer à loja para efetuar o pagamento no cartão ({money(activeOrderModal.total)}) e retirar.
                </p>
              </div>
            )}

            <a
              href={buildWhatsAppUrl(activeOrderModal)}
              target="_blank"
              rel="noopener noreferrer"
              className="primary full"
              style={{
                background: '#25D366',
                color: '#fff',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                marginTop: 10
              }}
            >
              <MessageCircle size={18} />
              {activeOrderModal.paymentMethod === 'pix' ? 'Enviar comprovante no WhatsApp' : 'Confirmar retirada no WhatsApp'}
            </a>

            <button
              type="button"
              className="text-btn"
              onClick={() => { setActiveOrderModal(null); setView('orders'); }}
              style={{ width: '100%', marginTop: 8 }}
            >
              Ver meus pedidos
            </button>
          </div>
        </div>
      )}

      {drawer && (
        <div className="drawer-bg" onClick={() => setDrawer(false)}>
          <aside className="drawer" onClick={e => e.stopPropagation()}>
            <div className="drawer-head">
              <h2>Sua sacola</h2>
              <button onClick={() => setDrawer(false)}><X /></button>
            </div>
            {cart.map((x, i) => (
              <div className="cart-item" key={i}>
                <span style={{ width: 44, height: 44, borderRadius: 8, overflow: 'hidden', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <ProductVisual item={x} />
                </span>
                <div>
                  <b>{x.name}</b>
                  <small>{x.color} • {x.size}</small>
                  <strong>{money(x.price)}</strong>
                  <div className="stepper">
                    <button onClick={() => qty(i, -1)}><Minus size={13} /></button>
                    {x.qty}
                    <button onClick={() => qty(i, 1)}><Plus size={13} /></button>
                    <button className="remove" onClick={() => setCart(c => c.filter((_, n) => n !== i))}><Trash2 size={14} /></button>
                  </div>
                </div>
              </div>
            ))}
            {!cart.length && <p className="empty">Sua sacola está vazia.</p>}

            {cart.length > 0 && (
              <div style={{ margin: '14px 0', padding: '12px', background: '#f8f8fb', borderRadius: 10, border: '1px solid #ececf2' }}>
                <small style={{ fontWeight: 700, display: 'block', marginBottom: 8, color: '#444' }}>
                  COMO DESEJA PAGAR?
                </small>

                <label
                  onClick={() => setPaymentMethod('pix')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px',
                    borderRadius: 8,
                    border: paymentMethod === 'pix' ? '2px solid #6a1b9a' : '1px solid #ddd',
                    background: paymentMethod === 'pix' ? '#f3e5f5' : '#fff',
                    cursor: 'pointer',
                    marginBottom: 8
                  }}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'pix'}
                    onChange={() => setPaymentMethod('pix')}
                  />
                  <QrCode size={18} color="#6a1b9a" />
                  <div>
                    <b style={{ display: 'block', fontSize: 13 }}>Pix (Gerar código agora)</b>
                    <small style={{ color: '#666' }}>Gera o Pix Copia e Cola e envia no WhatsApp</small>
                  </div>
                </label>

                <label
                  onClick={() => setPaymentMethod('card_store')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px',
                    borderRadius: 8,
                    border: paymentMethod === 'card_store' ? '2px solid #6a1b9a' : '1px solid #ddd',
                    background: paymentMethod === 'card_store' ? '#f3e5f5' : '#fff',
                    cursor: 'pointer'
                  }}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'card_store'}
                    onChange={() => setPaymentMethod('card_store')}
                  />
                  <CreditCard size={18} color="#6a1b9a" />
                  <div>
                    <b style={{ display: 'block', fontSize: 13 }}>Cartão (Pagar na loja)</b>
                    <small style={{ color: '#666' }}>Deixa o pedido separado para retirada</small>
                  </div>
                </label>
              </div>
            )}

            <div className="drawer-total"><span>Total</span><b>{money(total)}</b></div>
            <button className="primary full" disabled={!cart.length} onClick={checkout}>
              {paymentMethod === 'pix' ? 'Gerar Pix e enviar no WhatsApp' : 'Separar pedido e ir p/ WhatsApp'}
            </button>
          </aside>
        </div>
      )}

      {notice && <div className="toast">{notice}</div>}
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
