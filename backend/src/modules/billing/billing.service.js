const { randomBytes } = require("node:crypto");
const { prisma } = require("../../config/database");
const { logAudit } = require("../../services/audit.service");
const AppError = require("../../utils/AppError");

const MAX_CENTS = 999999999999;
const toCents = (value) => {
  const raw = String(value);
  if (!/^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/.test(raw)) {
    throw new AppError("Invalid monetary amount", 400);
  }
  const [whole, fraction = ""] = raw.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
};
const money = (cents) => {
  if (!Number.isSafeInteger(cents) || cents < 0 || cents > MAX_CENTS) throw new AppError("Amount out of range", 400);
  return (Math.floor(cents / 100)) + "." + String(cents % 100).padStart(2, "0");
};
const assertBilling = (actor) => {
  if (!actor?.id) throw new AppError("Authentication required", 401);
  if (actor.role !== "BILLING_STAFF") throw new AppError("Billing access requires BILLING_STAFF", 403);
};
const transaction = async (fn) => {
  try { return await prisma.$transaction(fn, { isolationLevel: "Serializable" }); }
  catch (error) {
    if (error?.code === "P2034") throw new AppError("Concurrent billing change. Refresh and retry.", 409);
    throw error;
  }
};
const pageInfo = (page, limit, total) => ({ page, limit, total, totalPages: Math.ceil(total / limit) });
const patientSelect = { id: true, uhid: true, full_name: true };
const invoiceSelect = {
  id: true, invoice_no: true, patient_id: true, visit_id: true, subtotal: true,
  discount: true, tax: true, total: true, paid_amount: true,
  payments_history_json: true, status: true, created_by: true, created_at: true,
  patients: { select: patientSelect },
  visits_admissions: { select: { id: true, token_or_adm_no: true, visit_type: true,
    status: true, admitted_at: true, discharged_at: true } },
};
const formatInvoice = (row) => {
  const output = { ...row };
  for (const key of ["subtotal","discount","tax","total","paid_amount"]) output[key] = money(toCents(row[key]));
  const outstanding = toCents(row.total) - toCents(row.paid_amount);
  if (outstanding < 0) throw new AppError("Invoice balance is inconsistent; contact administrator", 409);
  output.balance_due = row.status === "CANCELLED" ? "0.00" : money(outstanding);
  return output;
};
const audit = (actor, ipAddress, action, id, oldValues, newValues) => logAudit({
  actorUserId: actor.id, action, entityType: "invoices_payments", entityId: id, oldValues, newValues, ipAddress,
});
const financialSnapshot = (row) => ({
  subtotal: String(row.subtotal), discount: String(row.discount), tax: String(row.tax),
  total: String(row.total), paid_amount: String(row.paid_amount), status: row.status,
});
const calculate = (data, old = {}) => {
  const subtotal = toCents(data.subtotal ?? old.subtotal ?? 0);
  const discount = toCents(data.discount ?? old.discount ?? 0);
  const tax = toCents(data.tax ?? old.tax ?? 0);
  if (discount > subtotal) throw new AppError("Discount cannot exceed subtotal", 400);
  if (subtotal <= 0) throw new AppError("Subtotal must be positive", 400);
  if (discount !== toCents(old.discount ?? 0) && !data.discount_reason) {
    throw new AppError("Discount reason is required when discount changes", 400);
  }
  const total = subtotal - discount + tax;
  if (total <= 0) throw new AppError("Zero-value invoice requires approved waiver workflow", 400);
  return { subtotal: money(subtotal), discount: money(discount), tax: money(tax), total: money(total) };
};
const eligibleVisit = (visit) => (
  (visit.visit_type === "IPD" && visit.status === "ADMITTED") ||
  (["OPD","EMERGENCY"].includes(visit.visit_type) && visit.status === "COMPLETED")
);
const checkVisit = async (tx, visitId) => {
  const visit = await tx.visits_admissions.findUnique({
    where: { id: visitId }, select: { id: true, patient_id: true, status: true, visit_type: true },
  });
  if (!visit) throw new AppError("Visit not found", 404);
  if (!eligibleVisit(visit)) throw new AppError("Invoice requires an admitted IPD or completed outpatient/emergency visit", 409);
  return visit;
};

