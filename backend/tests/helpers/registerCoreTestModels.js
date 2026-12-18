const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

/**
 * Loads Part 1's real Mongoose models when present, or registers minimal
 * fallback schemas in isolated pre-merge test runs.
 */
async function registerCoreTestModels() {
  const coreModelsDir = path.resolve(__dirname, '../../src/models');
  const coreModelNames = ['User', 'Industry', 'FactoryProfile', 'SupplierProfile', 'SparePart'];

  const allCoreModelsExist = coreModelNames.every((name) =>
    fs.existsSync(path.join(coreModelsDir, `${name}.js`))
  );

  if (allCoreModelsExist) {
    for (const name of coreModelNames) {
      // eslint-disable-next-line global-require, import/no-dynamic-require
      require(path.join(coreModelsDir, `${name}.js`));
    }
    await mongoose.model('SupplierProfile').init();
    await mongoose.model('FactoryProfile').init();
    return;
  }

  if (!mongoose.models.User) {
    mongoose.model(
      'User',
      new mongoose.Schema(
        {
          name: String,
          email: { type: String, unique: true },
          phone: String,
          passwordHash: String,
          role: { type: String, enum: ['factory', 'supplier', 'admin'] },
          isActive: { type: Boolean, default: true },
        },
        { timestamps: true }
      )
    );
  }

  if (!mongoose.models.Industry) {
    mongoose.model(
      'Industry',
      new mongoose.Schema({
        name: String,
        slug: String,
        description: String,
        icon: String,
        subcategories: [String],
        relevantMachinery: [String],
        componentCategories: [String],
        isActive: { type: Boolean, default: true },
      })
    );
  }

  if (!mongoose.models.FactoryProfile) {
    const factorySchema = new mongoose.Schema({
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      companyName: String,
      industries: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Industry' }],
      machinery: [String],
      address: String,
      city: String,
      state: String,
      pinCode: String,
      location: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], default: [0, 0] },
      },
      procurementPreferences: {
        preferredRadiusKm: Number,
      },
    });
    factorySchema.index({ location: '2dsphere' });
    mongoose.model('FactoryProfile', factorySchema);
  }

  if (!mongoose.models.SupplierProfile) {
    const supplierSchema = new mongoose.Schema({
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      businessName: String,
      supplierType: String,
      industriesServed: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Industry' }],
      componentCategories: [String],
      brandsSupported: [String],
      servicesOffered: [String],
      address: String,
      city: String,
      state: String,
      pinCode: String,
      verificationStatus: { type: String, default: 'verified' },
      location: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], default: [0, 0] },
      },
    });
    supplierSchema.index({ location: '2dsphere' });
    mongoose.model('SupplierProfile', supplierSchema);
  }

  if (!mongoose.models.SparePart) {
    mongoose.model(
      'SparePart',
      new mongoose.Schema({
        supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'SupplierProfile' },
        name: String,
        partNumber: String,
        description: String,
        industryIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Industry' }],
        machineryCategories: [String],
        componentCategory: String,
        manufacturer: String,
        price: Number,
        currency: { type: String, default: 'INR' },
        availableQuantity: Number,
        lowStockThreshold: { type: Number, default: 5 },
        minimumOrderQuantity: { type: Number, default: 1 },
        condition: { type: String, default: 'new' },
        availabilityStatus: { type: String, default: 'in_stock' },
        isActive: { type: Boolean, default: true },
      })
    );
  }

  await mongoose.model('SupplierProfile').init();
  await mongoose.model('FactoryProfile').init();
}

module.exports = { registerCoreTestModels };
