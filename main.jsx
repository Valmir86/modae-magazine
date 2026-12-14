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
  Store,
  MessageCircle,
  Send,
  Move,
  RotateCcw,
  Bell,
  Clock,
  Percent
} from 'lucide-react';
import './style.css';

// ============================================================================
// CONFIGURAÇÕES DA LOJA E ADMIN (2 NÚMEROS AUTORIZADOS NO ADMIN)
// ============================================================================
const STORE_CONFIG = {
  whatsapp: '5511941824692',
  adminWhatsappDisplay: '11941824692',
  pixKey: '+5511941824692',
  merchantName: 'MODA E MAGAZINE',
  merchantCity: 'SAO PAULO',
  allowedAdminPhones: [
    '5511941824692',
    '11941824692',
    '5511968571998',
    '11968571998'
  ]
};

const PHOTO_SIZE_PRESETS = {
  '600x600': { label: 'Quadrado Padrão (600×600)', width: 600, height: 600 },
  '800x600': { label: 'Paisagem Loja (800×600)', width: 800, height: 600 },
  '800x800': { label: 'Alta Resolução (800×800)', width: 800, height: 800 },
  '1000x750': { label: 'Vitrine HD (1000×750)', width: 1000, height: 750 }
};

const SLIDE_SIZE_PRESETS = {
  '1200x420': { label: 'Banner Wide Padrão (1200×420)', width: 1200, height: 420 },
  '1280x480': { label: 'Banner Destaque HD (1280×480)', width: 1280, height: 480 },
  '1400x460': { label: 'Banner Panorâmico (1400×460)', width: 1400, height: 460 },
  '1080x540': { label: 'Banner Mobile/Social (1080×540)', width: 1080, height: 540 }
};

const FAQ_BOT_ITEMS = [
  {
    id: 'pix',
    question: 'Como funciona o pagamento via Pix?',
    answer:
      'Na sacola, selecione Pix, finalize o pedido no site e copie o código Pix Copia e Cola gerado na tela para pagar no seu banco.'
  },
  {
    id: 'cartao',
    question: 'Posso pagar com cartão?',
    answer:
      'Sim! Escolha "Cartão (Pagar na loja)" na sacola: o site registra e separa suas peças para você pagar no cartão ao retirar na loja.'
  },
  {
    id: 'tamanhos',
    question: 'Como escolho cor, tamanho e quantidade?',
    answer:
      'Clique em "Ver opções" no produto desejado para escolher cor, tamanho e quantidade com cálculo automático do valor total.'
  },
  {
    id: 'pedidos',
    question: 'Onde acompanho meus pedidos feitos no site?',
    answer:
      'Acesse "Minha conta" no topo do site e clique em "Meus pedidos" para conferir o status, histórico e detalhes do seu pagamento.'
  }
];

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
    emoji: '🛍️',
    slideSize: '1200x420',
    fitMode: 'cover'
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
    emoji: '👕',
    slideSize: '1200x420',
    fitMode: 'cover'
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
    emoji: '🎒',
    slideSize: '1200x420',
    fitMode: 'cover'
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