const getBillableVisits = async (filters, actor) => {
  assertBilling(actor);
  const { page = 1, limit = 20, patient_id, visit_type, search } = filters;
  const conditions = [{ OR: [
    { visit_type: "IPD", status: "ADMITTED" },
    { visit_type: { in: ["OPD","EMERGENCY"] }, status: "COMPLETED" },
  ] }];
  if (patient_id) conditions.push({ patient_id });
  if (visit_type) conditions.push({ visit_type });
  if (search) conditions.push({ OR: [
    { token_or_adm_no: { contains: search, mode: "insensitive" } },
    { patients: { is: { uhid: { contains: search, mode: "insensitive" } } } },
    { patients: { is: { full_name: { contains: search, mode: "insensitive" } } } },
  ] });
  const where = { AND: conditions };
  const [visits, total] = await prisma.$transaction([
    prisma.visits_admissions.findMany({ where, skip: (page - 1) * limit, take: limit,
      orderBy: [{ admitted_at: "desc" }, { id: "asc" }],
      select: { id: true, patient_id: true, visit_type: true, token_or_adm_no: true, status: true,
        admitted_at: true, discharged_at: true,
        patients: { select: patientSelect },
        staff: { select: { id: true, first_name: true, last_name: true, consultation_fee: true } },
        wards_beds: { select: { id: true, bed_number: true, charge_per_day: true } },
        lab_orders: { select: { id: true, price: true, status: true } },
        invoices_payments: { where: { status: { not: "CANCELLED" } },
          select: { id: true, invoice_no: true, status: true, total: true, paid_amount: true } },
      },
    }),
    prisma.visits_admissions.count({ where }),
  ]);
  return { visits, pagination: pageInfo(page, limit, total) };
};

