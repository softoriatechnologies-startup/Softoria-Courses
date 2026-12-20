const AdminActivityLog = require('../models/AdminActivityLog');

const logAdminAction = async ({ adminId, action, resourceType, resourceId = '', details = {} }) => {
  try {
    await AdminActivityLog.create({
      admin: adminId,
      action,
      resourceType,
      resourceId: String(resourceId || ''),
      details,
    });
  } catch (err) {
    console.error('AdminActivityLog write error:', err.message);
  }
};

module.exports = { logAdminAction };
