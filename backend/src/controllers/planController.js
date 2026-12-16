const notImpl = (_req, res) =>
  res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not implemented yet.', fields: {} } });

export const planController = {
  listPublic: notImpl,
  list: notImpl,
  getById: notImpl,
  create: notImpl,
  update: notImpl,
  updateRates: notImpl,
  updateStatus: notImpl,
};
