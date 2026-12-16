export const STAFF_ROLES = ['ADMIN', 'UNDERWRITER', 'CASHIER', 'CLAIMS_OFFICER'];

export const scopeService = {
  policyScope(user, alias = 'p') {
    if (!user) return { clause: '1=0', params: [] };
    if (STAFF_ROLES.includes(user.role)) return { clause: '1=1', params: [] };
    if (user.role === 'AGENT') {
      return { clause: `${alias}.agentId = ?`, params: [user.id] };
    }
    if (user.role === 'CUSTOMER') {
      return {
        clause: `EXISTS (SELECT 1 FROM proposers prp_scope WHERE prp_scope.id = ${alias}.proposerId AND prp_scope.userId = ?)`,
        params: [user.id],
      };
    }
    return { clause: '1=0', params: [] };
  },

  proposalScope(user, alias = 'pr') {
    if (!user) return { clause: '1=0', params: [] };
    if (['ADMIN', 'UNDERWRITER', 'CASHIER'].includes(user.role)) return { clause: '1=1', params: [] };
    if (user.role === 'AGENT') {
      return { clause: `${alias}.agentId = ?`, params: [user.id] };
    }
    if (user.role === 'CUSTOMER') {
      return {
        clause: `EXISTS (SELECT 1 FROM proposers prp_scope WHERE prp_scope.id = ${alias}.proposerId AND prp_scope.userId = ?)`,
        params: [user.id],
      };
    }
    return { clause: '1=0', params: [] };
  },

  proposerScope(user, alias = 'prp') {
    if (!user) return { clause: '1=0', params: [] };
    if (STAFF_ROLES.includes(user.role)) return { clause: '1=1', params: [] };
    if (user.role === 'AGENT') {
      return { clause: `${alias}.agentId = ?`, params: [user.id] };
    }
    if (user.role === 'CUSTOMER') {
      return { clause: `${alias}.userId = ?`, params: [user.id] };
    }
    return { clause: '1=0', params: [] };
  },
};
