import { useStore } from '../context/StoreContext';
import { money, formatDateTime } from '../utils/helpers';

export default function Invoice({ sale }) {
  const { config } = useStore();
  return (
    <div>
      <div className="invoice" id="invoice-print">
        <div className="invoice-header">
          <div>
            <h2>{config.storeName}</h2>
            {config.taxId && <p>RFC/NIT/RUC: {config.taxId}</p>}
            {config.address && <p>{config.address}</p>}
            {config.phone && <p>Tel: {config.phone}</p>}
          </div>
          <div className="invoice-meta">
            <strong>FACTURA</strong>
            <p>{sale.number}</p>
            <p>{formatDateTime(sale.date)}</p>
            {sale.client && <p>Cliente: {sale.client}</p>}
          </div>
        </div>
        <table className="invoice-table">
          <thead><tr><th>Cant.</th><th>Producto</th><th>Precio</th><th>Importe</th></tr></thead>
          <tbody>
            {sale.items.map((i) => (
              <tr key={i.productId}>
                <td>{i.qty}</td><td>{i.name}</td>
                <td>{money(i.price, config.currency)}</td>
                <td>{money(i.price * i.qty, config.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="invoice-totals">
          <div><span>Subtotal</span><span>{money(sale.subtotal, config.currency)}</span></div>
          <div><span>Impuesto ({config.taxRate}%)</span><span>{money(sale.tax, config.currency)}</span></div>
          <div className="total"><span>TOTAL</span><span>{money(sale.total, config.currency)}</span></div>
        </div>
        <p className="invoice-footer">{config.invoiceFooter}</p>
      </div>
      <div className="form-actions no-print">
        <button className="btn btn-primary" onClick={() => window.print()}>🖨️ Imprimir factura</button>
      </div>
    </div>
  );
}