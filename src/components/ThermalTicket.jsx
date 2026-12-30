import { money, formatDateTime } from '../utils/helpers';
import { Printer } from 'lucide-react';

export default function ThermalTicket({ sale, config }) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div>
      <div className="thermal-ticket" id="thermal-print">
        {/* Header */}
        <div className="ticket-header">
          <h2 className="ticket-store-name">{config.storeName}</h2>
          {config.taxId && <p className="ticket-tax-id">RFC/NIT: {config.taxId}</p>}
          {config.address && <p className="ticket-address">{config.address}</p>}
          {config.phone && <p className="ticket-phone">Tel: {config.phone}</p>}
          <div className="ticket-divider">════════════════════════════</div>
        </div>

        {/* Info de la venta */}
        <div className="ticket-info">
          <div className="ticket-row">
            <span>Ticket:</span>
            <span className="mono">{sale.number}</span>
          </div>
          <div className="ticket-row">
            <span>Fecha:</span>
            <span>{formatDateTime(sale.date)}</span>
          </div>
          {sale.client && (
            <div className="ticket-row">
              <span>Cliente:</span>
              <span>{sale.client}</span>
            </div>
          )}
          <div className="ticket-divider">────────────────────────────</div>
        </div>

        {/* Items */}
        <div className="ticket-items">
          {sale.items.map((item, idx) => (
            <div key={idx} className="ticket-item">
              <div className="ticket-item-header">
                <span className="item-qty">{item.qty}x</span>
                <span className="item-name">{item.name}</span>
              </div>
              <div className="ticket-item-footer">
                <span className="item-price">@{money(item.price, config.currency)}</span>
                <span className="item-total">{money(item.price * item.qty, config.currency)}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="ticket-divider">────────────────────────────</div>

        {/* Totales */}
        <div className="ticket-totals">
          <div className="ticket-row">
            <span>Subtotal:</span>
            <span>{money(sale.subtotal, config.currency)}</span>
          </div>
          <div className="ticket-row">
            <span>IVA ({config.taxRate}%):</span>
            <span>{money(sale.tax, config.currency)}</span>
          </div>
          <div className="ticket-divider">════════════════════════════</div>
          <div className="ticket-row ticket-total">
            <span>TOTAL:</span>
            <span className="mono-bold">{money(sale.total, config.currency)}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="ticket-footer">
          <div className="ticket-divider">────────────────────────────</div>
          <p className="ticket-thanks">{config.invoiceFooter || '¡Gracias por su compra!'}</p>
          <p className="ticket-small">Vuelva pronto</p>
        </div>
      </div>

      {/* Botón de imprimir (solo visible en pantalla) */}
      <div className="form-actions no-print" style={{ marginTop: 16, justifyContent: 'center' }}>
        <button className="btn btn-primary" onClick={handlePrint}>
          <Printer size={18} /> Imprimir Ticket 58mm
        </button>
      </div>

      {/* Estilos específicos para impresión térmica */}
      <style>{`
        @media print {
          @page {
            size: 58mm auto;
            margin: 0;
          }
          body * {
            visibility: hidden;
          }
          #thermal-print, #thermal-print * {
            visibility: visible;
          }
          #thermal-print {
            position: absolute;
            left: 0;
            top: 0;
            width: 58mm;
            padding: 2mm;
            font-size: 9px;
            line-height: 1.3;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}