const { prisma } = require("../../config/database");
const { logAudit } = require("../../services/audit.service");
const AppError = require("../../utils/AppError");

const MAX_CENTS = 999999999999n;
const INR_TIME_ZONE = "Asia/Kolkata";

// Salary fields are Decimal(12,2). Integer cents avoid floating-point
// arithmetic and produce exact decimal strings accepted by Prisma.
const toCents = (value) => {
  const str = typeof value === "number" ? value.toFixed(2) : String(value);
  if (!/^\d+(?:\.\d{1,2})?$/.test(str)) {
    throw new AppError("Invalid monetary value in payroll configuration", 409);
  }
  const [whole, fraction = ""] = str.split(".");
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
};
const centsToDecimal = (value) =>
  `${value / 100n}.${(value % 100n).toString().padStart(2, "0")}`;

const currentMonth = () => {
  const p = new Intl.DateTimeFormat("en", {
    timeZone: INR_TIME_ZONE, year: "numeric", month: "2-digit",
  }).formatToParts(new Date());
  return `${p.find((v) => v.type === "year").value}-${p.find((v) => v.type === "month").value}`;
};

const slipSelect = {
  id: true, staff_id: true, month_year: true,
  gross_amount: true, deductions: true, net_payable: true,
  payment_status: true, paid_at: true,
  staff: {
    select: {
      id: true, employee_code: true, first_name: true,
      last_name: true, designation: true, department_id: true,
    },
  },
};

const serializeSlip = (slip) => ({
  ...slip,
  // Preserve two decimal places for JSON consumers and avoid rounding errors.
  gross_amount: centsToDecimal(toCents(slip.gross_amount)),
  deductions: centsToDecimal(toCents(slip.deductions)),
  net_payable: centsToDecimal(toCents(slip.net_payable)),
});

const serializable = async (operation) => {
  try {
    return await prisma.$transaction(operation, { isolationLevel: "Serializable" });
  } catch (error) {
    if (error?.code === "P2034") {
      throw new AppError("Payroll changed concurrently. Refresh and retry.", 409);
    }
    if (error?.code === "P2002") {
      throw new AppError("Payroll already exists for this staff and month", 409);
    }
    throw error;
  }
};

// Explicit payroll policy: fixed monthly base or base + approved commission.
// Do not infer qualifying OPD revenue from invoices: those contain mixed charges.
const calculateAmounts = (staff, input) => {
  const configuredBase = toCents(staff.base_salary);
  const base = input.base_payable === undefined
    ? configuredBase : toCents(input.base_payable);
  if (base > configuredBase) {
    throw new AppError("Approved base payable cannot exceed configured base salary", 400);
  }

  let commission = 0n;
  if (staff.salary_type === "COMMISSION") {
    if (!staff.is_doctor) {
      throw new AppError("Commission payroll requires an approved doctor salary configuration", 409);
    }
    if (input.eligible_opd_revenue === undefined) {
      throw new AppError("Approved eligible OPD revenue is required for commission payroll", 400);
    }
    // consultation_share Decimal(5,2), expressed as a percentage.
    const share = toCents(staff.consultation_share);
    if (share > 10000n) {
      throw new AppError("Invalid consultation share in staff salary configuration", 409);
    }
    // Round the commission once, half-up, to the nearest paisa.
    commission = (toCents(input.eligible_opd_revenue) * share + 5000n) / 10000n;
  } else if (staff.salary_type === "FIXED_MONTHLY") {
    if (input.eligible_opd_revenue !== undefined) {
      throw new AppError("Eligible OPD revenue is only accepted for commission payroll", 400);
    }
  } else {
    throw new AppError("Unsupported salary configuration", 409);
  }

  const gross = base + commission;
  const deductions = toCents(input.deductions);
  if (gross > MAX_CENTS) {
    throw new AppError("Gross amount exceeds database monetary limit", 400);
  }
  if (deductions > gross) {
    throw new AppError("Deductions cannot exceed gross amount", 400);
  }

  return {
    gross_amount: centsToDecimal(gross),
    deductions: centsToDecimal(deductions),
    net_payable: centsToDecimal(gross - deductions),
  };
};

