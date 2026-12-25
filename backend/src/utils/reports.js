import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';

export function streamSalesReportPdf(res, { hotel, dateRange, summary, orders, categoryRevenue, paymentBreakdown }) {
  const filename = `${hotel.slug}-sales-report.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  doc.pipe(res);

  const cur = 'INR ';

  doc.fillColor('#1C1917').fontSize(20).font('Helvetica-Bold').text(hotel.name, 40, 40);
  doc.fontSize(10).font('Helvetica').fillColor('#57534E')
    .text(`${hotel.address || ''} ${hotel.city || ''}`.trim())
    .text(`GST: ${hotel.gstNumber || 'N/A'}  |  Phone: ${hotel.phone || 'N/A'}`);

  doc.moveDown(0.8);
  doc.rect(40, doc.y, 515, 2).fill('#EA580C');
  doc.moveDown(0.8);

  doc.fillColor('#1C1917').fontSize(14).font('Helvetica-Bold').text('Sales & Tax Analytics Report');
  doc.fontSize(9).font('Helvetica').fillColor('#78716C').text(`Period: ${dateRange.label}  |  Generated: ${new Date().toLocaleString('en-IN')}`);
  doc.moveDown(1);

  // KPI strip
  const kpis = [
    ['Gross Revenue', `${cur}${summary.totalRevenue.toFixed(2)}`],
    ['Orders', `${summary.totalOrders}`],
    ['Avg Order Value', `${cur}${summary.avgOrderValue.toFixed(2)}`],
    ['Total Tax (GST)', `${cur}${summary.totalTax.toFixed(2)}`],
  ];
  const startY = doc.y;
  kpis.forEach(([label, val], idx) => {
    const x = 40 + idx * 130;
    doc.roundedRect(x, startY, 122, 54, 6).fillAndStroke('#FAF7F2', '#E7E5E4');
    doc.fillColor('#78716C').fontSize(8).font('Helvetica').text(label, x + 10, startY + 12);
    doc.fillColor('#1C1917').fontSize(12).font('Helvetica-Bold').text(val, x + 10, startY + 28, { width: 102 });
  });
  doc.y = startY + 70;

  // Payment breakdown
  if (paymentBreakdown.length) {
    doc.fillColor('#1C1917').fontSize(11).font('Helvetica-Bold').text('Payment Method Breakdown');
    doc.moveDown(0.4);
    paymentBreakdown.forEach((p) => {
      doc.fontSize(9).font('Helvetica').fillColor('#44403C')
        .text(`${String(p.method || 'other').toUpperCase()}: ${cur}${Number(p.total || 0).toFixed(2)} (${p.count} transactions)`);
    });
    doc.moveDown(0.8);
  }

  // Category revenue
  if (categoryRevenue.length) {
    doc.fillColor('#1C1917').fontSize(11).font('Helvetica-Bold').text('Category-wise Revenue');
    doc.moveDown(0.4);
    categoryRevenue.slice(0, 10).forEach((c) => {
      doc.fontSize(9).font('Helvetica').fillColor('#44403C')
        .text(`${c.category || 'Uncategorized'}: ${cur}${Number(c.revenue || 0).toFixed(2)} (${c.quantity} items sold)`);
    });
    doc.moveDown(0.8);
  }

  // Orders table
  doc.fillColor('#1C1917').fontSize(11).font('Helvetica-Bold').text(`Recent Orders (${orders.length})`);
  doc.moveDown(0.4);

  const tableTop = doc.y;
  doc.rect(40, tableTop, 515, 20).fill('#1C1917');
  doc.fillColor('#FFFFFF').fontSize(8).font('Helvetica-Bold')
    .text('Order #', 46, tableTop + 6)
    .text('Table', 140, tableTop + 6)
    .text('Date', 190, tableTop + 6)
    .text('Status', 285, tableTop + 6)
    .text('Subtotal', 355, tableTop + 6)
    .text('GST', 425, tableTop + 6)
    .text('Total', 485, tableTop + 6);

  let y = tableTop + 22;
  orders.slice(0, 45).forEach((o, i) => {
    if (y > 760) {
      doc.addPage();
      y = 40;
    }
    if (i % 2 === 1) {
      doc.rect(40, y - 2, 515, 16).fill('#FAF7F2');
    }
    doc.fillColor('#292524').fontSize(7.5).font('Helvetica')
      .text(o.orderNumber, 46, y, { width: 90 })
      .text(`T-${o.tableNumber}`, 140, y, { width: 45 })
      .text(new Date(o.createdAt).toLocaleDateString('en-IN'), 190, y, { width: 85 })
      .text(o.status, 285, y, { width: 65 })
      .text(Number(o.subtotal || 0).toFixed(0), 355, y, { width: 60 })
      .text(Number(o.totalTaxAmount || 0).toFixed(2), 425, y, { width: 55 })
      .text(Number(o.grandTotal || 0).toFixed(2), 485, y, { width: 65 });
    y += 16;
  });

  doc.end();
}

export async function streamSalesReportExcel(res, { hotel, dateRange, summary, orders, categoryRevenue, paymentBreakdown }) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Savora SaaS';
  wb.created = new Date();

  const summarySheet = wb.addWorksheet('Summary');
  summarySheet.columns = [{ width: 28 }, { width: 24 }];
  summarySheet.addRow([`${hotel.name} — Sales Report`]).font = { bold: true, size: 14 };
  summarySheet.addRow(['Period', dateRange.label]);
  summarySheet.addRow(['GST Number', hotel.gstNumber || 'N/A']);
  summarySheet.addRow([]);
  summarySheet.addRow(['KPI', 'Value']).font = { bold: true };
  summarySheet.addRow(['Total Revenue', summary.totalRevenue]);
  summarySheet.addRow(['Total Orders', summary.totalOrders]);
  summarySheet.addRow(['Avg Order Value', summary.avgOrderValue]);
  summarySheet.addRow(['Total Subtotal', summary.totalSubtotal]);
  summarySheet.addRow(['Total Discount', summary.totalDiscount]);
  summarySheet.addRow(['Total Service Charge', summary.totalServiceCharge]);
  summarySheet.addRow(['Total CGST', summary.totalCgst]);
  summarySheet.addRow(['Total SGST', summary.totalSgst]);
  summarySheet.addRow(['Total Tax', summary.totalTax]);

  summarySheet.addRow([]);
  summarySheet.addRow(['Payment Method', 'Amount', 'Transactions']).font = { bold: true };
  paymentBreakdown.forEach((p) => {
    summarySheet.addRow([String(p.method || 'other').toUpperCase(), p.total, p.count]);
  });

  const ordersSheet = wb.addWorksheet('Orders');
  ordersSheet.columns = [
    { header: 'Order #', key: 'orderNumber', width: 20 },
    { header: 'Table', key: 'table', width: 10 },
    { header: 'Date', key: 'date', width: 22 },
    { header: 'Customer', key: 'customer', width: 18 },
    { header: 'Status', key: 'status', width: 16 },
    { header: 'Payment Status', key: 'paymentStatus', width: 15 },
    { header: 'Subtotal', key: 'subtotal', width: 12 },
    { header: 'Discount', key: 'discount', width: 12 },
    { header: 'Service Charge', key: 'serviceCharge', width: 14 },
    { header: 'CGST', key: 'cgst', width: 10 },
    { header: 'SGST', key: 'sgst', width: 10 },
    { header: 'Grand Total', key: 'grandTotal', width: 14 },
    { header: 'Paid', key: 'paid', width: 12 },
  ];
  ordersSheet.getRow(1).font = { bold: true };
  orders.forEach((o) => {
    ordersSheet.addRow({
      orderNumber: o.orderNumber,
      table: `T-${o.tableNumber}`,
      date: new Date(o.createdAt).toLocaleString('en-IN'),
      customer: o.customerName || 'Guest',
      status: o.status,
      paymentStatus: o.paymentStatus,
      subtotal: o.subtotal,
      discount: o.discountAmount,
      serviceCharge: o.serviceChargeAmount,
      cgst: o.cgstAmount,
      sgst: o.sgstAmount,
      grandTotal: o.grandTotal,
      paid: o.paidAmount,
    });
  });

  const catSheet = wb.addWorksheet('Category Revenue');
  catSheet.columns = [
    { header: 'Category', key: 'category', width: 24 },
    { header: 'Items Sold', key: 'quantity', width: 14 },
    { header: 'Revenue', key: 'revenue', width: 16 },
  ];
  catSheet.getRow(1).font = { bold: true };
  categoryRevenue.forEach((c) => {
    catSheet.addRow({ category: c.category || 'Uncategorized', quantity: c.quantity, revenue: c.revenue });
  });

  const filename = `${hotel.slug}-sales-report.xlsx`;
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  await wb.xlsx.write(res);
  res.end();
}

export function streamInvoicesReportPdf(res, { hotel, dateLabel, invoices }) {
  const filename = `${hotel.slug}-invoices.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  const doc = new PDFDocument({ margin: 36, size: 'A4' });
  doc.pipe(res);

  doc.fillColor('#431407').fontSize(18).font('Helvetica-Bold').text(`${hotel.name} — Invoices Register`);
  doc.fontSize(9).font('Helvetica').fillColor('#57534E')
    .text(`GSTIN: ${hotel.gstNumber || 'N/A'}  |  Period: ${dateLabel}  |  Total Invoices: ${invoices.length}`);
  doc.moveDown(0.5);
  doc.rect(36, doc.y, 523, 2).fill('#EA580C');
  doc.moveDown(0.8);

  const gross = invoices.reduce((s, i) => s + (i.grandTotal || 0), 0);
  const tax = invoices.reduce((s, i) => s + (i.totalTaxAmount || 0), 0);
  doc.fillColor('#1C1917').fontSize(10).font('Helvetica-Bold')
    .text(`Total Billed: INR ${gross.toFixed(2)}   |   Total Taxes: INR ${tax.toFixed(2)}`);
  doc.moveDown(0.6);

  const headerY = doc.y;
  doc.rect(36, headerY, 523, 18).fill('#431407');
  doc.fillColor('#FFFFFF').fontSize(7.5).font('Helvetica-Bold')
    .text('Invoice #', 42, headerY + 5)
    .text('Date', 132, headerY + 5)
    .text('Table', 202, headerY + 5)
    .text('Customer', 238, headerY + 5)
    .text('Subtotal', 330, headerY + 5)
    .text('Tax', 392, headerY + 5)
    .text('Total', 446, headerY + 5)
    .text('Status', 506, headerY + 5);

  let y = headerY + 20;
  invoices.forEach((inv, idx) => {
    if (y > 765) { doc.addPage(); y = 36; }
    if (idx % 2 === 1) doc.rect(36, y - 2, 523, 15).fill('#FFF9F0');
    doc.fillColor('#292524').fontSize(7.5).font('Helvetica')
      .text(inv.invoiceNumber, 42, y, { width: 88 })
      .text(new Date(inv.issuedAt).toLocaleDateString('en-IN'), 132, y, { width: 66 })
      .text(`T-${inv.tableNumber}`, 202, y, { width: 32 })
      .text((inv.customerName || 'Guest').slice(0, 18), 238, y, { width: 88 })
      .text(Number(inv.subtotal || 0).toFixed(2), 330, y, { width: 58 })
      .text(Number(inv.totalTaxAmount || 0).toFixed(2), 392, y, { width: 50 })
      .text(Number(inv.grandTotal || 0).toFixed(2), 446, y, { width: 56 })
      .text((inv.paymentStatus || '').toUpperCase(), 506, y, { width: 48 });
    y += 15;
  });

  doc.end();
}

