export type ProgramType = "stamp" | "points" | "punch";

export type CardFontId = "modern" | "editorial" | "bold" | "mono" | "poster";

export type CardSizeId = "business" | "cr80";

export type CardMode = "digital" | "print";

export type StampIconId =
  | "coffee"
  | "star"
  | "heart"
  | "scissors"
  | "cake"
  | "car"
  | "dumbbell"
  | "sparkles"
  | "leaf"
  | "book"
  | "pizza"
  | "paw"
  | "cup"
  | "crown"
  | "check"
  | "flower"
  | "flame"
  | "ticket";

export type StampShape =
  | "circle"
  | "rounded"
  | "badge"
  | "pill"
  | "scallop"
  | "heart"
  | "outline";

export type BackgroundPattern =
  | "solid"
  | "dots"
  | "grid"
  | "diagonal"
  | "waves"
  | "gradient"
  | "kraft"
  | "checker"
  | "barber"
  | "frame"
  | "confetti"
  | "trail";

export type BusinessCategory =
  | "Cafe & Coffee"
  | "Bakery & Dessert"
  | "Salon & Beauty"
  | "Barber Shop"
  | "Fitness & Wellness"
  | "Auto & Car Wash"
  | "Food & Casual"
  | "Pets & Grooming"
  | "Retail & Books"
  | "Boba & Juice";

export interface ProgramDesign {
  programType?: ProgramType;
  cardMode?: CardMode;
  cardFont?: CardFontId;
  cardSize?: CardSizeId;
  customFontName?: string;
  businessName: string;
  tagline: string;
  category: BusinessCategory;
  logoDataUrl?: string | null;
  logoIcon: StampIconId;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  pattern: BackgroundPattern;
  stampIcon: StampIconId;
  stampShape: StampShape;
  stampsRequired: number;
  pointsPerUnit?: number;
  unitLabel?: string;
  targetPoints?: number;
  rewardTitle: string;
  rewardSubtitle: string;
  frontFooterText: string;
  backHeadline: string;
  address: string;
  phone: string;
  website: string;
  instagram: string;
  terms: string;
  includeQrOnBack: boolean;
  googleReviewUrl?: string;
  doubleStampDay?: string;
  referralBonus?: boolean;
  expiryDate?: string;
}

export interface CardTemplate {
  id: string;
  name: string;
  category: BusinessCategory;
  description: string;
  badge?: string;
  design: ProgramDesign;
}

export interface MerchantUser {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface Program extends ProgramDesign {
  id: string;
  slug: string;
  ownerId?: string | null;
  staffPinHash?: string | null;
  hasStaffPin: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublicProgram extends Omit<Program, "staffPinHash"> {
  stats?: {
    memberCount: number;
    unclaimedCount: number;
    totalStamps: number;
    totalRedemptions: number;
  };
}

export interface PrintBatch {
  id: string;
  programId: string;
  label: string;
  count: number;
  paperSize: "a4" | "letter";
  createdAt: string;
}

export interface PrintBatchSummary extends PrintBatch {
  claimedCount: number;
  unclaimedCount: number;
  stampedCount: number;
}

export interface CustomerCard {
  id: string;
  token: string;
  shortCode: string;
  programId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  stamps: number;
  lifetimeStamps: number;
  rewardsRedeemed: number;
  source?: "digital" | "print";
  isClaimed?: boolean;
  batchId?: string | null;
  claimedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type StampEventType = "join" | "claim" | "stamp" | "redeem" | "reset";

export interface StampEvent {
  id: string;
  programId: string;
  cardId: string;
  customerName: string;
  shortCode: string;
  type: StampEventType;
  delta: number;
  note?: string;
  createdAt: string;
}

export type OtpPurpose = "password_reset" | "email_change";

export interface OtpRecord {
  id: string;
  userId: string;
  purpose: OtpPurpose;
  targetEmail: string;
  salt: string;
  codeHash: string;
  expiresAt: string;
  attempts: number;
  createdAt: string;
}

export interface DatabaseSchema {
  programs: Program[];
  cards: CustomerCard[];
  events: StampEvent[];
  batches?: PrintBatch[];
  users?: MerchantUser[];
  otps?: OtpRecord[];
}
