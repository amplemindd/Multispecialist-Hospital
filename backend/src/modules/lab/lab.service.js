const { prisma } = require("../../config/database");
const AppError = require("../../utils/AppError");

const labOrderSelect = {
  id: true,
  visit_id: true,
  patient_id: true,
  test_name: true,
  category: true,
  price: true,
  status: true,
  report_pdf_url: true,
  uploaded_by: true,
  completed_at: true,
  patients: {
    select: {
      id: true,
      uhid: true,
      full_name: true,
      age: true,
      gender: true,
      phone: true,
    },
  },
  visits_admissions: {
    select: {
      id: true,
      visit_type: true,
      token_or_adm_no: true,
      status: true,
    },
  },
};

const createLabOrder = async (data, actorUserId, ipAddress = null) => {
  // Verify visit exists and belongs to the given patient
  const visit = await prisma.visits_admissions.findUnique({
    where: { id: data.visit_id },
    select: { id: true, patient_id: true },
  });

  if (!visit) {
    throw new AppError("Visit/admission not found", 404);
  }
  if (visit.patient_id !== data.patient_id) {
    throw new AppError(
      "This visit does not belong to the specified patient",
      400,
    );
  }

  return prisma.$transaction(async (tx) => {
    const order = await tx.lab_orders.create({
      data: {
        visit_id: data.visit_id,
        patient_id: data.patient_id,
        test_name: data.test_name,
        category: data.category,
        price: data.price,
        status: "PENDING",
      },
      select: labOrderSelect,
    });

    await tx.audit_logs.create({
      data: {
        actor_user_id: actorUserId,
        action: "CREATE_LAB_ORDER",
        entity_type: "lab_orders",
        entity_id: order.id,
        old_values: null,
        new_values: order,
        ip_address: ipAddress,
      },
    });

    return order;
  });
};

const listLabOrders = async ({
  page = 1,
  limit = 20,
  status,
  category,
  patient_id,
  visit_id,
  search,
} = {}) => {
  const where = {};

  if (status) where.status = status;
  if (category) where.category = { equals: category, mode: "insensitive" };
  if (patient_id) where.patient_id = patient_id;
  if (visit_id) where.visit_id = visit_id;
  if (search) {
    where.OR = [
      { test_name: { contains: search, mode: "insensitive" } },
      { category: { contains: search, mode: "insensitive" } },
    ];
  }

  const [orders, total] = await prisma.$transaction([
    prisma.lab_orders.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: [{ completed_at: "desc" }, { id: "desc" }],
      select: labOrderSelect,
    }),
    prisma.lab_orders.count({ where }),
  ]);

  return {
    orders,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getLabOrderById = async (id) => {
  const order = await prisma.lab_orders.findUnique({
    where: { id },
    select: labOrderSelect,
  });
  if (!order) throw new AppError("Lab order not found", 404);
  return order;
};

const updateLabStatus = async (id, status, actorUserId, ipAddress = null) => {
  const existing = await prisma.lab_orders.findUnique({
    where: { id },
    select: {
      id: true,
      status: true,
      completed_at: true,
      test_name: true,
    },
  });
  if (!existing) throw new AppError("Lab order not found", 404);

  if (existing.status === "COMPLETED") {
    throw new AppError("Completed lab order cannot be modified", 400);
  }
  if (existing.status === "PENDING" && status === "COMPLETED") {
    throw new AppError(
      "Sample must be collected (SAMPLE_COLLECTED) before marking COMPLETED",
      400,
    );
  }
  if (existing.status === status) {
    throw new AppError(`Lab order is already ${status}`, 400);
  }

  const updateData = { status };
  if (status === "COMPLETED") {
    updateData.completed_at = new Date();
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.lab_orders.update({
      where: { id },
      data: updateData,
      select: labOrderSelect,
    });

    await tx.audit_logs.create({
      data: {
        actor_user_id: actorUserId,
        action: "UPDATE_LAB_STATUS",
        entity_type: "lab_orders",
        entity_id: id,
        old_values: { status: existing.status },
        new_values: {
          status: updated.status,
          completed_at: updated.completed_at,
        },
        ip_address: ipAddress,
      },
    });

    return updated;
  });
};

const uploadLabReport = async (
  id,
  reportPdfUrl,
  actorUserId,
  ipAddress = null,
) => {
  const existing = await prisma.lab_orders.findUnique({
    where: { id },
    select: {
      id: true,
      status: true,
      report_pdf_url: true,
      uploaded_by: true,
      completed_at: true,
    },
  });
  if (!existing) throw new AppError("Lab order not found", 404);

  return prisma.$transaction(async (tx) => {
    const updated = await tx.lab_orders.update({
      where: { id },
      data: {
        report_pdf_url: reportPdfUrl,
        uploaded_by: actorUserId,
        status: "COMPLETED",
        completed_at: existing.completed_at || new Date(),
      },
      select: labOrderSelect,
    });

    await tx.audit_logs.create({
      data: {
        actor_user_id: actorUserId,
        action: "UPLOAD_LAB_REPORT",
        entity_type: "lab_orders",
        entity_id: id,
        old_values: {
          status: existing.status,
          report_pdf_url: existing.report_pdf_url,
          uploaded_by: existing.uploaded_by,
        },
        new_values: {
          status: updated.status,
          report_pdf_url: updated.report_pdf_url,
          uploaded_by: updated.uploaded_by,
          completed_at: updated.completed_at,
        },
        ip_address: ipAddress,
      },
    });

    return updated;
  });
};

module.exports = {
  createLabOrder,
  listLabOrders,
  getLabOrderById,
  updateLabStatus,
  uploadLabReport,
};