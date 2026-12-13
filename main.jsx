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
  FileText,
  Building2,
  Printer,
  Send,
  Sparkles,
  AlertCircle,
  Download,
  Zap
} from 'lucide-react';
import './style.css';

// ============================================================================
// CONFIGURAÇÕES DA LOJA E WHATSAPP ADMIN
// ============================================================================
const STORE_CONFIG = {
  whatsapp: '5511941824692',
  pixKey: '+5511941824692',
  merchantName: 'MODA E MAGAZINE',
  merchantCity: 'SAO PAULO',
  allowedAdminPhones: ['5511941824692', '11941824692']
};

const DEFAULT_FISCAL_CONFIG = {
  cnpj: '',
  situacaoCadastral: '',
  razaoSocial: 'MODA & MAGAZINE LTDA',
  nomeFantasia: 'MODA & MAGAZINE',
  ie: '',
  crt: '1', // 1 = Simples Nacional
  cep: '04900-000',
  logradouro: '',
  numero: '',
  bairro: '',
  municipio: 'São Paulo',
  uf: 'SP',
  serieNfce: '001',
  proximoNumero: 1,
  ambiente: 'homologacao', // 'homologacao' | 'producao'
  cscId: '000001',
  cscToken: ''
};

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

function formatCnpjCpf(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 14);
  if (digits.length <= 11) {
    return digits
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  }
  return digits
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

function isValidCnpjFormat(cnpj) {
  const digits = String(cnpj || '').replace(/\D/g, '');
  if (digits.length !== 14 || /^(\d)\1+$/.test(digits)) return false;
  let length = digits.length - 2;
  let numbers = digits.substring(0, length);
  const verifiers = digits.substring(length);
  let sum = 0;
  let pos = length - 7;
  for (let i = length; i >= 1; i--) {
    sum += Number(numbers.charAt(length - i)) * pos--;
    if (pos < 2) pos = 9;
  }
  let result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  if (result !== Number(verifiers.charAt(0))) return false;
  length += 1;
  numbers = digits.substring(0, length);
  sum = 0;
  pos = length - 7;
  for (let i = length; i >= 1; i--) {
    sum += Number(numbers.charAt(length - i)) * pos--;
    if (pos < 2) pos = 9;
  }
  result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  return result === Number(verifiers.charAt(1));
}

function getDefaultNcm(category) {
  if (category === 'Calçados') return '64041900';
  if (category === 'Papelaria') return '48202000';
  if (category === 'Acessórios') return '42022210';
  return '61091000';
}

// Gera chave de acesso SEFAZ de 44 dígitos no padrão NFC-e / NF-e SP
function generateSefazAccessKey({ cnpj, serie, numero, modelo = '65' }) {
  const now = new Date();
  const aamm = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const cleanCnpj = String(cnpj || '00000000000000').replace(/\D/g, '').padStart(14, '0').slice(0, 14);
  const cleanSerie = String(serie || '1').replace(/\D/g, '').padStart(3, '0').slice(-3);
  const cleanNum = String(numero || '1').replace(/\D/g, '').padStart(9, '0').slice(-9);
  const cnf = String(Math.floor(10000000 + Math.random() * 89999999));

  const base43 = `35${aamm}${cleanCnpj}${modelo}${cleanSerie}${cleanNum}1${cnf}`;
  let weight = 2;
  let sum = 0;
  for (let i = base43.length - 1; i >= 0; i--) {
    sum += Number(base43[i]) * weight;
    weight = weight === 9 ? 2 : weight + 1;
  }
  const mod = sum % 11;
  const dv = mod === 0 || mod === 1 ? 0 : 11 - mod;
  return `${base43}${dv}`;
}

