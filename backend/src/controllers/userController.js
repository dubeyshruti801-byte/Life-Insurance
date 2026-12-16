const notImpl = (_req, res) =>
  res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not implemented yet.', fields: {} } });

export const userController = {
  list: notImpl,
  listAgents: notImpl,
  create: notImpl,
  update: notImpl,
  unlock: notImpl,
};
