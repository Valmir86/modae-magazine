import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  LogOut,
  LayoutDashboard,
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Copy,
  Check,
  CreditCard,
  QrCode,
  Phone,
  KeyRound,
  RefreshCw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Crop,
  Calendar,
  Pencil,
  TrendingUp,
  Filter,
  Sparkles,
  Download,
  Upload,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  DollarSign,
  Store
} from 'lucide-react';
import './style.css';

// ============================================================================
// CONFIGURAÇÕES DA LOJA E WHATSAPP ADMIN (APENAS OTP ADMIN)
// ============================================================================
const STORE_CONFIG = {
  whatsapp: '5511941824692',
  pixKey: '+5511941824692',
  merchantName: 'MODA E MAGAZINE',
  merchantCity: 'SAO PAULO',
  allowedAdminPhones: ['5511941824692', '11941824692']
};

const DEFAULT_SLIDES = [
  {
    id: 1,
    eyebrow: 'NOVIDADES E OFERTAS',
    title: 'Seu estilo. Suas escolhas.',
    subtitle: 'Moda, acessórios e papelaria para todos os momentos.',
    buttonText: 'Explorar produtos',
    targetCategory: 'Todos',
    onlyOffers: false,
    bgColor: '#4c125d',
    image: '',
    emoji: '🛍️'
  },
  {
    id: 2,
    eyebrow: 'COLEÇÃO EM ALTA',
    title: 'Moda masculina & Casual',
    subtitle: 'Peças versáteis e confortáveis com preços especiais.',
    buttonText: 'Ver moda masculina',
    targetCategory: 'Moda masculina',
    onlyOffers: false,
    bgColor: '#2c1654',
    image: '',
    emoji: '👕'
  },
  {
    id: 3,
    eyebrow: 'OFERTAS DA SEMANA',
    title: 'Volta às aulas & Acessórios',
    subtitle: 'Mochilas, kits escolares, bolsas e relógios em promoção.',
    buttonText: 'Conferir ofertas',
    targetCategory: 'Todos',
    onlyOffers: true,
    bgColor: '#65157d',
    image: '',
    emoji: '🎒'
  }
];

function normalizeText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.startsWith('55') && digits.length >= 12 ? digits : `55${digits}`;
}

