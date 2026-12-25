import { AuditLog } from '../models/AuditLog.js';

export async function logAudit({
  req = null,
  tenantId = null,
  actor = null,
  action,
  entityType,
  entityId = '',
  description = '',
  metadata = {},
}) {
  try {
    const user = actor || req?.user || null;
    await AuditLog.create({
      tenantId: tenantId ?? user?.tenantId ?? null,
      actorId: user?._id || user?.id || null,
      actorName: user?.name || 'System',
      actorRole: user?.role || 'system',
      action,
      entityType,
      entityId: String(entityId || ''),
      description,
      metadata,
      ipAddress: req?.ip || req?.headers?.['x-forwarded-for'] || '',
      userAgent: req?.headers?.['user-agent'] || '',
    });
  } catch (err) {
    console.error('[Audit] Failed to record audit log:', err.message);
  }
}
