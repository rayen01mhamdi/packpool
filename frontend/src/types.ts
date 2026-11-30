export type PlatformRole = "BUSINESS_USER" | "FACTORY_MANAGER" | "ADMIN";
export type BrandRole = "BUSINESS_OWNER" | "BUSINESS_MEMBER";
export type BrandStatus = "ACTIVE" | "SUSPENDED";
export type VerificationStatus = "PENDING" | "VERIFIED" | "REJECTED" | "SUSPENDED";
export type ProductType = "LABEL" | "PAPER_BAG" | "CARDBOARD_PACKAGING" | "PRODUCT_BOX" | "OTHER";
export type CapabilityOptionType = "MATERIAL" | "PRINTING_TECHNOLOGY" | "FINISH" | "ADHESIVE_TYPE" | "CUTTING_TYPE";
export type PoolStatus =
  | "OPEN"
  | "PENDING_FACTORY_APPROVAL"
  | "READY_TO_LOCK"
  | "LOCKED"
  | "IN_PRODUCTION"
  | "COMPLETED"
  | "EXPIRED"
  | "CANCELLED";

export interface Account {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  platformRole: PlatformRole;
  enabled: boolean;
}

export interface BrandMember {
  id: string;
  email: string;
  fullName: string;
  role: BrandRole;
}

export interface Brand {
  id: string;
  name: string;
  legalName: string | null;
  taxId: string | null;
  contactEmail: string;
  contactPhone: string | null;
  addressLine: string | null;
  city: string | null;
  countryCode: string;
  status: BrandStatus;
  members: BrandMember[];
}

export interface Capability {
  id: string;
  productType: ProductType;
  minQuantity: number;
  maxQuantity: number;
  minWidthMm: number | null;
  maxWidthMm: number | null;
  minHeightMm: number | null;
  maxHeightMm: number | null;
  notes: string | null;
  options: CapabilityOption[];
}

export interface CapabilityOption {
  optionType: CapabilityOptionType;
  optionValue: string;
}

export interface Factory {
  id: string;
  name: string;
  legalName: string | null;
  taxId: string | null;
  contactEmail: string;
  contactPhone: string | null;
  city: string | null;
  countryCode: string;
  verificationStatus: VerificationStatus;
  setupConstraints: string | null;
  capabilities: Capability[];
}

export interface ProductionSpec {
  id: string;
  productType: ProductType;
  material: string;
  widthMm: number;
  heightMm: number;
  depthMm: number | null;
  thicknessMm: number | null;
  printingTechnology: string;
  finish: string;
  adhesiveType: string | null;
  cuttingType: string | null;
  colorRequirements: string | null;
  attributesJson: string;
  specHash: string;
}

export interface PricingTier {
  minQuantity: number;
  maxQuantity: number | null;
  factoryUnitCost: number;
  marginRate: number;
  customerUnitPrice: number;
}

export interface PoolTransition {
  fromStatus: PoolStatus | null;
  toStatus: PoolStatus;
  actorName: string | null;
  reason: string | null;
  createdAt: string;
}

export interface PoolBatch {
  id: string;
  status: PoolStatus;
  factoryApprovalStatus: "PENDING" | "APPROVED" | "REJECTED";
  productionSpec: ProductionSpec;
  factory: Factory;
  targetQuantity: number;
  maxQuantity: number;
  currentQuantity: number;
  currency: string;
  setupCost: number;
  deadline: string;
  pricingTiers: PricingTier[];
  transitions: PoolTransition[];
}

export interface AdminDashboard {
  userCount: number;
  brandCount: number;
  factoryCount: number;
  poolCount: number;
  pendingFactories: number;
}

export interface WorkspaceData {
  brands: Brand[];
  factories: Factory[];
  productionSpecs: ProductionSpec[];
  pools: PoolBatch[];
  adminDashboard?: AdminDashboard;
  users?: Account[];
}