function getLocalISODate(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function extractOrderISODate(order) {
  if (order?.isoDate && /^\d{4}-\d{2}-\d{2}$/.test(order.isoDate)) {
    return order.isoDate;
  }
  const match = String(order?.date || '').match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (match) {
    return `${match[3]}-${match[2]}-${match[1]}`;
  }
  return getLocalISODate();
}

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

// ============================================================================
// FUNÇÕES DE EXPORTAÇÃO E IMPORTAÇÃO EXCEL (CSV COMPATÍVEL COM EXCEL PT-BR)
// ============================================================================
function escapeExcelCell(val) {
  const str = String(val ?? '');
  if (/[;"\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function parseExcelLine(line, delimiter) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseNumberBR(raw, fallback = 0) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : fallback;
  const cleaned = String(raw || '')
    .replace(/R\$/gi, '')
    .replace(/\s+/g, '')
    .trim();
  if (!cleaned) return fallback;
  const normalized =
    cleaned.includes(',') && cleaned.includes('.')
      ? cleaned.replace(/\./g, '').replace(',', '.')
      : cleaned.replace(',', '.');
  const num = Number(normalized);
  return Number.isFinite(num) ? num : fallback;
}

function parseBooleanBR(raw) {
  const val = normalizeText(raw);
  return ['sim', 'true', '1', 's', 'x', 'oferta', 'yes'].includes(val);
}

function downloadExcelCsv(filename, rows) {
  const csvBody = rows.map(r => r.map(escapeExcelCell).join(';')).join('\r\n');
  const blob = new Blob(['\uFEFF' + csvBody], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const seed = [
  { id: 1, name: 'Camisa Polo Litoral Surf', category: 'Moda masculina', price: 59.90, old: 79.90, colors: ['Preto', 'Branco', 'Azul'], sizes: ['P', 'M', 'G', 'GG'], stock: 24, description: 'Camisa polo casual, confortável e versátil.', emoji: '👕', image: '', fitMode: 'cover', offer: true },
  { id: 2, name: 'Camiseta Básica Premium', category: 'Moda masculina', price: 39.90, old: 49.90, colors: ['Preto', 'Branco', 'Cinza'], sizes: ['P', 'M', 'G', 'GG'], stock: 32, description: 'Peça essencial para o dia a dia.', emoji: '👔', image: '', fitMode: 'cover', offer: true },
  { id: 3, name: 'Bolsa Urbana', category: 'Acessórios', price: 89.90, old: 0, colors: ['Preto', 'Caramelo'], sizes: ['Único'], stock: 12, description: 'Bolsa prática para acompanhar sua rotina.', emoji: '👜', image: '', fitMode: 'cover' },
  { id: 4, name: 'Mochila Escolar', category: 'Papelaria', price: 74.90, old: 89.90, colors: ['Roxo', 'Preto', 'Rosa'], sizes: ['Único'], stock: 18, description: 'Mochila espaçosa para estudos e trabalho.', emoji: '🎒', image: '', fitMode: 'cover', offer: true },
  { id: 5, name: 'Kit Caderno + Canetas', category: 'Papelaria', price: 29.90, old: 0, colors: ['Colorido'], sizes: ['Único'], stock: 40, description: 'Kit para organizar ideias e tarefas.', emoji: '📚', image: '', fitMode: 'cover' },
  { id: 6, name: 'Relógio Casual', category: 'Acessórios', price: 99.90, old: 119.90, colors: ['Preto', 'Dourado'], sizes: ['Único'], stock: 9, description: 'Design moderno para diferentes ocasiões.', emoji: '⌚', image: '', fitMode: 'cover', offer: true },
  { id: 7, name: 'Tênis Casual', category: 'Calçados', price: 129.90, old: 0, colors: ['Branco', 'Preto'], sizes: ['37', '38', '39', '40', '41', '42'], stock: 15, description: 'Conforto e estilo para todos os dias.', emoji: '👟', image: '', fitMode: 'cover' },
  { id: 8, name: 'Estojo Escolar', category: 'Papelaria', price: 19.90, old: 0, colors: ['Roxo', 'Azul', 'Rosa'], sizes: ['Único'], stock: 26, description: 'Estojo compacto para seus materiais.', emoji: '✏️', image: '', fitMode: 'cover' }
];

const money = n => Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const read = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } };

const ProductVisual = ({ item, className = '', imgStyle = {} }) => {
  const fit = item?.fitMode === 'contain' ? 'contain' : 'cover';
  if (item?.image) {
    return (
      <img
        src={item.image}
        alt={item.name}
        className={className}
        style={{
          width: '100%',
          height: '100%',
          objectFit: fit,
          backgroundColor: fit === 'contain' ? '#f4f4f8' : 'transparent',
          ...imgStyle
        }}
      />
    );
  }
  return <span className={className}>{item?.emoji || '🛍️'}</span>;
};

function App() {
  const [products, setProducts] = useState(() => read('mm_products', seed));
  const [cart, setCart] = useState(() => read('mm_cart', []));
  const [slides, setSlides] = useState(() => {
    const saved = read('mm_slides', DEFAULT_SLIDES);
    return Array.isArray(saved) && saved.length === 3 ? saved : DEFAULT_SLIDES;
  });
  const [currentSlide, setCurrentSlide] = useState(0);
  const [slidePaused, setSlidePaused] = useState(false);
  const [editingSlide, setEditingSlide] = useState(null);
  const [slidePreviewImg, setSlidePreviewImg] = useState('');

  const [category, setCategory] = useState('Todos');
  const [query, setQuery] = useState('');
  const [onlyOffers, setOnlyOffers] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const [selected, setSelected] = useState(null);
  const [selectedQty, setSelectedQty] = useState(1);
  const [zoomItem, setZoomItem] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [drawer, setDrawer] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [view, setView] = useState('store'); // 'store' | 'customer' | 'orders' | 'adminLogin' | 'admin'
  const [admin, setAdmin] = useState(() => read('mm_admin', false));
  const [adminSection, setAdminSection] = useState('overview'); // 'overview' | 'products' | 'slides'

  // Estados do Login Admin por Código no WhatsApp (OTP)
  const [adminPhone, setAdminPhone] = useState('');
  const [otpStep, setOtpStep] = useState('phone');
  const [otpInput, setOtpInput] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState({ code: '', expiresAt: 0, waUrl: '' });

  const [customer, setCustomer] = useState(() => read('mm_customer', null));
  const [custForm, setCustForm] = useState({ name: '', email: '', phone: '' });
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(null);
  const [previewImg, setPreviewImg] = useState('');
  const [editZoom, setEditZoom] = useState(1);
  const [editFitMode, setEditFitMode] = useState('cover');
  const [rawUploadedImg, setRawUploadedImg] = useState('');
  const [orders, setOrders] = useState(() => read('mm_orders', []));

  // Ref para importar planilha Excel
  const excelInputRef = useRef(null);

  // Estados de pagamento, edição/exclusão de pagamento e dashboard por data
  const [paymentMethod, setPaymentMethod] = useState('pix');
  const [activeOrderModal, setActiveOrderModal] = useState(null);
  const [copiedPix, setCopiedPix] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);

  const todayISO = getLocalISODate();
  const [periodMode, setPeriodMode] = useState('all');
  const [filterDay, setFilterDay] = useState(todayISO);
  const [filterMonth, setFilterMonth] = useState(todayISO.slice(0, 7));
  const [filterYear, setFilterYear] = useState(todayISO.slice(0, 4));

  useEffect(() => localStorage.setItem('mm_products', JSON.stringify(products)), [products]);
  useEffect(() => localStorage.setItem('mm_cart', JSON.stringify(cart)), [cart]);
  useEffect(() => localStorage.setItem('mm_orders', JSON.stringify(orders)), [orders]);
  useEffect(() => localStorage.setItem('mm_admin', JSON.stringify(admin)), [admin]);
  useEffect(() => localStorage.setItem('mm_customer', JSON.stringify(customer)), [customer]);
  useEffect(() => localStorage.setItem('mm_slides', JSON.stringify(slides)), [slides]);

  // Rotação automática do carrossel de 3 slides na loja
  useEffect(() => {
    if (view !== 'store' || slidePaused || slides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [view, slidePaused, slides.length]);

  useEffect(() => {
    setSelectedQty(1);
  }, [selected]);

  useEffect(() => {
    setSlidePreviewImg(editingSlide?.image || '');
  }, [editingSlide]);

  useEffect(() => {
    setPreviewImg(editing?.image || '');
    setRawUploadedImg(editing?.image || '');
    setEditZoom(1);
    setEditFitMode(editing?.fitMode || 'cover');
  }, [editing]);

  useEffect(() => {
    if (!rawUploadedImg) {
      setPreviewImg('');
      return;
    }
    const img = new Image();
    img.onload = () => {
      const size = 600;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size, size);

      const baseScale =
        editFitMode === 'contain'
          ? Math.min(size / img.width, size / img.height)
          : Math.max(size / img.width, size / img.height);

      const finalScale = baseScale * editZoom;
      const drawW = img.width * finalScale;
      const drawH = img.height * finalScale;
      const dx = (size - drawW) / 2;
      const dy = (size - drawH) / 2;

      ctx.drawImage(img, dx, dy, drawW, drawH);
      setPreviewImg(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.src = rawUploadedImg;
  }, [rawUploadedImg, editZoom, editFitMode]);

  const categories = ['Todos', 'Moda masculina', 'Moda feminina', 'Calçados', 'Acessórios', 'Papelaria'];

  const filtered = useMemo(() => {
    const terms = normalizeText(query).split(/\s+/).filter(Boolean);
    return products.filter(p => {
      if (category !== 'Todos' && p.category !== category) return false;
      if (onlyOffers && !p.offer) return false;
      if (!terms.length) return true;

      const searchableBlob = normalizeText([
        p.name,
        p.category,
        p.description,
        ...(p.colors || []),
        ...(p.sizes || []),
        p.offer ? 'oferta promocao desconto' : ''
      ].join(' '));

      return terms.every(term => searchableBlob.includes(term));
    });
  }, [products, category, query, onlyOffers]);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      const iso = extractOrderISODate(o);
      if (periodMode === 'day') return iso === filterDay;
      if (periodMode === 'month') return iso.startsWith(filterMonth);
      if (periodMode === 'year') return iso.startsWith(filterYear);
      return true;
    });
  }, [orders, periodMode, filterDay, filterMonth, filterYear]);

  // Cálculo do valor total de produtos cadastrados e em estoque
  const inventoryTotals = useMemo(() => {
    const totalStockUnits = products.reduce((sum, p) => sum + Number(p.stock || 0), 0);
    const totalStockValue = products.reduce((sum, p) => sum + Number(p.price || 0) * Number(p.stock || 0), 0);
    return {
      totalStockUnits,
      totalStockValue
    };
  }, [products]);

  const dashboardStats = useMemo(() => {
    const nonCanceled = filteredOrders.filter(o => o.status !== 'Cancelado');
    const revenue = nonCanceled.reduce((sum, o) => sum + Number(o.total || 0), 0);
    const pixTotal = nonCanceled
      .filter(o => o.paymentMethod === 'pix')
      .reduce((sum, o) => sum + Number(o.total || 0), 0);
    const cardTotal = nonCanceled
      .filter(o => o.paymentMethod !== 'pix')
      .reduce((sum, o) => sum + Number(o.total || 0), 0);
    const avgTicket = nonCanceled.length ? revenue / nonCanceled.length : 0;

    return {
      count: nonCanceled.length,
      revenue,
      pixTotal,
      cardTotal,
      avgTicket
    };
  }, [filteredOrders]);

  const total = cart.reduce((s, x) => s + x.price * x.qty, 0);
  const totalCartItems = cart.reduce((s, x) => s + x.qty, 0);
  const say = t => { setNotice(t); setTimeout(() => setNotice(''), 3400); };

  function handleSlideImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = event => {
      const img = new Image();
      img.onload = () => {
        const targetW = 1200;
        const targetH = 420;
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        const scale = Math.max(targetW / img.width, targetH / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const dx = (targetW - drawW) / 2;
        const dy = (targetH - drawH) / 2;
        ctx.drawImage(img, dx, dy, drawW, drawH);
        setSlidePreviewImg(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  }

  function handleSaveSlide(e) {
    e.preventDefault();
    if (!editingSlide) return;
    const f = new FormData(e.currentTarget);
    const updatedSlide = {
      ...editingSlide,
      eyebrow: String(f.get('eyebrow') || '').trim(),
      title: String(f.get('title') || '').trim(),
      subtitle: String(f.get('subtitle') || '').trim(),
      buttonText: String(f.get('buttonText') || 'Explorar produtos').trim(),
      targetCategory: String(f.get('targetCategory') || 'Todos'),
      onlyOffers: f.get('onlyOffers') === 'on',
      bgColor: String(f.get('bgColor') || '#4c125d'),
      emoji: String(f.get('emoji') || '🛍️').trim(),
      image: slidePreviewImg
    };
    setSlides(prev => prev.map(s => (s.id === updatedSlide.id ? updatedSlide : s)));
    setEditingSlide(null);
    setSlidePreviewImg('');
    say(`Slide ${updatedSlide.id} atualizado com sucesso!`);
  }

  function handleSlideAction(slide) {
    setCategory(slide.targetCategory || 'Todos');
    setOnlyOffers(Boolean(slide.onlyOffers));
    document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' });
  }

  function handleExportExcel() {
    const headers = [
      'ID',
      'Nome',
      'Categoria',
      'Preco',
      'Preco Anterior',
      'Estoque',
      'Valor Total Estoque',
      'Cores',
      'Tamanhos',
      'Emoji',
      'Oferta',
      'Descricao'
    ];
    const rows = [
      headers,
      ...products.map(p => [
        p.id,
        p.name,
        p.category,
        Number(p.price || 0).toFixed(2).replace('.', ','),
        p.old ? Number(p.old).toFixed(2).replace('.', ',') : '',
        Number(p.stock || 0),
        (Number(p.price || 0) * Number(p.stock || 0)).toFixed(2).replace('.', ','),
        (p.colors || []).join(', '),
        (p.sizes || []).join(', '),
        p.emoji || '🛍️',
        p.offer ? 'Sim' : 'Não',
        p.description || ''
      ])
    ];
    downloadExcelCsv(`produtos-moda-magazine-${getLocalISODate()}.csv`, rows);
    say(`Exportados ${products.length} produtos para Excel!`);
  }

  function handleDownloadExcelTemplate() {
    const headers = [
      'ID',
      'Nome',
      'Categoria',
      'Preco',
      'Preco Anterior',
      'Estoque',
      'Cores',
      'Tamanhos',
      'Emoji',
      'Oferta',
      'Descricao'
    ];
    const exampleRow = [
      '',
      'Calça Jeans Conforto',
      'Moda masculina',
      '119,90',
      '149,90',
      '15',
      'Azul, Preto',
      '38, 40, 42, 44',
      '👖',
      'Sim',
      'Calça jeans masculina com elastano.'
    ];
    downloadExcelCsv('modelo-cadastro-produtos-excel.csv', [headers, exampleRow]);
    say('Planilha modelo baixada! Preencha no Excel e clique em Importar Excel.');
  }

  function handleImportExcelFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      try {
        const text = String(event.target?.result || '').replace(/^\uFEFF/, '');
        const lines = text
          .split(/\r?\n/)
          .map(l => l.trim())
          .filter(Boolean);

        if (lines.length < 2) {
          say('A planilha está vazia ou sem linhas de produtos.');
          return;
        }

        const delimiter = lines[0].includes(';') ? ';' : ',';
        const rawHeaders = parseExcelLine(lines[0], delimiter).map(h => normalizeText(h));

        const colIdx = (aliases, fallback) => {
          const found = rawHeaders.findIndex(h => aliases.includes(h));
          return found >= 0 ? found : fallback;
        };

        const idxId = colIdx(['id', 'codigo'], 0);
        const idxName = colIdx(['nome', 'produto', 'descricao produto', 'name'], 1);
        const idxCategory = colIdx(['categoria', 'category'], 2);
        const idxPrice = colIdx(['preco', 'preço', 'valor', 'price'], 3);
        const idxOld = colIdx(['preco anterior', 'preço anterior', 'de', 'old'], 4);
        const idxStock = colIdx(['estoque', 'qtd', 'quantidade', 'stock'], 5);
        const idxColors = colIdx(['cores', 'cor', 'colors'], 6);
        const idxSizes = colIdx(['tamanhos', 'tamanho', 'sizes'], 7);
        const idxEmoji = colIdx(['emoji'], 8);
        const idxOffer = colIdx(['oferta', 'promocao', 'promoção', 'offer'], 9);
        const idxDesc = colIdx(['descricao', 'descrição', 'obs', 'description'], 10);

        let addedCount = 0;
        let updatedCount = 0;
        const nextList = [...products];

        for (let i = 1; i < lines.length; i++) {
          const cols = parseExcelLine(lines[i], delimiter);
          const name = String(cols[idxName] || '').trim();
          if (!name) continue;

          const rawId = String(cols[idxId] || '').trim();
          const parsedId = rawId ? Number(rawId) : NaN;
          const existingIndex = !Number.isNaN(parsedId)
            ? nextList.findIndex(p => Number(p.id) === parsedId)
            : nextList.findIndex(p => normalizeText(p.name) === normalizeText(name));

          const existing = existingIndex >= 0 ? nextList[existingIndex] : null;
          const colorsStr = String(cols[idxColors] ?? '').trim();
          const sizesStr = String(cols[idxSizes] ?? '').trim();

          const productObj = {
            id: existing ? existing.id : (!Number.isNaN(parsedId) && parsedId > 0 ? parsedId : Date.now() + i),
            name,
            category: String(cols[idxCategory] || existing?.category || 'Moda masculina').trim(),
            price: parseNumberBR(cols[idxPrice], existing?.price ?? 0),
            old: parseNumberBR(cols[idxOld], existing?.old ?? 0),
            stock: Math.max(0, Math.round(parseNumberBR(cols[idxStock], existing?.stock ?? 0))),
            colors: colorsStr
              ? colorsStr.split(/[,|/]/).map(s => s.trim()).filter(Boolean)
              : (existing?.colors || ['Único']),
            sizes: sizesStr
              ? sizesStr.split(/[,|/]/).map(s => s.trim()).filter(Boolean)
              : (existing?.sizes || ['Único']),
            emoji: String(cols[idxEmoji] || existing?.emoji || '🛍️').trim() || '🛍️',
            image: existing?.image || '',
            fitMode: existing?.fitMode || 'cover',
            offer: cols[idxOffer] !== undefined && String(cols[idxOffer]).trim() !== ''
              ? parseBooleanBR(cols[idxOffer])
              : Boolean(existing?.offer),
            description: String(cols[idxDesc] ?? existing?.description ?? '').trim()
          };

          if (existingIndex >= 0) {
            nextList[existingIndex] = productObj;
            updatedCount++;
          } else {
            nextList.unshift(productObj);
            addedCount++;
          }
        }

        setProducts(nextList);
        say(`Excel importado: ${addedCount} novo(s) e ${updatedCount} atualizado(s).`);
      } catch {
        say('Erro ao ler a planilha. Salve como CSV (separado por ponto e vírgula ou vírgula) no Excel.');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file, 'UTF-8');
  }

  function openZoomModal(item) {
    setZoomItem(item);
    setZoomLevel(1.5);
  }

  function add(p, variant = { color: p.colors?.[0] || 'Único', size: p.sizes?.[0] || 'Único' }, addQty = 1) {
    const qtyToAdd = Math.max(1, Math.min(Number(addQty || 1), p.stock));
    setCart(c => {
      let found = c.find(x => x.id === p.id && x.color === variant.color && x.size === variant.size);
      return found
        ? c.map(x => x === found ? { ...x, qty: Math.min(x.qty + qtyToAdd, p.stock) } : x)
        : [...c, { ...p, ...variant, qty: qtyToAdd }];
    });
    setDrawer(true);
    setSelected(null);
  }

  function qty(i, d) {
    setCart(c => c.map((x, n) => n === i ? { ...x, qty: Math.max(1, Math.min(x.qty + d, products.find(p => p.id === x.id)?.stock || 99)) } : x));
  }

  function handleSendAdminWhatsAppCode(e) {
    if (e) e.preventDefault();
    const normalized = normalizePhone(adminPhone);
    const allowedNormalized = STORE_CONFIG.allowedAdminPhones.map(normalizePhone);

    if (!normalized || !allowedNormalized.includes(normalized)) {
      say('Este número de WhatsApp não tem permissão de administrador.');
      return;
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 5 * 60 * 1000;
    const msg = [
      `🔐 *CÓDIGO DE ACESSO ADMIN - MODA & MAGAZINE*`,
      ``,
      `Seu código de verificação é: *${code}*`,
      `Válido por 5 minutos. Não compartilhe com terceiros.`
    ].join('\n');

    const waUrl = `https://wa.me/${normalized}?text=${encodeURIComponent(msg)}`;

    setGeneratedOtp({ code, expiresAt, waUrl });
    setOtpStep('code');
    setOtpInput('');
    say('Código gerado! Abrindo seu WhatsApp...');

    window.open(waUrl, '_blank', 'noopener,noreferrer');
  }

  function handleVerifyAdminCode(e) {
    e.preventDefault();
    if (!generatedOtp.code) return;

    if (Date.now() > generatedOtp.expiresAt) {
      say('Código expirado. Solicite um novo código.');
      setOtpStep('phone');
      return;
    }

    if (otpInput.trim() === generatedOtp.code) {
      setAdmin(true);
      setAdminSection('overview');
      setView('admin');
      setOtpStep('phone');
      setOtpInput('');
      setGeneratedOtp({ code: '', expiresAt: 0, waUrl: '' });
      say('Acesso administrativo liberado!');
    } else {
      say('Código incorreto. Confira a mensagem no WhatsApp.');
    }
  }

  // Finalização 100% no site (Pix ou Cartão na loja), sem abrir WhatsApp
  function checkout() {
    if (!cart.length) return;
    if (!customer) {
      setView('customer');
      setDrawer(false);
      say('Preencha seus dados para finalizar o pedido no site.');
      return;
    }

    const now = new Date();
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
      isoDate: getLocalISODate(now),
      date: now.toLocaleString('pt-BR'),
      customer,
      items: cart,
      total,
      paymentMethod,
      pixCode,
      note: '',
      status: isPix ? 'Aguardando Pix' : 'Separado (Pagar na loja)'
    };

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
    say(isPix ? 'Pedido registrado! Pix gerado no site.' : 'Pedido separado no site para pagamento na loja.');
  }

  function copyPixCode(code) {
    navigator.clipboard.writeText(code);
    setCopiedPix(true);
    say('Código Pix copiado!');
    setTimeout(() => setCopiedPix(false), 3000);
  }

  function updateOrderStatus(orderId, newStatus) {
    setOrders(prev => prev.map(o => (o.id === orderId ? { ...o, status: newStatus } : o)));
    say('Status atualizado.');
  }

  function handleSavePaymentEdit(e) {
    e.preventDefault();
    if (!editingPayment) return;
    const f = new FormData(e.currentTarget);
    const newMethod = f.get('paymentMethod');
    const newTotal = Number(f.get('total'));
    const newStatus = f.get('status');
    const newIsoDate = f.get('isoDate');
    const newNote = String(f.get('note') || '').trim();

    const [yyyy, mm, dd] = newIsoDate.split('-');
    const formattedDate = yyyy && mm && dd ? `${dd}/${mm}/${yyyy}` : editingPayment.date;

    const updatedPixCode =
      newMethod === 'pix'
        ? generatePixPayload({
            key: STORE_CONFIG.pixKey,
            name: STORE_CONFIG.merchantName,
            city: STORE_CONFIG.merchantCity,
            amount: newTotal,
            txid: editingPayment.id
          })
        : '';

    setOrders(prev =>
      prev.map(o =>
        o.id === editingPayment.id
          ? {
              ...o,
              paymentMethod: newMethod,
              total: newTotal,
              status: newStatus,
              isoDate: newIsoDate,
              date: formattedDate,
              note: newNote,
              pixCode: updatedPixCode
            }
          : o
      )
    );

    setEditingPayment(null);
    say('Pagamento atualizado com sucesso.');
  }

  function handleDeletePayment(order) {
    if (!window.confirm(`Deseja excluir o pagamento/pedido #${order.id} de ${order.customer.name}? Os itens voltarão ao estoque.`)) {
      return;
    }

    if (Array.isArray(order.items) && order.items.length) {
      setProducts(prev =>
        prev.map(prod => {
          const returnedQty = order.items
            .filter(item => item.id === prod.id)
            .reduce((sum, item) => sum + Number(item.qty || 0), 0);
          return returnedQty > 0 ? { ...prod, stock: prod.stock + returnedQty } : prod;
        })
      );
    }

    setOrders(prev => prev.filter(o => o.id !== order.id));
    say(`Pagamento #${order.id} excluído.`);
  }

  function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      setRawUploadedImg(event.target.result);
      setEditZoom(1);
    };
    reader.readAsDataURL(file);
  }

  function saveProduct(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const p = {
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
      fitMode: editFitMode,
      offer: f.get('offer') === 'on'
    };
    setProducts(ps => editing?.id ? ps.map(x => x.id === editing.id ? p : x) : [p, ...ps]);
    setEditing(null);
    setPreviewImg('');
    setRawUploadedImg('');
    say('Produto salvo com padrão de imagem atualizado.');
  }

  const quickSearchTags = ['Camisa polo', 'Mochila', 'Tênis', 'Papelaria', 'Relógio'];
  const activeSlide = slides[currentSlide] || slides[0];

  return (
    <>
      <header className="header" style={{ flexWrap: 'wrap', gap: 10 }}>
        <button className="icon-btn mobile" onClick={() => setMobileMenuOpen(true)} aria-label="Menu"><Menu /></button>
        <button className="brand" onClick={() => { setView('store'); setCategory('Todos'); setQuery(''); setOnlyOffers(false); }}>
          <span className="brandmark">M<span>+</span></span>
          <span>MODA <b>&</b> MAGAZINE<small>ESTILO • ACESSÓRIOS • PAPELARIA</small></span>
        </button>

        {/* BARRA DE PROCURA APRIMORADA */}
        <div style={{ position: 'relative', flex: '1 1 240px', minWidth: 0 }}>
          <div
            className="search"
            style={{
              border: searchFocused ? '1.5px solid #65157d' : '1.5px solid transparent',
              background: searchFocused ? '#fff' : '#f7f3f8',
              transition: 'all 0.15s ease'
            }}
          >
            <Search size={18} />
            <input
              placeholder="Procurar por produto, cor, tamanho ou categoria..."
              value={query}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={e => {
                setQuery(e.target.value);
                if (view !== 'store') setView('store');
              }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpar busca"
                style={{
                  background: '#e5d9e9',
                  color: '#4c125d',
                  borderRadius: '50%',
                  width: 22,
                  height: 22,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <X size={13} />
              </button>
            )}
          </div>

          {searchFocused && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                left: 0,
                right: 0,
                background: '#fff',
                border: '1px solid #e7dceb',
                borderRadius: 12,
                padding: 10,
                boxShadow: '0 12px 28px rgba(45, 14, 58, 0.14)',
                zIndex: 40
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <small style={{ fontWeight: 700, color: '#6b4b73', fontSize: 11 }}>Buscas rápidas</small>
                <small style={{ color: '#927f98', fontSize: 11 }}>{filtered.length} encontrados</small>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {quickSearchTags.map(tag => (
                  <button
                    key={tag}
                    type="button"
                    onMouseDown={() => {
                      setQuery(tag);
                      setView('store');
                      document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: '#f5eff7',
                      color: '#5b1674',
                      fontSize: 11,
                      fontWeight: 600
                    }}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <nav style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button onClick={() => setView('customer')}><User size={18} /> Minha conta</button>
          <button onClick={() => setDrawer(true)}>
            <ShoppingBag size={18} /> Sacola <b className="count">{totalCartItems}</b>
          </button>
        </nav>
      </header>

      {/* MENU MOBILE RESPONSIVO */}
      {mobileMenuOpen && (
        <div className="drawer-bg" onClick={() => setMobileMenuOpen(false)}>
          <aside className="drawer" onClick={e => e.stopPropagation()} style={{ width: 'min(85vw, 320px)' }}>
            <div className="drawer-head">
              <h2>Menu</h2>
              <button onClick={() => setMobileMenuOpen(false)}><X /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button className="add-btn" onClick={() => { setView('store'); setMobileMenuOpen(false); }}>Loja</button>
              <button className="add-btn" onClick={() => { setView('customer'); setMobileMenuOpen(false); }}>Minha conta</button>
              <button className="add-btn" onClick={() => { setView('orders'); setMobileMenuOpen(false); }}>Meus pedidos</button>
              <button
                className="add-btn"
                onClick={() => {
                  setOtpStep('phone');
                  setAdminSection('overview');
                  setView(admin ? 'admin' : 'adminLogin');
                  setMobileMenuOpen(false);
                }}
              >
                Painel Administrativo
              </button>
            </div>
          </aside>
        </div>
      )}

      {view === 'store' && (
        <>
          {/* SLIDE AUTOMÁTICO DE 3 BANNERS EM TAMANHO PADRÃO DO SITE */}
          <div
            className="hero"
            onMouseEnter={() => setSlidePaused(true)}
            onMouseLeave={() => setSlidePaused(false)}
            style={{
              position: 'relative',
              minHeight: 'clamp(280px, 36vw, 410px)',
              padding: 'clamp(24px, 5vw, 52px)',
              gap: 'clamp(16px, 4vw, 36px)',
              backgroundColor: activeSlide.bgColor || '#4c125d',
              backgroundImage: activeSlide.image
                ? `linear-gradient(90deg, rgba(24, 9, 34, 0.84) 0%, rgba(24, 9, 34, 0.45) 60%, rgba(24, 9, 34, 0.2) 100%), url(${activeSlide.image})`
                : undefined,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              transition: 'background-color 0.45s ease'
            }}
          >
            <div style={{ position: 'relative', zIndex: 2, maxWidth: 560 }}>
              {activeSlide.eyebrow && <span className="eyebrow">{activeSlide.eyebrow}</span>}
              <h1 style={{ fontSize: 'clamp(1.8rem, 4.8vw, 3.1rem)', lineHeight: 1.08 }}>
                {activeSlide.title}
              </h1>
              <p>{activeSlide.subtitle}</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button className="yellow-btn" onClick={() => handleSlideAction(activeSlide)}>
                  {activeSlide.buttonText || 'Explorar produtos'} <span>→</span>
                </button>
                {admin && (
                  <button
                    type="button"
                    onClick={() => setEditingSlide(activeSlide)}
                    style={{
                      background: 'rgba(255,255,255,0.18)',
                      color: '#fff',
                      border: '1px solid rgba(255,255,255,0.4)',
                      borderRadius: 999,
                      padding: '10px 16px',
                      fontSize: 13,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      cursor: 'pointer'
                    }}
                  >
                    <Pencil size={14} /> Editar este slide
                  </button>
                )}
              </div>
            </div>

            {!activeSlide.image && (
              <div className="hero-art" style={{ position: 'relative', zIndex: 2 }}>
                <div className="orbit">M<span>+</span></div>
                <div className="hero-sticker">SLIDE {currentSlide + 1}/3<br /><b>DESTAQUE</b></div>
                <div className="hero-emoji">{activeSlide.emoji || '🛍️'}</div>
              </div>
            )}

            {/* CONTROLES DO SLIDE (ANTERIOR / PRÓXIMO) */}
            <button
              type="button"
              aria-label="Slide anterior"
              onClick={() => setCurrentSlide(prev => (prev - 1 + slides.length) % slides.length)}
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                zIndex: 3,
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: 'rgba(0,0,0,0.38)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.28)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <ChevronLeft size={20} />
            </button>

            <button
              type="button"
              aria-label="Próximo slide"
              onClick={() => setCurrentSlide(prev => (prev + 1) % slides.length)}
              style={{
                position: 'absolute',
                right: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                zIndex: 3,
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: 'rgba(0,0,0,0.38)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.28)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <ChevronRight size={20} />
            </button>

            {/* INDICADORES DOS 3 SLIDES */}
            <div
              style={{
                position: 'absolute',
                bottom: 14,
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 3,
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}
            >
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Ir para slide ${idx + 1}`}
                  onClick={() => setCurrentSlide(idx)}
                  style={{
                    width: currentSlide === idx ? 26 : 10,
                    height: 10,
                    borderRadius: 999,
                    background: currentSlide === idx ? '#ffdb3a' : 'rgba(255,255,255,0.45)',
                    border: 'none',
                    transition: 'all 0.25s ease',
                    cursor: 'pointer',
                    padding: 0
                  }}
                />
              ))}
            </div>
          </div>

          <section className="benefits" style={{ flexWrap: 'wrap', gap: 10, padding: '14px clamp(12px, 4vw, 32px)' }}>
            <span>✓ Pix instantâneo no site</span>
            <span>✓ Cartão na loja (pedido separado)</span>
            <span>✓ Compra direta pela sacola</span>
          </section>

          <main id="catalogo" className="catalog" style={{ padding: 'clamp(16px, 4vw, 36px)' }}>
            <div className="section-head" style={{ flexWrap: 'wrap', gap: 10 }}>
              <div>
                <span className="eyebrow purple">ESCOLHA O SEU FAVORITO</span>
                <h2>Encontre o que combina com você</h2>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="muted">
                  {filtered.length} {filtered.length === 1 ? 'produto encontrado' : 'produtos encontrados'}
                </span>
                {(query || category !== 'Todos' || onlyOffers) && (
                  <button
                    type="button"
                    onClick={() => { setQuery(''); setCategory('Todos'); setOnlyOffers(false); }}
                    style={{
                      background: '#f4eaf7',
                      color: '#65157d',
                      borderRadius: 999,
                      padding: '5px 11px',
                      fontSize: 11,
                      fontWeight: 700
                    }}
                  >
                    Limpar filtros
                  </button>
                )}
              </div>
            </div>

            <div className="chips" style={{ flexWrap: 'wrap', gap: 8 }}>
              {categories.map(c => (
                <button className={category === c ? 'chip active' : 'chip'} onClick={() => setCategory(c)} key={c}>{c}</button>
              ))}
              <button
                type="button"
                className={onlyOffers ? 'chip active' : 'chip'}
                onClick={() => setOnlyOffers(v => !v)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <Sparkles size={13} /> Só Ofertas
              </button>
            </div>

            <div
              className="products"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 230px), 1fr))',
                gap: 'clamp(12px, 2vw, 20px)'
              }}
            >
              {filtered.map(p => (
                <article className="product" key={p.id} style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                  <div style={{ position: 'relative', aspectRatio: '4 / 3', width: '100%', overflow: 'hidden', borderRadius: 12 }}>
                    <button
                      type="button"
                      className="product-image"
                      onClick={() => setSelected(p)}
                      style={{ width: '100%', height: '100%', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <ProductVisual item={p} className="product-emoji" />
                      {p.offer && <b className="sale">OFERTA</b>}
                    </button>
                    {p.image && (
                      <button
                        type="button"
                        onClick={() => openZoomModal(p)}
                        title="Ampliar foto"
                        style={{
                          position: 'absolute',
                          bottom: 8,
                          right: 8,
                          background: 'rgba(17, 17, 24, 0.72)',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 8,
                          padding: '6px 8px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: 12
                        }}
                      >
                        <ZoomIn size={14} /> Zoom
                      </button>
                    )}
                  </div>
                  <div className="product-info" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <small>{p.category}</small>
                    <h3>{p.name}</h3>
                    <p>{p.description}</p>
                    <div className="price" style={{ marginTop: 'auto' }}>
                      {money(p.price)} {p.old > p.price && <del>{money(p.old)}</del>}
                    </div>
                    <button className="add-btn" disabled={!p.stock} onClick={() => setSelected(p)}>
                      {p.stock ? <>Ver opções <Plus size={16} /></> : 'Esgotado'}
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {!filtered.length && (
              <div className="empty">
                <p style={{ marginBottom: 10 }}>Nenhum produto encontrado para <b>"{query}"</b>.</p>
                <button
                  type="button"
                  className="primary"
                  onClick={() => { setQuery(''); setCategory('Todos'); setOnlyOffers(false); }}
                >
                  Mostrar todos os produtos
                </button>
              </div>
            )}
          </main>

          <footer>
            <div className="footer-brand">MODA <b>&</b> MAGAZINE</div>
            <p>Moda, acessórios e papelaria em um só lugar.</p>
            <small>© {new Date().getFullYear()} Moda & Magazine. Todos os direitos reservados.</small>
            <button onClick={() => { setOtpStep('phone'); setAdminSection('overview'); setView(admin ? 'admin' : 'adminLogin'); }}>
              Acesso administrativo
            </button>
          </footer>
        </>
      )}

      {view === 'customer' && (
        <main className="panel narrow" style={{ width: 'min(94%, 520px)', margin: '24px auto', padding: 'clamp(16px, 4vw, 28px)' }}>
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
              <p>Informe seus dados para separar suas peças ou gerar seu Pix no site.</p>
              <label>Nome completo<input required value={custForm.name} onChange={e => setCustForm({ ...custForm, name: e.target.value })} /></label>
              <label>Telefone / Celular<input required placeholder="(11) 99999-9999" value={custForm.phone} onChange={e => setCustForm({ ...custForm, phone: e.target.value })} /></label>
              <label>E-mail<input required type="email" value={custForm.email} onChange={e => setCustForm({ ...custForm, email: e.target.value })} /></label>
              <button className="primary">Salvar e continuar</button>
            </form>
          )}
        </main>
      )}

      {view === 'orders' && (
        <main className="panel" style={{ width: 'min(94%, 920px)', margin: '24px auto', padding: 'clamp(16px, 4vw, 28px)' }}>
          <button className="back" onClick={() => setView('store')}><ArrowLeft size={16} /> Voltar à loja</button>
          <h2>Meus pedidos</h2>
          {orders.filter(o => customer && o.customer.email === customer.email).map(o => (
            <div className="order" key={o.id} style={{ flexWrap: 'wrap', gap: 10 }}>
              <b>#{o.id}</b>
              <span>{o.date}</span>
              <span>{o.paymentMethod === 'pix' ? 'Pix' : 'Cartão na loja'}</span>
              <span>{money(o.total)}</span>
              <span style={{ fontWeight: 600, color: o.status.includes('Separado') || o.status.includes('Pago') ? '#2e7d32' : '#6a1b9a' }}>{o.status}</span>
              <button className="add-btn" style={{ padding: '4px 10px', fontSize: 12, width: 'auto', marginTop: 0 }} onClick={() => setActiveOrderModal(o)}>
                Ver detalhes do pagamento
              </button>
            </div>
          ))}
          {!orders.filter(o => customer && o.customer.email === customer.email).length && (
            <p className="muted">Seus pedidos aparecerão aqui.</p>
          )}
        </main>
      )}

      {/* LOGIN ADMINISTRATIVO POR CÓDIGO NO WHATSAPP */}
      {view === 'adminLogin' && (
        <main className="panel narrow" style={{ width: 'min(94%, 480px)', margin: '24px auto', padding: 'clamp(16px, 4vw, 28px)' }}>
          <button className="back" onClick={() => setView('store')}><ArrowLeft size={16} /> Voltar à loja</button>
          <div className="admin-mark"><ShieldCheck size={30} /></div>
          <h2>Área administrativa</h2>
          <p className="muted">Acesso protegido por código de verificação enviado ao WhatsApp do administrador.</p>

          {otpStep === 'phone' ? (
            <form className="form" onSubmit={handleSendAdminWhatsAppCode}>
              <label>
                WhatsApp do administrador (com DDD)
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <Phone size={16} style={{ position: 'absolute', left: 12, color: '#888' }} />
                  <input
                    type="tel"
                    inputMode="tel"
                    required
                    placeholder="(11) 94182-4692"
                    value={adminPhone}
                    onChange={e => setAdminPhone(e.target.value)}
                    style={{ paddingLeft: 36, width: '100%' }}
                  />
                </div>
              </label>
              <button
                className="primary"
                style={{ background: '#65157d', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
              >
                <KeyRound size={18} /> Enviar código de acesso
              </button>
              <small>Somente o número autorizado da loja recebe o código de acesso.</small>
            </form>
          ) : (
            <form className="form" onSubmit={handleVerifyAdminCode}>
              <p style={{ fontSize: 14, margin: 0 }}>
                Enviamos o código de 6 dígitos para <b>{adminPhone}</b>.
              </p>

              <a
                href={generatedOtp.waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="add-btn"
                style={{
                  background: '#f5eef8',
                  color: '#5b1674',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  fontSize: 13
                }}
              >
                <KeyRound size={15} /> Abrir mensagem do código
              </a>

              <label>
                Digite o código de 6 dígitos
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
                  onClick={() => { setOtpStep('phone'); setOtpInput(''); }}
                  style={{ fontSize: 13 }}
                >
                  Alterar número
                </button>
                <button
                  type="button"
                  className="text-btn"
                  onClick={() => handleSendAdminWhatsAppCode()}
                  style={{ fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  <RefreshCw size={13} /> Gerar novo código
                </button>
              </div>
            </form>
          )}
        </main>
      )}

      {/* PAINEL ADMINISTRATIVO COM MENU MELHORADO */}
      {view === 'admin' && admin && (
        <main className="admin">
          <aside>
            <div className="admin-logo">M+ <b>ADMIN</b></div>
            <button
              className={adminSection === 'overview' ? 'side-active' : ''}
              onClick={() => setAdminSection('overview')}
            >
              <LayoutDashboard size={17} /> Vendas & Resumo
            </button>
            <button
              className={adminSection === 'products' ? 'side-active' : ''}
              onClick={() => setAdminSection('products')}
            >
              <Package size={17} /> Produtos ({products.length})
            </button>
            <button
              className={adminSection === 'slides' ? 'side-active' : ''}
              onClick={() => setAdminSection('slides')}
            >
              <SlidersHorizontal size={17} /> Slides (3)
            </button>
            <button onClick={() => setEditing({})}>
              <Plus size={17} /> Novo produto
            </button>
            <button onClick={handleExportExcel}>
              <Download size={17} /> Exportar Excel
            </button>
            <button onClick={() => excelInputRef.current?.click()}>
              <Upload size={17} /> Importar Excel
            </button>
            <button onClick={() => setView('store')}>
              <Store size={17} /> Ver loja
            </button>
            <button onClick={() => { setAdmin(false); setView('store'); }}>
              <LogOut size={17} /> Sair
            </button>
          </aside>

          <section className="admin-content">
            <input
              ref={excelInputRef}
              type="file"
              accept=".csv,.xls,.xlsx,text/csv"
              onChange={handleImportExcelFile}
              style={{ display: 'none' }}
            />

            {/* BARRA SUPERIOR DE MENU RÁPIDO DO ADMINISTRADOR */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 10,
                background: '#fff',
                border: '1px solid #e6e0ec',
                borderRadius: 12,
                padding: '10px 14px',
                marginBottom: 16
              }}
            >
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {[
                  { id: 'overview', label: 'Vendas & Resumo', icon: LayoutDashboard },
                  { id: 'products', label: 'Produtos & Estoque', icon: Package },
                  { id: 'slides', label: 'Editar 3 Slides', icon: SlidersHorizontal }
                ].map(item => {
                  const IconComp = item.icon;
                  const active = adminSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setAdminSection(item.id)}
                      style={{
                        padding: '7px 12px',
                        borderRadius: 8,
                        border: active ? '1px solid #65157d' : '1px solid #e0d9e8',
                        background: active ? '#65157d' : '#faf8fc',
                        color: active ? '#fff' : '#33223b',
                        fontWeight: 700,
                        fontSize: 12,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        cursor: 'pointer'
                      }}
                    >
                      <IconComp size={14} /> {item.label}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleDownloadExcelTemplate}
                  style={{
                    padding: '7px 10px',
                    borderRadius: 8,
                    border: '1px solid #ddd6e6',
                    background: '#fff',
                    fontSize: 12,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    cursor: 'pointer'
                  }}
                >
                  <FileSpreadsheet size={14} /> Modelo Excel
                </button>
                <button
                  type="button"
                  onClick={() => excelInputRef.current?.click()}
                  style={{
                    padding: '7px 10px',
                    borderRadius: 8,
                    border: '1px solid #ddd6e6',
                    background: '#fff',
                    fontSize: 12,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    cursor: 'pointer'
                  }}
                >
                  <Upload size={14} /> Importar
                </button>
                <button
                  type="button"
                  onClick={handleExportExcel}
                  style={{
                    padding: '7px 10px',
                    borderRadius: 8,
                    border: '1px solid #ddd6e6',
                    background: '#fff',
                    fontSize: 12,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    cursor: 'pointer'
                  }}
                >
                  <Download size={14} /> Exportar
                </button>
                <button
                  type="button"
                  className="primary small"
                  onClick={() => setEditing({})}
                >
                  <Plus size={15} /> Novo produto
                </button>
              </div>
            </div>

            <div className="admin-top">
              <div>
                <span className="eyebrow purple">PAINEL DO ADMINISTRADOR</span>
                <h2>Olá, administrador</h2>
              </div>
            </div>

            {/* SEÇÃO: GESTÃO DOS 3 SLIDES */}
            {adminSection === 'slides' && (
              <div
                style={{
                  background: '#fff',
                  border: '1px solid #e6e6ef',
                  borderRadius: 14,
                  padding: 'clamp(12px, 2.5vw, 18px)',
                  marginBottom: 18
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 14 }}>
                    <SlidersHorizontal size={16} color="#6a1b9a" />
                    <span>Banners do Slide Principal (3 slides automáticos)</span>
                  </div>
                  <button
                    type="button"
                    className="text-btn"
                    style={{ fontSize: 12 }}
                    onClick={() => {
                      setSlides(DEFAULT_SLIDES);
                      say('Slides restaurados para o padrão.');
                    }}
                  >
                    Restaurar padrão
                  </button>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
                    gap: 12
                  }}
                >
                  {slides.map((s, idx) => (
                    <div
                      key={s.id}
                      style={{
                        border: '1px solid #e4dfea',
                        borderRadius: 12,
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                        background: '#faf9fc'
                      }}
                    >
                      <div
                        style={{
                          height: 98,
                          padding: 12,
                          color: '#fff',
                          backgroundColor: s.bgColor || '#4c125d',
                          backgroundImage: s.image
                            ? `linear-gradient(90deg, rgba(24,9,34,0.82), rgba(24,9,34,0.35)), url(${s.image})`
                            : undefined,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between'
                        }}
                      >
                        <small style={{ fontSize: 10, fontWeight: 800, opacity: 0.9 }}>
                          SLIDE {idx + 1} • {s.targetCategory}
                        </small>
                        <b style={{ fontSize: 14, lineHeight: 1.2 }}>{s.title}</b>
                      </div>
                      <div style={{ padding: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <small style={{ color: '#666', fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {s.subtitle}
                        </small>
                        <button
                          type="button"
                          onClick={() => setEditingSlide(s)}
                          style={{
                            padding: '5px 10px',
                            borderRadius: 8,
                            border: '1px solid #ccc',
                            background: '#fff',
                            fontSize: 12,
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            cursor: 'pointer',
                            flexShrink: 0
                          }}
                        >
                          <Pencil size={12} /> Editar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SEÇÃO: VENDAS, PAGAMENTOS E TOTAIS */}
            {adminSection === 'overview' && (
              <>
                <div
                  style={{
                    background: '#fff',
                    border: '1px solid #e6e6ef',
                    borderRadius: 14,
                    padding: 'clamp(12px, 2.5vw, 18px)',
                    marginBottom: 18,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 14 }}>
                      <Filter size={16} color="#6a1b9a" />
                      <span>Consulta de Vendas e Pagamentos</span>
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {[
                        { id: 'all', label: 'Todos' },
                        { id: 'day', label: 'Por Dia' },
                        { id: 'month', label: 'Por Mês' },
                        { id: 'year', label: 'Por Ano' }
                      ].map(tab => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setPeriodMode(tab.id)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: 8,
                            border: '1px solid #d5d5e0',
                            background: periodMode === tab.id ? '#6a1b9a' : '#f8f8fc',
                            color: periodMode === tab.id ? '#fff' : '#222',
                            fontWeight: 600,
                            fontSize: 13,
                            cursor: 'pointer'
                          }}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {periodMode !== 'all' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <Calendar size={16} color="#6a1b9a" />
                      {periodMode === 'day' && (
                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600 }}>
                          Selecione o dia:
                          <input
                            type="date"
                            value={filterDay}
                            onChange={e => setFilterDay(e.target.value)}
                            style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #ccc' }}
                          />
                        </label>
                      )}

                      {periodMode === 'month' && (
                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600 }}>
                          Selecione o mês:
                          <input
                            type="month"
                            value={filterMonth}
                            onChange={e => setFilterMonth(e.target.value)}
                            style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #ccc' }}
                          />
                        </label>
                      )}

                      {periodMode === 'year' && (
                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600 }}>
                          Selecione o ano:
                          <input
                            type="number"
                            min="2020"
                            max="2099"
                            value={filterYear}
                            onChange={e => setFilterYear(e.target.value)}
                            style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #ccc', width: 100 }}
                          />
                        </label>
                      )}
                    </div>
                  )}

                  <div className="stats">
                    <div>
                      <TrendingUp />
                      <small>Faturamento (período)</small>
                      <b>{money(dashboardStats.revenue)}</b>
                    </div>
                    <div>
                      <ShoppingBag />
                      <small>Pagamentos / Pedidos</small>
                      <b>{dashboardStats.count}</b>
                    </div>
                    <div>
                      <QrCode />
                      <small>Total em Pix</small>
                      <b>{money(dashboardStats.pixTotal)}</b>
                    </div>
                    <div>
                      <CreditCard />
                      <small>Cartão na loja</small>
                      <b>{money(dashboardStats.cardTotal)}</b>
                    </div>
                    <div>
                      <CheckCircle2 />
                      <small>Ticket médio</small>
                      <b>{money(dashboardStats.avgTicket)}</b>
                    </div>
                    <div>
                      <Package />
                      <small>Itens em estoque</small>
                      <b>{inventoryTotals.totalStockUnits} un.</b>
                    </div>
                    <div>
                      <DollarSign />
                      <small>Valor total em produtos</small>
                      <b>{money(inventoryTotals.totalStockValue)}</b>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                  <h3 className="orders-title" style={{ margin: 0 }}>Pagamentos e Pedidos ({filteredOrders.length})</h3>
                </div>

                {!filteredOrders.length && (
                  <p className="muted" style={{ marginBottom: 20 }}>
                    Nenhum pagamento ou pedido encontrado para o filtro selecionado.
                  </p>
                )}

                {filteredOrders.map(o => (
                  <div className="order" key={o.id} style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', flexWrap: 'wrap', gap: 8 }}>
                      <div>
                        <b>#{o.id}</b> — <span>{o.customer?.name || 'Cliente'}</span>{' '}
                        {o.customer?.phone && <small>({o.customer.phone})</small>}
                        <div style={{ fontSize: 12, color: '#666' }}>
                          Data: {o.date}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <b style={{ fontSize: 15 }}>{money(o.total)}</b>

                        <select
                          value={o.status}
                          onChange={e => updateOrderStatus(o.id, e.target.value)}
                          style={{ padding: '5px 8px', borderRadius: 6, border: '1px solid #ccc', fontWeight: 600, fontSize: 12 }}
                        >
                          <option value="Aguardando Pix">Aguardando Pix</option>
                          <option value="Pix Pago - Separado">Pix Pago - Separado</option>
                          <option value="Separado (Pagar na loja)">Separado (Pagar na loja)</option>
                          <option value="Pago na Loja - Concluído">Pago na Loja - Concluído</option>
                          <option value="Cancelado">Cancelado</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => setEditingPayment(o)}
                          title="Editar pagamento"
                          style={{
                            padding: '5px 9px',
                            borderRadius: 6,
                            border: '1px solid #ccc',
                            background: '#fff',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 12,
                            fontWeight: 600
                          }}
                        >
                          <Pencil size={13} /> Editar
                        </button>

                        <button
                          type="button"
                          className="danger"
                          onClick={() => handleDeletePayment(o)}
                          title="Excluir pagamento"
                          style={{
                            padding: '5px 9px',
                            borderRadius: 6,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 12,
                            fontWeight: 600
                          }}
                        >
                          <Trash2 size={13} /> Excluir
                        </button>
                      </div>
                    </div>

                    <small style={{ color: '#555' }}>
                      Pagamento: <b>{o.paymentMethod === 'pix' ? 'Pix' : 'Cartão na loja'}</b> • Itens:{' '}
                      {(o.items || []).map(i => `${i.qty}x ${i.name} (${i.color}/${i.size})`).join(', ')}
                      {o.note ? ` • Obs: ${o.note}` : ''}
                    </small>
                  </div>
                ))}
              </>
            )}

            {/* SEÇÃO: PRODUTOS CADASTRADOS */}
            {(adminSection === 'overview' || adminSection === 'products') && (
              <>
                <div className="table-head" style={{ flexWrap: 'wrap', gap: 8 }}>
                  <h3>Produtos cadastrados</h3>
                  <span>
                    {products.length} produtos • {inventoryTotals.totalStockUnits} un. • Total em estoque: <b>{money(inventoryTotals.totalStockValue)}</b>
                  </span>
                </div>
                <div className="admin-list">
                  {products.map(p => (
                    <div className="admin-row" key={p.id}>
                      <span className="row-emoji" style={{ width: 44, height: 44, borderRadius: 8, overflow: 'hidden', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                        <ProductVisual item={p} />
                      </span>
                      <div className="row-name">
                        <b>{p.name}</b>
                        <small>
                          {p.category} • Estoque: {p.stock} un. • Subtotal: <b>{money(Number(p.price || 0) * Number(p.stock || 0))}</b>
                        </small>
                      </div>
                      <b>{money(p.price)}</b>
                      <button onClick={() => setEditing(p)}>Editar</button>
                      <button className="danger" onClick={() => setProducts(ps => ps.filter(x => x.id !== p.id))}>Excluir</button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </main>
      )}

      {/* MODAL DE EDIÇÃO DE SLIDE NO ADMIN */}
      {editingSlide && (
        <div className="modal-bg" onClick={() => setEditingSlide(null)} style={{ padding: 12, zIndex: 85 }}>
          <form
            className="modal form"
            onSubmit={handleSaveSlide}
            onClick={e => e.stopPropagation()}
            style={{ width: 'min(100%, 520px)', maxHeight: '92dvh', overflowY: 'auto' }}
          >
            <button type="button" className="close" onClick={() => setEditingSlide(null)}><X /></button>
            <h2>Editar Slide {editingSlide.id} de 3</h2>

            <div style={{ display: 'flex', gap: 6, marginBottom: 4 }}>
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setEditingSlide(s)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: 8,
                    border: '1px solid #ccc',
                    background: editingSlide.id === s.id ? '#6a1b9a' : '#f7f5fa',
                    color: editingSlide.id === s.id ? '#fff' : '#222',
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: 'pointer'
                  }}
                >
                  Slide {idx + 1}
                </button>
              ))}
            </div>

            <label>
              Imagem de fundo do banner (padrão 1200×420)
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
                {slidePreviewImg && (
                  <div style={{ position: 'relative', width: '100%', height: 110, borderRadius: 10, overflow: 'hidden', border: '1px solid #ddd' }}>
                    <img src={slidePreviewImg} alt="Preview Slide" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <button
                      type="button"
                      onClick={() => setSlidePreviewImg('')}
                      style={{
                        position: 'absolute',
                        top: 6,
                        right: 6,
                        background: 'rgba(0,0,0,0.7)',
                        color: '#fff',
                        borderRadius: 6,
                        padding: '4px 8px',
                        fontSize: 11
                      }}
                    >
                      Remover imagem
                    </button>
                  </div>
                )}
                <input type="file" accept="image/*" onChange={handleSlideImageUpload} />
              </div>
            </label>

            <div className="two">
              <label>
                Selo superior
                <input name="eyebrow" defaultValue={editingSlide.eyebrow || ''} placeholder="Ex: NOVIDADES E OFERTAS" />
              </label>
              <label>
                Cor de fundo (se sem foto)
                <input name="bgColor" type="color" defaultValue={editingSlide.bgColor || '#4c125d'} style={{ height: 42, padding: 4 }} />
              </label>
            </div>

            <label>
              Título principal
              <input name="title" required defaultValue={editingSlide.title || ''} />
            </label>

            <label>
              Subtítulo
              <input name="subtitle" defaultValue={editingSlide.subtitle || ''} />
            </label>

            <div className="two">
              <label>
                Texto do botão
                <input name="buttonText" defaultValue={editingSlide.buttonText || 'Explorar produtos'} />
              </label>
              <label>
                Emoji destaque (se sem foto)
                <input name="emoji" defaultValue={editingSlide.emoji || '🛍️'} />
              </label>
            </div>

            <label>
              Categoria ao clicar no botão
              <select name="targetCategory" defaultValue={editingSlide.targetCategory || 'Todos'}>
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>

            <label className="check">
              <input type="checkbox" name="onlyOffers" defaultChecked={Boolean(editingSlide.onlyOffers)} />
              Filtrar apenas produtos em oferta ao clicar
            </label>

            <button type="submit" className="primary">Salvar slide</button>
          </form>
        </div>
      )}

      {/* MODAL DE EDIÇÃO DE PAGAMENTO / PEDIDO */}
      {editingPayment && (
        <div className="modal-bg" onClick={() => setEditingPayment(null)} style={{ padding: 12 }}>
          <form
            className="modal form"
            onSubmit={handleSavePaymentEdit}
            onClick={e => e.stopPropagation()}
            style={{ width: 'min(100%, 460px)', maxHeight: '92dvh', overflowY: 'auto' }}
          >
            <button type="button" className="close" onClick={() => setEditingPayment(null)}><X /></button>
            <h2>Editar Pagamento #{editingPayment.id}</h2>
            <p className="muted" style={{ marginTop: -6 }}>
              Cliente: <b>{editingPayment.customer?.name}</b>
            </p>

            <label>
              Forma de pagamento
              <select name="paymentMethod" defaultValue={editingPayment.paymentMethod || 'pix'}>
                <option value="pix">Pix ({STORE_CONFIG.pixKey})</option>
                <option value="card_store">Cartão (Pagar na loja)</option>
              </select>
            </label>

            <div className="two">
              <label>
                Valor (R$)
                <input
                  name="total"
                  type="number"
                  step="0.01"
                  required
                  defaultValue={Number(editingPayment.total || 0).toFixed(2)}
                />
              </label>

              <label>
                Data do pagamento
                <input
                  name="isoDate"
                  type="date"
                  required
                  defaultValue={extractOrderISODate(editingPayment)}
                />
              </label>
            </div>

            <label>
              Status do pagamento / separação
              <select name="status" defaultValue={editingPayment.status}>
                <option value="Aguardando Pix">Aguardando Pix</option>
                <option value="Pix Pago - Separado">Pix Pago - Separado</option>
                <option value="Separado (Pagar na loja)">Separado (Pagar na loja)</option>
                <option value="Pago na Loja - Concluído">Pago na Loja - Concluído</option>
                <option value="Cancelado">Cancelado</option>
              </select>
            </label>

            <label>
              Observação (opcional)
              <input
                name="note"
                placeholder="Ex: Pago metade no Pix e metade no cartão..."
                defaultValue={editingPayment.note || ''}
              />
            </label>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
              <button type="submit" className="primary" style={{ flex: 1 }}>Salvar alterações</button>
              <button
                type="button"
                className="danger"
                onClick={() => {
                  const target = editingPayment;
                  setEditingPayment(null);
                  handleDeletePayment(target);
                }}
                style={{ padding: '10px 14px', borderRadius: 10, cursor: 'pointer', fontWeight: 600 }}
              >
                Excluir pagamento
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL DE CADASTRO / EDIÇÃO DE PRODUTO COM ZOOM E ENQUADRAMENTO */}
      {editing && (
        <div className="modal-bg" style={{ padding: 12 }}>
          <form className="modal form" onSubmit={saveProduct} style={{ width: 'min(100%, 540px)', maxHeight: '92dvh', overflowY: 'auto' }}>
            <button type="button" className="close" onClick={() => setEditing(null)}><X /></button>
            <h2>{editing.id ? 'Editar produto' : 'Novo produto'}</h2>

            <label>
              Foto e padrão da imagem
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14, marginTop: 8 }}>
                <div
                  style={{
                    width: 112,
                    height: 112,
                    borderRadius: 12,
                    border: '1px dashed #bbb',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                    background: '#f9f9fb',
                    flexShrink: 0
                  }}
                >
                  {previewImg ? (
                    <img src={previewImg} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <ImagePlus size={26} color="#888" />
                  )}
                </div>

                <div style={{ flex: 1, minWidth: 200, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <input type="file" accept="image/*" onChange={handleImageUpload} />

                  {rawUploadedImg && (
                    <>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => setEditFitMode('cover')}
                          style={{
                            padding: '5px 10px',
                            borderRadius: 6,
                            border: '1px solid #ccc',
                            background: editFitMode === 'cover' ? '#6a1b9a' : '#fff',
                            color: editFitMode === 'cover' ? '#fff' : '#222',
                            fontSize: 12,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4
                          }}
                        >
                          <Crop size={13} /> Preencher quadro
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditFitMode('contain')}
                          style={{
                            padding: '5px 10px',
                            borderRadius: 6,
                            border: '1px solid #ccc',
                            background: editFitMode === 'contain' ? '#6a1b9a' : '#fff',
                            color: editFitMode === 'contain' ? '#fff' : '#222',
                            fontSize: 12,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4
                          }}
                        >
                          <Maximize2 size={13} /> Imagem inteira
                        </button>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <ZoomOut size={15} />
                        <input
                          type="range"
                          min="1"
                          max="2.5"
                          step="0.1"
                          value={editZoom}
                          onChange={e => setEditZoom(Number(e.target.value))}
                          style={{ flex: 1 }}
                        />
                        <ZoomIn size={15} />
                        <small style={{ minWidth: 36, textAlign: 'right' }}>{editZoom.toFixed(1)}x</small>
                      </div>

                      <button
                        type="button"
                        className="text-btn"
                        onClick={() => { setPreviewImg(''); setRawUploadedImg(''); setEditZoom(1); }}
                        style={{ alignSelf: 'flex-start', fontSize: 12, color: '#d32f2f', padding: 0 }}
                      >
                        Remover foto
                      </button>
                    </>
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

      {/* MODAL DETALHES DO PRODUTO COM CÁLCULO DO VALOR TOTAL */}
      {selected && (
        <div className="modal-bg" onClick={() => setSelected(null)} style={{ padding: 12 }}>
          <div className="modal product-modal" onClick={e => e.stopPropagation()} style={{ width: 'min(100%, 480px)', maxHeight: '92dvh', overflowY: 'auto' }}>
            <button className="close" onClick={() => setSelected(null)}><X /></button>
            <div
              className="detail-emoji"
              style={{
                position: 'relative',
                width: '100%',
                aspectRatio: '4 / 3',
                borderRadius: 12,
                overflow: 'hidden',
                marginBottom: 12,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <ProductVisual item={selected} />
              {selected.image && (
                <button
                  type="button"
                  onClick={() => openZoomModal(selected)}
                  style={{
                    position: 'absolute',
                    bottom: 10,
                    right: 10,
                    background: 'rgba(17, 17, 24, 0.78)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 8,
                    padding: '6px 10px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 12
                  }}
                >
                  <ZoomIn size={14} /> Ampliar zoom
                </button>
              )}
            </div>
            <small>{selected.category}</small>
            <h2>{selected.name}</h2>
            <p>{selected.description}</p>
            <b className="price">{money(selected.price)} <small style={{ fontWeight: 500, color: '#666' }}>/ unidade</small></b>
            <label>Cor<select id="color">{selected.colors.map(c => <option key={c}>{c}</option>)}</select></label>
            <label>Tamanho<select id="size">{selected.sizes.map(s => <option key={s}>{s}</option>)}</select></label>

            {selected.stock > 0 && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  background: '#f7f3f9',
                  border: '1px solid #e5d8eb',
                  borderRadius: 10,
                  padding: '10px 12px',
                  marginTop: 8
                }}
              >
                <div>
                  <small style={{ display: 'block', color: '#666', fontWeight: 700, fontSize: 11 }}>QUANTIDADE</small>
                  <div className="stepper" style={{ marginTop: 4 }}>
                    <button type="button" onClick={() => setSelectedQty(q => Math.max(1, q - 1))}><Minus size={13} /></button>
                    <b>{selectedQty}</b>
                    <button type="button" onClick={() => setSelectedQty(q => Math.min(selected.stock, q + 1))}><Plus size={13} /></button>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <small style={{ display: 'block', color: '#666', fontWeight: 700, fontSize: 11 }}>VALOR TOTAL DO PRODUTO</small>
                  <b style={{ fontSize: 18, color: '#65157d' }}>{money(Number(selected.price || 0) * selectedQty)}</b>
                </div>
              </div>
            )}

            <p className="muted">Disponível: {selected.stock} unidades</p>
            <button
              className="primary"
              disabled={!selected.stock}
              onClick={() => add(selected, { color: document.getElementById('color').value, size: document.getElementById('size').value }, selectedQty)}
            >
              Adicionar à sacola • {money(Number(selected.price || 0) * selectedQty)}
            </button>
          </div>
        </div>
      )}

      {/* MODAL DE ZOOM INTERATIVO DA FOTO */}
      {zoomItem && (
        <div className="modal-bg" onClick={() => setZoomItem(null)} style={{ padding: 12, zIndex: 90 }}>
          <div
            className="modal"
            onClick={e => e.stopPropagation()}
            style={{ width: 'min(100%, 560px)', display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <b style={{ fontSize: 15 }}>{zoomItem.name}</b>
              <button type="button" onClick={() => setZoomItem(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X />
              </button>
            </div>

            <div
              style={{
                width: '100%',
                height: 'min(58dvh, 420px)',
                overflow: 'auto',
                borderRadius: 12,
                background: '#f2f2f7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid #e2e2ea'
              }}
            >
              <img
                src={zoomItem.image}
                alt={zoomItem.name}
                style={{
                  transform: `scale(${zoomLevel})`,
                  transformOrigin: 'center center',
                  transition: 'transform 0.15s ease',
                  maxWidth: '100%',
                  maxHeight: '100%',
                  objectFit: 'contain'
                }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <button
                type="button"
                className="add-btn"
                onClick={() => setZoomLevel(z => Math.max(1, Number((z - 0.25).toFixed(2))))}
              >
                <ZoomOut size={16} /> Diminuir
              </button>
              <b style={{ fontSize: 13 }}>{Math.round(zoomLevel * 100)}%</b>
              <button
                type="button"
                className="add-btn"
                onClick={() => setZoomLevel(z => Math.min(3, Number((z + 0.25).toFixed(2))))}
              >
                <ZoomIn size={16} /> Ampliar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PÓS-COMPRA 100% NO SITE (PIX COPIA E COLA OU SEPARADO PARA PAGAR NA LOJA) */}
      {activeOrderModal && (
        <div className="modal-bg" onClick={() => setActiveOrderModal(null)} style={{ padding: 12 }}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ width: 'min(100%, 440px)', maxHeight: '92dvh', overflowY: 'auto' }}>
            <button className="close" onClick={() => setActiveOrderModal(null)}><X /></button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#2e7d32', marginBottom: 6 }}>
              <CheckCircle2 size={24} />
              <h2 style={{ margin: 0 }}>Pedido #{activeOrderModal.id}</h2>
            </div>

            {activeOrderModal.paymentMethod === 'pix' ? (
              <>
                <p style={{ fontSize: 14, color: '#444' }}>
                  Pix gerado no site para a chave <b>{STORE_CONFIG.pixKey}</b>. Copie o código <b>Pix Copia e Cola</b> abaixo para pagar no aplicativo do seu banco.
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
              <>
                <div style={{ background: '#e8f5e9', padding: 14, borderRadius: 10, border: '1px solid #c8e6c9', margin: '12px 0' }}>
                  <b style={{ color: '#1b5e20', display: 'block', marginBottom: 4 }}>
                    ✓ Pedido registrado e SEPARADO no site!
                  </b>
                  <p style={{ margin: 0, fontSize: 14, color: '#2e7d32' }}>
                    Suas peças já foram separadas no estoque. Compareça à loja para realizar o pagamento no cartão ({money(activeOrderModal.total)}) e retirar seu pedido #{activeOrderModal.id}.
                  </p>
                </div>
              </>
            )}

            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button
                type="button"
                className="add-btn"
                onClick={() => { setActiveOrderModal(null); setView('orders'); }}
                style={{ flex: 1, marginTop: 0 }}
              >
                Ver meus pedidos
              </button>
              <button
                type="button"
                className="primary"
                onClick={() => { setActiveOrderModal(null); setView('store'); }}
                style={{ flex: 1 }}
              >
                Continuar comprando
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAVETA DA SACOLA */}
      {drawer && (
        <div className="drawer-bg" onClick={() => setDrawer(false)}>
          <aside className="drawer" onClick={e => e.stopPropagation()} style={{ width: 'min(100vw, 420px)', maxWidth: '100%' }}>
            <div className="drawer-head">
              <h2>Sua sacola</h2>
              <button onClick={() => setDrawer(false)}><X /></button>
            </div>
            {cart.map((x, i) => (
              <div className="cart-item" key={i}>
                <span style={{ width: 46, height: 46, borderRadius: 8, overflow: 'hidden', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <ProductVisual item={x} />
                </span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <b>{x.name}</b>
                  <small>{x.color} • {x.size}</small>
                  <strong>{money(x.price)} <small style={{ fontWeight: 500, color: '#666' }}>(Subtotal: {money(x.price * x.qty)})</small></strong>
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
              <div style={{ margin: '14px 0', padding: 12, background: '#f8f8fb', borderRadius: 10, border: '1px solid #ececf2' }}>
                <small style={{ fontWeight: 700, display: 'block', marginBottom: 8, color: '#444' }}>
                  COMO DESEJA PAGAR NO SITE?
                </small>

                <label
                  onClick={() => setPaymentMethod('pix')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: 10,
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
                    <b style={{ display: 'block', fontSize: 13 }}>Pix ({STORE_CONFIG.pixKey})</b>
                    <small style={{ color: '#666' }}>Gera o código Pix Copia e Cola direto aqui no site</small>
                  </div>
                </label>

                <label
                  onClick={() => setPaymentMethod('card_store')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: 10,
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
                    <small style={{ color: '#666' }}>Registra e separa o pedido no site para retirada</small>
                  </div>
                </label>
              </div>
            )}

            <div className="drawer-total">
              <span>Total ({totalCartItems} {totalCartItems === 1 ? 'item' : 'itens'})</span>
              <b>{money(total)}</b>
            </div>
            <button className="primary full" disabled={!cart.length} onClick={checkout}>
              {paymentMethod === 'pix' ? 'Finalizar no site (Gerar Pix)' : 'Finalizar no site (Separar pedido)'}
            </button>
          </aside>
        </div>
      )}

      {notice && <div className="toast">{notice}</div>}
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
