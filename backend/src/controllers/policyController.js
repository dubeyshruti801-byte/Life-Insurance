const notImpl = (_req, res) =>
  res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not implemented yet.', fields: {} } });

export const policyController = {
  list: notImpl,
  getById: notImpl,
  schedule: notImpl,
  receipts: notImpl,
};
