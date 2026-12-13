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
    ImagePlus
} from 'lucide-react';
import './style.css';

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

// Componente auxiliar que exibe a foto se existir, ou o emoji como padrão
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
    const [login, setLogin] = useState({ email: '', password: '' });
    const [customer, setCustomer] = useState(() => read('mm_customer', null));
    const [custForm, setCustForm] = useState({ name: '', email: '', phone: '' });
    const [notice, setNotice] = useState('');
    const [editing, setEditing] = useState(null);
    const [previewImg, setPreviewImg] = useState('');
    const [orders, setOrders] = useState(() => read('mm_orders', []));

    useEffect(() => localStorage.setItem('mm_products', JSON.stringify(products)), [products]);
    useEffect(() => localStorage.setItem('mm_cart', JSON.stringify(cart)), [cart]);
    useEffect(() => localStorage.setItem('mm_orders', JSON.stringify(orders)), [orders]);
    useEffect(() => localStorage.setItem('mm_admin', JSON.stringify(admin)), [admin]);
    useEffect(() => localStorage.setItem('mm_customer', JSON.stringify(customer)), [customer]);

    // Sincroniza o preview da imagem ao abrir o modal de criação/edição
    useEffect(() => {
        setPreviewImg(editing?.image || '');
    }, [editing]);

    const categories = ['Todos', 'Moda masculina', 'Moda feminina', 'Calçados', 'Acessórios', 'Papelaria'];
    const filtered = useMemo(
        () => products.filter(p => (category === 'Todos' || p.category === category) && p.name.toLowerCase().includes(query.toLowerCase())),
        [products, category, query]
    );

    const total = cart.reduce((s, x) => s + x.price * x.qty, 0);
    const say = t => { setNotice(t); setTimeout(() => setNotice(''), 2800); };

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

    function checkout() {
        if (!cart.length) return;
        if (!customer) {
            setView('customer');
            setDrawer(false);
            say('Faça seu cadastro para continuar.');
            return;
        }
        let order = {
            id: 'MM' + Date.now().toString().slice(-8),
            date: new Date().toLocaleString('pt-BR'),
            customer,
            items: cart,
            total,
            status: 'Aguardando pagamento'
        };
        setOrders(o => [order, ...o]);
        setCart([]);
        setDrawer(false);
        setView('orders');
        say('Pedido registrado em modo demonstração.');
    }

    // Lê o arquivo de foto enviado e converte em Base64 (redimensionado para não estourar o localStorage)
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
                        <span>✓ Compra fácil</span>
                        <span>✓ Novidades sempre</span>
                        <span>✓ Atendimento próximo</span>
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
                                        <button className="add-btn" onClick={() => setSelected(p)}>Ver opções <Plus size={16} /></button>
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
                        <button onClick={() => setView('adminLogin')}>Acesso administrativo</button>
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
                            <p>{customer.email}</p>
                            <button className="primary" onClick={() => setView('orders')}>Meus pedidos</button>
                            <button className="text-btn" onClick={() => { setCustomer(null); say('Você saiu da conta.'); }}>Sair</button>
                        </>
                    ) : (
                        <form className="form" onSubmit={e => { e.preventDefault(); setCustomer(custForm); setView('store'); say('Cadastro salvo neste navegador.'); }}>
                            <p>Cadastro rápido para acompanhar suas compras.</p>
                            <label>Nome completo<input required value={custForm.name} onChange={e => setCustForm({ ...custForm, name: e.target.value })} /></label>
                            <label>E-mail<input required type="email" value={custForm.email} onChange={e => setCustForm({ ...custForm, email: e.target.value })} /></label>
                            <label>Telefone<input value={custForm.phone} onChange={e => setCustForm({ ...custForm, phone: e.target.value })} /></label>
                            <button className="primary">Criar cadastro</button>
                            <small>Esta versão inicial salva o cadastro somente neste navegador. Configure o backend antes de receber clientes reais.</small>
                        </form>
                    )}
                </main>
            )}

            {view === 'orders' && (
                <main className="panel">
                    <button className="back" onClick={() => setView('store')}><ArrowLeft size={16} /> Voltar à loja</button>
                    <h2>Meus pedidos</h2>
                    {orders.filter(o => customer && o.customer.email === customer.email).map(o => (
                        <div className="order" key={o.id}>
                            <b>{o.id}</b>
                            <span>{o.date}</span>
                            <span>{money(o.total)}</span>
                            <span>{o.status}</span>
                        </div>
                    ))}
                    {!orders.length && <p className="muted">Seus pedidos aparecerão aqui.</p>}
                </main>
            )}

            {view === 'adminLogin' && (
                <main className="panel narrow">
                    <button className="back" onClick={() => setView('store')}><ArrowLeft size={16} /> Voltar à loja</button>
                    <div className="admin-mark"><ShieldCheck size={30} /></div>
                    <h2>Área administrativa</h2>
                    <p className="muted">Acesso de demonstração local.</p>
                    <form className="form" onSubmit={e => {
                        e.preventDefault();
                        if (login.email === 'admin@modamagazine.com' && login.password === 'Moda@2026!') {
                            setAdmin(true);
                            setView('admin');
                            say('Acesso de demonstração liberado.');
                        } else say('E-mail ou senha incorretos.');
                    }}>
                        <label>E-mail<input type="email" required value={login.email} onChange={e => setLogin({ ...login, email: e.target.value })} /></label>
                        <label>Senha<input type="password" required value={login.password} onChange={e => setLogin({ ...login, password: e.target.value })} /></label>
                        <button className="primary">Entrar</button>
                        <small>Demo: admin@modamagazine.com / Moda@2026!</small>
                        <p className="warning">Não use estas credenciais em produção. O login ainda não possui autenticação de servidor.</p>
                    </form>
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
                        <div className="table-head">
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
                        <h3 className="orders-title">Pedidos recentes</h3>
                        {orders.map(o => (
                            <div className="order" key={o.id}>
                                <b>{o.id}</b>
                                <span>{o.customer.name}</span>
                                <span>{money(o.total)}</span>
                                <span>{o.status}</span>
                            </div>
                        ))}
                    </section>
                </main>
            )}

            {editing && (
                <div className="modal-bg">
                    <form className="modal form" onSubmit={saveProduct}>
                        <button type="button" className="close" onClick={() => setEditing(null)}><X /></button>
                        <h2>{editing.id ? 'Editar produto' : 'Novo produto'}</h2>

                        {/* Campo de foto do produto com preview */}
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
                        <div className="drawer-total"><span>Subtotal</span><b>{money(total)}</b></div>
                        <p className="muted">Frete calculado na etapa de entrega (integração pendente).</p>
                        <button className="primary full" disabled={!cart.length} onClick={checkout}>Continuar compra</button>
                        <small className="warning">Checkout demonstrativo: não cobra pagamentos reais.</small>
                    </aside>
                </div>
            )}

            {notice && <div className="toast">{notice}</div>}
        </>
    );
}

createRoot(document.getElementById('root')).render(<App />);