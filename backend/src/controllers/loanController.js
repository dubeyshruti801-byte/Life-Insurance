const notImpl = (_req, res) =>
  res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not implemented yet.', fields: {} } });

export const loanController = {
  eligibility: notImpl,
  create: notImpl,
  list: notImpl,
  getById: notImpl,
  decide: notImpl,
  repay: notImpl,
};
