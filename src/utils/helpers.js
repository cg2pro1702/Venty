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

// 🛠️ Descargar plantilla de Excel para importar productos
export const downloadProductTemplate = () => {
  // Datos de ejemplo (primera fila después del header)
  const templateData = [
    {
      'Nombre': 'Café americano',
      'Categoría': 'Bebidas',
      'Precio': 1500,
      'Stock': 50,
      'Imagen': '' // Opcional: URL o dejar vacío
    },
    {
      'Nombre': 'Medialunas',
      'Categoría': 'Panadería',
      'Precio': 800,
      'Stock': 30,
      'Imagen': ''
    }
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(templateData);

  // Ajustar ancho de columnas
  ws['!cols'] = [
    { wch: 25 }, // Nombre
    { wch: 15 }, // Categoría
    { wch: 10 }, // Precio
    { wch: 10 }, // Stock
    { wch: 30 }, // Imagen
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Plantilla');
  XLSX.writeFile(wb, 'Venty_Plantilla_Productos.xlsx');
};

// 🛠️ Leer archivo Excel y devolver array de productos
export const readProductsFromExcel = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        
        // Leer la primera hoja
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(firstSheet);

        // Validar y transformar
        const products = jsonData.map((row, index) => {
          const errors = [];
          
          if (!row['Nombre'] || typeof row['Nombre'] !== 'string') {
            errors.push(`Fila ${index + 2}: Nombre es obligatorio`);
          }
          if (!row['Categoría'] || typeof row['Categoría'] !== 'string') {
            errors.push(`Fila ${index + 2}: Categoría es obligatoria`);
          }
          if (typeof row['Precio'] !== 'number' || row['Precio'] < 0) {
            errors.push(`Fila ${index + 2}: Precio debe ser un número válido`);
          }
          if (typeof row['Stock'] !== 'number' || row['Stock'] < 0) {
            errors.push(`Fila ${index + 2}: Stock debe ser un número válido`);
          }

          return {
            name: String(row['Nombre'] || '').trim(),
            category: String(row['Categoría'] || '').trim(),
            price: parseFloat(row['Precio']) || 0,
            stock: parseInt(row['Stock']) || 0,
            image: String(row['Imagen'] || '').trim(),
            errors
          };
        });

        resolve(products);
      } catch (error) {
        reject(new Error('Error al leer el archivo: ' + error.message));
      }
    };

    reader.onerror = () => reject(new Error('Error al leer el archivo'));
    reader.readAsArrayBuffer(file);
  });
};

// 🛠️ Exportar productos a Excel
export const exportProductsToExcel = (products) => {
  if (!products || products.length === 0) {
    alert('No hay productos para exportar');
    return;
  }

  // Transformar datos al formato de la plantilla
  const exportData = products.map((p) => ({
    'Nombre': p.name,
    'Categoría': p.category,
    'Precio': p.price,
    'Stock': p.stock,
    'Imagen': p.image || ''
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(exportData);

  // Ajustar ancho de columnas
  ws['!cols'] = [
    { wch: 25 }, // Nombre
    { wch: 15 }, // Categoría
    { wch: 10 }, // Precio
    { wch: 10 }, // Stock
    { wch: 30 }, // Imagen
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Productos');

  const fecha = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `Venty_Productos_${fecha}.xlsx`);
};