function formatPhoneBR(raw) {
  const d = normalizePhone(raw);
  if (d.length === 13) {
    return `+${d.slice(0, 2)} (${d.slice(2, 4)}) ${d.slice(4, 9)}-${d.slice(9)}`;
  }
  return raw;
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

function calcDiscountPercent(price, oldPrice) {
  const p = Number(price || 0);
  const o = Number(oldPrice || 0);
  if (o > p && p > 0) {
    return Math.round(((o - p) / o) * 100);
  }
  return 0;
}

function renderAdjustedImageDataURL({
  src,
  width,
  height,
  fitMode = 'cover',
  zoom = 1,
  offsetX = 0,
  offsetY = 0,
  bgColor = '#f7f5fa'
}) {
  return new Promise(resolve => {
    if (!src) {
      resolve('');
      return;
    }
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, width, height);

      const baseScale =
        fitMode === 'contain'
          ? Math.min(width / img.width, height / img.height)
          : Math.max(width / img.width, height / img.height);

      const finalScale = baseScale * zoom;
      const drawW = img.width * finalScale;
      const drawH = img.height * finalScale;
      const moveX = (offsetX / 100) * (width * 0.4);
      const moveY = (offsetY / 100) * (height * 0.4);
      const dx = (width - drawW) / 2 + moveX;
      const dy = (height - drawH) / 2 + moveY;

      ctx.drawImage(img, dx, dy, drawW, drawH);
      resolve(canvas.toDataURL('image/jpeg', 0.86));
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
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
    .replace(/%/g, '')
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
  { id: 1, name: 'Camisa Polo Litoral Surf', category: 'Moda masculina', price: 59.90, old: 79.90, discountPct: 25, colors: ['Preto', 'Branco', 'Azul'], sizes: ['P', 'M', 'G', 'GG'], stock: 24, description: 'Camisa polo casual, confortável e versátil.', emoji: '👕', image: '', fitMode: 'cover', photoSize: '800x600', offer: true },
  { id: 2, name: 'Camiseta Básica Premium', category: 'Moda masculina', price: 39.90, old: 49.90, discountPct: 20, colors: ['Preto', 'Branco', 'Cinza'], sizes: ['P', 'M', 'G', 'GG'], stock: 32, description: 'Peça essencial para o dia a dia.', emoji: '👔', image: '', fitMode: 'cover', photoSize: '800x600', offer: true },
  { id: 3, name: 'Bolsa Urbana', category: 'Acessórios', price: 89.90, old: 0, discountPct: 0, colors: ['Preto', 'Caramelo'], sizes: ['Único'], stock: 12, description: 'Bolsa prática para acompanhar sua rotina.', emoji: '👜', image: '', fitMode: 'cover', photoSize: '800x600' },
  { id: 4, name: 'Mochila Escolar', category: 'Papelaria', price: 74.90, old: 89.90, discountPct: 17, colors: ['Roxo', 'Preto', 'Rosa'], sizes: ['Único'], stock: 18, description: 'Mochila espaçosa para estudos e trabalho.', emoji: '🎒', image: '', fitMode: 'cover', photoSize: '800x600', offer: true },
  { id: 5, name: 'Kit Caderno + Canetas', category: 'Papelaria', price: 29.90, old: 0, discountPct: 0, colors: ['Colorido'], sizes: ['Único'], stock: 40, description: 'Kit para organizar ideias e tarefas.', emoji: '📚', image: '', fitMode: 'cover', photoSize: '800x600' },
  { id: 6, name: 'Relógio Casual', category: 'Acessórios', price: 99.90, old: 119.90, discountPct: 17, colors: ['Preto', 'Dourado'], sizes: ['Único'], stock: 9, description: 'Design moderno para diferentes ocasiões.', emoji: '⌚', image: '', fitMode: 'cover', photoSize: '800x600', offer: true },
  { id: 7, name: 'Tênis Casual', category: 'Calçados', price: 129.90, old: 0, discountPct: 0, colors: ['Branco', 'Preto'], sizes: ['37', '38', '39', '40', '41', '42'], stock: 15, description: 'Conforto e estilo para todos os dias.', emoji: '👟', image: '', fitMode: 'cover', photoSize: '800x600' },
  { id: 8, name: 'Estojo Escolar', category: 'Papelaria', price: 19.90, old: 0, discountPct: 0, colors: ['Roxo', 'Azul', 'Rosa'], sizes: ['Único'], stock: 26, description: 'Estojo compacto para seus materiais.', emoji: '✏️', image: '', fitMode: 'cover', photoSize: '800x600' }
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
  const [removedCartItem, setRemovedCartItem] = useState(null);
  const [slides, setSlides] = useState(() => {
    const saved = read('mm_slides', DEFAULT_SLIDES);
    return Array.isArray(saved) && saved.length === 3
      ? saved.map(s => ({
          ...s,
          slideSize: SLIDE_SIZE_PRESETS[s.slideSize] ? s.slideSize : '1200x420',
          fitMode: s.fitMode === 'contain' ? 'contain' : 'cover'
        }))
      : DEFAULT_SLIDES;
  });
  const [currentSlide, setCurrentSlide] = useState(0);
  const [slidePaused, setSlidePaused] = useState(false);

  // Estados de edição do slide (tamanho, ajuste e enquadramento sem conflito)
  const [editingSlide, setEditingSlide] = useState(null);
  const [slideForm, setSlideForm] = useState({
    eyebrow: '',
    title: '',
    subtitle: '',
    buttonText: 'Explorar produtos',
    targetCategory: 'Todos',
    onlyOffers: false,
    bgColor: '#4c125d',
    emoji: '🛍️',
    slideSize: '1200x420',
    fitMode: 'cover'
  });
  const [rawSlideImg, setRawSlideImg] = useState('');
  const [slidePreviewImg, setSlidePreviewImg] = useState('');
  const [slideZoom, setSlideZoom] = useState(1);
  const [slideOffsetX, setSlideOffsetX] = useState(0);
  const [slideOffsetY, setSlideOffsetY] = useState(0);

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
  const [view, setView] = useState('store');
  const [admin, setAdmin] = useState(() => read('mm_admin', false));
  const [adminSection, setAdminSection] = useState('overview');
  const [adminProductSearch, setAdminProductSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('todos');

  // WhatsApp / FAQ flutuante no canto inferior direito
  const [waWidgetOpen, setWaWidgetOpen] = useState(false);
  const [selectedFaqId, setSelectedFaqId] = useState(FAQ_BOT_ITEMS[0].id);
  const [customWaQuestion, setCustomWaQuestion] = useState('');
  const [botReplyText, setBotReplyText] = useState(FAQ_BOT_ITEMS[0].answer);

  // Login Admin: envia código para um dos 2 WhatsApps autorizados
  const [adminPhone, setAdminPhone] = useState('');
  const [otpStep, setOtpStep] = useState('phone');
  const [otpInput, setOtpInput] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState({ code: '', expiresAt: 0 });

  const [customer, setCustomer] = useState(() => read('mm_customer', null));
  const [custForm, setCustForm] = useState({ name: '', email: '', phone: '' });
  const [notice, setNotice] = useState('');

  // Estados de cadastro / edição de produto + desconto percentual
  const [editing, setEditing] = useState(null);
  const [prodForm, setProdForm] = useState({
    name: '',
    category: 'Moda masculina',
    price: '',
    old: '',
    discountPct: '',
    stock: '10',
    colors: 'Preto, Branco',
    sizes: 'P, M, G',
    emoji: '🛍️',
    description: '',
    offer: false
  });
  const [previewImg, setPreviewImg] = useState('');
  const [editZoom, setEditZoom] = useState(1);
  const [editFitMode, setEditFitMode] = useState('cover');
  const [editPhotoSize, setEditPhotoSize] = useState('800x600');
  const [editOffsetX, setEditOffsetX] = useState(0);
  const [editOffsetY, setEditOffsetY] = useState(0);
  const [rawUploadedImg, setRawUploadedImg] = useState('');

  const [orders, setOrders] = useState(() => read('mm_orders', []));
  const [deletedOrders, setDeletedOrders] = useState(() => read('mm_deleted_orders', []));
  const [seenOrderStates, setSeenOrderStates] = useState(() => read('mm_seen_order_states', {}));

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
  useEffect(() => localStorage.setItem('mm_deleted_orders', JSON.stringify(deletedOrders)), [deletedOrders]);
  useEffect(() => localStorage.setItem('mm_seen_order_states', JSON.stringify(seenOrderStates)), [seenOrderStates]);
  useEffect(() => localStorage.setItem('mm_admin', JSON.stringify(admin)), [admin]);
  useEffect(() => localStorage.setItem('mm_customer', JSON.stringify(customer)), [customer]);
  useEffect(() => localStorage.setItem('mm_slides', JSON.stringify(slides)), [slides]);

  useEffect(() => {
    if (!removedCartItem) return;
    const t = setTimeout(() => setRemovedCartItem(null), 6000);
    return () => clearTimeout(t);
  }, [removedCartItem]);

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

  // Inicializa formulário e imagem do slide em edição
  useEffect(() => {
    if (!editingSlide) {
      setRawSlideImg('');
      setSlidePreviewImg('');
      return;
    }
    const presetKey = SLIDE_SIZE_PRESETS[editingSlide.slideSize]
      ? editingSlide.slideSize
      : '1200x420';
    setSlideForm({
      eyebrow: editingSlide.eyebrow || '',
      title: editingSlide.title || '',
      subtitle: editingSlide.subtitle || '',
      buttonText: editingSlide.buttonText || 'Explorar produtos',
      targetCategory: editingSlide.targetCategory || 'Todos',
      onlyOffers: Boolean(editingSlide.onlyOffers),
      bgColor: editingSlide.bgColor || '#4c125d',
      emoji: editingSlide.emoji || '🛍️',
      slideSize: presetKey,
      fitMode: editingSlide.fitMode === 'contain' ? 'contain' : 'cover'
    });
    setRawSlideImg(editingSlide.image || '');
    setSlidePreviewImg(editingSlide.image || '');
    setSlideZoom(1);
    setSlideOffsetX(0);
    setSlideOffsetY(0);
  }, [editingSlide]);

  // Renderiza prévia do slide no tamanho escolhido sem conflito de proporção
  useEffect(() => {
    if (!editingSlide) return;
    if (!rawSlideImg) {
      setSlidePreviewImg('');
      return;
    }
    const preset = SLIDE_SIZE_PRESETS[slideForm.slideSize] || SLIDE_SIZE_PRESETS['1200x420'];
    let active = true;
    renderAdjustedImageDataURL({
      src: rawSlideImg,
      width: preset.width,
      height: preset.height,
      fitMode: slideForm.fitMode,
      zoom: slideZoom,
      offsetX: slideOffsetX,
      offsetY: slideOffsetY,
      bgColor: slideForm.bgColor || '#4c125d'
    }).then(dataUrl => {
      if (active) setSlidePreviewImg(dataUrl);
    });
    return () => {
      active = false;
    };
  }, [editingSlide, rawSlideImg, slideForm.slideSize, slideForm.fitMode, slideForm.bgColor, slideZoom, slideOffsetX, slideOffsetY]);

  // Inicializa formulário e imagem do produto em edição / criação
  useEffect(() => {
    if (!editing) {
      setPreviewImg('');
      setRawUploadedImg('');
      return;
    }
    const priceVal = editing.price ? String(editing.price) : '';
    const oldVal = editing.old ? String(editing.old) : '';
    const pctVal =
      editing.discountPct
        ? String(editing.discountPct)
        : calcDiscountPercent(editing.price, editing.old) > 0
          ? String(calcDiscountPercent(editing.price, editing.old))
          : '';

    setProdForm({
      name: editing.name || '',
      category: editing.category || 'Moda masculina',
      price: priceVal,
      old: oldVal,
      discountPct: pctVal,
      stock: String(editing.stock ?? 10),
      colors: editing.colors?.join(', ') || 'Preto, Branco',
      sizes: editing.sizes?.join(', ') || 'P, M, G',
      emoji: editing.emoji || '🛍️',
      description: editing.description || '',
      offer: Boolean(editing.offer)
    });
    setPreviewImg(editing.image || '');
    setRawUploadedImg(editing.image || '');
    setEditZoom(1);
    setEditFitMode(editing.fitMode === 'contain' ? 'contain' : 'cover');
    setEditPhotoSize(PHOTO_SIZE_PRESETS[editing.photoSize] ? editing.photoSize : '800x600');
    setEditOffsetX(0);
    setEditOffsetY(0);
  }, [editing]);

  // Renderiza prévia do produto no tamanho escolhido sem conflito de proporção
  useEffect(() => {
    if (!rawUploadedImg) {
      setPreviewImg('');
      return;
    }
    const preset = PHOTO_SIZE_PRESETS[editPhotoSize] || PHOTO_SIZE_PRESETS['800x600'];
    let active = true;
    renderAdjustedImageDataURL({
      src: rawUploadedImg,
      width: preset.width,
      height: preset.height,
      fitMode: editFitMode,
      zoom: editZoom,
      offsetX: editOffsetX,
      offsetY: editOffsetY,
      bgColor: '#f7f5fa'
    }).then(dataUrl => {
      if (active) setPreviewImg(dataUrl);
    });
    return () => {
      active = false;
    };
  }, [rawUploadedImg, editZoom, editFitMode, editPhotoSize, editOffsetX, editOffsetY]);

  const categories = ['Todos', 'Moda masculina', 'Moda feminina', 'Calçados', 'Acessórios', 'Papelaria'];

  const filtered = useMemo(() => {
    const terms = normalizeText(query).split(/\s+/).filter(Boolean);
    return products.filter(p => {
      if (category !== 'Todos' && p.category !== category) return false;
      if (onlyOffers && !p.offer) return false;
      if (!terms.length) return true;

      const pct = calcDiscountPercent(p.price, p.old) || Number(p.discountPct || 0);
      const searchableBlob = normalizeText([
        p.name,
        p.category,
        p.description,
        ...(p.colors || []),
        ...(p.sizes || []),
        p.offer ? `oferta promocao desconto ${pct}%` : ''
      ].join(' '));

      return terms.every(term => searchableBlob.includes(term));
    });
  }, [products, category, query, onlyOffers]);

  const filteredAdminProducts = useMemo(() => {
    const term = normalizeText(adminProductSearch);
    if (!term) return products;
    return products.filter(p =>
      normalizeText(`${p.name} ${p.category} ${p.id}`).includes(term)
    );
  }, [products, adminProductSearch]);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      const iso = extractOrderISODate(o);
      if (periodMode === 'day' && iso !== filterDay) return false;
      if (periodMode === 'month' && !iso.startsWith(filterMonth)) return false;
      if (periodMode === 'year' && !iso.startsWith(filterYear)) return false;
      if (orderStatusFilter !== 'todos' && o.status !== orderStatusFilter) return false;
      return true;
    });
  }, [orders, periodMode, filterDay, filterMonth, filterYear, orderStatusFilter]);

  const customerActiveOrders = useMemo(() => {
    if (!customer?.email) return [];
    return orders.filter(o => o.customer?.email === customer.email);
  }, [orders, customer]);

  const customerDeletedOrders = useMemo(() => {
    if (!customer?.email) return [];
    return deletedOrders.filter(o => o.customer?.email === customer.email);
  }, [deletedOrders, customer]);

  const unreadOrderUpdates = useMemo(() => {
    if (!customer?.email) return [];
    const changed = customerActiveOrders.filter(o => {
      const prevStatus = seenOrderStates[o.id];
      return prevStatus && prevStatus !== o.status;
    });
    const newlyDeleted = customerDeletedOrders.filter(o => !seenOrderStates[`deleted_${o.id}`]);
    return [...changed.map(o => ({ type: 'status', order: o })), ...newlyDeleted.map(o => ({ type: 'deleted', order: o }))];
  }, [customer, customerActiveOrders, customerDeletedOrders, seenOrderStates]);

  useEffect(() => {
    if (view !== 'orders' || !customer?.email) return;
    setSeenOrderStates(prev => {
      const next = { ...prev };
      customerActiveOrders.forEach(o => {
        next[o.id] = o.status;
      });
      customerDeletedOrders.forEach(o => {
        next[`deleted_${o.id}`] = 'Excluído';
      });
      return next;
    });
  }, [view, customer, customerActiveOrders, customerDeletedOrders]);

  const cartHasStockIssue = useMemo(() => {
    return cart.some(item => {
      const prod = products.find(p => p.id === item.id);
      const maxStock = prod ? Number(prod.stock || 0) : 0;
      return maxStock <= 0 || item.qty > maxStock;
    });
  }, [cart, products]);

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
  const say = t => { setNotice(t); setTimeout(() => setNotice(''), 4500); };

  // Funções de sincronização entre Preço Atual, Preço Anterior e % de Desconto
  function handlePriceFieldChange(nextPriceStr) {
    const p = parseNumberBR(nextPriceStr, NaN);
    const o = parseNumberBR(prodForm.old, NaN);
    const pct = parseNumberBR(prodForm.discountPct, NaN);

    let nextOld = prodForm.old;
    let nextPct = prodForm.discountPct;

    if (!Number.isNaN(p) && p > 0 && !Number.isNaN(o) && o > p) {
      nextPct = String(Math.round(((o - p) / o) * 100));
    } else if (!Number.isNaN(p) && p > 0 && !Number.isNaN(pct) && pct > 0 && pct < 100) {
      nextOld = (p / (1 - pct / 100)).toFixed(2);
    }

    setProdForm(prev => ({
      ...prev,
      price: nextPriceStr,
      old: nextOld,
      discountPct: nextPct,
      offer: prev.offer || (Number(nextPct) > 0)
    }));
  }

  function handleOldPriceFieldChange(nextOldStr) {
    const o = parseNumberBR(nextOldStr, NaN);
    const p = parseNumberBR(prodForm.price, NaN);
    let nextPct = prodForm.discountPct;

    if (!Number.isNaN(o) && o > 0 && !Number.isNaN(p) && p > 0 && o > p) {
      nextPct = String(Math.round(((o - p) / o) * 100));
    } else if (!o || o <= p) {
      nextPct = '';
    }

    setProdForm(prev => ({
      ...prev,
      old: nextOldStr,
      discountPct: nextPct,
      offer: prev.offer || (Number(nextPct) > 0)
    }));
  }

  function handleDiscountPctChange(nextPctStr) {
    const cleanPct = Math.min(95, Math.max(0, parseNumberBR(nextPctStr, 0)));
    const p = parseNumberBR(prodForm.price, NaN);
    const o = parseNumberBR(prodForm.old, NaN);

    let nextPrice = prodForm.price;
    let nextOld = prodForm.old;

    if (cleanPct > 0) {
      if (!Number.isNaN(o) && o > 0) {
        nextPrice = (o * (1 - cleanPct / 100)).toFixed(2);
      } else if (!Number.isNaN(p) && p > 0) {
        nextOld = (p / (1 - cleanPct / 100)).toFixed(2);
      }
    }

    setProdForm(prev => ({
      ...prev,
      discountPct: nextPctStr,
      price: nextPrice,
      old: nextOld,
      offer: cleanPct > 0 ? true : prev.offer
    }));
  }

  function handleLogoutAdmin() {
    setAdmin(false);
    setOtpStep('phone');
    setOtpInput('');
    setAdminPhone('');
    setMobileMenuOpen(false);
    setView('store');
    say('Você saiu do painel administrativo.');
  }

  function handleRemoveCartItem(index) {
    const itemToRemove = cart[index];
    if (!itemToRemove) return;
    setCart(c => c.filter((_, n) => n !== index));
    setRemovedCartItem({ item: itemToRemove, index });
    say(`"${itemToRemove.name}" removido da sacola.`);
  }

  function handleUndoRemoveCartItem() {
    if (!removedCartItem) return;
    const { item, index } = removedCartItem;
    setCart(c => {
      const next = [...c];
      next.splice(Math.min(index, next.length), 0, item);
      return next;
    });
    setRemovedCartItem(null);
    say(`"${item.name}" restaurado na sacola.`);
  }

  function handleCopyOrderSummary(order) {
    const itemsText = (order.items || [])
      .map(i => `• ${i.qty}x ${i.name} (${i.color} / ${i.size}) - ${money(i.price * i.qty)}`)
      .join('\n');
    const payLabel = order.paymentMethod === 'pix' ? 'Pix' : 'Cartão na loja';
    const text = [
      `MODA & MAGAZINE - Pedido #${order.id}`,
      `Data: ${order.date}`,
      `Status: ${order.status}`,
      `Pagamento: ${payLabel}`,
      `Itens:\n${itemsText}`,
      `Total: ${money(order.total)}`
    ].join('\n');

    navigator.clipboard.writeText(text);
    say('Resumo do pedido copiado!');
  }

  function handleSelectFaq(item) {
    setSelectedFaqId(item.id);
    setBotReplyText(item.answer);
  }

  function handleAskBot(e) {
    e.preventDefault();
    const text = customWaQuestion.trim();
    if (!text) return;
    const norm = normalizeText(text);

    if (norm.includes('pix') || norm.includes('chave')) {
      setBotReplyText(FAQ_BOT_ITEMS[0].answer);
    } else if (norm.includes('cartao') || norm.includes('cartão') || norm.includes('loja') || norm.includes('separar')) {
      setBotReplyText(FAQ_BOT_ITEMS[1].answer);
    } else if (norm.includes('tamanho') || norm.includes('cor') || norm.includes('valor') || norm.includes('total')) {
      setBotReplyText(FAQ_BOT_ITEMS[2].answer);
    } else if (norm.includes('pedido') || norm.includes('conta') || norm.includes('status')) {
      setBotReplyText(FAQ_BOT_ITEMS[3].answer);
    } else {
      setBotReplyText(
        `Recebi sua pergunta sobre "${text}". Você pode escolher uma das opções rápidas acima ou clicar em "Abrir WhatsApp" para falar direto com a equipe.`
      );
    }
    setCustomWaQuestion('');
  }

  function handleSlideImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = event => {
      setRawSlideImg(String(event.target?.result || ''));
      setSlideZoom(1);
      setSlideOffsetX(0);
      setSlideOffsetY(0);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function handleSaveSlide(e) {
    e.preventDefault();
    if (!editingSlide) return;
    const presetKey = SLIDE_SIZE_PRESETS[slideForm.slideSize]
      ? slideForm.slideSize
      : '1200x420';
    const updatedSlide = {
      ...editingSlide,
      eyebrow: String(slideForm.eyebrow || '').trim(),
      title: String(slideForm.title || '').trim(),
      subtitle: String(slideForm.subtitle || '').trim(),
      buttonText: String(slideForm.buttonText || 'Explorar produtos').trim(),
      targetCategory: String(slideForm.targetCategory || 'Todos'),
      onlyOffers: Boolean(slideForm.onlyOffers),
      bgColor: String(slideForm.bgColor || '#4c125d'),
      emoji: String(slideForm.emoji || '🛍️').trim(),
      slideSize: presetKey,
      fitMode: slideForm.fitMode === 'contain' ? 'contain' : 'cover',
      image: slidePreviewImg || rawSlideImg || ''
    };
    setSlides(prev => prev.map(s => (s.id === updatedSlide.id ? updatedSlide : s)));
    setEditingSlide(null);
    setRawSlideImg('');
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
      'Desconto %',
      'Estoque',
      'Valor Total Estoque',
      'Tamanho Foto',
      'Ajuste Foto',
      'Cores',
      'Tamanhos',
      'Emoji',
      'Oferta',
      'Descricao'
    ];
    const rows = [
      headers,
      ...products.map(p => {
        const pct = calcDiscountPercent(p.price, p.old) || Number(p.discountPct || 0);
        return [
          p.id,
          p.name,
          p.category,
          Number(p.price || 0).toFixed(2).replace('.', ','),
          p.old ? Number(p.old).toFixed(2).replace('.', ',') : '',
          pct > 0 ? `${pct}%` : '',
          Number(p.stock || 0),
          (Number(p.price || 0) * Number(p.stock || 0)).toFixed(2).replace('.', ','),
          PHOTO_SIZE_PRESETS[p.photoSize] ? p.photoSize : '800x600',
          p.fitMode === 'contain' ? 'inteira' : 'preencher',
          (p.colors || []).join(', '),
          (p.sizes || []).join(', '),
          p.emoji || '🛍️',
          p.offer ? 'Sim' : 'Não',
          p.description || ''
        ];
      })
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
      'Desconto %',
      'Estoque',
      'Tamanho Foto',
      'Ajuste Foto',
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
      '20%',
      '15',
      '800x600',
      'preencher',
      'Azul, Preto',
      '38, 40, 42, 44',
      '👖',
      'Sim',
      'Calça jeans masculina com elastano.'
    ];
    downloadExcelCsv('modelo-cadastro-produtos-excel.csv', [headers, exampleRow]);
    say('Planilha modelo com desconto %, tamanho e ajuste de foto baixada!');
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
        const idxDiscount = colIdx(['desconto %', 'desconto', 'off', 'percentual'], 5);
        const idxStock = colIdx(['estoque', 'qtd', 'quantidade', 'stock'], 6);
        const idxPhotoSize = colIdx(['tamanho foto', 'tamanho da foto', 'dimensao foto', 'photo size'], 7);
        const idxFitMode = colIdx(['ajuste foto', 'ajuste da foto', 'enquadramento', 'fit'], 8);
        const idxColors = colIdx(['cores', 'cor', 'colors'], 9);
        const idxSizes = colIdx(['tamanhos', 'tamanho', 'sizes'], 10);
        const idxEmoji = colIdx(['emoji'], 11);
        const idxOffer = colIdx(['oferta', 'promocao', 'promoção', 'offer'], 12);
        const idxDesc = colIdx(['descricao', 'descrição', 'obs', 'description'], 13);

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
          const rawSize = String(cols[idxPhotoSize] || '').replace(/[×*]/g, 'x').trim();
          const validPhotoSize = PHOTO_SIZE_PRESETS[rawSize]
            ? rawSize
            : (existing?.photoSize || '800x600');
          const rawFit = normalizeText(cols[idxFitMode] || '');
          const validFitMode = ['inteira', 'contain', 'completa'].includes(rawFit)
            ? 'contain'
            : ['preencher', 'cover', 'cortar'].includes(rawFit)
              ? 'cover'
              : (existing?.fitMode || 'cover');

          let priceVal = parseNumberBR(cols[idxPrice], existing?.price ?? 0);
          let oldVal = parseNumberBR(cols[idxOld], existing?.old ?? 0);
          const pctRaw = parseNumberBR(cols[idxDiscount], NaN);

          if (!Number.isNaN(pctRaw) && pctRaw > 0 && pctRaw < 100) {
            if (oldVal > 0 && (!cols[idxPrice] || String(cols[idxPrice]).trim() === '')) {
              priceVal = Number((oldVal * (1 - pctRaw / 100)).toFixed(2));
            } else if (priceVal > 0 && (!cols[idxOld] || String(cols[idxOld]).trim() === '')) {
              oldVal = Number((priceVal / (1 - pctRaw / 100)).toFixed(2));
            }
          }

          const finalPct = calcDiscountPercent(priceVal, oldVal) || (!Number.isNaN(pctRaw) ? Math.round(pctRaw) : 0);

          const productObj = {
            id: existing ? existing.id : Date.now() + i,
            name,
            category: String(cols[idxCategory] || existing?.category || 'Moda masculina').trim(),
            price: priceVal,
            old: oldVal,
            discountPct: finalPct,
            stock: Math.max(0, Math.round(parseNumberBR(cols[idxStock], existing?.stock ?? 0))),
            photoSize: validPhotoSize,
            fitMode: validFitMode,
            colors: colorsStr
              ? colorsStr.split(/[,|/]/).map(s => s.trim()).filter(Boolean)
              : (existing?.colors || ['Padrão']),
            sizes: sizesStr
              ? sizesStr.split(/[,|/]/).map(s => s.trim()).filter(Boolean)
              : (existing?.sizes || ['Único']),
            emoji: String(cols[idxEmoji] || existing?.emoji || '🛍️').trim(),
            image: existing?.image || '',
            offer: cols[idxOffer] !== undefined && String(cols[idxOffer]).trim() !== ''
              ? parseBooleanBR(cols[idxOffer])
              : (finalPct > 0 || Boolean(existing?.offer)),
            description: String(cols[idxDesc] || existing?.description || '').trim()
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
        say(`Planilha importada: ${addedCount} novos e ${updatedCount} atualizados!`);
      } catch {
        say('Não foi possível ler a planilha. Salve como CSV (separado por vírgula ou ponto e vírgula).');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file, 'UTF-8');
  }

  function add(item, color, size, qty = 1) {
    const cleanQty = Math.max(1, Number(qty) || 1);
    const liveProd = products.find(p => p.id === item.id) || item;
    const maxStock = Number(liveProd.stock || 0);

    if (maxStock <= 0) {
      say('Produto sem estoque no momento.');
      return;
    }

    setCart(c => {
      const i = c.findIndex(x => x.id === item.id && x.color === color && x.size === size);
      if (i > -1) {
        const nextQty = Math.min(c[i].qty + cleanQty, maxStock);
        if (c[i].qty >= maxStock) {
          say(`Limite de estoque atingido (${maxStock} un.).`);
          return c;
        }
        return c.map((x, n) => (n === i ? { ...x, qty: nextQty } : x));
      }
      return [...c, { ...item, color, size, qty: Math.min(cleanQty, maxStock) }];
    });
    setSelected(null);
    setDrawer(true);
    say(`${cleanQty}x ${item.name} adicionado à sacola.`);
  }

  function handleSendAdminOtp(e) {
    e.preventDefault();
    const typedNormalized = normalizePhone(adminPhone);
    const allowedNormalized = STORE_CONFIG.allowedAdminPhones.map(normalizePhone);

    if (!typedNormalized || !allowedNormalized.includes(typedNormalized)) {
      say('Número não autorizado para acesso administrativo.');
      return;
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = Date.now() + 5 * 60 * 1000;
    setGeneratedOtp({ code, expiresAt });
    setOtpStep('code');

    const msg = encodeURIComponent(
      `🔐 *Moda & Magazine - Código de Acesso Admin*\n\nSeu código de verificação é: *${code}*\nVálido por 5 minutos.`
    );
    window.open(`https://wa.me/${typedNormalized}?text=${msg}`, '_blank', 'noopener,noreferrer');
    say('Código enviado para o WhatsApp autorizado! Confira e digite abaixo.');
  }

  function handleVerifyAdminOtp(e) {
    e.preventDefault();
    if (!generatedOtp.code || Date.now() > generatedOtp.expiresAt) {
      say('Código expirado. Solicite um novo código.');
      setOtpStep('phone');
      setOtpInput('');
      return;
    }
    if (otpInput.trim() === generatedOtp.code) {
      setAdmin(true);
      setOtpStep('phone');
      setOtpInput('');
      setAdminPhone('');
      setView('admin');
      say('Acesso administrativo liberado!');
    } else {
      say('Código incorreto. Verifique a mensagem no WhatsApp.');
    }
  }

  function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = event => {
      setRawUploadedImg(String(event.target?.result || ''));
      setEditZoom(1);
      setEditOffsetX(0);
      setEditOffsetY(0);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function handleSaveProduct(e) {
    e.preventDefault();
    const priceNum = Number(parseNumberBR(prodForm.price, 0).toFixed(2));
    let oldNum = Number(parseNumberBR(prodForm.old, 0).toFixed(2));
    const pctInput = Math.min(95, Math.max(0, parseNumberBR(prodForm.discountPct, 0)));

    if (pctInput > 0) {
      if (oldNum > 0 && (!prodForm.price || Number(prodForm.price) <= 0)) {
        // já tratado
      } else if (priceNum > 0 && oldNum <= priceNum) {
        oldNum = Number((priceNum / (1 - pctInput / 100)).toFixed(2));
      }
    }

    const finalPct = calcDiscountPercent(priceNum, oldNum) || (pctInput > 0 ? Math.round(pctInput) : 0);

    const d = {
      id: editing?.id || Date.now(),
      name: String(prodForm.name || '').trim(),
      category: String(prodForm.category || 'Moda masculina'),
      price: priceNum,
      old: oldNum,
      discountPct: finalPct,
      colors: String(prodForm.colors || '').split(',').map(s => s.trim()).filter(Boolean),
      sizes: String(prodForm.sizes || '').split(',').map(s => s.trim()).filter(Boolean),
      stock: Math.max(0, Math.round(parseNumberBR(prodForm.stock, 0))),
      description: String(prodForm.description || '').trim(),
      emoji: String(prodForm.emoji || '🛍️').trim(),
      image: previewImg || rawUploadedImg || '',
      fitMode: editFitMode,
      photoSize: editPhotoSize,
      offer: Boolean(prodForm.offer) || finalPct > 0
    };

    setProducts(p => (editing?.id ? p.map(x => (x.id === d.id ? d : x)) : [d, ...p]));
    setEditing(null);
    setPreviewImg('');
    setRawUploadedImg('');
    say('Produto salvo com sucesso!');
  }

  function handleCheckout() {
    if (!cart.length) return;
    if (cartHasStockIssue) {
      say('Ajuste a quantidade dos itens com estoque insuficiente antes de finalizar.');
      return;
    }

    const orderId = String(Date.now()).slice(-6);
    const now = new Date();
    const nowStr = now.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    const payLabel = paymentMethod === 'pix' ? 'Pix' : 'Cartão na loja';

    const pixPayload =
      paymentMethod === 'pix'
        ? generatePixPayload({
            key: STORE_CONFIG.pixKey,
            name: STORE_CONFIG.merchantName,
            city: STORE_CONFIG.merchantCity,
            amount: total,
            txid: `MM${orderId}`
          })
        : '';

    const initialStatus = paymentMethod === 'pix' ? 'Aguardando pagamento Pix' : 'Separado na loja (Cartão)';

    const newOrder = {
      id: orderId,
      date: nowStr,
      isoDate: getLocalISODate(now),
      customer: customer || { name: 'Cliente', email: '', phone: '' },
      items: cart,
      total,
      paymentMethod,
      pixPayload,
      status: initialStatus,
      history: [{ at: nowStr, status: initialStatus }]
    };

    setProducts(prev =>
      prev.map(p => {
        const bought = cart
          .filter(c => c.id === p.id)
          .reduce((sum, c) => sum + Number(c.qty || 0), 0);
        return bought > 0 ? { ...p, stock: Math.max(0, Number(p.stock || 0) - bought) } : p;
      })
    );

    setOrders(o => [newOrder, ...o]);
    if (customer?.email) {
      setSeenOrderStates(prev => ({ ...prev, [orderId]: initialStatus }));
    }
    setCart([]);
    setRemovedCartItem(null);
    setDrawer(false);
    setCopiedPix(false);
    setActiveOrderModal(newOrder);

    const itemsSummary = newOrder.items
      .map(i => `• ${i.qty}x ${i.name} (${i.color} / ${i.size}) - ${money(i.price * i.qty)}`)
      .join('\n');

    const waText = encodeURIComponent(
      `🛍️ *Novo Pedido #${orderId} - Moda & Magazine*\n\n` +
      `*Cliente:* ${newOrder.customer.name}\n` +
      `*Pagamento:* ${payLabel}\n` +
      `*Total:* ${money(total)}\n\n` +
      `*Itens:*\n${itemsSummary}`
    );

    window.open(`https://wa.me/${STORE_CONFIG.whatsapp}?text=${waText}`, '_blank', 'noopener,noreferrer');
  }

  function handleUpdateOrderStatus(orderId, nextStatus) {
    const nowStr = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    setOrders(prev =>
      prev.map(o =>
        o.id === orderId
          ? {
              ...o,
              status: nextStatus,
              updatedAt: nowStr,
              history: [...(o.history || []), { at: nowStr, status: nextStatus }]
            }
          : o
      )
    );
    say(`Status do pedido #${orderId} atualizado para "${nextStatus}".`);
  }

  function handleDeleteOrder(orderId) {
    const targetOrder = orders.find(o => o.id === orderId);
    if (!targetOrder) return;

    const deletedAt = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    setDeletedOrders(prev => [{ ...targetOrder, deletedAt }, ...prev]);
    setOrders(prev => prev.filter(o => o.id !== orderId));

    if (activeOrderModal?.id === orderId) setActiveOrderModal(null);
    if (editingPayment?.id === orderId) setEditingPayment(null);
    say(`Pedido #${orderId} excluído e registrado na aba de pedidos excluídos.`);
  }

  function handleSavePaymentEdit(e) {
    e.preventDefault();
    if (!editingPayment) return;
    const f = new FormData(e.currentTarget);
    const nextMethod = String(f.get('paymentMethod') || 'pix');
    const nextTotal = Number(f.get('total') || 0);
    const nextStatus = String(f.get('status') || editingPayment.status);
    const nowStr = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

    const nextPixPayload =
      nextMethod === 'pix'
        ? generatePixPayload({
            key: STORE_CONFIG.pixKey,
            name: STORE_CONFIG.merchantName,
            city: STORE_CONFIG.merchantCity,
            amount: nextTotal,
            txid: `MM${editingPayment.id}`
          })
        : '';

    setOrders(prev =>
      prev.map(o =>
        o.id === editingPayment.id
          ? {
              ...o,
              paymentMethod: nextMethod,
              total: nextTotal,
              status: nextStatus,
              pixPayload: nextPixPayload,
              updatedAt: nowStr,
              history: [...(o.history || []), { at: nowStr, status: nextStatus }]
            }
          : o
      )
    );
    setEditingPayment(null);
    say('Pagamento atualizado com sucesso!');
  }

  const activeSlide = slides[currentSlide] || slides[0];
  const activeSlidePreset = SLIDE_SIZE_PRESETS[activeSlide?.slideSize] || SLIDE_SIZE_PRESETS['1200x420'];
  const activeSlideAspect = `${activeSlidePreset.width} / ${activeSlidePreset.height}`;

  return (
    <>
      <header className="header" style={{ flexWrap: 'wrap', gap: 10 }}>
        <button
          type="button"
          className="icon-btn mobile"
          onClick={() => setMobileMenuOpen(v => !v)}
          aria-label="Menu"
        >
          {mobileMenuOpen ? <X /> : <Menu />}
        </button>

        <button type="button" className="brand" onClick={() => setView('store')}>
          <span className="brandmark">M<span>+</span></span>
          <span>MODA <b>&amp;</b> MAGAZINE<small>ESTILO • ACESSÓRIOS • PAPELARIA</small></span>
        </button>

        <div style={{ position: 'relative', flex: '1 1 240px', minWidth: 0 }}>
          <div
            className="search"
            style={{
              border: searchFocused ? '1.5px solid #65157d' : '1.5px solid transparent',
              background: searchFocused ? '#fff' : '#f7f3f8',
              transition: '0.15s'
            }}
          >
            <Search size={18} />
            <input
              value={query}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={e => { setQuery(e.target.value); setView('store'); }}
              placeholder="Procurar por produto, cor, tamanho ou categoria..."
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpar busca"
                style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'inline-flex', color: '#777', padding: 2 }}
              >
                <X size={15} />
              </button>
            )}
          </div>

          {searchFocused && query.trim().length > 0 && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                left: 0,
                right: 0,
                background: '#fff',
                border: '1px solid #e6dfec',
                borderRadius: 12,
                boxShadow: '0 12px 28px rgba(35, 10, 46, 0.14)',
                zIndex: 80,
                maxHeight: 320,
                overflowY: 'auto',
                padding: 8
              }}
            >
              <div style={{ fontSize: 11, color: '#777', padding: '4px 8px' }}>
                {filtered.length} {filtered.length === 1 ? 'resultado encontrado' : 'resultados encontrados'}
              </div>
              {filtered.slice(0, 5).map(p => (
                <button
                  key={p.id}
                  type="button"
                  onMouseDown={() => {
                    setSelected(p);
                    setSearchFocused(false);
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px',
                    borderRadius: 8,
                    border: 'none',
                    background: 'transparent',
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ width: 38, height: 38, borderRadius: 8, overflow: 'hidden', background: '#f7f3f8', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                    <ProductVisual item={p} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#241c29', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {p.name}
                    </div>
                    <small style={{ color: '#777' }}>{p.category}</small>
                  </div>
                  <strong style={{ fontSize: 13, color: '#65157d' }}>{money(p.price)}</strong>
                </button>
              ))}
              {filtered.length === 0 && (
                <div style={{ padding: '12px 8px', fontSize: 13, color: '#666' }}>
                  Nenhum item corresponde a "{query}".
                </div>
              )}
            </div>
          )}
        </div>

        <nav style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            onClick={() => setView(customer ? 'orders' : 'customer')}
            style={{ position: 'relative' }}
          >
            <User size={18} /> {customer ? customer.name.split(' ')[0] : 'Minha conta'}
            {unreadOrderUpdates.length > 0 && (
              <span
                title="Atualização nos seus pedidos"
                style={{
                  position: 'absolute',
                  top: 2,
                  right: 2,
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  background: '#ef4444'
                }}
              />
            )}
          </button>

          {admin && (
            <button
              type="button"
              onClick={() => setView('admin')}
              style={{
                background: '#f3e8ff',
                color: '#581c87',
                fontWeight: 700,
                borderRadius: 10,
                padding: '7px 10px'
              }}
            >
              <ShieldCheck size={17} /> Painel Admin
            </button>
          )}

          <button type="button" onClick={() => setDrawer(true)}>
            <ShoppingBag size={18} /> Sacola <b className="count">{totalCartItems}</b>
          </button>
        </nav>
      </header>

      {mobileMenuOpen && (
        <div
          style={{
            background: '#fff',
            borderBottom: '1px solid #eee7f0',
            padding: '12px 16px',
            display: 'grid',
            gap: 8
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {categories.map(c => (
              <button
                key={c}
                type="button"
                className={category === c ? 'chip active' : 'chip'}
                onClick={() => {
                  setCategory(c);
                  setView('store');
                  setMobileMenuOpen(false);
                }}
              >
                {c}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 4 }}>
            <button
              type="button"
              className="chip"
              onClick={() => {
                setView(customer ? 'orders' : 'customer');
                setMobileMenuOpen(false);
              }}
            >
              {customer ? 'Meus pedidos' : 'Entrar na minha conta'}
            </button>
            {admin ? (
              <>
                <button
                  type="button"
                  className="chip active"
                  onClick={() => {
                    setView('admin');
                    setMobileMenuOpen(false);
                  }}
                >
                  Abrir Painel Admin
                </button>
                <button type="button" className="chip danger" onClick={handleLogoutAdmin}>
                  Sair do Admin
                </button>
              </>
            ) : (
              <button
                type="button"
                className="chip"
                onClick={() => {
                  setView('adminLogin');
                  setMobileMenuOpen(false);
                }}
              >
                Acesso administrativo
              </button>
            )}
          </div>
        </div>
      )}

      {view === 'store' && (
        <>
          <div
            className="hero"
            onMouseEnter={() => setSlidePaused(true)}
            onMouseLeave={() => setSlidePaused(false)}
            style={{
              position: 'relative',
              minHeight: 'clamp(260px, 34vw, 430px)',
              aspectRatio: activeSlide.image ? activeSlideAspect : undefined,
              maxHeight: 460,
              width: '100%',
              padding: 'clamp(22px, 4.5vw, 48px)',
              gap: 'clamp(16px, 4vw, 36px)',
              backgroundColor: activeSlide.bgColor || '#4c125d',
              backgroundImage: activeSlide.image
                ? `linear-gradient(90deg, rgba(24, 6, 34, 0.84) 0%, rgba(44, 12, 58, 0.52) 55%, rgba(44, 12, 58, 0.22) 100%), url(${activeSlide.image})`
                : undefined,
              backgroundSize: activeSlide.fitMode === 'contain' ? 'contain' : 'cover',
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'center',
              transition: 'background-color 0.45s ease'
            }}
          >
            <div style={{ position: 'relative', zIndex: 2, maxWidth: 560 }}>
              <span className="eyebrow">{activeSlide.eyebrow}</span>
              <h1 style={{ fontSize: 'clamp(1.8rem, 4.8vw, 3.1rem)', lineHeight: 1.08 }}>
                {activeSlide.title}
              </h1>
              <p>{activeSlide.subtitle}</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button type="button" className="yellow-btn" onClick={() => handleSlideAction(activeSlide)}>
                  {activeSlide.buttonText || 'Explorar produtos'} <span>→</span>
                </button>
                {admin && (
                  <button
                    type="button"
                    onClick={() => setEditingSlide(activeSlide)}
                    style={{
                      background: 'rgba(255,255,255,0.16)',
                      color: '#fff',
                      border: '1px solid rgba(255,255,255,0.35)',
                      borderRadius: 10,
                      padding: '10px 14px',
                      fontSize: 13,
                      fontWeight: 600,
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

            <div className="hero-art" style={{ position: 'relative', zIndex: 2 }}>
              <div className="orbit">M<span>+</span></div>
              <div className="hero-sticker">SLIDE {currentSlide + 1}/{slides.length}<br /><b>DESTAQUE</b></div>
              <div className="hero-emoji">{activeSlide.emoji || '🛍️'}</div>
            </div>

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
                    width: idx === currentSlide ? 26 : 10,
                    height: 10,
                    borderRadius: 999,
                    background: idx === currentSlide ? '#ffdb3a' : 'rgba(255,255,255,0.45)',
                    border: 'none',
                    transition: '0.25s',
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
                <span className="muted">{filtered.length} produtos encontrados</span>
                {(category !== 'Todos' || onlyOffers || query) && (
                  <button
                    type="button"
                    className="chip"
                    onClick={() => {
                      setCategory('Todos');
                      setOnlyOffers(false);
                      setQuery('');
                    }}
                  >
                    Limpar filtros
                  </button>
                )}
              </div>
            </div>

            <div className="chips" style={{ flexWrap: 'wrap', gap: 8 }}>
              {categories.map(c => (
                <button
                  type="button"
                  key={c}
                  className={category === c ? 'chip active' : 'chip'}
                  onClick={() => setCategory(c)}
                >
                  {c}
                </button>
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
              {filtered.map(p => {
                const discountPct = calcDiscountPercent(p.price, p.old) || Number(p.discountPct || 0);
                return (
                  <article
                    className="product"
                    key={p.id}
                    style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}
                  >
                    <div style={{ position: 'relative', aspectRatio: '4 / 3', width: '100%', overflow: 'hidden', borderRadius: 12 }}>
                      <button
                        type="button"
                        className="product-image"
                        onClick={() => setSelected(p)}
                        style={{ width: '100%', height: '100%', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <ProductVisual item={p} className="product-emoji" />
                        {(p.offer || discountPct > 0) && (
                          <b className="sale">
                            {discountPct > 0 ? `-${discountPct}% OFF` : 'OFERTA'}
                          </b>
                        )}
                      </button>
                      <button
                        type="button"
                        title="Ampliar imagem"
                        onClick={() => { setZoomItem(p); setZoomLevel(1); }}
                        style={{
                          position: 'absolute',
                          right: 8,
                          bottom: 8,
                          background: 'rgba(255,255,255,0.92)',
                          border: '1px solid #ddd',
                          borderRadius: 8,
                          padding: '5px 7px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: 11,
                          fontWeight: 600,
                          color: '#333'
                        }}
                      >
                        <ZoomIn size={14} /> Zoom
                      </button>
                    </div>
                    <div className="product-info" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <small>{p.category}</small>
                      <h3>{p.name}</h3>
                      <p>{p.description}</p>
                      <div className="price" style={{ marginTop: 'auto' }}>
                        {money(p.price)} {p.old > 0 && <del>{money(p.old)}</del>}
                      </div>
                      <button
                        type="button"
                        className="add-btn"
                        onClick={() => setSelected(p)}
                        disabled={p.stock <= 0}
                      >
                        {p.stock > 0 ? (
                          <>
                            Ver opções <Plus size={16} />
                          </>
                        ) : (
                          'Esgotado'
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            {!filtered.length && <p className="empty">Nenhum produto encontrado para essa busca.</p>}
          </main>
        </>
      )}

      {view === 'customer' && (
        <section className="panel narrow">
          <button type="button" className="back" onClick={() => setView('store')}>
            <ArrowLeft size={16} /> Voltar à loja
          </button>
          <h2>{customer ? 'Minha conta' : 'Entrar ou cadastrar'}</h2>
          <form
            className="form"
            onSubmit={e => {
              e.preventDefault();
              setCustomer(custForm);
              setView('store');
              say('Dados salvos!');
            }}
          >
            <label>Nome completo<input required defaultValue={customer?.name} onChange={e => setCustForm({ ...custForm, name: e.target.value })} /></label>
            <label>E-mail<input required type="email" defaultValue={customer?.email} onChange={e => setCustForm({ ...custForm, email: e.target.value })} /></label>
            <label>WhatsApp<input required defaultValue={customer?.phone} onChange={e => setCustForm({ ...custForm, phone: e.target.value })} /></label>
            <button type="submit" className="primary">Continuar</button>
            {customer && (
              <>
                <button type="button" className="text-btn" onClick={() => setView('orders')}>
                  Meus pedidos ({customerActiveOrders.length})
                </button>
                <button type="button" className="text-btn" onClick={() => { setCustomer(null); setView('store'); }}>
                  Sair
                </button>
              </>
            )}
          </form>
        </section>
      )}

      {view === 'orders' && (
        <section className="panel">
          <button type="button" className="back" onClick={() => setView('store')}>
            <ArrowLeft size={16} /> Voltar à loja
          </button>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <h2 style={{ margin: 0 }}>Meus pedidos</h2>
            <span className="muted" style={{ fontSize: 12 }}>
              Acompanhe aqui o status atualizado pela loja
            </span>
          </div>

          {customerDeletedOrders.length > 0 && (
            <div
              style={{
                marginTop: 12,
                padding: '12px 14px',
                borderRadius: 12,
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#991b1b',
                fontSize: 13
              }}
            >
              <strong>Aviso da loja:</strong>{' '}
              {customerDeletedOrders.length === 1
                ? `O pedido #${customerDeletedOrders[0].id} foi excluído pelo administrador em ${customerDeletedOrders[0].deletedAt}.`
                : `${customerDeletedOrders.length} pedidos foram excluídos pelo administrador (${customerDeletedOrders.map(d => `#${d.id}`).join(', ')}).`}
            </div>
          )}

          {customerActiveOrders.map(o => (
            <div className="order" key={o.id} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <strong>Pedido #{o.id}</strong>
                  <small style={{ display: 'block', color: '#666' }}>
                    {o.date} • {(o.items || []).map(i => `${i.qty}x ${i.name} (${i.color}/${i.size})`).join(', ')}
                  </small>
                  <small style={{ color: '#555' }}>
                    Pagamento: <b>{o.paymentMethod === 'pix' ? 'Pix' : 'Cartão na loja'}</b>
                  </small>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span
                    className="chip"
                    style={{
                      background: o.status === 'Entregue' ? '#dcfce7' : o.status === 'Cancelado' ? '#fee2e2' : '#f3e8ff',
                      color: o.status === 'Entregue' ? '#166534' : o.status === 'Cancelado' ? '#991b1b' : '#581c87',
                      fontWeight: 700
                    }}
                  >
                    <Bell size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                    {o.status}
                  </span>
                  {o.paymentMethod === 'pix' && o.pixPayload && (
                    <button type="button" className="chip" onClick={() => { setCopiedPix(false); setActiveOrderModal(o); }}>
                      <QrCode size={14} style={{ marginRight: 4, verticalAlign: 'middle' }} /> Ver Pix
                    </button>
                  )}
                  <button type="button" className="chip" onClick={() => handleCopyOrderSummary(o)}>
                    <Copy size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} /> Copiar resumo
                  </button>
                  <b>{money(o.total)}</b>
                </div>
              </div>

              {Array.isArray(o.history) && o.history.length > 0 && (
                <div style={{ background: '#faf8fc', border: '1px solid #ece4f2', borderRadius: 8, padding: '8px 10px', fontSize: 12, color: '#444' }}>
                  <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#581c87', marginBottom: 4 }}>
                    <Clock size={12} /> Histórico de atualizações:
                  </strong>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {o.history.map((h, idx) => (
                      <span key={idx} style={{ background: '#fff', border: '1px solid #e7dff0', borderRadius: 6, padding: '2px 7px' }}>
                        {h.at} — <b>{h.status}</b>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}

          {!customerActiveOrders.length && !customerDeletedOrders.length && (
            <p className="empty">Você ainda não fez pedidos.</p>
          )}
        </section>
      )}

      {view === 'adminLogin' && (
        <section className="panel narrow">
          <button type="button" className="back" onClick={() => { setView('store'); setOtpStep('phone'); }}>
            <ArrowLeft size={16} /> Voltar à loja
          </button>
          <div className="admin-mark"><ShieldCheck size={28} /></div>
          <h2>Acesso administrativo</h2>
          <p className="muted" style={{ marginBottom: 14 }}>
            Informe o número de WhatsApp autorizado do administrador para receber o código de acesso.
          </p>

          {otpStep === 'phone' ? (
            <form className="form" onSubmit={handleSendAdminOtp}>
              <label>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Phone size={14} /> Número de WhatsApp do Administrador
                </span>
                <input
                  required
                  type="tel"
                  placeholder="Digite o WhatsApp autorizado com DDD"
                  value={adminPhone}
                  onChange={e => setAdminPhone(e.target.value)}
                />
              </label>
              <button type="submit" className="primary">
                Enviar código no WhatsApp
              </button>
            </form>
          ) : (
            <form className="form" onSubmit={handleVerifyAdminOtp}>
              <div style={{ background: '#f5effb', padding: 12, borderRadius: 10, fontSize: 13, color: '#4c125d' }}>
                Código enviado para o WhatsApp informado (<b>{formatPhoneBR(adminPhone)}</b>).
              </div>
              <label>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <KeyRound size={14} /> Código de 6 dígitos
                </span>
                <input
                  required
                  maxLength={6}
                  inputMode="numeric"
                  placeholder="000000"
                  value={otpInput}
                  onChange={e => setOtpInput(e.target.value.replace(/\D/g, ''))}
                  style={{ letterSpacing: 6, fontSize: 18, fontWeight: 700, textAlign: 'center' }}
                />
              </label>
              <button type="submit" className="primary">Validar e entrar no painel</button>
              <button
                type="button"
                className="text-btn"
                onClick={() => { setOtpStep('phone'); setOtpInput(''); }}
              >
                <RefreshCw size={14} style={{ marginRight: 4, verticalAlign: 'middle' }} /> Digitar outro número
              </button>
            </form>
          )}
        </section>
      )}

      {view === 'admin' && admin && (
        <div className="admin">
          <aside>
            <div className="admin-logo">M+ <b>ADMIN</b></div>
            <button
              type="button"
              className={adminSection === 'overview' ? 'side-active' : ''}
              onClick={() => setAdminSection('overview')}
            >
              <LayoutDashboard size={17} /> Visão geral &amp; Vendas
            </button>
            <button
              type="button"
              className={adminSection === 'products' ? 'side-active' : ''}
              onClick={() => setAdminSection('products')}
            >
              <Package size={17} /> Produtos ({products.length})
            </button>
            <button
              type="button"
              className={adminSection === 'slides' ? 'side-active' : ''}
              onClick={() => setAdminSection('slides')}
            >
              <SlidersHorizontal size={17} /> Slides da vitrine ({slides.length})
            </button>
            <button type="button" onClick={() => setView('store')}>
              <ArrowLeft size={17} /> Voltar para a loja
            </button>
            <button type="button" onClick={handleLogoutAdmin}>
              <LogOut size={17} /> Sair do Admin
            </button>
          </aside>

          <section className="admin-content">
            <div className="admin-top" style={{ flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h2 style={{ margin: 0 }}>Painel Administrativo</h2>
                <small className="muted">Gerencie produtos, planilhas Excel, slides e vendas</small>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="chip" onClick={handleDownloadExcelTemplate}>
                  <FileSpreadsheet size={15} style={{ marginRight: 5, verticalAlign: 'middle' }} />
                  Planilha Modelo
                </button>
                <button type="button" className="chip" onClick={handleExportExcel}>
                  <Download size={15} style={{ marginRight: 5, verticalAlign: 'middle' }} />
                  Exportar Excel (.csv)
                </button>
                <button
                  type="button"
                  className="chip"
                  onClick={() => excelInputRef.current?.click()}
                  style={{ background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0', fontWeight: 600 }}
                >
                  <Upload size={15} style={{ marginRight: 5, verticalAlign: 'middle' }} />
                  Importar Excel (.csv)
                </button>
                <input
                  ref={excelInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleImportExcelFile}
                  style={{ display: 'none' }}
                />
                <button type="button" className="primary small" onClick={() => setEditing({})}>
                  <Plus size={16} /> Novo produto
                </button>
              </div>
            </div>

            {adminSection === 'overview' && (
              <>
                <div className="stats" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))' }}>
                  <div>
                    <TrendingUp size={18} />
                    <small>Faturamento no período</small>
                    <b>{money(dashboardStats.revenue)}</b>
                  </div>
                  <div>
                    <DollarSign size={18} />
                    <small>Valor total do estoque ({inventoryTotals.totalStockUnits} un.)</small>
                    <b>{money(inventoryTotals.totalStockValue)}</b>
                  </div>
                  <div>
                    <QrCode size={18} />
                    <small>Vendas via Pix</small>
                    <b>{money(dashboardStats.pixTotal)}</b>
                  </div>
                  <div>
                    <CreditCard size={18} />
                    <small>Cartão na loja</small>
                    <b>{money(dashboardStats.cardTotal)}</b>
                  </div>
                  <div>
                    <ShoppingBag size={18} />
                    <small>Pedidos no período</small>
                    <b>{dashboardStats.count} (Ticket: {money(dashboardStats.avgTicket)})</b>
                  </div>
                </div>

                <div
                  style={{
                    background: '#fff',
                    border: '1px solid #ece4f0',
                    borderRadius: 12,
                    padding: 14,
                    marginTop: 18,
                    marginBottom: 18,
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 10,
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <Filter size={16} color="#65157d" />
                    <strong style={{ fontSize: 13 }}>Filtrar pedidos:</strong>
                    {[
                      { id: 'all', label: 'Todo período' },
                      { id: 'day', label: 'Por Dia' },
                      { id: 'month', label: 'Por Mês' },
                      { id: 'year', label: 'Por Ano' }
                    ].map(tab => (
                      <button
                        type="button"
                        key={tab.id}
                        className={periodMode === tab.id ? 'chip active' : 'chip'}
                        onClick={() => setPeriodMode(tab.id)}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    {periodMode === 'day' && (
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                        <Calendar size={15} />
                        <input
                          type="date"
                          value={filterDay}
                          onChange={e => setFilterDay(e.target.value)}
                          style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #ccc' }}
                        />
                      </label>
                    )}

                    {periodMode === 'month' && (
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                        <Calendar size={15} />
                        <input
                          type="month"
                          value={filterMonth}
                          onChange={e => setFilterMonth(e.target.value)}
                          style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #ccc' }}
                        />
                      </label>
                    )}

                    {periodMode === 'year' && (
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                        <Calendar size={15} />
                        <input
                          type="number"
                          min="2020"
                          max="2099"
                          value={filterYear}
                          onChange={e => setFilterYear(e.target.value)}
                          style={{ width: 92, padding: '6px 10px', borderRadius: 8, border: '1px solid #ccc' }}
                        />
                      </label>
                    )}

                    <select
                      value={orderStatusFilter}
                      onChange={e => setOrderStatusFilter(e.target.value)}
                      style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #ccc', fontSize: 13 }}
                    >
                      <option value="todos">Todos os status</option>
                      <option value="Aguardando pagamento Pix">Aguardando pagamento Pix</option>
                      <option value="Separado na loja (Cartão)">Separado na loja (Cartão)</option>
                      <option value="Pagamento aprovado">Pagamento aprovado</option>
                      <option value="Enviado">Enviado</option>
                      <option value="Entregue">Entregue</option>
                      <option value="Cancelado">Cancelado</option>
                    </select>
                  </div>
                </div>

                <h3 className="orders-title">
                  Pedidos no período ({filteredOrders.length})
                </h3>
                {filteredOrders.map(o => (
                  <div className="order" key={o.id} style={{ flexWrap: 'wrap', gap: 10 }}>
                    <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                      <strong>#{o.id} - {o.customer?.name || 'Cliente'}</strong>
                      <small style={{ display: 'block', color: '#666' }}>
                        {o.date} • {(o.items || []).map(i => `${i.qty}x ${i.name}`).join(', ')}
                      </small>
                      <small style={{ color: '#4c125d', fontWeight: 600 }}>
                        Pagamento: {o.paymentMethod === 'pix' ? 'Pix' : 'Cartão na loja'} • {o.status}
                      </small>
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <select
                        value={o.status}
                        onChange={e => handleUpdateOrderStatus(o.id, e.target.value)}
                      >
                        <option>Aguardando pagamento Pix</option>
                        <option>Separado na loja (Cartão)</option>
                        <option>Pagamento aprovado</option>
                        <option>Enviado</option>
                        <option>Entregue</option>
                        <option>Cancelado</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setEditingPayment(o)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '6px 10px',
                          borderRadius: 8,
                          border: '1px solid #d4c4df',
                          background: '#f8f3fc',
                          color: '#4c125d',
                          cursor: 'pointer',
                          fontSize: 12,
                          fontWeight: 600
                        }}
                      >
                        <Pencil size={13} /> Editar pagamento
                      </button>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => handleDeleteOrder(o.id)}
                        title="Excluir pedido/pagamento"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '6px 10px',
                          borderRadius: 8,
                          cursor: 'pointer',
                          fontSize: 12
                        }}
                      >
                        <Trash2 size={13} /> Excluir
                      </button>
                      <b>{money(o.total)}</b>
                    </div>
                  </div>
                ))}
                {!filteredOrders.length && <p className="empty">Nenhum pedido encontrado nesse filtro.</p>}

                {deletedOrders.length > 0 && (
                  <div style={{ marginTop: 24 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <h3 className="orders-title" style={{ margin: 0, color: '#991b1b' }}>
                        Pedidos excluídos ({deletedOrders.length})
                      </h3>
                      <button
                        type="button"
                        className="chip"
                        onClick={() => {
                          setDeletedOrders([]);
                          say('Histórico de pedidos excluídos limpo.');
                        }}
                      >
                        Limpar registro
                      </button>
                    </div>
                    {deletedOrders.map(d => (
                      <div
                        className="order"
                        key={`del-${d.id}-${d.deletedAt}`}
                        style={{ background: '#fef2f2', borderColor: '#fecaca', flexWrap: 'wrap', gap: 10 }}
                      >
                        <div>
                          <strong style={{ color: '#991b1b' }}>
                            Pedido #{d.id} excluído — {d.customer?.name || 'Cliente'}
                          </strong>
                          <small style={{ display: 'block', color: '#7f1d1d' }}>
                            Criado em {d.date} • Excluído em {d.deletedAt} •{' '}
                            {(d.items || []).map(i => `${i.qty}x ${i.name}`).join(', ')}
                          </small>
                        </div>
                        <b style={{ color: '#991b1b' }}>{money(d.total)}</b>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {adminSection === 'products' && (
              <>
                <div className="table-head" style={{ flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <h3 style={{ margin: 0 }}>Produtos cadastrados ({filteredAdminProducts.length})</h3>
                    <small className="muted">
                      Valor total em estoque: <b>{money(inventoryTotals.totalStockValue)}</b> ({inventoryTotals.totalStockUnits} peças)
                    </small>
                  </div>
                  <input
                    value={adminProductSearch}
                    onChange={e => setAdminProductSearch(e.target.value)}
                    placeholder="Buscar produto no painel..."
                    style={{
                      padding: '8px 12px',
                      borderRadius: 10,
                      border: '1px solid #ddd',
                      minWidth: 220,
                      fontSize: 13
                    }}
                  />
                </div>
                <div className="admin-list">
                  {filteredAdminProducts.map(p => {
                    const pct = calcDiscountPercent(p.price, p.old) || Number(p.discountPct || 0);
                    return (
                      <div className="admin-row" key={p.id} style={{ flexWrap: 'wrap', gap: 10 }}>
                        <span className="row-emoji" style={{ width: 42, height: 42, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: 8 }}>
                          <ProductVisual item={p} />
                        </span>
                        <div className="row-name" style={{ flex: '1 1 180px', minWidth: 0 }}>
                          <strong>
                            {p.name}{' '}
                            {pct > 0 && (
                              <span style={{ color: '#65157d', fontSize: 11 }}>(-{pct}% OFF)</span>
                            )}
                          </strong>
                          <small>
                            {p.category} • {p.stock} un. • Total: <b>{money(Number(p.price || 0) * Number(p.stock || 0))}</b> • Foto: {PHOTO_SIZE_PRESETS[p.photoSize] ? p.photoSize : '800x600'} ({p.fitMode === 'contain' ? 'inteira' : 'preencher'})
                          </small>
                        </div>
                        <b>{money(p.price)}</b>
                        <button type="button" onClick={() => setEditing(p)}>Editar</button>
                        <button type="button" className="danger" onClick={() => setProducts(products.filter(x => x.id !== p.id))}>Excluir</button>
                      </div>
                    );
                  })}
                  {!filteredAdminProducts.length && (
                    <p className="empty">Nenhum produto encontrado.</p>
                  )}
                </div>
              </>
            )}

            {adminSection === 'slides' && (
              <>
                <div className="table-head">
                  <h3>Carrossel da vitrine (3 slides)</h3>
                  <span>Tamanho, ajuste e posição sem conflito entre slides e fotos</span>
                </div>
                <div className="admin-list">
                  {slides.map((s, idx) => (
                    <div className="admin-row" key={s.id} style={{ flexWrap: 'wrap', gap: 10 }}>
                      <span
                        className="row-emoji"
                        style={{
                          width: 68,
                          height: 40,
                          borderRadius: 8,
                          backgroundColor: s.bgColor || '#4c125d',
                          backgroundImage: s.image ? `url(${s.image})` : undefined,
                          backgroundSize: s.fitMode === 'contain' ? 'contain' : 'cover',
                          backgroundRepeat: 'no-repeat',
                          backgroundPosition: 'center',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#fff'
                        }}
                      >
                        {!s.image && (s.emoji || '🛍️')}
                      </span>
                      <div className="row-name" style={{ flex: '1 1 200px', minWidth: 0 }}>
                        <strong>Slide {idx + 1}: {s.title}</strong>
                        <small>
                          Tamanho: {s.slideSize || '1200x420'} ({s.fitMode === 'contain' ? 'inteira' : 'preencher'}) • Botão: "{s.buttonText}"
                        </small>
                      </div>
                      <button type="button" onClick={() => setEditingSlide(s)}>Editar slide</button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* MODAL EDITAR SLIDE DO CARROSSEL (COM TAMANHO, AJUSTE E POSIÇÃO) */}
      {editingSlide && (
        <div className="modal-bg" onClick={() => setEditingSlide(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 540, width: '94vw' }}>
            <button type="button" className="close" onClick={() => setEditingSlide(null)}><X /></button>
            <h2>Editar Slide {editingSlide.id}</h2>
            <form className="form" onSubmit={handleSaveSlide}>
              <label>
                Etiqueta superior
                <input
                  required
                  value={slideForm.eyebrow}
                  onChange={e => setSlideForm({ ...slideForm, eyebrow: e.target.value })}
                />
              </label>
              <label>
                Título principal
                <input
                  required
                  value={slideForm.title}
                  onChange={e => setSlideForm({ ...slideForm, title: e.target.value })}
                />
              </label>
              <label>
                Subtítulo
                <input
                  required
                  value={slideForm.subtitle}
                  onChange={e => setSlideForm({ ...slideForm, subtitle: e.target.value })}
                />
              </label>
              <div className="two">
                <label>
                  Texto do botão
                  <input
                    required
                    value={slideForm.buttonText}
                    onChange={e => setSlideForm({ ...slideForm, buttonText: e.target.value })}
                  />
                </label>
                <label>
                  Emoji destaque
                  <input
                    value={slideForm.emoji}
                    onChange={e => setSlideForm({ ...slideForm, emoji: e.target.value })}
                  />
                </label>
              </div>
              <div className="two">
                <label>
                  Categoria ao clicar
                  <select
                    value={slideForm.targetCategory}
                    onChange={e => setSlideForm({ ...slideForm, targetCategory: e.target.value })}
                  >
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
                <label>
                  Cor de fundo
                  <input
                    type="color"
                    value={slideForm.bgColor || '#4c125d'}
                    onChange={e => setSlideForm({ ...slideForm, bgColor: e.target.value })}
                    style={{ height: 42, padding: 4 }}
                  />
                </label>
              </div>
              <label className="check">
                <input
                  type="checkbox"
                  checked={slideForm.onlyOffers}
                  onChange={e => setSlideForm({ ...slideForm, onlyOffers: e.target.checked })}
                />
                Filtrar apenas produtos em oferta ao clicar
              </label>

              <div
                style={{
                  border: '1px dashed #c8b6d6',
                  borderRadius: 12,
                  padding: 12,
                  background: '#faf7fc'
                }}
              >
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 600 }}>
                  <ImagePlus size={18} />
                  <span>{rawSlideImg ? 'Trocar imagem do slide' : 'Adicionar imagem ao slide (qualquer tamanho)'}</span>
                  <input type="file" accept="image/*" onChange={handleSlideImageUpload} style={{ display: 'none' }} />
                </label>

                <div className="two" style={{ marginTop: 10 }}>
                  <label style={{ fontSize: 12 }}>
                    Tamanho padrão do slide
                    <select
                      value={slideForm.slideSize}
                      onChange={e => setSlideForm({ ...slideForm, slideSize: e.target.value })}
                    >
                      {Object.entries(SLIDE_SIZE_PRESETS).map(([key, info]) => (
                        <option key={key} value={key}>{info.label}</option>
                      ))}
                    </select>
                  </label>

                  <label style={{ fontSize: 12 }}>
                    Ajuste da imagem no slide
                    <select
                      value={slideForm.fitMode}
                      onChange={e => setSlideForm({ ...slideForm, fitMode: e.target.value })}
                    >
                      <option value="cover">Preencher banner (sem bordas)</option>
                      <option value="contain">Imagem inteira (sem cortar nada)</option>
                    </select>
                  </label>
                </div>

                {rawSlideImg && (
                  <div style={{ marginTop: 10 }}>
                    <div
                      style={{
                        width: '100%',
                        aspectRatio: `${(SLIDE_SIZE_PRESETS[slideForm.slideSize] || SLIDE_SIZE_PRESETS['1200x420']).width} / ${(SLIDE_SIZE_PRESETS[slideForm.slideSize] || SLIDE_SIZE_PRESETS['1200x420']).height}`,
                        maxHeight: 190,
                        borderRadius: 10,
                        overflow: 'hidden',
                        border: '1px solid #ddd',
                        backgroundColor: slideForm.bgColor || '#4c125d'
                      }}
                    >
                      <img
                        src={slidePreviewImg || rawSlideImg}
                        alt="Prévia do slide"
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 }}>
                      <Crop size={15} />
                      <span style={{ fontSize: 12, fontWeight: 600 }}>Zoom ({Math.round(slideZoom * 100)}%):</span>
                      <input
                        type="range"
                        min="0.6"
                        max="2.2"
                        step="0.05"
                        value={slideZoom}
                        onChange={e => setSlideZoom(Number(e.target.value))}
                        style={{ flex: 1 }}
                      />
                    </div>

                    <div className="two" style={{ marginTop: 8 }}>
                      <label style={{ fontSize: 12 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Move size={13} /> Posição Horizontal ({slideOffsetX}%)
                        </span>
                        <input
                          type="range"
                          min="-100"
                          max="100"
                          step="5"
                          value={slideOffsetX}
                          onChange={e => setSlideOffsetX(Number(e.target.value))}
                        />
                      </label>

                      <label style={{ fontSize: 12 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Move size={13} /> Posição Vertical ({slideOffsetY}%)
                        </span>
                        <input
                          type="range"
                          min="-100"
                          max="100"
                          step="5"
                          value={slideOffsetY}
                          onChange={e => setSlideOffsetY(Number(e.target.value))}
                        />
                      </label>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                      <button
                        type="button"
                        className="chip"
                        onClick={() => {
                          setSlideZoom(1);
                          setSlideOffsetX(0);
                          setSlideOffsetY(0);
                        }}
                      >
                        <RotateCcw size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} /> Centralizar slide
                      </button>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => { setRawSlideImg(''); setSlidePreviewImg(''); }}
                        style={{ padding: '6px 10px', borderRadius: 8 }}
                      >
                        Remover foto
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button type="submit" className="primary">Salvar slide</button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL EDITAR PAGAMENTO NO ADMIN */}
      {editingPayment && (
        <div className="modal-bg" onClick={() => setEditingPayment(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 420 }}>
            <button type="button" className="close" onClick={() => setEditingPayment(null)}><X /></button>
            <h2>Editar Pagamento #{editingPayment.id}</h2>
            <form className="form" onSubmit={handleSavePaymentEdit}>
              <label>
                Forma de pagamento
                <select name="paymentMethod" defaultValue={editingPayment.paymentMethod || 'pix'}>
                  <option value="pix">Pix (Gerar QR / Copia e Cola)</option>
                  <option value="card_store">Cartão na loja (Separar pedido)</option>
                </select>
              </label>
              <label>
                Valor total (R$)
                <input
                  name="total"
                  type="number"
                  step="0.01"
                  required
                  defaultValue={editingPayment.total}
                />
              </label>
              <label>
                Status do pedido
                <select name="status" defaultValue={editingPayment.status}>
                  <option>Aguardando pagamento Pix</option>
                  <option>Separado na loja (Cartão)</option>
                  <option>Pagamento aprovado</option>
                  <option>Enviado</option>
                  <option>Entregue</option>
                  <option>Cancelado</option>
                </select>
              </label>
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <button type="submit" className="primary" style={{ flex: 1 }}>
                  Salvar alterações
                </button>
                <button
                  type="button"
                  className="danger"
                  onClick={() => handleDeleteOrder(editingPayment.id)}
                  style={{ padding: '0 14px', borderRadius: 10 }}
                >
                  Excluir
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DETALHES DO PRODUTO */}
      {selected && (
        <div className="modal-bg" onClick={() => setSelected(null)}>
          <form
            className="modal product-modal"
            onClick={e => e.stopPropagation()}
            onSubmit={e => {
              e.preventDefault();
              add(
                selected,
                e.currentTarget.color.value,
                e.currentTarget.size.value,
                selectedQty
              );
            }}
          >
            <button type="button" className="close" onClick={() => setSelected(null)}><X /></button>
            <div className="detail-emoji" style={{ position: 'relative', overflow: 'hidden', borderRadius: 12, height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ProductVisual item={selected} />
              <button
                type="button"
                onClick={() => { setZoomItem(selected); setZoomLevel(1); }}
                style={{
                  position: 'absolute',
                  right: 10,
                  bottom: 10,
                  background: 'rgba(255,255,255,0.92)',
                  border: '1px solid #ddd',
                  borderRadius: 8,
                  padding: '6px 10px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 12,
                  fontWeight: 600
                }}
              >
                <Maximize2 size={14} /> Ampliar foto
              </button>
            </div>
            <small>{selected.category}</small>
            <h2>{selected.name}</h2>
            <p>{selected.description}</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
              <div className="price">
                {money(selected.price)}{' '}
                {selected.old > 0 && <del>{money(selected.old)}</del>}{' '}
                <small style={{ fontWeight: 400, color: '#666' }}>/ unidade</small>
              </div>
              <small style={{ color: selected.stock > 0 ? '#166534' : '#b91c1c', fontWeight: 600 }}>
                {selected.stock > 0 ? `${selected.stock} disponíveis em estoque` : 'Sem estoque'}
              </small>
            </div>
            <div className="two">
              <label>Cor<select name="color">{selected.colors.map(c => <option key={c}>{c}</option>)}</select></label>
              <label>Tamanho<select name="size">{selected.sizes.map(s => <option key={s}>{s}</option>)}</select></label>
            </div>

            <div style={{ marginTop: 10, padding: '10px 12px', background: '#f8f5fb', borderRadius: 10, border: '1px solid #e7dff0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <strong style={{ fontSize: 13, display: 'block' }}>Quantidade</strong>
                <small style={{ color: '#666' }}>Soma automática no botão</small>
              </div>
              <div className="stepper" style={{ margin: 0 }}>
                <button
                  type="button"
                  onClick={() => setSelectedQty(q => Math.max(1, q - 1))}
                  aria-label="Diminuir quantidade"
                >
                  <Minus size={14} />
                </button>
                <b style={{ minWidth: 24, textAlign: 'center' }}>{selectedQty}</b>
                <button
                  type="button"
                  onClick={() => setSelectedQty(q => Math.min(Math.max(1, selected.stock || 1), q + 1))}
                  aria-label="Aumentar quantidade"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="primary full"
              disabled={selected.stock <= 0}
            >
              {selected.stock > 0
                ? `Adicionar ${selectedQty}x à sacola • ${money(selected.price * selectedQty)}`
                : 'Produto esgotado'}
            </button>
          </form>
        </div>
      )}

      {/* MODAL ZOOM DE IMAGEM PARA O CLIENTE */}
      {zoomItem && (
        <div
          className="modal-bg"
          style={{ zIndex: 90 }}
          onClick={() => setZoomItem(null)}
        >
          <div
            className="modal"
            onClick={e => e.stopPropagation()}
            style={{ maxWidth: 680, width: '92vw', textAlign: 'center' }}
          >
            <button type="button" className="close" onClick={() => setZoomItem(null)}><X /></button>
            <h3 style={{ marginBottom: 8 }}>{zoomItem.name}</h3>
            <div
              style={{
                width: '100%',
                height: 360,
                overflow: 'auto',
                background: '#f6f6f9',
                borderRadius: 12,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid #e5e5ea'
              }}
            >
              {zoomItem.image ? (
                <img
                  src={zoomItem.image}
                  alt={zoomItem.name}
                  style={{
                    maxWidth: 'none',
                    width: `${zoomLevel * 100}%`,
                    height: `${zoomLevel * 100}%`,
                    objectFit: 'contain',
                    transition: '0.2s'
                  }}
                />
              ) : (
                <span style={{ fontSize: `${zoomLevel * 110}px`, transition: '0.2s' }}>
                  {zoomItem.emoji}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 14 }}>
              <button
                type="button"
                className="chip"
                onClick={() => setZoomLevel(z => Math.max(1, +(z - 0.35).toFixed(2)))}
              >
                <ZoomOut size={16} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Diminuir
              </button>
              <span style={{ alignSelf: 'center', fontWeight: 700, fontSize: 13 }}>
                {Math.round(zoomLevel * 100)}%
              </span>
              <button
                type="button"
                className="chip"
                onClick={() => setZoomLevel(z => Math.min(2.75, +(z + 0.35).toFixed(2)))}
              >
                <ZoomIn size={16} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Ampliar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CADASTRO / EDIÇÃO DE PRODUTO COM DESCONTO %, TAMANHO E POSIÇÃO DA FOTO */}
      {editing && (
        <div className="modal-bg" onClick={() => setEditing(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 550, width: '94vw' }}>
            <button type="button" className="close" onClick={() => setEditing(null)}><X /></button>
            <h2>{editing.id ? 'Editar produto' : 'Novo produto'}</h2>
            <form className="form" onSubmit={handleSaveProduct}>
              <label>
                Nome
                <input
                  required
                  value={prodForm.name}
                  onChange={e => setProdForm({ ...prodForm, name: e.target.value })}
                />
              </label>

              <div className="two">
                <label>
                  Categoria
                  <select
                    value={prodForm.category}
                    onChange={e => setProdForm({ ...prodForm, category: e.target.value })}
                  >
                    {categories.slice(1).map(c => <option key={c}>{c}</option>)}
                  </select>
                </label>
                <label>
                  Estoque
                  <input
                    type="number"
                    min="0"
                    required
                    value={prodForm.stock}
                    onChange={e => setProdForm({ ...prodForm, stock: e.target.value })}
                  />
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: 10 }}>
                <label>
                  Preço atual (R$)
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={prodForm.price}
                    onChange={e => handlePriceFieldChange(e.target.value)}
                  />
                </label>

                <label>
                  Preço anterior / De (R$)
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={prodForm.old}
                    onChange={e => handleOldPriceFieldChange(e.target.value)}
                  />
                </label>

                <label>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Percent size={13} /> Desconto (%)
                  </span>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    max="95"
                    placeholder="Ex.: 20"
                    value={prodForm.discountPct}
                    onChange={e => handleDiscountPctChange(e.target.value)}
                  />
                </label>
              </div>

              <div className="two">
                <label>
                  Cores (vírgula)
                  <input
                    value={prodForm.colors}
                    onChange={e => setProdForm({ ...prodForm, colors: e.target.value })}
                  />
                </label>
                <label>
                  Tamanhos (vírgula)
                  <input
                    value={prodForm.sizes}
                    onChange={e => setProdForm({ ...prodForm, sizes: e.target.value })}
                  />
                </label>
              </div>

              <label>
                Emoji (usado se não enviar foto)
                <input
                  value={prodForm.emoji}
                  onChange={e => setProdForm({ ...prodForm, emoji: e.target.value })}
                />
              </label>

              <div
                style={{
                  border: '1px dashed #c8b6d6',
                  borderRadius: 12,
                  padding: 12,
                  background: '#faf7fc'
                }}
              >
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 600 }}>
                  <ImagePlus size={18} />
                  <span>{rawUploadedImg ? 'Trocar foto do produto' : 'Adicionar foto do produto (qualquer tamanho)'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    style={{ display: 'none' }}
                  />
                </label>

                <div className="two" style={{ marginTop: 10 }}>
                  <label style={{ fontSize: 12 }}>
                    Tamanho padrão da foto
                    <select
                      value={editPhotoSize}
                      onChange={e => setEditPhotoSize(e.target.value)}
                    >
                      {Object.entries(PHOTO_SIZE_PRESETS).map(([key, info]) => (
                        <option key={key} value={key}>{info.label}</option>
                      ))}
                    </select>
                  </label>

                  <label style={{ fontSize: 12 }}>
                    Enquadramento
                    <select
                      value={editFitMode}
                      onChange={e => setEditFitMode(e.target.value)}
                    >
                      <option value="cover">Preencher quadro</option>
                      <option value="contain">Foto inteira (sem corte)</option>
                    </select>
                  </label>
                </div>

                {rawUploadedImg && (
                  <div style={{ marginTop: 10 }}>
                    <div
                      style={{
                        width: '100%',
                        aspectRatio: `${(PHOTO_SIZE_PRESETS[editPhotoSize] || PHOTO_SIZE_PRESETS['800x600']).width} / ${(PHOTO_SIZE_PRESETS[editPhotoSize] || PHOTO_SIZE_PRESETS['800x600']).height}`,
                        maxHeight: 200,
                        borderRadius: 10,
                        overflow: 'hidden',
                        border: '1px solid #ddd',
                        background: '#f4f4f8',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <img
                        src={previewImg || rawUploadedImg}
                        alt="Prévia ajustada"
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    </div>

                    <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Crop size={15} />
                        <span style={{ fontSize: 12, fontWeight: 600 }}>Zoom ({Math.round(editZoom * 100)}%):</span>
                        <input
                          type="range"
                          min="0.6"
                          max="2.2"
                          step="0.05"
                          value={editZoom}
                          onChange={e => setEditZoom(Number(e.target.value))}
                          style={{ flex: 1 }}
                        />
                      </div>

                      <div className="two">
                        <label style={{ fontSize: 12 }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Move size={13} /> Posição Horizontal ({editOffsetX}%)
                          </span>
                          <input
                            type="range"
                            min="-100"
                            max="100"
                            step="5"
                            value={editOffsetX}
                            onChange={e => setEditOffsetX(Number(e.target.value))}
                          />
                        </label>

                        <label style={{ fontSize: 12 }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Move size={13} /> Posição Vertical ({editOffsetY}%)
                          </span>
                          <input
                            type="range"
                            min="-100"
                            max="100"
                            step="5"
                            value={editOffsetY}
                            onChange={e => setEditOffsetY(Number(e.target.value))}
                          />
                        </label>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                        <button
                          type="button"
                          className="chip"
                          onClick={() => {
                            setEditZoom(1);
                            setEditOffsetX(0);
                            setEditOffsetY(0);
                          }}
                        >
                          <RotateCcw size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} /> Centralizar foto
                        </button>
                        <button
                          type="button"
                          className="danger"
                          onClick={() => { setPreviewImg(''); setRawUploadedImg(''); }}
                          style={{ padding: '6px 10px', borderRadius: 8 }}
                        >
                          Remover foto
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <label>
                Descrição
                <textarea
                  rows="2"
                  value={prodForm.description}
                  onChange={e => setProdForm({ ...prodForm, description: e.target.value })}
                />
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={prodForm.offer}
                  onChange={e => setProdForm({ ...prodForm, offer: e.target.checked })}
                />
                Mostrar como oferta
              </label>
              <button type="submit" className="primary">Salvar produto</button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL PIX / RESUMO DO PEDIDO APÓS FINALIZAR */}
      {activeOrderModal && (
        <div className="modal-bg" onClick={() => setActiveOrderModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 440, textAlign: 'center' }}>
            <button type="button" className="close" onClick={() => setActiveOrderModal(null)}><X /></button>
            <div className="admin-mark" style={{ margin: '0 auto 10px' }}>
              {activeOrderModal.paymentMethod === 'pix' ? <QrCode size={28} /> : <Store size={28} />}
            </div>
            <h2>Pedido #{activeOrderModal.id} Confirmado!</h2>

            {activeOrderModal.paymentMethod === 'pix' ? (
              <>
                <p style={{ fontSize: 14, color: '#555', marginBottom: 12 }}>
                  Realize o pagamento de <b>{money(activeOrderModal.total)}</b> via Pix usando o QR Code ou Pix Copia e Cola abaixo:
                </p>
                <div style={{ background: '#fff', padding: 12, borderRadius: 12, border: '1px solid #e5e5e5', display: 'inline-block', marginBottom: 12 }}>
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=210x210&data=${encodeURIComponent(activeOrderModal.pixPayload)}`}
                    alt="QR Code Pix"
                    width={210}
                    height={210}
                  />
                </div>
                <div style={{ textAlign: 'left', background: '#f7f3f8', padding: 10, borderRadius: 10, marginBottom: 12 }}>
                  <small style={{ display: 'block', fontWeight: 700, marginBottom: 4 }}>Código Pix Copia e Cola:</small>
                  <textarea
                    readOnly
                    rows={3}
                    value={activeOrderModal.pixPayload}
                    style={{ width: '100%', fontSize: 11, border: '1px solid #ddd', borderRadius: 6, padding: 6, resize: 'none' }}
                  />
                </div>
                <button
                  type="button"
                  className="primary full"
                  onClick={() => {
                    navigator.clipboard.writeText(activeOrderModal.pixPayload);
                    setCopiedPix(true);
                    say('Código Pix copiado!');
                  }}
                >
                  {copiedPix ? (
                    <><Check size={16} style={{ marginRight: 6, verticalAlign: 'middle' }} /> Código Pix Copiado!</>
                  ) : (
                    <><Copy size={16} style={{ marginRight: 6, verticalAlign: 'middle' }} /> Copiar Código Pix</>
                  )}
                </button>
              </>
            ) : (
              <div style={{ background: '#f5effb', padding: 14, borderRadius: 12, marginBottom: 14, fontSize: 14, color: '#4c125d' }}>
                <p style={{ margin: '0 0 8px' }}>
                  <strong>Seu pedido foi registrado e será separado na loja!</strong>
                </p>
                <p style={{ margin: 0, fontSize: 13 }}>
                  O pagamento no valor de <b>{money(activeOrderModal.total)}</b> será realizado diretamente no cartão ao retirar suas peças na loja.
                </p>
              </div>
            )}

            <button
              type="button"
              className="text-btn"
              onClick={() => handleCopyOrderSummary(activeOrderModal)}
              style={{ marginTop: 8 }}
            >
              <Copy size={14} style={{ marginRight: 5, verticalAlign: 'middle' }} /> Copiar comprovante / resumo do pedido
            </button>
          </div>
        </div>
      )}

      {/* GAVETA DA SACOLA */}
      {drawer && (
        <div className="drawer-bg" onClick={() => setDrawer(false)}>
          <div className="drawer" onClick={e => e.stopPropagation()}>
            <div className="drawer-head">
              <h3>Sua sacola ({totalCartItems})</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {cart.length > 0 && (
                  <button
                    type="button"
                    className="chip"
                    onClick={() => {
                      setCart([]);
                      setRemovedCartItem(null);
                      say('Sacola esvaziada.');
                    }}
                    style={{ fontSize: 11, padding: '4px 9px' }}
                  >
                    Limpar tudo
                  </button>
                )}
                <button type="button" onClick={() => setDrawer(false)}><X /></button>
              </div>
            </div>

            {removedCartItem && (
              <div
                style={{
                  background: '#faf5ff',
                  border: '1px solid #d8b4fe',
                  borderRadius: 10,
                  padding: '8px 12px',
                  marginTop: 10,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  fontSize: 12
                }}
              >
                <span>Removido: <b>{removedCartItem.item.name}</b></span>
                <button
                  type="button"
                  onClick={handleUndoRemoveCartItem}
                  style={{
                    background: '#65157d',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 7,
                    padding: '4px 9px',
                    fontWeight: 700,
                    fontSize: 11,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4
                  }}
                >
                  <RotateCcw size={12} /> Desfazer
                </button>
              </div>
            )}

            {cart.map((x, i) => {
              const liveProd = products.find(p => p.id === x.id);
              const maxStock = liveProd ? Number(liveProd.stock || 0) : 0;
              const stockExceeded = maxStock <= 0 || x.qty > maxStock;

              return (
                <div
                  className="cart-item"
                  key={`${x.id}-${x.color}-${x.size}-${i}`}
                  style={{
                    borderColor: stockExceeded ? '#fecaca' : undefined,
                    background: stockExceeded ? '#fef2f2' : undefined,
                    borderRadius: stockExceeded ? 10 : undefined,
                    padding: stockExceeded ? 10 : undefined
                  }}
                >
                  <div style={{ width: 46, height: 46, borderRadius: 8, overflow: 'hidden', background: '#f7f3f8', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                    <ProductVisual item={x} />
                  </div>
                  <div>
                    <strong>{x.name}</strong>
                    <small>{x.color} • Tam {x.size}</small>
                    <b>{money(x.price * x.qty)}</b>
                    {stockExceeded && (
                      <small style={{ color: '#b91c1c', fontWeight: 700, display: 'block' }}>
                        {maxStock > 0 ? `Disponível agora: ${maxStock} un.` : 'Produto esgotado'}
                      </small>
                    )}
                    <div className="stepper">
                      <button
                        type="button"
                        onClick={() =>
                          setCart(c =>
                            c.map((y, n) =>
                              n === i ? { ...y, qty: Math.max(1, y.qty - 1) } : y
                            )
                          )
                        }
                      >
                        <Minus size={14} />
                      </button>
                      <span>{x.qty}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setCart(c =>
                            c.map((y, n) => {
                              if (n !== i) return y;
                              if (y.qty >= maxStock) {
                                say(`Máximo disponível em estoque: ${maxStock} un.`);
                                return y;
                              }
                              return { ...y, qty: y.qty + 1 };
                            })
                          )
                        }
                      >
                        <Plus size={14} />
                      </button>
                      <button
                        type="button"
                        className="remove"
                        onClick={() => handleRemoveCartItem(i)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            {!cart.length && <p className="empty">Sua sacola está vazia.</p>}

            {cart.length > 0 && (
              <>
                <div style={{ margin: '14px 0', padding: 12, background: '#f8f8fb', borderRadius: 10, border: '1px solid #ececf2' }}>
                  <strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>Forma de pagamento:</strong>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('pix')}
                      style={{
                        padding: '10px 8px',
                        borderRadius: 8,
                        border: paymentMethod === 'pix' ? '2px solid #65157d' : '1px solid #ddd',
                        background: paymentMethod === 'pix' ? '#f5effb' : '#fff',
                        fontWeight: 600,
                        fontSize: 12,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6
                      }}
                    >
                      <QrCode size={16} /> Pix
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('card_store')}
                      style={{
                        padding: '10px 8px',
                        borderRadius: 8,
                        border: paymentMethod === 'card_store' ? '2px solid #65157d' : '1px solid #ddd',
                        background: paymentMethod === 'card_store' ? '#f5effb' : '#fff',
                        fontWeight: 600,
                        fontSize: 12,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6
                      }}
                    >
                      <CreditCard size={16} /> Cartão (Pagar na loja)
                    </button>
                  </div>

                  {paymentMethod === 'pix' ? (
                    <div
                      style={{
                        marginTop: 10,
                        padding: '9px 10px',
                        borderRadius: 8,
                        background: '#f5effb',
                        border: '1px solid #dec9f2',
                        color: '#4c125d',
                        fontSize: 12,
                        lineHeight: 1.4
                      }}
                    >
                      <strong>Pagamento via Pix:</strong> ao finalizar, você recebe o QR Code e o código Copia e Cola para pagar no aplicativo do seu banco.
                    </div>
                  ) : (
                    <div
                      style={{
                        marginTop: 10,
                        padding: '9px 10px',
                        borderRadius: 8,
                        background: '#eefdf4',
                        border: '1px solid #bbf7d0',
                        color: '#166534',
                        fontSize: 12,
                        lineHeight: 1.4
                      }}
                    >
                      <strong>Pagamento no Cartão (na loja):</strong> suas peças ficam reservadas na loja para você passar o cartão na retirada.
                    </div>
                  )}
                </div>

                <div className="drawer-total"><span>Total</span><b>{money(total)}</b></div>
                <button
                  type="button"
                  className="primary full"
                  onClick={handleCheckout}
                  disabled={cartHasStockIssue}
                >
                  {paymentMethod === 'pix' ? 'Gerar Pix e finalizar pedido' : 'Separar pedido para pagar na loja'}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <footer>
        <div className="footer-brand">MODA <b>&amp;</b> MAGAZINE</div>
        <p>Moda, acessórios e papelaria em um só lugar.</p>
        <small>© 2026 Moda &amp; Magazine. Todos os direitos reservados.</small>
        <button type="button" onClick={() => setView(admin ? 'admin' : 'adminLogin')}>Acesso administrativo</button>
      </footer>

      {/* WIDGET WHATSAPP COM PERGUNTAS AUTOMÁTICAS NO CANTO INFERIOR DIREITO */}
      <div
        style={{
          position: 'fixed',
          right: 18,
          bottom: 18,
          zIndex: 85,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 10
        }}
      >
        {waWidgetOpen && (
          <div
            style={{
              width: 'min(360px, calc(100vw - 32px))',
              background: '#ffffff',
              borderRadius: 16,
              border: '1px solid #e2d8ea',
              boxShadow: '0 18px 42px rgba(24, 8, 36, 0.24)',
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                background: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)',
                color: '#fff',
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8
              }}
            >
              <div>
                <strong style={{ display: 'block', fontSize: 14 }}>Atendimento Moda &amp; Magazine</strong>
                <small style={{ opacity: 0.92, fontSize: 11 }}>Respostas rápidas ou WhatsApp direto</small>
              </div>
              <button
                type="button"
                onClick={() => setWaWidgetOpen(false)}
                aria-label="Fechar atendimento"
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  width: 28,
                  height: 28,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: 12, display: 'grid', gap: 10, maxHeight: 390, overflowY: 'auto' }}>
              <div style={{ fontSize: 12, color: '#555', fontWeight: 600 }}>
                Escolha uma dúvida frequente:
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {FAQ_BOT_ITEMS.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectFaq(item)}
                    style={{
                      textAlign: 'left',
                      fontSize: 12,
                      padding: '6px 10px',
                      borderRadius: 10,
                      border: selectedFaqId === item.id ? '1.5px solid #16a34a' : '1px solid #e4dce9',
                      background: selectedFaqId === item.id ? '#ecfdf5' : '#faf8fc',
                      color: selectedFaqId === item.id ? '#14532d' : '#241c29',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    {item.question}
                  </button>
                ))}
              </div>

              <div
                style={{
                  background: '#f3faf5',
                  border: '1px solid #ccebd6',
                  borderRadius: 12,
                  padding: '10px 12px',
                  fontSize: 13,
                  color: '#1b3b26',
                  lineHeight: 1.45
                }}
              >
                {botReplyText}
              </div>

              <form onSubmit={handleAskBot} style={{ display: 'flex', gap: 6 }}>
                <input
                  value={customWaQuestion}
                  onChange={e => setCustomWaQuestion(e.target.value)}
                  placeholder="Digite sua dúvida aqui..."
                  style={{
                    flex: 1,
                    padding: '8px 10px',
                    borderRadius: 10,
                    border: '1px solid #dcd4e2',
                    fontSize: 13
                  }}
                />
                <button
                  type="submit"
                  aria-label="Enviar dúvida"
                  style={{
                    background: '#65157d',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 10,
                    padding: '0 12px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                >
                  <Send size={15} />
                </button>
              </form>

              <a
                href={`https://wa.me/${STORE_CONFIG.whatsapp}?text=${encodeURIComponent(
                  'Olá! Vim pelo site Moda & Magazine e gostaria de atendimento.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  background: '#16a34a',
                  color: '#fff',
                  textDecoration: 'none',
                  borderRadius: 10,
                  padding: '10px 12px',
                  fontWeight: 700,
                  fontSize: 13,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6
                }}
              >
                <MessageCircle size={16} /> Abrir conversa no WhatsApp
              </a>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setWaWidgetOpen(v => !v)}
          aria-label="Abrir WhatsApp e perguntas automáticas"
          style={{
            height: 54,
            padding: '0 18px',
            borderRadius: 999,
            background: 'linear-gradient(135deg, #16a34a 0%, #25d366 100%)',
            color: '#fff',
            border: '2px solid rgba(255,255,255,0.85)',
            boxShadow: '0 12px 28px rgba(22, 163, 74, 0.42)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            fontWeight: 800,
            fontSize: 13,
            cursor: 'pointer'
          }}
        >
          <MessageCircle size={20} />
          <span>WhatsApp</span>
        </button>
      </div>

      {notice && (
        <div className="toast">
          <CheckCircle2 size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          {notice}
        </div>
      )}
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
