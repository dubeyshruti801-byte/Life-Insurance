const notImpl = (_req, res) =>
  res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not implemented yet.', fields: {} } });

export const proposalController = {
  create: notImpl,
  list: notImpl,
  getById: notImpl,
  decide: notImpl,
  firstReceipt: notImpl,
  issue: notImpl,
};