export async function streamInvoicesReportExcel(res, { hotel, dateLabel, invoices }) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Mejwani SaaS';
  const sheet = wb.addWorksheet('Invoices');
  sheet.addRow([`${hotel.name} — Invoices Export (${dateLabel})`]).font = { bold: true, size: 13 };
  sheet.addRow([`GSTIN: ${hotel.gstNumber || 'N/A'}`, `Count: ${invoices.length}`]);
  sheet.addRow([]);
  sheet.columns = [
    { key: 'invoiceNumber', width: 20 },
    { key: 'orderNumber', width: 18 },
    { key: 'date', width: 22 },
    { key: 'table', width: 10 },
    { key: 'customer', width: 18 },
    { key: 'subtotal', width: 12 },
    { key: 'discount', width: 12 },
    { key: 'serviceCharge', width: 14 },
    { key: 'taxBreakup', width: 30 },
    { key: 'totalTax', width: 12 },
    { key: 'grandTotal', width: 14 },
    { key: 'paid', width: 12 },
    { key: 'status', width: 12 },
  ];
  const header = sheet.addRow([
    'Invoice #', 'Order #', 'Date', 'Table', 'Customer',
    'Subtotal', 'Discount', 'Service Charge', 'Tax Breakdown',
    'Total Tax', 'Grand Total', 'Paid', 'Status',
  ]);
  header.font = { bold: true };
  invoices.forEach((inv) => {
    const breakup = (inv.taxesBreakdown || []).length
      ? inv.taxesBreakdown.map((t) => `${t.name} ${t.rate}%: ${Number(t.amount).toFixed(2)}`).join(' | ')
      : `CGST ${inv.cgstRate}%: ${inv.cgstAmount} | SGST ${inv.sgstRate}%: ${inv.sgstAmount}`;
    sheet.addRow({
      invoiceNumber: inv.invoiceNumber,
      orderNumber: inv.orderNumber,
      date: new Date(inv.issuedAt).toLocaleString('en-IN'),
      table: `T-${inv.tableNumber}`,
      customer: inv.customerName || 'Guest',
      subtotal: inv.subtotal,
      discount: inv.discountAmount,
      serviceCharge: inv.serviceChargeAmount,
      taxBreakup: breakup,
      totalTax: inv.totalTaxAmount,
      grandTotal: inv.grandTotal,
      paid: inv.paidAmount,
      status: inv.paymentStatus,
    });
  });

  const filename = `${hotel.slug}-invoices.xlsx`;
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  await wb.xlsx.write(res);
  res.end();
}