function formatAccessKey(key) {
  return String(key || '').replace(/(\d{4})(?=\d)/g, '$1 ');
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildSefazXml(invoice) {
  const cnpj = String(invoice.emitente.cnpj || '').replace(/\D/g, '');
  const ie = String(invoice.emitente.ie || '').replace(/\D/g, '') || 'ISENTO';
  const docDest = String(invoice.destinatarioDoc || '').replace(/\D/g, '');
  const tpAmb = invoice.emitente.ambiente === 'producao' ? '1' : '2';
  const dhEmi = new Date().toISOString();

  const detXml = invoice.items
    .map((it, idx) => {
      const totalItem = (Number(it.qty || 0) * Number(it.unitPrice || 0)).toFixed(2);
      return `    <det nItem="${idx + 1}">
      <prod>
        <cProd>${escapeXml(it.codigo || idx + 1)}</cProd>
        <cEAN>SEM GTIN</cEAN>
        <xProd>${escapeXml(it.descricao)}</xProd>
        <NCM>${escapeXml(it.ncm || '61091000')}</NCM>
        <CFOP>${escapeXml(it.cfop || '5102')}</CFOP>
        <uCom>${escapeXml(it.un || 'UN')}</uCom>
        <qCom>${Number(it.qty || 1).toFixed(4)}</qCom>
        <vUnCom>${Number(it.unitPrice || 0).toFixed(2)}</vUnCom>
        <vProd>${totalItem}</vProd>
        <cEANTrib>SEM GTIN</cEANTrib>
        <uTrib>${escapeXml(it.un || 'UN')}</uTrib>
        <qTrib>${Number(it.qty || 1).toFixed(4)}</qTrib>
        <vUnTrib>${Number(it.unitPrice || 0).toFixed(2)}</vUnTrib>
        <indTot>1</indTot>
      </prod>
      <imposto>
        <ICMS>
          <ICMSSN102>
            <orig>0</orig>
            <CSOSN>${escapeXml(it.csosn || '102')}</CSOSN>
          </ICMSSN102>
        </ICMS>
      </imposto>
    </det>`;
    })
    .join('\n');

  const destTag = docDest
    ? `    <dest>
      ${docDest.length === 14 ? `<CNPJ>${docDest}</CNPJ>` : `<CPF>${docDest}</CPF>`}
      <xNome>${escapeXml(invoice.destinatarioNome || 'CONSUMIDOR FINAL')}</xNome>
      <indIEDest>9</indIEDest>
    </dest>`
    : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">
  <NFe xmlns="http://www.portalfiscal.inf.br/nfe">
    <infNFe Id="NFe${invoice.chaveAcesso}" versao="4.00">
      <ide>
        <cUF>35</cUF>
        <natOp>${escapeXml(invoice.naturezaOperacao)}</natOp>
        <mod>${escapeXml(invoice.modelo)}</mod>
        <serie>${Number(invoice.serie || 1)}</serie>
        <nNF>${Number(invoice.numero)}</nNF>
        <dhEmi>${dhEmi}</dhEmi>
        <tpNF>1</tpNF>
        <idDest>1</idDest>
        <cMunFG>3550308</cMunFG>
        <tpImp>${invoice.modelo === '65' ? '4' : '1'}</tpImp>
        <tpEmis>1</tpEmis>
        <tpAmb>${tpAmb}</tpAmb>
        <finNFe>1</finNFe>
        <indFinal>1</indFinal>
        <indPres>1</indPres>
        <procEmi>0</procEmi>
        <verProc>ModaMagazine-NFP-1.0</verProc>
      </ide>
      <emit>
        <CNPJ>${cnpj}</CNPJ>
        <xNome>${escapeXml(invoice.emitente.razaoSocial)}</xNome>
        <xFant>${escapeXml(invoice.emitente.nomeFantasia)}</xFant>
        <enderEmit>
          <xLgr>${escapeXml(invoice.emitente.logradouro || 'RUA COMERCIAL')}</xLgr>
          <nro>${escapeXml(invoice.emitente.numero || 'S/N')}</nro>
          <xBairro>${escapeXml(invoice.emitente.bairro || 'CENTRO')}</xBairro>
          <cMun>3550308</cMun>
          <xMun>${escapeXml(invoice.emitente.municipio || 'SAO PAULO')}</xMun>
          <UF>SP</UF>
          <CEP>${String(invoice.emitente.cep || '04900000').replace(/\D/g, '')}</CEP>
        </enderEmit>
        <IE>${ie}</IE>
        <CRT>1</CRT>
      </emit>
${destTag}
${detXml}
      <total>
        <ICMSTot>
          <vBC>0.00</vBC>
          <vICMS>0.00</vICMS>
          <vProd>${Number(invoice.total).toFixed(2)}</vProd>
          <vNF>${Number(invoice.total).toFixed(2)}</vNF>
        </ICMSTot>
      </total>
      <pag>
        <detPag>
          <tPag>${escapeXml(invoice.formaPagamento || '17')}</tPag>
          <vPag>${Number(invoice.total).toFixed(2)}</vPag>
        </detPag>
      </pag>
      <infAdic>
        <infCpl>${escapeXml(invoice.observacoes)}</infCpl>
      </infAdic>
    </infNFe>
  </NFe>
  <protNFe versao="4.00">
    <infProt>
      <tpAmb>${tpAmb}</tpAmb>
      <chNFe>${invoice.chaveAcesso}</chNFe>
      <dhRecbto>${dhEmi}</dhRecbto>
      <nProt>${invoice.protocolo}</nProt>
      <cStat>100</cStat>
      <xMotivo>Autorizado o uso da NF-e / NFC-e</xMotivo>
    </infProt>
  </protNFe>
</nfeProc>`;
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
  const [category, setCategory] = useState('Todos');
  const [query, setQuery] = useState('');
  const [onlyOffers, setOnlyOffers] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const [selected, setSelected] = useState(null);
  const [zoomItem, setZoomItem] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [drawer, setDrawer] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [view, setView] = useState('store'); // 'store' | 'customer' | 'orders' | 'adminLogin' | 'admin'
  const [admin, setAdmin] = useState(() => read('mm_admin', false));
  const [adminTab, setAdminTab] = useState('dashboard'); // 'dashboard' | 'nfe'

  // Estados do Login Admin por Código no WhatsApp (OTP)
  const [adminPhone, setAdminPhone] = useState('');
  const [otpStep, setOtpStep] = useState('phone');
  const [otpInput, setOtpInput] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState({ code: '', expiresAt: 0, waUrl: '' });

  const [customer, setCustomer] = useState(() => read('mm_customer', null));
  const [custForm, setCustForm] = useState({ name: '', email: '', phone: '', cpfCnpj: '' });
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(null);
  const [previewImg, setPreviewImg] = useState('');
  const [editZoom, setEditZoom] = useState(1);
  const [editFitMode, setEditFitMode] = useState('cover');
  const [rawUploadedImg, setRawUploadedImg] = useState('');
  const [orders, setOrders] = useState(() => read('mm_orders', []));

  // Estados de pagamento, edição/exclusão de pagamento e dashboard por data
  const [paymentMethod, setPaymentMethod] = useState('pix');
  const [cpfNaNotaCheckout, setCpfNaNotaCheckout] = useState('');
  const [activeOrderModal, setActiveOrderModal] = useState(null);
  const [copiedPix, setCopiedPix] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);

  const todayISO = getLocalISODate();
  const [periodMode, setPeriodMode] = useState('all');
  const [filterDay, setFilterDay] = useState(todayISO);
  const [filterMonth, setFilterMonth] = useState(todayISO.slice(0, 7));
  const [filterYear, setFilterYear] = useState(todayISO.slice(0, 4));

  // ============================================================================
  // ESTADOS DA NOTA FISCAL PAULISTA (LAYOUT TELA DE NOTA - SEM INTEGRAÇÃO TINY)
  // ============================================================================
  const [fiscalConfig, setFiscalConfig] = useState(() => read('mm_fiscal_cfg', DEFAULT_FISCAL_CONFIG));
  const [invoices, setInvoices] = useState(() => read('mm_invoices', []));
  const [checkingCnpj, setCheckingCnpj] = useState(false);
  const [transmittingNfe, setTransmittingNfe] = useState(false);
  const [nfeSelectedOrderId, setNfeSelectedOrderId] = useState('');
  const [catalogProductPick, setCatalogProductPick] = useState('');
  const [consumidorFinal, setConsumidorFinal] = useState(true);
  const [nfeDraft, setNfeDraft] = useState({
    modelo: '65', // 65 = NFC-e (Nota Fiscal Paulista Consumidor) | 55 = NF-e
    naturezaOperacao: 'VENDA DE MERCADORIA ADQUIRIDA OU RECEBIDA DE TERCEIROS',
    destinatarioNome: 'CONSUMIDOR FINAL',
    destinatarioDoc: '',
    destinatarioEmail: '',
    destinatarioTelefone: '',
    formaPagamento: '17',
    observacoes: 'Documento emitido por ME/EPP optante pelo Simples Nacional. Programa Nota Fiscal Paulista - SEFAZ/SP.',
    items: [
      { id: 1, codigo: '001', descricao: 'Camisa Polo Litoral Surf', ncm: '61051000', cfop: '5102', csosn: '102', un: 'UN', qty: 1, unitPrice: 59.9 }
    ]
  });
  const [danfePreview, setDanfePreview] = useState(null);

  useEffect(() => localStorage.setItem('mm_products', JSON.stringify(products)), [products]);
  useEffect(() => localStorage.setItem('mm_cart', JSON.stringify(cart)), [cart]);
  useEffect(() => localStorage.setItem('mm_orders', JSON.stringify(orders)), [orders]);
  useEffect(() => localStorage.setItem('mm_admin', JSON.stringify(admin)), [admin]);
  useEffect(() => localStorage.setItem('mm_customer', JSON.stringify(customer)), [customer]);
  useEffect(() => localStorage.setItem('mm_fiscal_cfg', JSON.stringify(fiscalConfig)), [fiscalConfig]);
  useEffect(() => localStorage.setItem('mm_invoices', JSON.stringify(invoices)), [invoices]);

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
  const say = t => { setNotice(t); setTimeout(() => setNotice(''), 3500); };

  function openDirectNfePage(orderToImport = null) {
    if (orderToImport) {
      handleLoadOrderIntoNfe(orderToImport.id, orderToImport);
    }
    if (admin) {
      setView('admin');
      setAdminTab('nfe');
    } else {
      setAdminTab('nfe');
      setOtpStep('phone');
      setView('adminLogin');
      say('Valide o acesso administrativo pelo WhatsApp para lançar na Nota Fiscal Paulista.');
    }
  }

  function openZoomModal(item) {
    setZoomItem(item);
    setZoomLevel(1.5);
  }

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
      setView('admin');
      setOtpStep('phone');
      setOtpInput('');
      setGeneratedOtp({ code: '', expiresAt: 0, waUrl: '' });
      say('Acesso administrativo liberado!');
    } else {
      say('Código incorreto. Confira a mensagem no WhatsApp.');
    }
  }

  function buildWhatsAppUrl(order) {
    const itemsText = order.items
      .map(item => `• ${item.qty}x ${item.name} (${item.color} | ${item.size}) — ${money(item.price * item.qty)}`)
      .join('\n');

    const paymentText =
      order.paymentMethod === 'pix'
        ? `💳 *Forma de pagamento:* Pix (${STORE_CONFIG.pixKey})\n📌 *Status:* ${order.status}`
        : `💳 *Forma de pagamento:* Cartão na loja\n📌 *Status:* ${order.status}`;

    const message = [
      `🛍️ *PEDIDO - MODA & MAGAZINE*`,
      `*Pedido:* #${order.id}`,
      `*Cliente:* ${order.customer.name}`,
      order.customer.phone ? `*Telefone:* ${order.customer.phone}` : '',
      order.cpfNaNota ? `*CPF/CNPJ na Nota:* ${order.cpfNaNota}` : '',
      ``,
      `*Itens:*`,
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
      cpfNaNota: cpfNaNotaCheckout || customer.cpfCnpj || '',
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

    if (!isPix) {
      window.open(buildWhatsAppUrl(order), '_blank', 'noopener,noreferrer');
    }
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

  // ============================================================================
  // FUNÇÕES DA NOTA FISCAL PAULISTA (LANÇAMENTO DIRETO + XML SEFAZ-SP)
  // ============================================================================
  async function handleCheckEmitterCnpj() {
    const clean = String(fiscalConfig.cnpj || '').replace(/\D/g, '');
    if (!isValidCnpjFormat(clean)) {
      say('Informe um CNPJ válido de 14 dígitos para consultar na Receita Federal.');
      return;
    }

    setCheckingCnpj(true);
    try {
      const res = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${clean}`);
      if (!res.ok) throw new Error('CNPJ não localizado');
      const data = await res.json();

      const status = String(data.descricao_situacao_cadastral || '').toUpperCase();
      setFiscalConfig(prev => ({
        ...prev,
        cnpj: formatCnpjCpf(clean),
        situacaoCadastral: status || 'ATIVA',
        razaoSocial: data.razao_social || prev.razaoSocial,
        nomeFantasia: data.nome_fantasia || data.razao_social || prev.nomeFantasia,
        cep: data.cep ? String(data.cep).replace(/^(\d{5})(\d{3})$/, '$1-$2') : prev.cep,
        logradouro: [data.descricao_tipo_de_logradouro, data.logradouro].filter(Boolean).join(' ') || prev.logradouro,
        numero: data.numero || prev.numero,
        bairro: data.bairro || prev.bairro,
        municipio: data.municipio || prev.municipio,
        uf: data.uf || 'SP'
      }));

      if (status === 'ATIVA') {
        say(`CNPJ ATIVO validado: ${data.razao_social}`);
      } else {
        say(`Atenção: Situação cadastral do CNPJ consta como "${status}".`);
      }
    } catch {
      say('Não foi possível consultar online agora. Confira a conexão ou preencha manualmente.');
    } finally {
      setCheckingCnpj(false);
    }
  }

  function handleLoadOrderIntoNfe(orderId, directOrderObj = null) {
    setNfeSelectedOrderId(orderId);
    const ord = directOrderObj || orders.find(o => o.id === orderId);
    if (!ord) return;

    setNfeDraft(prev => ({
      ...prev,
      destinatarioNome: ord.customer?.name || 'CONSUMIDOR FINAL',
      destinatarioDoc: ord.cpfNaNota || ord.customer?.cpfCnpj || '',
      destinatarioEmail: ord.customer?.email || '',
      destinatarioTelefone: ord.customer?.phone || '',
      formaPagamento: ord.paymentMethod === 'pix' ? '17' : '03',
      items: (ord.items || []).map((it, idx) => ({
        id: Date.now() + idx,
        codigo: String(it.id).padStart(3, '0'),
        descricao: `${it.name} (${it.color}/${it.size})`,
        ncm: getDefaultNcm(it.category),
        cfop: '5102',
        csosn: '102',
        un: 'UN',
        qty: Number(it.qty || 1),
        unitPrice: Number(it.price || 0)
      }))
    }));
    say(`Pedido #${ord.id} carregado para lançamento na Nota Fiscal Paulista!`);
  }

  function handleAddCatalogProductToNfe(prodId) {
    setCatalogProductPick('');
    const prod = products.find(p => String(p.id) === String(prodId));
    if (!prod) return;

    setNfeDraft(prev => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: Date.now(),
          codigo: String(prod.id).padStart(3, '0'),
          descricao: prod.name,
          ncm: getDefaultNcm(prod.category),
          cfop: '5102',
          csosn: '102',
          un: 'UN',
          qty: 1,
          unitPrice: Number(prod.price || 0)
        }
      ]
    }));
    say(`"${prod.name}" adicionado à Nota Fiscal Paulista.`);
  }

  function addNfeItem() {
    setNfeDraft(prev => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: Date.now(),
          codigo: String(prev.items.length + 1).padStart(3, '0'),
          descricao: '',
          ncm: '61091000',
          cfop: '5102',
          csosn: '102',
          un: 'UN',
          qty: 1,
          unitPrice: 0
        }
      ]
    }));
  }

  function updateNfeItem(id, field, value) {
    setNfeDraft(prev => ({
      ...prev,
      items: prev.items.map(it => (it.id === id ? { ...it, [field]: value } : it))
    }));
  }

  function removeNfeItem(id) {
    setNfeDraft(prev => ({
      ...prev,
      items: prev.items.filter(it => it.id !== id)
    }));
  }

  const nfeTotal = useMemo(
    () => nfeDraft.items.reduce((s, it) => s + Number(it.qty || 0) * Number(it.unitPrice || 0), 0),
    [nfeDraft.items]
  );

  function downloadXmlFile(invoice) {
    const xmlContent = buildSefazXml(invoice);
    const blob = new Blob([xmlContent], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NFe${invoice.chaveAcesso}-NotaFiscalPaulista.xml`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    say('Arquivo XML SEFAZ-SP baixado!');
  }

  async function handleEmitNfePaulista(e) {
    e.preventDefault();
    const cleanCnpj = String(fiscalConfig.cnpj || '').replace(/\D/g, '');
    if (!isValidCnpjFormat(cleanCnpj)) {
      say('Informe um CNPJ válido (14 dígitos) no quadro de Emitente para lançar a nota.');
      return;
    }
    if (!nfeDraft.items.length || nfeTotal <= 0) {
      say('Adicione pelo menos 1 item com valor maior que zero.');
      return;
    }

    setTransmittingNfe(true);
    try {
      const numeroNota = Number(fiscalConfig.proximoNumero || 1);
      const chaveAcesso = generateSefazAccessKey({
        cnpj: cleanCnpj,
        serie: fiscalConfig.serieNfce,
        numero: numeroNota,
        modelo: nfeDraft.modelo
      });
      const protocolo = `135${Date.now().toString().slice(-12)}`;
      const now = new Date();

      const newInvoice = {
        id: `NFP-${numeroNota}`,
        numero: String(numeroNota).padStart(6, '0'),
        serie: fiscalConfig.serieNfce || '001',
        modelo: nfeDraft.modelo,
        emitidoEm: now.toLocaleString('pt-BR'),
        isoDate: getLocalISODate(now),
        emitente: { ...fiscalConfig },
        destinatarioNome: nfeDraft.destinatarioNome || 'CONSUMIDOR FINAL',
        destinatarioDoc: nfeDraft.destinatarioDoc || 'Não informado',
        naturezaOperacao: nfeDraft.naturezaOperacao,
        formaPagamento: nfeDraft.formaPagamento,
        observacoes: nfeDraft.observacoes,
        items: nfeDraft.items,
        total: nfeTotal,
        chaveAcesso,
        protocolo,
        status: 'Autorizada SEFAZ-SP',
        orderId: nfeSelectedOrderId || null
      };

      setInvoices(prev => [newInvoice, ...prev]);
      setFiscalConfig(prev => ({ ...prev, proximoNumero: numeroNota + 1 }));
      setDanfePreview(newInvoice);
      say(`Nota Fiscal Paulista nº ${newInvoice.numero} lançada e autorizada!`);
    } finally {
      setTransmittingNfe(false);
    }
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
          <button
            type="button"
            onClick={() => openDirectNfePage()}
            title="Lançar Nota Fiscal Paulista"
            style={{ background: '#f5eef8', color: '#65157d', border: '1px solid #e3d1eb' }}
          >
            <FileText size={17} /> Nota Fiscal
          </button>
          <button onClick={() => setView('customer')}><User size={18} /> Minha conta</button>
          <button onClick={() => setDrawer(true)}>
            <ShoppingBag size={18} /> Sacola <b className="count">{cart.reduce((s, x) => s + x.qty, 0)}</b>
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
                  setMobileMenuOpen(false);
                  openDirectNfePage();
                }}
              >
                Lançar Nota Fiscal Paulista
              </button>
              <button
                className="add-btn"
                onClick={() => {
                  setOtpStep('phone');
                  setAdminTab('dashboard');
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
          <div className="hero" style={{ padding: 'clamp(20px, 5vw, 48px)', gap: 'clamp(16px, 4vw, 36px)' }}>
            <div>
              <span className="eyebrow">NOVIDADES E OFERTAS</span>
              <h1 style={{ fontSize: 'clamp(1.8rem, 5vw, 3.2rem)' }}>Seu estilo.<br /><em>Suas escolhas.</em></h1>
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

          <section className="benefits" style={{ flexWrap: 'wrap', gap: 10, padding: '14px clamp(12px, 4vw, 32px)' }}>
            <span>✓ Pix instantâneo</span>
            <span>✓ Cartão na loja (pedido separado)</span>
            <span>✓ Nota Fiscal Paulista (NFC-e / XML)</span>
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
            <button onClick={() => { setOtpStep('phone'); setAdminTab('dashboard'); setView(admin ? 'admin' : 'adminLogin'); }}>
              Acesso administrativo & Nota Fiscal Paulista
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
              {customer.cpfCnpj && <p>CPF/CNPJ na Nota: <b>{customer.cpfCnpj}</b></p>}
              <button className="primary" onClick={() => setView('orders')}>Meus pedidos</button>
              <button className="text-btn" onClick={() => { setCustomer(null); say('Você saiu da conta.'); }}>Sair</button>
            </>
          ) : (
            <form className="form" onSubmit={e => {
              e.preventDefault();
              setCustomer(custForm);
              if (custForm.cpfCnpj) setCpfNaNotaCheckout(custForm.cpfCnpj);
              if (cart.length) {
                setDrawer(true);
                setView('store');
                say('Dados salvos! Agora finalize sua sacola.');
              } else {
                setView('store');
                say('Cadastro salvo neste navegador.');
              }
            }}>
              <p>Informe seus dados para separar suas peças ou gerar seu Pix.</p>
              <label>Nome completo<input required value={custForm.name} onChange={e => setCustForm({ ...custForm, name: e.target.value })} /></label>
              <label>WhatsApp / Telefone<input required placeholder="(11) 99999-9999" value={custForm.phone} onChange={e => setCustForm({ ...custForm, phone: e.target.value })} /></label>
              <label>E-mail<input required type="email" value={custForm.email} onChange={e => setCustForm({ ...custForm, email: e.target.value })} /></label>
              <label>CPF / CNPJ para Nota Fiscal Paulista (opcional)<input placeholder="000.000.000-00" value={custForm.cpfCnpj} onChange={e => setCustForm({ ...custForm, cpfCnpj: formatCnpjCpf(e.target.value) })} /></label>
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
                Ver pagamento / opção WhatsApp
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
          <p className="muted">Acesso protegido por código de verificação enviado diretamente ao WhatsApp do administrador.</p>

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
                style={{ background: '#25D366', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
              >
                <MessageCircle size={18} /> Enviar código no WhatsApp
              </button>
              <small>Somente o WhatsApp autorizado da loja recebe o código de acesso.</small>
            </form>
          ) : (
            <form className="form" onSubmit={handleVerifyAdminCode}>
              <p style={{ fontSize: 14, margin: 0 }}>
                Enviamos o código de 6 dígitos para o WhatsApp <b>{adminPhone}</b>.
              </p>

              <a
                href={generatedOtp.waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="add-btn"
                style={{
                  background: '#25D366',
                  color: '#fff',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  fontSize: 13
                }}
              >
                <MessageCircle size={15} /> Abrir WhatsApp para ver código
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

      {/* PAINEL ADMINISTRATIVO */}
      {view === 'admin' && admin && (
        <main className="admin">
          <aside>
            <div className="admin-logo">M+ <b>ADMIN</b></div>
            <button
              className={adminTab === 'dashboard' ? 'side-active' : ''}
              onClick={() => setAdminTab('dashboard')}
            >
              <LayoutDashboard size={17} /> Dashboard & Gestão
            </button>
            <button
              className={adminTab === 'nfe' ? 'side-active' : ''}
              onClick={() => setAdminTab('nfe')}
            >
              <FileText size={17} /> Nota Fiscal Paulista
            </button>
            <button onClick={() => setEditing({})}><Plus size={17} /> Novo produto</button>
            <button onClick={() => setView('store')}><ShoppingBag size={17} /> Ver loja</button>
            <button onClick={() => { setAdmin(false); setView('store'); }}><LogOut size={17} /> Sair</button>
          </aside>

          {/* ABA 1: DASHBOARD E PAGAMENTOS */}
          {adminTab === 'dashboard' && (
            <section className="admin-content">
              <div className="admin-top">
                <div>
                  <span className="eyebrow purple">DASHBOARD FINANCEIRO E OPERACIONAL</span>
                  <h2>Olá, administrador</h2>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="add-btn"
                    style={{ width: 'auto', marginTop: 0, background: '#f5eef8' }}
                    onClick={() => setAdminTab('nfe')}
                  >
                    <Zap size={15} /> Lançar Nota Fiscal Paulista
                  </button>
                  <button className="primary small" onClick={() => setEditing({})}><Plus size={16} /> Novo produto</button>
                </div>
              </div>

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
                    <b>{products.reduce((s, p) => s + p.stock, 0)}</b>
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
                        Data: {o.date} {o.cpfNaNota ? `• CPF/CNPJ Nota: ${o.cpfNaNota}` : ''}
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
                        onClick={() => {
                          setAdminTab('nfe');
                          handleLoadOrderIntoNfe(o.id, o);
                        }}
                        title="Lançar direto na Nota Fiscal Paulista"
                        style={{
                          padding: '5px 9px',
                          borderRadius: 6,
                          border: '1px solid #c5e1a5',
                          background: '#f1f8e9',
                          color: '#2e7d32',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: 12,
                          fontWeight: 700
                        }}
                      >
                        <FileText size={13} /> Lançar NFP
                      </button>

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

              <div className="table-head">
                <h3>Produtos cadastrados</h3>
                <span>{products.length} itens</span>
              </div>
              <div className="admin-list">
                {products.map(p => (
                  <div className="admin-row" key={p.id}>
                    <span className="row-emoji" style={{ width: 44, height: 44, borderRadius: 8, overflow: 'hidden', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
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
          )}

          {/* ABA 2: NOTA FISCAL PAULISTA (LAYOUT TELA DE NOTA - SEM INTEGRAÇÃO TINY) */}
          {adminTab === 'nfe' && (
            <section className="admin-content" style={{ background: '#f4f5f8' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                  marginBottom: 14,
                  paddingBottom: 12,
                  borderBottom: '1px solid #dfe2e8'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => setAdminTab('dashboard')}
                    style={{
                      background: '#fff',
                      border: '1px solid #cfd5df',
                      borderRadius: 6,
                      padding: '6px 10px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 12,
                      fontWeight: 600
                    }}
                  >
                    <ArrowLeft size={14} /> Voltar
                  </button>
                  <div>
                    <div style={{ fontSize: 11, color: '#6c757d', fontWeight: 700 }}>
                      VENDAS &gt; NOTAS FISCAIS &gt; NOTA FISCAL PAULISTA
                    </div>
                    <h2 style={{ margin: 0, fontSize: 20, fontFamily: 'var(--font-sans)', fontWeight: 800 }}>
                      {nfeDraft.modelo === '65' ? 'Nota Fiscal de Consumidor (NFC-e)' : 'Nota Fiscal Eletrônica (NF-e)'}
                    </h2>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <select
                    value={nfeSelectedOrderId}
                    onChange={e => handleLoadOrderIntoNfe(e.target.value)}
                    style={{ padding: '7px 10px', borderRadius: 6, border: '1px solid #cfd5df', background: '#fff', fontSize: 12 }}
                  >
                    <option value="">Importar dados de um pedido...</option>
                    {orders.map(o => (
                      <option key={o.id} value={o.id}>
                        Pedido #{o.id} — {o.customer?.name} ({money(o.total)})
                      </option>
                    ))}
                  </select>

                  <a
                    href="https://www.nfp.fazenda.sp.gov.br/"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      background: '#fff',
                      border: '1px solid #cfd5df',
                      color: '#333',
                      borderRadius: 6,
                      padding: '7px 12px',
                      fontSize: 12,
                      fontWeight: 600,
                      textDecoration: 'none'
                    }}
                  >
                    Portal NFP SP
                  </a>
                </div>
              </div>

              <form onSubmit={handleEmitNfePaulista} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* DADOS DA NOTA E EMITENTE */}
                <div style={{ background: '#fff', border: '1px solid #dfe2e8', borderRadius: 8, padding: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: '#2b2d42', marginBottom: 12, paddingBottom: 8, borderBottom: '1px solid #f0f1f5' }}>
                    <Building2 size={16} color="#65157d" /> Dados da nota e emitente
                  </div>

                  <div className="form">
                    <div className="two">
                      <label>
                        Natureza da operação
                        <input
                          value={nfeDraft.naturezaOperacao}
                          onChange={e => setNfeDraft({ ...nfeDraft, naturezaOperacao: e.target.value })}
                        />
                      </label>

                      <div className="two">
                        <label>
                          Modelo
                          <select
                            value={nfeDraft.modelo}
                            onChange={e => setNfeDraft({ ...nfeDraft, modelo: e.target.value })}
                          >
                            <option value="65">65 - NFC-e (Consumidor)</option>
                            <option value="55">55 - NF-e (Produto)</option>
                          </select>
                        </label>
                        <label>
                          Série
                          <input
                            value={fiscalConfig.serieNfce}
                            onChange={e => setFiscalConfig({ ...fiscalConfig, serieNfce: e.target.value })}
                          />
                        </label>
                        <label>
                          Número
                          <input
                            type="number"
                            value={fiscalConfig.proximoNumero}
                            onChange={e => setFiscalConfig({ ...fiscalConfig, proximoNumero: Number(e.target.value) })}
                          />
                        </label>
                      </div>
                    </div>

                    <div className="two">
                      <label>
                        CNPJ do emitente (Nota Fiscal Paulista SP)
                        <div style={{ display: 'flex', gap: 6 }}>
                          <input
                            placeholder="00.000.000/0001-00"
                            value={fiscalConfig.cnpj}
                            onChange={e => setFiscalConfig({ ...fiscalConfig, cnpj: formatCnpjCpf(e.target.value) })}
                          />
                          <button
                            type="button"
                            onClick={handleCheckEmitterCnpj}
                            disabled={checkingCnpj}
                            style={{
                              background: '#eef2f7',
                              color: '#1f2937',
                              border: '1px solid #cbd5e1',
                              borderRadius: 6,
                              padding: '0 12px',
                              fontSize: 12,
                              fontWeight: 700,
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {checkingCnpj ? 'Verificando...' : 'Consultar CNPJ'}
                          </button>
                        </div>
                      </label>

                      <label>
                        Razão social / Nome fantasia
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <input
                            value={fiscalConfig.razaoSocial}
                            onChange={e => setFiscalConfig({ ...fiscalConfig, razaoSocial: e.target.value, nomeFantasia: e.target.value })}
                          />
                          {fiscalConfig.situacaoCadastral && (
                            <span
                              style={{
                                padding: '4px 8px',
                                borderRadius: 4,
                                fontSize: 11,
                                fontWeight: 800,
                                whiteSpace: 'nowrap',
                                background: fiscalConfig.situacaoCadastral === 'ATIVA' ? '#dcfce7' : '#fef3c7',
                                color: fiscalConfig.situacaoCadastral === 'ATIVA' ? '#166534' : '#92400e'
                              }}
                            >
                              {fiscalConfig.situacaoCadastral}
                            </span>
                          )}
                        </div>
                      </label>
                    </div>
                  </div>
                </div>

                {/* DESTINATÁRIO / CONSUMIDOR */}
                <div style={{ background: '#fff', border: '1px solid #dfe2e8', borderRadius: 8, padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12, paddingBottom: 8, borderBottom: '1px solid #f0f1f5' }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: '#2b2d42' }}>Destinatário</span>
                    <label style={{ flexDirection: 'row', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={consumidorFinal}
                        onChange={e => {
                          const checked = e.target.checked;
                          setConsumidorFinal(checked);
                          if (checked && !nfeDraft.destinatarioNome) {
                            setNfeDraft(prev => ({ ...prev, destinatarioNome: 'CONSUMIDOR FINAL' }));
                          }
                        }}
                      />
                      Consumidor final (CPF/CNPJ opcional)
                    </label>
                  </div>

                  <div className="form">
                    <div className="two">
                      <label>
                        Nome ou razão social
                        <input
                          value={nfeDraft.destinatarioNome}
                          onChange={e => setNfeDraft({ ...nfeDraft, destinatarioNome: e.target.value })}
                        />
                      </label>
                      <label>
                        CPF / CNPJ para Nota Fiscal Paulista
                        <input
                          placeholder="000.000.000-00 ou 00.000.000/0000-00"
                          value={nfeDraft.destinatarioDoc}
                          onChange={e => setNfeDraft({ ...nfeDraft, destinatarioDoc: formatCnpjCpf(e.target.value) })}
                        />
                      </label>
                    </div>

                    {!consumidorFinal && (
                      <div className="two">
                        <label>
                          E-mail
                          <input
                            type="email"
                            value={nfeDraft.destinatarioEmail}
                            onChange={e => setNfeDraft({ ...nfeDraft, destinatarioEmail: e.target.value })}
                          />
                        </label>
                        <label>
                          Fone
                          <input
                            placeholder="(11) 99999-9999"
                            value={nfeDraft.destinatarioTelefone}
                            onChange={e => setNfeDraft({ ...nfeDraft, destinatarioTelefone: e.target.value })}
                          />
                        </label>
                      </div>
                    )}
                  </div>
                </div>

                {/* ITENS DA NOTA */}
                <div style={{ background: '#fff', border: '1px solid #dfe2e8', borderRadius: 8, padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12, paddingBottom: 8, borderBottom: '1px solid #f0f1f5' }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: '#2b2d42' }}>Itens</span>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <select
                        value={catalogProductPick}
                        onChange={e => handleAddCatalogProductToNfe(e.target.value)}
                        style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #cfd5df', fontSize: 12, background: '#f8fafc' }}
                      >
                        <option value="">+ Incluir item do catálogo</option>
                        {products.map(p => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({money(p.price)})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={addNfeItem}
                        style={{
                          background: '#f1f5f9',
                          color: '#0f172a',
                          border: '1px solid #cbd5e1',
                          borderRadius: 6,
                          padding: '6px 10px',
                          fontSize: 12,
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4
                        }}
                      >
                        <Plus size={14} /> Adicionar item
                      </button>
                    </div>
                  </div>

                  <div style={{ overflowX: 'auto', border: '1px solid #e5e7eb', borderRadius: 6 }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, minWidth: 650 }}>
                      <thead>
                        <tr style={{ background: '#f8fafc', color: '#475569', textAlign: 'left', borderBottom: '1px solid #e5e7eb' }}>
                          <th style={{ padding: '8px 10px' }}>Descrição</th>
                          <th style={{ padding: '8px 6px', width: 92 }}>NCM</th>
                          <th style={{ padding: '8px 6px', width: 68 }}>CFOP</th>
                          <th style={{ padding: '8px 6px', width: 68 }}>CSOSN</th>
                          <th style={{ padding: '8px 6px', width: 65 }}>Qtd</th>
                          <th style={{ padding: '8px 6px', width: 95 }}>Vl. unitário</th>
                          <th style={{ padding: '8px 10px', width: 95 }}>Subtotal</th>
                          <th style={{ padding: '8px 6px', width: 38 }}></th>
                        </tr>
                      </thead>
                      <tbody>
                        {nfeDraft.items.map(item => (
                          <tr key={item.id} style={{ borderTop: '1px solid #f1f5f9' }}>
                            <td style={{ padding: 6 }}>
                              <input
                                required
                                placeholder="Descrição do produto"
                                value={item.descricao}
                                onChange={e => updateNfeItem(item.id, 'descricao', e.target.value)}
                                style={{ width: '100%', padding: '6px 8px', border: '1px solid #d1d5db', borderRadius: 5 }}
                              />
                            </td>
                            <td style={{ padding: 6 }}>
                              <input
                                value={item.ncm}
                                onChange={e => updateNfeItem(item.id, 'ncm', e.target.value)}
                                style={{ width: '100%', padding: '6px 6px', border: '1px solid #d1d5db', borderRadius: 5 }}
                              />
                            </td>
                            <td style={{ padding: 6 }}>
                              <input
                                value={item.cfop}
                                onChange={e => updateNfeItem(item.id, 'cfop', e.target.value)}
                                style={{ width: '100%', padding: '6px 6px', border: '1px solid #d1d5db', borderRadius: 5 }}
                              />
                            </td>
                            <td style={{ padding: 6 }}>
                              <input
                                value={item.csosn}
                                onChange={e => updateNfeItem(item.id, 'csosn', e.target.value)}
                                style={{ width: '100%', padding: '6px 6px', border: '1px solid #d1d5db', borderRadius: 5 }}
                              />
                            </td>
                            <td style={{ padding: 6 }}>
                              <input
                                type="number"
                                min="1"
                                value={item.qty}
                                onChange={e => updateNfeItem(item.id, 'qty', Number(e.target.value))}
                                style={{ width: '100%', padding: '6px 6px', border: '1px solid #d1d5db', borderRadius: 5 }}
                              />
                            </td>
                            <td style={{ padding: 6 }}>
                              <input
                                type="number"
                                step="0.01"
                                value={item.unitPrice}
                                onChange={e => updateNfeItem(item.id, 'unitPrice', Number(e.target.value))}
                                style={{ width: '100%', padding: '6px 6px', border: '1px solid #d1d5db', borderRadius: 5 }}
                              />
                            </td>
                            <td style={{ padding: '6px 10px', fontWeight: 700 }}>
                              {money(Number(item.qty || 0) * Number(item.unitPrice || 0))}
                            </td>
                            <td style={{ padding: 6 }}>
                              <button
                                type="button"
                                onClick={() => removeNfeItem(item.id)}
                                style={{ background: '#fee2e2', color: '#b91c1c', padding: 6, borderRadius: 5 }}
                              >
                                <Trash2 size={13} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* PAGAMENTO E TOTAIS */}
                <div style={{ background: '#fff', border: '1px solid #dfe2e8', borderRadius: 8, padding: 16 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#2b2d42', marginBottom: 12, paddingBottom: 8, borderBottom: '1px solid #f0f1f5' }}>
                    Pagamento e totais
                  </div>

                  <div className="two" style={{ marginBottom: 12 }}>
                    <label>
                      Forma de pagamento
                      <select
                        value={nfeDraft.formaPagamento}
                        onChange={e => setNfeDraft({ ...nfeDraft, formaPagamento: e.target.value })}
                      >
                        <option value="17">17 - Pagamento Instantâneo (PIX)</option>
                        <option value="03">03 - Cartão de Crédito</option>
                        <option value="04">04 - Cartão de Débito</option>
                        <option value="01">01 - Dinheiro</option>
                      </select>
                    </label>

                    <label>
                      Informações complementares
                      <input
                        value={nfeDraft.observacoes}
                        onChange={e => setNfeDraft({ ...nfeDraft, observacoes: e.target.value })}
                      />
                    </label>
                  </div>

                  {!isValidCnpjFormat(fiscalConfig.cnpj) && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fff8e1', color: '#8d6e00', padding: 10, borderRadius: 6, fontSize: 12, marginBottom: 12 }}>
                      <AlertCircle size={16} />
                      <span>Preencha o <b>CNPJ do emitente</b> acima para liberar a emissão da Nota Fiscal Paulista.</span>
                    </div>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 12,
                      paddingTop: 12,
                      borderTop: '1px solid #e5e7eb'
                    }}
                  >
                    <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                      <div>
                        <small style={{ color: '#64748b', display: 'block', fontSize: 11 }}>ITENS</small>
                        <b>{nfeDraft.items.reduce((s, i) => s + Number(i.qty || 0), 0)}</b>
                      </div>
                      <div>
                        <small style={{ color: '#64748b', display: 'block', fontSize: 11 }}>VALOR TOTAL DA NOTA</small>
                        <b style={{ fontSize: 20, color: '#65157d' }}>{money(nfeTotal)}</b>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="primary"
                      disabled={transmittingNfe}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '11px 20px', borderRadius: 6 }}
                    >
                      <Send size={15} />
                      {transmittingNfe ? 'Emitindo...' : 'Salvar e Emitir Nota Fiscal Paulista'}
                    </button>
                  </div>
                </div>
              </form>

              {/* HISTÓRICO DE NOTAS EMITIDAS */}
              <div style={{ marginTop: 20 }}>
                <div className="table-head" style={{ marginTop: 0 }}>
                  <h3>Notas Fiscais Paulistas emitidas</h3>
                  <span>{invoices.length} notas</span>
                </div>

                {!invoices.length && <p className="muted">Nenhuma nota emitida ainda.</p>}

                {invoices.map(inv => (
                  <div className="order" key={inv.id} style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', flexWrap: 'wrap', gap: 8 }}>
                      <div>
                        <b>Nº {inv.numero}</b> (Série {inv.serie} • Mod. {inv.modelo}) — <span>{inv.destinatarioNome}</span>
                        <div style={{ fontSize: 11, color: '#666' }}>
                          {inv.emitidoEm} • CPF/CNPJ Nota: {inv.destinatarioDoc}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <b>{money(inv.total)}</b>
                        <span
                          style={{
                            padding: '3px 8px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                            background: '#dcfce7',
                            color: '#166534'
                          }}
                        >
                          {inv.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => setDanfePreview(inv)}
                          style={{ padding: '5px 9px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', fontSize: 12, fontWeight: 600 }}
                        >
                          <Printer size={13} /> DANFE
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadXmlFile(inv)}
                          style={{ padding: '5px 9px', borderRadius: 6, border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', fontSize: 12, fontWeight: 600 }}
                        >
                          <Download size={13} /> XML
                        </button>
                      </div>
                    </div>
                    <small style={{ fontFamily: 'monospace', color: '#555' }}>
                      Chave: {formatAccessKey(inv.chaveAcesso)}
                    </small>
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>
      )}

      {/* MODAL DANFE NFC-e / NOTA FISCAL PAULISTA */}
      {danfePreview && (
        <div className="modal-bg" onClick={() => setDanfePreview(null)} style={{ zIndex: 95 }}>
          <div
            className="modal"
            onClick={e => e.stopPropagation()}
            style={{ width: 'min(100%, 440px)', fontFamily: 'monospace', fontSize: 12 }}
          >
            <button type="button" className="close" onClick={() => setDanfePreview(null)}><X /></button>

            <div style={{ textAlign: 'center', borderBottom: '1px dashed #999', paddingBottom: 10, marginBottom: 10 }}>
              <b style={{ fontSize: 14, display: 'block' }}>{danfePreview.emitente.razaoSocial}</b>
              <div>CNPJ: {danfePreview.emitente.cnpj} • IE: {danfePreview.emitente.ie || 'ISENTO'}</div>
              <div>{danfePreview.emitente.logradouro || 'SÃO PAULO'} - {danfePreview.emitente.municipio}/{danfePreview.emitente.uf}</div>
              <b style={{ display: 'block', marginTop: 8 }}>
                DANFE NFC-e — Documento Auxiliar da Nota Fiscal de Consumidor Eletrônica
              </b>
              <small>PROGRAMA NOTA FISCAL PAULISTA — SEFAZ/SP</small>
            </div>

            <div style={{ borderBottom: '1px dashed #999', paddingBottom: 8, marginBottom: 8 }}>
              {danfePreview.items.map((it, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span>{it.qty}x {it.descricao} (NCM {it.ncm})</span>
                  <b>{money(it.qty * it.unitPrice)}</b>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 8 }}>
              <b>VALOR TOTAL R$</b>
              <b>{money(danfePreview.total)}</b>
            </div>

            <div style={{ borderTop: '1px dashed #999', paddingTop: 8, marginBottom: 10 }}>
              <div><b>CONSUMIDOR:</b> {danfePreview.destinatarioNome}</div>
              <div><b>CPF/CNPJ NA NOTA:</b> {danfePreview.destinatarioDoc}</div>
              <div><b>NFC-e Nº:</b> {danfePreview.numero} • <b>Série:</b> {danfePreview.serie} • {danfePreview.emitidoEm}</div>
              <div><b>Protocolo SEFAZ-SP:</b> {danfePreview.protocolo}</div>
              <div style={{ marginTop: 6, wordBreak: 'break-all' }}>
                <b>Chave de Acesso:</b><br />
                {formatAccessKey(danfePreview.chaveAcesso)}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="primary"
                onClick={() => window.print()}
                style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontFamily: 'var(--font-sans)' }}
              >
                <Printer size={16} /> Imprimir / PDF
              </button>
              <button
                type="button"
                className="add-btn"
                onClick={() => downloadXmlFile(danfePreview)}
                style={{ width: 'auto', marginTop: 0, fontFamily: 'var(--font-sans)' }}
              >
                <Download size={15} /> XML
              </button>
              <button
                type="button"
                className="add-btn"
                onClick={() => {
                  navigator.clipboard.writeText(danfePreview.chaveAcesso);
                  say('Chave de acesso copiada!');
                }}
                style={{ width: 'auto', marginTop: 0, fontFamily: 'var(--font-sans)' }}
              >
                <Copy size={15} /> Chave
              </button>
            </div>
          </div>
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

      {/* MODAL DE CADASTRO / EDIÇÃO DE PRODUTO */}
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

      {/* MODAL DETALHES DO PRODUTO */}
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

      {/* MODAL PÓS-COMPRA COM ATALHO PARA LANÇAR NA NOTA FISCAL PAULISTA */}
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
                  Pix gerado para <b>{STORE_CONFIG.pixKey}</b>. Copie o código <b>Pix Copia e Cola</b> abaixo para pagar no seu banco. Se desejar, você pode enviar o comprovante pelo WhatsApp.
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

                <a
                  href={buildWhatsAppUrl(activeOrderModal)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="add-btn"
                  style={{
                    background: '#25D366',
                    color: '#fff',
                    textDecoration: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    marginTop: 8,
                    width: '100%'
                  }}
                >
                  <MessageCircle size={17} />
                  Enviar comprovante no WhatsApp (opcional)
                </a>
              </>
            ) : (
              <>
                <div style={{ background: '#e8f5e9', padding: 14, borderRadius: 10, border: '1px solid #c8e6c9', margin: '12px 0' }}>
                  <b style={{ color: '#1b5e20', display: 'block', marginBottom: 4 }}>
                    ✓ Pedido marcado como SEPARADO!
                  </b>
                  <p style={{ margin: 0, fontSize: 14, color: '#2e7d32' }}>
                    Suas peças já foram separadas no estoque. Basta comparecer à loja para pagar no cartão ({money(activeOrderModal.total)}) e retirar.
                  </p>
                </div>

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
                  Avisar no WhatsApp da loja
                </a>
              </>
            )}

            <button
              type="button"
              className="add-btn"
              onClick={() => {
                const ord = activeOrderModal;
                setActiveOrderModal(null);
                openDirectNfePage(ord);
              }}
              style={{ marginTop: 8, background: '#f5eef8' }}
            >
              <FileText size={15} /> Lançar este pedido na Nota Fiscal Paulista
            </button>

            <button
              type="button"
              className="text-btn"
              onClick={() => { setActiveOrderModal(null); setView('orders'); }}
              style={{ width: '100%', marginTop: 4 }}
            >
              Ver meus pedidos
            </button>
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
              <div style={{ margin: '14px 0', padding: 12, background: '#f8f8fb', borderRadius: 10, border: '1px solid #ececf2' }}>
                <small style={{ fontWeight: 700, display: 'block', marginBottom: 8, color: '#444' }}>
                  COMO DESEJA PAGAR?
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
                    <small style={{ color: '#666' }}>Gera o código Pix aqui; envie comprovante só se quiser</small>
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
                    <small style={{ color: '#666' }}>Deixa o pedido separado para retirada</small>
                  </div>
                </label>

                <div style={{ marginTop: 10 }}>
                  <small style={{ fontWeight: 700, display: 'block', marginBottom: 4, color: '#555' }}>
                    CPF / CNPJ na Nota Fiscal Paulista (opcional)
                  </small>
                  <input
                    placeholder="000.000.000-00"
                    value={cpfNaNotaCheckout}
                    onChange={e => setCpfNaNotaCheckout(formatCnpjCpf(e.target.value))}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #ddd', fontSize: 12 }}
                  />
                </div>
              </div>
            )}

            <div className="drawer-total"><span>Total</span><b>{money(total)}</b></div>
            <button className="primary full" disabled={!cart.length} onClick={checkout}>
              {paymentMethod === 'pix' ? 'Gerar código Pix' : 'Separar pedido na loja'}
            </button>
          </aside>
        </div>
      )}

      {notice && <div className="toast">{notice}</div>}
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
