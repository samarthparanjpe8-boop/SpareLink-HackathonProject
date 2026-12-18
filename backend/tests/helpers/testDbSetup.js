const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { registerCoreTestModels } = require('./registerCoreTestModels');

let mongoServer;

async function startTestDb() {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'sparelink-test-secret-key-123456';
  delete process.env.GEMINI_API_KEY; // Force deterministic AI fallback in offline unit/integration tests

  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await registerCoreTestModels();
}

async function clearTestDb() {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

async function stopTestDb() {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
}

async function seedBaseEntities() {
  const User = mongoose.model('User');
  const Industry = mongoose.model('Industry');
  const FactoryProfile = mongoose.model('FactoryProfile');
  const SupplierProfile = mongoose.model('SupplierProfile');
  const SparePart = mongoose.model('SparePart');

  const agroIndustry = await Industry.create({
    name: 'Agriculture and Agro Processing',
    slug: 'agriculture-agro-processing',
    description: 'Grain milling and agro machinery',
    icon: 'Tractor',
    subcategories: ['Rice mills', 'Flour mills'],
    relevantMachinery: ['Rice Huller', 'Grain Elevator'],
    componentCategories: ['Conveyor belts', 'Bearings', 'Industrial motors'],
    isActive: true,
  });

  const pharmaIndustry = await Industry.create({
    name: 'Pharmaceutical Industry',
    slug: 'pharmaceutical-industry',
    description: 'Pharma cleanroom & processing',
    icon: 'FlaskConical',
    subcategories: ['Tablet manufacturing'],
    relevantMachinery: ['Tablet Press'],
    componentCategories: ['Stainless-steel valves', 'Pump seals'],
    isActive: true,
  });

  const [factoryUser1, factoryUser2, supplierUser1, supplierUser2] = await User.create([
    { name: 'Factory One', email: 'f1@example.com', phone: '9000000001', passwordHash: 'hashed-test-pw', role: 'factory', isActive: true },
    { name: 'Factory Two', email: 'f2@example.com', phone: '9000000002', passwordHash: 'hashed-test-pw', role: 'factory', isActive: true },
    { name: 'Supplier One', email: 's1@example.com', phone: '9000000003', passwordHash: 'hashed-test-pw', role: 'supplier', isActive: true },
    { name: 'Supplier Two', email: 's2@example.com', phone: '9000000004', passwordHash: 'hashed-test-pw', role: 'supplier', isActive: true },
  ]);

  const factory1 = await FactoryProfile.create({
    userId: factoryUser1._id,
    companyName: 'Test Agro Mills Pvt Ltd',
    industries: [agroIndustry._id],
    machinery: ['Rice Huller'],
    address: 'Plot 12 MIDC',
    city: 'Pune',
    state: 'Maharashtra',
    pinCode: '411001',
    location: { type: 'Point', coordinates: [73.8567, 18.5204] },
    procurementPreferences: { preferredRadiusKm: 100 },
  });

  const factory2 = await FactoryProfile.create({
    userId: factoryUser2._id,
    companyName: 'Test Pharma Labs Pvt Ltd',
    industries: [pharmaIndustry._id],
    machinery: ['Tablet Press'],
    address: 'Plot 45 Pharma Park',
    city: 'Hyderabad',
    state: 'Telangana',
    pinCode: '500001',
    location: { type: 'Point', coordinates: [78.4867, 17.385] },
    procurementPreferences: { preferredRadiusKm: 100 },
  });

  const supplier1 = await SupplierProfile.create({
    userId: supplierUser1._id,
    businessName: 'Test Pune Industrial Spares',
    supplierType: 'industry_specialised',
    industriesServed: [agroIndustry._id],
    componentCategories: ['Industrial motors', 'Conveyor belts'],
    brandsSupported: ['Siemens', 'SKF'],
    address: 'Bhosari MIDC',
    city: 'Pune',
    state: 'Maharashtra',
    pinCode: '411026',
    verificationStatus: 'verified',
    location: { type: 'Point', coordinates: [73.847, 18.6298] }, // ~12 km from factory1
  });

  const supplier2 = await SupplierProfile.create({
    userId: supplierUser2._id,
    businessName: 'Test Faraway Pharma Spares',
    supplierType: 'oem_supplier',
    industriesServed: [pharmaIndustry._id],
    componentCategories: ['Stainless-steel valves'],
    brandsSupported: ['Alfa Laval'],
    address: 'Okhla Phase 2',
    city: 'New Delhi',
    state: 'Delhi',
    pinCode: '110020',
    verificationStatus: 'verified',
    location: { type: 'Point', coordinates: [77.27, 28.5355] }, // >1100 km from factory1
  });

  const motorPart = await SparePart.create({
    supplierId: supplier1._id,
    name: '2 HP Agro Induction Motor',
    partNumber: 'MTR-2HP-AG',
    description: 'Heavy-duty 2 HP motor for agro grain elevators and rice hullers',
    industryIds: [agroIndustry._id],
    machineryCategories: ['Rice Huller', 'Grain Elevator'],
    componentCategory: 'Industrial motors',
    manufacturer: 'Siemens',
    price: 12000,
    availableQuantity: 20,
    lowStockThreshold: 5,
    minimumOrderQuantity: 1,
    condition: 'new',
    availabilityStatus: 'in_stock',
    isActive: true,
  });

  const beltPart = await SparePart.create({
    supplierId: supplier1._id,
    name: 'Conveyor Belt Roller 400mm',
    partNumber: 'CBR-400',
    description: 'High-grip conveyor roller for grain handling',
    industryIds: [agroIndustry._id],
    machineryCategories: ['Grain Elevator'],
    componentCategory: 'Conveyor belts',
    manufacturer: 'Fenner',
    price: 4000,
    availableQuantity: 3,
    lowStockThreshold: 5,
    minimumOrderQuantity: 1,
    condition: 'new',
    availabilityStatus: 'low_stock',
    isActive: true,
  });

  const pharmaValve = await SparePart.create({
    supplierId: supplier2._id,
    name: 'SS316 Sanitary Diaphragm Valve',
    partNumber: 'VAL-SS316-50',
    description: 'Pharma grade stainless steel valve',
    industryIds: [pharmaIndustry._id],
    machineryCategories: ['Tablet Press'],
    componentCategory: 'Stainless-steel valves',
    manufacturer: 'Alfa Laval',
    price: 18500,
    availableQuantity: 10,
    lowStockThreshold: 3,
    minimumOrderQuantity: 1,
    condition: 'new',
    availabilityStatus: 'in_stock',
    isActive: true,
  });

  return {
    industries: { agroIndustry, pharmaIndustry },
    users: { factoryUser1, factoryUser2, supplierUser1, supplierUser2 },
    profiles: { factory1, factory2, supplier1, supplier2 },
    parts: { motorPart, beltPart, pharmaValve },
  };
}

module.exports = {
  startTestDb,
  clearTestDb,
  stopTestDb,
  seedBaseEntities,
};