const createInvoice = async (data, actor, ipAddress) => {
  assertBilling(actor);
  const amounts = calculate(data);
  let row;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      row = await transaction(async (tx) => {
        const visit = await checkVisit(tx, data.visit_id);
        const existing = await tx.invoices_payments.findFirst({ where: {
          visit_id: visit.id, status: { not: "CANCELLED" },
        }, select: { id: true } });
        if (existing) throw new AppError("An active invoice already exists for this visit", 409);
        return tx.invoices_payments.create({
          data: { invoice_no: "INV-" + randomBytes(10).toString("hex").toUpperCase(),
            patient_id: visit.patient_id, visit_id: visit.id, ...amounts, paid_amount: "0.00",
            payments_history_json: [], status: "DRAFT", created_by: actor.id },
          select: invoiceSelect,
        });
      });
      break;
    } catch (error) {
      if (error?.code !== "P2002") throw error;
      if (attempt === 2) throw new AppError("Invoice number collision; retry", 409);
    }
  }
  await audit(actor, ipAddress, "CREATE_INVOICE", row.id, null,
    { ...financialSnapshot(row), visit_id: row.visit_id, discount_reason: data.discount_reason ?? null });
  return formatInvoice(row);
};
const getAllInvoices = async (filters, actor) => {
  assertBilling(actor);
  const { page = 1, limit = 20, patient_id, visit_id, status, search } = filters;
  const where = { ...(patient_id ? { patient_id } : {}), ...(visit_id ? { visit_id } : {}),
    ...(status ? { status } : {}) };
  if (search) where.OR = [
    { invoice_no: { contains: search, mode: "insensitive" } },
    { patients: { is: { uhid: { contains: search, mode: "insensitive" } } } },
    { patients: { is: { full_name: { contains: search, mode: "insensitive" } } } },
  ];
  const [rows,total] = await prisma.$transaction([
    prisma.invoices_payments.findMany({ where, skip: (page - 1) * limit, take: limit,
      orderBy: [{ created_at: "desc" }, { id: "asc" }], select: { ...invoiceSelect, payments_history_json: false } }),
    prisma.invoices_payments.count({ where }),
  ]);
  return { invoices: rows.map(formatInvoice), pagination: pageInfo(page, limit, total) };
};
const getInvoiceById = async (id, actor) => {
  assertBilling(actor);
  const row = await prisma.invoices_payments.findUnique({ where: { id }, select: invoiceSelect });
  if (!row) throw new AppError("Invoice not found", 404);
  return formatInvoice(row);
};
const ensureUnpaidDraft = (row) => {
  if (row.status !== "DRAFT" || toCents(row.paid_amount) !== 0 ||
      !Array.isArray(row.payments_history_json) || row.payments_history_json.length) {
    throw new AppError("Only unpaid draft invoices can be edited or cancelled", 409);
  }
};
const updateInvoice = async (id, data, actor, ipAddress) => {
  assertBilling(actor);
  const { old, row } = await transaction(async (tx) => {
    const old = await tx.invoices_payments.findUnique({ where: { id }, select: invoiceSelect });
    if (!old) throw new AppError("Invoice not found", 404);
    ensureUnpaidDraft(old);
    await checkVisit(tx, old.visit_id);
    const amounts = calculate(data, old);
    const row = await tx.invoices_payments.update({ where: { id }, data: amounts, select: invoiceSelect });
    return { old,row };
  });
  await audit(actor, ipAddress, "UPDATE_INVOICE", id, financialSnapshot(old),
    { ...financialSnapshot(row), discount_reason: data.discount_reason ?? null });
  return formatInvoice(row);
};
const recordPayment = async (id, data, actor, ipAddress) => {
  assertBilling(actor);
  const cents = toCents(data.amount);
  if (cents <= 0) throw new AppError("Payment amount must be positive", 400);
  if (data.mode !== "CASH" && !data.ref) throw new AppError("Payment reference is required for UPI/CARD", 400);
  const { old, row, replay } = await transaction(async (tx) => {
    const old = await tx.invoices_payments.findUnique({ where: { id }, select: invoiceSelect });
    if (!old) throw new AppError("Invoice not found", 404);
    const history = old.payments_history_json;
    if (!Array.isArray(history)) throw new AppError("Payment history is inconsistent; contact administrator", 409);
    const existing = history.find(p => p?.request_id === data.request_id);
    if (existing) {
      if (toCents(existing.amount) !== cents || existing.mode !== data.mode ||
        (existing.ref ?? null) !== (data.ref ?? null)) {
        throw new AppError("Payment request ID already used for different data", 409);
      }
      return { old, row: old, replay: true };
    }
    if (!["DRAFT","PARTIAL"].includes(old.status)) throw new AppError("Invoice is already paid or cancelled", 409);
    await checkVisit(tx, old.visit_id);
    const paid = toCents(old.paid_amount), total = toCents(old.total);
    if (history.reduce((sum,p) => sum + toCents(p.amount),0) !== paid ||
        (old.status === "DRAFT" && paid !== 0) || (old.status === "PARTIAL" && paid <= 0)) {
      throw new AppError("Payment history is inconsistent; contact administrator", 409);
    }
    if (cents > total - paid) throw new AppError("Payment exceeds outstanding balance", 400);
    if (data.ref && history.some(p => p.ref === data.ref && p.mode === data.mode)) {
      throw new AppError("Payment reference already recorded on this invoice", 409);
    }
    const newPaid = paid + cents;
    const payment = { request_id: data.request_id, amount: money(cents), mode: data.mode,
      ref: data.ref ?? null, at: new Date().toISOString(), by: actor.id };
    const row = await tx.invoices_payments.update({
      where: { id },
      data: { paid_amount: money(newPaid), status: newPaid === total ? "PAID" : "PARTIAL",
        payments_history_json: [...history, payment] }, select: invoiceSelect,
    });
    return { old, row, replay: false };
  });
  if (!replay) await audit(actor, ipAddress, "RECORD_INVOICE_PAYMENT", id, financialSnapshot(old),
    { ...financialSnapshot(row), amount: money(cents), mode: data.mode, request_id: data.request_id });
  return { ...formatInvoice(row), idempotent_replay: replay };
};
const cancelInvoice = async (id, data, actor, ipAddress) => {
  assertBilling(actor);
  const { old,row } = await transaction(async (tx) => {
    const old = await tx.invoices_payments.findUnique({ where: { id }, select: invoiceSelect });
    if (!old) throw new AppError("Invoice not found", 404);
    ensureUnpaidDraft(old);
    const row = await tx.invoices_payments.update({ where: { id }, data: { status: "CANCELLED" }, select: invoiceSelect });
    return { old,row };
  });
  await audit(actor, ipAddress, "CANCEL_INVOICE", id, financialSnapshot(old),
    { ...financialSnapshot(row), cancellation_reason: data.reason });
  return formatInvoice(row);
};
module.exports = { getBillableVisits, createInvoice, getAllInvoices, getInvoiceById, updateInvoice, recordPayment, cancelInvoice };
