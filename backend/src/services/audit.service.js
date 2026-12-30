const { prisma } = require('../config/database');

const logAudit = async ({
  actorUserId = null,
  action,
  entityType = null,
  entityId = null,
  oldValues = null,
  newValues = null,
  ipAddress = null,
}) => {
  try {
    await prisma.audit_logs.create({
      data: {
        actor_user_id: actorUserId,
        action,
        entity_type: entityType,
        entity_id: entityId ? String(entityId) : null,
        old_values: oldValues || undefined,
        new_values: newValues || undefined,
        ip_address: ipAddress,
      },
    });
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
};

module.exports = { logAudit };