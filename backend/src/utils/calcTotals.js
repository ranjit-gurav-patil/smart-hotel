export function roundMoney(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

export function calculateOrderTotals({
  items = [],
  discountType = 'none',
  discountValue = 0,
  serviceChargeRate = 0,
  taxRate = 5,
  taxMaster = null,
  paidAmount = 0,
}) {
  const activeItems = items.filter((i) => i.status !== 'cancelled');
  const subtotal = roundMoney(activeItems.reduce((sum, item) => sum + Number(item.totalPrice || 0), 0));

  let discountAmount = 0;
  if (discountType === 'percent') {
    discountAmount = roundMoney(subtotal * (Math.min(Math.max(Number(discountValue) || 0, 0), 100) / 100));
  } else if (discountType === 'flat') {
    discountAmount = roundMoney(Math.min(Math.max(Number(discountValue) || 0, 0), subtotal));
  }

  const afterDiscount = Math.max(0, roundMoney(subtotal - discountAmount));
  const safeServiceRate = Math.max(0, Number(serviceChargeRate) || 0);
  const serviceChargeAmount = roundMoney(afterDiscount * (safeServiceRate / 100));
  const taxableAmount = roundMoney(afterDiscount + serviceChargeAmount);

  const activeTaxes = Array.isArray(taxMaster)
    ? taxMaster.filter((t) => t && t.isActive !== false && Number(t.rate) >= 0)
    : [];

  let taxesBreakdown = [];
  let cgstRate = 0;
  let sgstRate = 0;
  let cgstAmount = 0;
  let sgstAmount = 0;
  let totalTaxAmount = 0;
  let effectiveTaxRate = 0;

  if (activeTaxes.length > 0) {
    for (const tax of activeTaxes) {
      const rate = Math.max(0, Number(tax.rate) || 0);
      effectiveTaxRate = roundMoney(effectiveTaxRate + rate);
      if (tax.splitCgstSgst) {
        const halfRate = roundMoney(rate / 2);
        const halfAmt = roundMoney(taxableAmount * (halfRate / 100));
        cgstRate = roundMoney(cgstRate + halfRate);
        sgstRate = roundMoney(sgstRate + halfRate);
        cgstAmount = roundMoney(cgstAmount + halfAmt);
        sgstAmount = roundMoney(sgstAmount + halfAmt);
        taxesBreakdown.push({ name: `${tax.name} (CGST)`, rate: halfRate, amount: halfAmt });
        taxesBreakdown.push({ name: `${tax.name} (SGST)`, rate: halfRate, amount: halfAmt });
        totalTaxAmount = roundMoney(totalTaxAmount + halfAmt * 2);
      } else {
        const amt = roundMoney(taxableAmount * (rate / 100));
        taxesBreakdown.push({ name: tax.name, rate, amount: amt });
        totalTaxAmount = roundMoney(totalTaxAmount + amt);
      }
    }
  } else {
    const safeTaxRate = Math.max(0, Number(taxRate) || 0);
    effectiveTaxRate = safeTaxRate;
    cgstRate = roundMoney(safeTaxRate / 2);
    sgstRate = roundMoney(safeTaxRate / 2);
    cgstAmount = roundMoney(taxableAmount * (cgstRate / 100));
    sgstAmount = roundMoney(taxableAmount * (sgstRate / 100));
    totalTaxAmount = roundMoney(cgstAmount + sgstAmount);
    if (safeTaxRate > 0) {
      taxesBreakdown = [
        { name: 'CGST', rate: cgstRate, amount: cgstAmount },
        { name: 'SGST', rate: sgstRate, amount: sgstAmount },
      ];
    }
  }

  const exactTotal = roundMoney(taxableAmount + totalTaxAmount);
  const roundedGrand = Math.round(exactTotal);
  const roundOff = roundMoney(roundedGrand - exactTotal);
  const grandTotal = roundedGrand;

  const safePaid = roundMoney(paidAmount);
  const dueAmount = Math.max(0, roundMoney(grandTotal - safePaid));

  let paymentStatus = 'unpaid';
  if (grandTotal === 0 && activeItems.length === 0) {
    paymentStatus = 'unpaid';
  } else if (safePaid >= grandTotal && grandTotal > 0) {
    paymentStatus = 'paid';
  } else if (safePaid > 0 && safePaid < grandTotal) {
    paymentStatus = 'partial';
  }

  const prepTimes = activeItems.map((i) => Number(i.prepTimeMinutes) || 15);
  const estimatedPrepMinutes = prepTimes.length
    ? Math.max(10, Math.min(90, Math.round(Math.max(...prepTimes) + (activeItems.length > 3 ? 5 : 0))))
    : 15;

  return {
    subtotal,
    discountAmount,
    serviceChargeRate: safeServiceRate,
    serviceChargeAmount,
    taxRate: effectiveTaxRate,
    cgstRate,
    sgstRate,
    cgstAmount,
    sgstAmount,
    totalTaxAmount,
    taxesBreakdown,
    roundOff,
    grandTotal,
    dueAmount,
    paymentStatus,
    estimatedPrepMinutes,
  };
}

export function generateCode(prefix) {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${y}${m}${d}-${rand}`;
}
