import * as XLSX from 'xlsx';

export const uid = () => Math.random().toString(36).substring(2, 11);

// 🛠️ Formato de moneda europeo: punto para miles, coma para decimales
export const money = (amount, currency = '$') => {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return `${currency}0,00`;
  }
  
  const formatted = amount.toLocaleString('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  
  return `${currency}${formatted}`;
};

// 🛠️ Helper para parsear campos JSON de Supabase
export const parseJsonField = (value) => {
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
  return value;
};

// 🛠️ Convierte un archivo de imagen a URL base64
export const fileToDataURL = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const formatDateTime = (isoString) => {
  if (!isoString) return '-';
  const date = new Date(isoString);
  return date.toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const formatDate = (isoString) => {
  if (!isoString) return '-';
  const date = new Date(isoString);
  return date.toLocaleDateString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

// 🛠️ Exporta ventas a Excel (.xlsx real) usando SheetJS
export const exportSalesToExcel = (sales, config) => {
  if (!sales || sales.length === 0) {
    alert('No hay ventas para exportar en este periodo.');
    return;
  }

  // Método de pago legible
  const paymentLabel = (m) => {
    const map = { 
      efectivo: 'Efectivo', 
      transferencia: 'Transferencia', 
      mercadopago: 'Mercado Pago', 
      qr: 'QR' 
    };
    return map[m] || 'Efectivo';
  };

  // Preparar datos para Excel
  const data = sales.map((s) => ({
    'Número': s.number,
    'Fecha': formatDateTime(s.date),
    'Cliente': s.client || '-',
    'Tipo': s.type === 'factura' ? 'Factura' : 'Venta',
    'Método de Pago': paymentLabel(s.paymentMethod),
    'Items': s.items ? s.items.length : 0,
    'Subtotal': s.subtotal || 0,
    'Impuesto': s.tax || 0,
    'Total': s.total || 0,
  }));

  // Calcular totales
  const totalSubtotal = sales.reduce((a, s) => a + (s.subtotal || 0), 0);
  const totalTax = sales.reduce((a, s) => a + (s.tax || 0), 0);
  const totalGeneral = sales.reduce((a, s) => a + (s.total || 0), 0);

  // Agregar fila de totales
  data.push({
    'Número': '',
    'Fecha': '',
    'Cliente': '',
    'Tipo': '',
    'Método de Pago': '',
    'Items': '',
    'Subtotal': totalSubtotal,
    'Impuesto': totalTax,
    'Total': totalGeneral,
  });

  // Crear libro de trabajo
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(data);

  // Ajustar ancho de columnas
  ws['!cols'] = [
    { wch: 12 }, // Número
    { wch: 18 }, // Fecha
    { wch: 20 }, // Cliente
    { wch: 10 }, // Tipo
    { wch: 15 }, // Método de Pago
    { wch: 8 },  // Items
    { wch: 12 }, // Subtotal
    { wch: 12 }, // Impuesto
    { wch: 12 }, // Total
  ];

  // Agregar hoja al libro
  XLSX.utils.book_append_sheet(wb, ws, 'Ventas');

  // Generar y descargar archivo
  const fecha = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `Venty_Ventas_${fecha}.xlsx`);
};