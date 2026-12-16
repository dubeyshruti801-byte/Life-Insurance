const notImpl = (_req, res) =>
  res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not implemented yet.', fields: {} } });

export const quoteController = {
  calculatePublic: notImpl,
  calculate: notImpl,
};