const generatePayroll = async (input, actorUserId, ipAddress) => {
  if (input.month_year > currentMonth()) {
    throw new AppError("Payroll cannot be generated for a future month", 400);
  }

  const slip = await serializable(async (tx) => {
    const staff = await tx.staff.findUnique({
      where: { id: input.staff_id },
      select: {
        id: true, salary_type: true, base_salary: true,
        consultation_share: true, is_doctor: true, joining_date: true,
        status: true, users: { select: { role: true } },
      },
    });
    if (!staff) throw new AppError("Staff member not found", 404);
    if (staff.status === "TERMINATED") {
      throw new AppError("Terminated staff payroll requires manual employment-history review", 409);
    }
    if (staff.is_doctor !== (staff.users.role === "DOCTOR")) {
      throw new AppError("Staff role and doctor profile are inconsistent", 409);
    }

    const joiningDate = new Date(staff.joining_date).toISOString().slice(0, 10);
    const startDate = `${input.month_year}-01`;
    if (joiningDate.slice(0, 7) > input.month_year) {
      throw new AppError("Staff had not joined during the requested payroll month", 400);
    }
    if (joiningDate > startDate && input.base_payable === undefined) {
      throw new AppError("Provide approved base_payable for a mid-month joiner", 400);
    }

    // Schema has no composite unique key on (staff_id, month_year).
    // Serializable predicate read + insert protects concurrent requests through
    // this service; a DB-level unique constraint is still recommended.
    const existing = await tx.payroll_records.findFirst({
      where: { staff_id: staff.id, month_year: input.month_year },
      select: { id: true },
    });
    if (existing) {
      throw new AppError("Payroll already exists for this staff and month", 409);
    }

    const amounts = calculateAmounts(staff, input);
    return tx.payroll_records.create({
      data: {
        staff_id: staff.id, month_year: input.month_year, ...amounts,
        payment_status: "PENDING", paid_at: null,
      },
      select: slipSelect,
    });
  });

  await logAudit({
    actorUserId, action: "GENERATE_PAYROLL", entityType: "payroll_records",
    entityId: slip.id,
    newValues: {
      staff_id: slip.staff_id, month_year: slip.month_year, payment_status: "PENDING",
    },
    ipAddress,
  });
  return serializeSlip(slip);
};

const readSlips = async (filters, forcedStaffId) => {
  const { page = 1, limit = 20, month_year, payment_status, staff_id } = filters;
  const where = {};
  if (forcedStaffId !== undefined) where.staff_id = forcedStaffId;
  else if (staff_id) where.staff_id = staff_id;
  if (month_year) where.month_year = month_year;
  if (payment_status) where.payment_status = payment_status;

  const [slips, total] = await prisma.$transaction([
    prisma.payroll_records.findMany({
      where, skip: (page - 1) * limit, take: limit,
      orderBy: [{ month_year: "desc" }, { id: "asc" }], select: slipSelect,
    }),
    prisma.payroll_records.count({ where }),
  ]);

  return {
    slips: slips.map(serializeSlip),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const getAllPayroll = async (filters) => readSlips(filters);

const getPayrollById = async (id) => {
  const slip = await prisma.payroll_records.findUnique({
    where: { id }, select: slipSelect,
  });
  if (!slip) throw new AppError("Payroll slip not found", 404);
  return serializeSlip(slip);
};

const getMySlips = async (userId, filters) => {
  // staff.user_id is unique. Never trust a staff_id from the client.
  const staff = await prisma.staff.findUnique({
    where: { user_id: userId }, select: { id: true },
  });
  if (!staff) throw new AppError("No staff profile is linked to this account", 404);
  return readSlips(filters, staff.id);
};

const markPaid = async (id, actorUserId, ipAddress) => {
  const slip = await serializable(async (tx) => {
    const existing = await tx.payroll_records.findUnique({
      where: { id }, select: {
        id: true, payment_status: true, paid_at: true,
        gross_amount: true, deductions: true, net_payable: true,
      },
    });
    if (!existing) throw new AppError("Payroll slip not found", 404);
    if (existing.payment_status !== "PENDING" || existing.paid_at !== null) {
      throw new AppError("Payroll is already paid or has an inconsistent payment status", 409);
    }

    const gross = toCents(existing.gross_amount);
    const deductions = toCents(existing.deductions);
    const net = toCents(existing.net_payable);
    if (deductions > gross || gross - deductions !== net || gross > MAX_CENTS) {
      throw new AppError("Payroll amounts are inconsistent. Review the slip before payment.", 409);
    }

    // Compare-and-set prevents double marking; this records an external
    // payment confirmation, not an actual transfer of funds.
    const result = await tx.payroll_records.updateMany({
      where: { id, payment_status: "PENDING", paid_at: null },
      data: { payment_status: "PAID", paid_at: new Date() },
    });
    if (result.count !== 1) {
      throw new AppError("Payroll payment status changed concurrently", 409);
    }
    return tx.payroll_records.findUniqueOrThrow({
      where: { id }, select: slipSelect,
    });
  });

  await logAudit({
    actorUserId, action: "MARK_PAYROLL_PAID", entityType: "payroll_records",
    entityId: id, oldValues: { payment_status: "PENDING" },
    newValues: {
      payment_status: "PAID", paid_at: slip.paid_at.toISOString(),
    },
    ipAddress,
  });
  return serializeSlip(slip);
};

module.exports = {
  generatePayroll, getAllPayroll, getPayrollById, getMySlips, markPaid,
};
