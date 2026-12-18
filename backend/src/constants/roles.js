const ROLES = Object.freeze({
  FACTORY: 'factory',
  SUPPLIER: 'supplier',
  ADMIN: 'admin',
});

const ROLE_LIST = Object.freeze(Object.values(ROLES));

module.exports = {
  ROLES,
  ROLE_LIST,
};
