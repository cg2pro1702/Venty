import { useState } from 'react';
import { useStore } from '../context/StoreContext';
import Modal from '../components/Modal';
import Invoice from '../components/Invoice';
import { money } from '../utils/helpers';
import { Search, Plus, Minus, Trash2, ShoppingCart, ReceiptText, Save, Image as ImageIcon, CreditCard, Banknote, QrCode } from 'lucide-react';

const PAYMENT_METHODS = [
  { id: 'efectivo', label: 'Efectivo', icon: Banknote, color: '#00B894' },
  { id: 'transferencia', label: 'Transferencia', icon: CreditCard, color: '#0984E3' },
  { id: 'mercadopago', label: 'Mercado Pago', icon: CreditCard, color: '#00A8E8' },
  { id: 'qr', label: 'QR', icon: QrCode, color: '#6C5CE7' },
];

export default function Sales() {
  const { products, config, registerSale } = useStore();
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [client, setClient] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('efectivo');
  const [invoiceSale, setInvoiceSale] = useState(null);

  const filtered = products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
  const stockOf = (id) => products.find((p) => p.id === id)?.stock ?? 0;

  const addToCart = (p) => {
    if (p.stock <= 0) return;
    setCart((prev) => {
      const found = prev.find((i) => i.productId === p.id);
      if (found) {
        if (found.qty >= p.stock) return prev;
        return prev.map((i) => (i.productId === p.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { productId: p.id, name: p.name, price: p.price, qty: 1 }];
    });
  };

  const changeQty = (id, delta) =>
    setCart((prev) => prev.map((i) =>
      i.productId === id ? { ...i, qty: Math.min(stockOf(id), Math.max(1, i.qty + delta)) } : i
    ));

  const removeItem = (id) => setCart((prev) => prev.filter((i) => i.productId !== id));

  const subtotal = cart.reduce((a, i) => a + i.price * i.qty, 0);
  const tax = subtotal * (config.taxRate / 100);
  const total = subtotal + tax;

  const checkout = async (type) => {
    if (cart.length === 0) return;
    
    const sale = await registerSale({ 
      items: cart, 
      type, 
      client: type === 'factura' ? client.trim() : '',
      paymentMethod // 🆕 Método de pago
    });
    
    setCart([]);
    setClient('');
    setPaymentMethod('efectivo'); // Resetear a efectivo
    if (type === 'factura') setInvoiceSale(sale);
  };

  return (
    <div className="pos">
      <div className="pos-products">
        <div className="search-box">
          <Search size={16} />
          <input placeholder="Buscar producto..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="pos-grid">
          {filtered.map((p) => (
            <button key={p.id} className={`pos-card ${p.stock === 0 ? 'disabled' : ''}`} onClick={() => addToCart(p)} disabled={p.stock === 0}>
              <div className="pos-img">
                {p.image ? <img src={p.image} alt={p.name} /> : <ImageIcon size={28} className="muted" />}
              </div>
              <span className="product-name">{p.name}</span>
              <span className="product-price">{money(p.price, config.currency)}</span>
              <span className="pos-stock">{p.stock === 0 ? 'Agotado' : `Quedan ${p.stock}`}</span>
            </button>
          ))}
          {filtered.length === 0 && <p className="muted" style={{ gridColumn: '1/-1', textAlign: 'center' }}>No hay productos que coincidan.</p>}
        </div>
      </div>

      <aside className="cart">
        <h2><ShoppingCart size={20} /> Carrito</h2>
        <div className="cart-items">
          {cart.length === 0 && <p className="muted cart-empty">Haz clic en un producto para agregarlo.</p>}
          {cart.map((i) => (
            <div key={i.productId} className="cart-item">
              <div className="cart-item-info">
                <strong>{i.name}</strong>
                <span className="muted">{money(i.price, config.currency)} c/u</span>
              </div>
              <div className="qty-controls">
                <button onClick={() => changeQty(i.productId, -1)}><Minus size={14} /></button>
                <span>{i.qty}</span>
                <button onClick={() => changeQty(i.productId, 1)}><Plus size={14} /></button>
              </div>
              <strong className="cart-item-total">{money(i.price * i.qty, config.currency)}</strong>
              <button className="icon-btn danger" onClick={() => removeItem(i.productId)}><Trash2 size={15} /></button>
            </div>
          ))}
        </div>
        <div className="cart-summary">
          <input className="client-input" placeholder="Cliente (opcional, para factura)" value={client} onChange={(e) => setClient(e.target.value)} />
          
          {/* 🆕 Selector de método de pago */}
          <div className="payment-methods">
            <label className="payment-label">Método de pago:</label>
            <div className="payment-options">
              {PAYMENT_METHODS.map((method) => {
                const Icon = method.icon;
                return (
                  <button
                    key={method.id}
                    type="button"
                    className={`payment-option ${paymentMethod === method.id ? 'active' : ''}`}
                    onClick={() => setPaymentMethod(method.id)}
                    style={{ 
                      borderColor: paymentMethod === method.id ? method.color : 'transparent',
                      backgroundColor: paymentMethod === method.id ? `${method.color}15` : 'transparent'
                    }}
                  >
                    <Icon size={18} color={method.color} />
                    <span>{method.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sum-row"><span>Subtotal</span><span>{money(subtotal, config.currency)}</span></div>
          <div className="sum-row"><span>Impuesto ({config.taxRate}%)</span><span>{money(tax, config.currency)}</span></div>
          <div className="sum-row total"><span>Total</span><span>{money(total, config.currency)}</span></div>
          <div className="cart-buttons">
            <button className="btn btn-secondary" disabled={!cart.length} onClick={() => checkout('venta')}>
              <Save size={17} /> Guardar venta
            </button>
            <button className="btn btn-primary" disabled={!cart.length} onClick={() => checkout('factura')}>
              <ReceiptText size={17} /> Dar factura
            </button>
          </div>
        </div>
      </aside>

      {invoiceSale && (
        <Modal title="✅ Factura generada" onClose={() => setInvoiceSale(null)} width={560}>
          <Invoice sale={invoiceSale} />
        </Modal>
      )}
    </div>
  );
}