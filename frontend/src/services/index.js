/**
 * Single entry point for data access. Pages and components import from
 * here — never call fetch directly. Swapping in another backend adapter
 * is confined to these service modules.
 */
export * as authService from "./auth.service";
export * as industryService from "./industry.service";
export * as supplierService from "./supplier.service";
export * as factoryService from "./factory.service";
export * as partService from "./part.service";
export * as requestService from "./request.service";
export * as transactionService from "./transaction.service";
export * as analyticsService from "./analytics.service";
export * as aiService from "./ai.service";
export * as notificationService from "./notification.service";
export * as sparebucksService from "./sparebucks.service";
