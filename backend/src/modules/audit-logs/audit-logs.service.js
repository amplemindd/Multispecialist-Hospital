const { prisma } = require("../../config/database");
const AppError = require("../../utils/AppError");

const auditLogSelect = {
  id: true,
  actor_user_id: true,
  action: true,
  entity_type: true,
  entity_id: true,
  old_values: true,
  new_values: true,
  ip_address: true,
  created_at: true,
  users: {
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
    },
  },
};

const listAuditLogs = async ({
  page = 1,
  limit = 20,
  action,
  entity_type,
  entity_id,
  actor_user_id,
  from_date,
  to_date,
} = {}) => {
  const where = {};

  if (action) where.action = action;
  if (entity_type) where.entity_type = entity_type;
  if (entity_id) where.entity_id = entity_id;
  if (actor_user_id) where.actor_user_id = actor_user_id;

  if (from_date || to_date) {
    where.created_at = {};
    if (from_date) {
      where.created_at.gte = new Date(`${from_date}T00:00:00.000Z`);
    }
    if (to_date) {
      where.created_at.lte = new Date(`${to_date}T23:59:59.999Z`);
    }
  }

  const [logs, total] = await prisma.$transaction([
    prisma.audit_logs.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: [{ created_at: "desc" }, { id: "asc" }],
      select: auditLogSelect,
    }),
    prisma.audit_logs.count({ where }),
  ]);

  return {
    logs,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getAuditLogById = async (id) => {
  const log = await prisma.audit_logs.findUnique({
    where: { id },
    select: auditLogSelect,
  });
  if (!log) throw new AppError("Audit log not found", 404);
  return log;
};

module.exports = {
  listAuditLogs,
  getAuditLogById,
};