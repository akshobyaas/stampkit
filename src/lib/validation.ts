import { z } from "zod";

const hexColorSchema = z
  .string()
  .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Must be a valid hex color");

export const programDesignSchema = z.object({
  programType: z.enum(["stamp", "points", "punch"]).optional().default("stamp"),
  cardMode: z.enum(["digital", "print"]).optional().default("digital"),
  cardFont: z
    .enum(["modern", "editorial", "bold", "mono", "poster"])
    .optional()
    .default("modern"),
  cardSize: z.enum(["business", "cr80"]).optional().default("business"),
  customFontName: z
    .string()
    .trim()
    .max(60, "Font name is too long")
    .refine(
      (val) => val === "" || /^[A-Za-z0-9 ]{2,60}$/.test(val),
      "Use letters, numbers, and spaces for a Google Font name"
    )
    .optional()
    .default(""),
  businessName: z.string().trim().min(1, "Business name is required").max(60),
  tagline: z.string().trim().max(80).default(""),
  category: z.enum([
    "Cafe & Coffee",
    "Bakery & Dessert",
    "Salon & Beauty",
    "Barber Shop",
    "Fitness & Wellness",
    "Auto & Car Wash",
    "Food & Casual",
    "Pets & Grooming",
    "Retail & Books",
    "Boba & Juice",
  ]),
  logoDataUrl: z
    .string()
    .max(400_000, "Logo image is too large")
    .refine(
      (val) =>
        val === "" ||
        /^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(val),
      "Logo must be a valid PNG, JPG, or WebP image"
    )
    .nullable()
    .optional(),
  logoIcon: z.enum([
    "coffee",
    "star",
    "heart",
    "scissors",
    "cake",
    "car",
    "dumbbell",
    "sparkles",
    "leaf",
    "book",
    "pizza",
    "paw",
    "cup",
    "crown",
    "check",
    "flower",
    "flame",
    "ticket",
  ]),
  primaryColor: hexColorSchema,
  secondaryColor: hexColorSchema,
  accentColor: hexColorSchema,
  backgroundColor: hexColorSchema,
  textColor: hexColorSchema,
  pattern: z.enum([
    "solid",
    "dots",
    "grid",
    "diagonal",
    "waves",
    "gradient",
    "kraft",
    "checker",
    "barber",
    "frame",
    "confetti",
    "trail",
  ]),
  stampIcon: z.enum([
    "coffee",
    "star",
    "heart",
    "scissors",
    "cake",
    "car",
    "dumbbell",
    "sparkles",
    "leaf",
    "book",
    "pizza",
    "paw",
    "cup",
    "crown",
    "check",
    "flower",
    "flame",
    "ticket",
  ]),
  stampShape: z.enum([
    "circle",
    "rounded",
    "badge",
    "pill",
    "scallop",
    "heart",
    "outline",
  ]),
  stampsRequired: z.number().int().min(4).max(15),
  pointsPerUnit: z.number().int().min(1).max(100).optional().default(10),
  unitLabel: z.string().trim().max(20).optional().default("$1"),
  targetPoints: z.number().int().min(20).max(1000).optional().default(100),
  rewardTitle: z.string().trim().min(1, "Reward title is required").max(60),
  rewardSubtitle: z.string().trim().max(80).default(""),
  frontFooterText: z.string().trim().max(80).default(""),
  backHeadline: z.string().trim().max(60).default(""),
  address: z.string().trim().max(120).default(""),
  phone: z.string().trim().max(40).default(""),
  website: z.string().trim().max(80).default(""),
  instagram: z.string().trim().max(50).default(""),
  terms: z.string().trim().max(300).default(""),
  includeQrOnBack: z.boolean().default(true),
  googleReviewUrl: z
    .string()
    .trim()
    .max(240, "Review URL is too long")
    .refine(
      (val) => val === "" || /^https?:\/\/.+/.test(val),
      "Enter a valid https:// Google Review link"
    )
    .optional()
    .default(""),
  doubleStampDay: z
    .enum(["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])
    .optional()
    .default(""),
  referralBonus: z.boolean().optional().default(false),
  expiryDate: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^\d{4}-\d{2}-\d{2}$/.test(val),
      "Use YYYY-MM-DD date format"
    )
    .optional()
    .default(""),
  staffPin: z
    .string()
    .regex(/^\d{4}$/, "Staff PIN must be exactly 4 digits")
    .optional()
    .or(z.literal("")),
});

export const createCardSchema = z.object({
  programId: z.string().min(1),
  customerName: z.string().trim().min(1, "Your name is required").max(60),
  customerPhone: z.string().trim().max(30).optional().default(""),
  customerEmail: z.string().trim().max(100).optional().default(""),
});

export const stampActionSchema = z.object({
  amount: z.number().int().min(1).max(500).default(1),
  note: z.string().trim().max(100).optional(),
  staffPin: z.string().optional(),
});

export const redeemActionSchema = z.object({
  note: z.string().trim().max(100).optional(),
  staffPin: z.string().optional(),
});

export const createBatchSchema = z.object({
  label: z.string().trim().max(60).optional().default(""),
  count: z.number().int().min(1).max(60),
  paperSize: z.enum(["a4", "letter"]).default("a4"),
});

export const claimCardSchema = z.object({
  customerName: z.string().trim().min(1, "Your name is required").max(60),
  customerPhone: z.string().trim().max(30).optional().default(""),
  customerEmail: z.string().trim().max(100).optional().default(""),
});

export const lookupCardSchema = z.object({
  programId: z.string().min(1),
  phone: z.string().trim().min(10, "Enter your full 10-digit phone number").max(30),
});

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Your name is required").max(60),
  email: z.string().trim().email("Enter a valid email address").max(120),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(120),
  password: z.string().min(1, "Password is required").max(100),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(120),
});

export const resetPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(120),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code from your email"),
  newPassword: z
    .string()
    .min(6, "New password must be at least 6 characters")
    .max(100),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password").max(100),
  newPassword: z
    .string()
    .min(6, "New password must be at least 6 characters")
    .max(100),
});

export const requestEmailChangeSchema = z.object({
  newEmail: z.string().trim().email("Enter a valid new email address").max(120),
  currentPassword: z.string().min(1, "Enter your current password").max(100),
});

export const confirmEmailChangeSchema = z.object({
  newEmail: z.string().trim().email("Enter a valid new email address").max(120),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code from your email"),
});
