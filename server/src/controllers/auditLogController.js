import { listAuditLogs } from '../repositories/auditLogRepository.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const getAuditLogs = asyncHandler(async (req, res) => {
  const result = await listAuditLogs(req.query);
  return sendSuccess(
    res,
    result.items,
    'Audit logs retrieved',
    200,
    {
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    }
  );
});
