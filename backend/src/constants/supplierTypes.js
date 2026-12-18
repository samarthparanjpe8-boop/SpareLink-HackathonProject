const SUPPLIER_TYPES = Object.freeze({
  GENERAL_DEALER: 'general_dealer',
  INDUSTRY_SPECIALISED: 'industry_specialised',
  OEM_SUPPLIER: 'oem_supplier',
  INDUSTRIAL_DISTRIBUTOR: 'industrial_distributor',
  AUTHORISED_DEALER: 'authorised_dealer',
  REPAIR_MAINTENANCE: 'repair_maintenance',
  REFURBISHED_USED: 'refurbished_used',
  CUSTOM_MANUFACTURING: 'custom_manufacturing',
});

const SUPPLIER_TYPE_METADATA = Object.freeze([
  {
    code: SUPPLIER_TYPES.GENERAL_DEALER,
    label: 'General Industrial Spare-Part Dealer',
    description: 'Sells cross-category industrial components (bearings, fasteners, motors, belts).',
  },
  {
    code: SUPPLIER_TYPES.INDUSTRY_SPECIALISED,
    label: 'Industry-Specialised Supplier',
    description: 'Deep catalog focused on 1-2 verticals (e.g., Agro milling spares, Pharma cleanroom spares).',
  },
  {
    code: SUPPLIER_TYPES.OEM_SUPPLIER,
    label: 'OEM Supplier',
    description: 'Supplies genuine Original Equipment Manufacturer parts.',
  },
  {
    code: SUPPLIER_TYPES.INDUSTRIAL_DISTRIBUTOR,
    label: 'Industrial Distributor',
    description: 'Multi-brand stockist distributing components from multiple global and regional manufacturers.',
  },
  {
    code: SUPPLIER_TYPES.AUTHORISED_DEALER,
    label: 'Authorised Dealer',
    description: 'Carries documented brand authorisation from specific manufacturers.',
  },
  {
    code: SUPPLIER_TYPES.REPAIR_MAINTENANCE,
    label: 'Repair & Maintenance Provider',
    description: 'Offers machinery repair, component replacement, servicing, and on-site installation.',
  },
  {
    code: SUPPLIER_TYPES.REFURBISHED_USED,
    label: 'Refurbished & Used Spare-Part Dealer',
    description: 'Supplies reconditioned or used industrial spare parts.',
  },
  {
    code: SUPPLIER_TYPES.CUSTOM_MANUFACTURING,
    label: 'Custom Manufacturing Supplier',
    description: 'Capabilities in CNC machining, custom fabrication, reverse engineering, and bespoke parts.',
  },
]);

const SUPPLIER_TYPE_LIST = Object.freeze(SUPPLIER_TYPE_METADATA.map((item) => item.code));

module.exports = {
  SUPPLIER_TYPES,
  SUPPLIER_TYPE_LIST,
  SUPPLIER_TYPE_METADATA,
};
