import { z } from 'zod';
import { ITEM_CATEGORIES } from '../models/Report';

export const registerSchema = z.object({
  collegeCode: z.string().trim().min(3).max(24),
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(140),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  department: z.string().trim().max(100).optional(),
  campusIdNumber: z.string().trim().max(40).optional(),
  phone: z.string().trim().max(24).optional()
});

export const collegeLoginSchema = z.object({
  collegeSlug: z.string().trim().min(2).max(80).optional(),
  collegeCode: z.string().trim().min(3).max(24).optional(),
  email: z.string().trim().email(),
  password: z.string().min(1)
}).refine((data) => Boolean(data.collegeSlug || data.collegeCode), {
  message: 'Either collegeSlug or collegeCode is required'
});

export const platformLoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1)
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  department: z.string().trim().max(100).optional(),
  campusIdNumber: z.string().trim().max(40).optional(),
  phone: z.string().trim().max(24).optional()
});

export const forgotPasswordSchema = z.object({
  collegeCode: z.string().trim().min(3).max(24),
  email: z.string().trim().email()
});

export const resetPasswordSchema = z.object({
  collegeCode: z.string().trim().min(3).max(24),
  email: z.string().trim().email(),
  token: z.string().trim().min(16),
  newPassword: z.string().min(8).max(128)
});

export const createCollegeSchema = z.object({
  name: z.string().trim().min(2).max(140),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  collegeCode: z.string().trim().toUpperCase().min(3).max(24),
  emailDomains: z.array(z.string().trim().toLowerCase()).optional().default([]),
  logoUrl: z.string().trim().url().optional().nullable(),
  registrationPolicy: z.enum(['OPEN_CODE', 'DOMAIN_RESTRICTED', 'ADMIN_APPROVAL']).optional().default('OPEN_CODE'),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'PENDING']).optional().default('ACTIVE'),
  campusInfo: z
    .object({
      city: z.string().trim().optional(),
      state: z.string().trim().optional(),
      address: z.string().trim().optional(),
      lostAndFoundDesk: z.string().trim().optional(),
      supportEmail: z.string().trim().email().optional().or(z.literal('')),
      description: z.string().trim().max(500).optional()
    })
    .optional(),
  adminUser: z
    .object({
      name: z.string().trim().min(2).max(100),
      email: z.string().trim().email(),
      password: z.string().min(8).max(128)
    })
    .optional()
});

export const updateCollegeProfileSchema = z.object({
  name: z.string().trim().min(2).max(140).optional(),
  emailDomains: z.array(z.string().trim().toLowerCase()).optional(),
  registrationPolicy: z.enum(['OPEN_CODE', 'DOMAIN_RESTRICTED', 'ADMIN_APPROVAL']).optional(),
  campusInfo: z
    .object({
      city: z.string().trim().optional(),
      state: z.string().trim().optional(),
      address: z.string().trim().optional(),
      lostAndFoundDesk: z.string().trim().optional(),
      supportEmail: z.string().trim().optional(),
      description: z.string().trim().max(500).optional()
    })
    .optional()
});

export const createLocationSchema = z.object({
  campusName: z.string().trim().min(2).max(100),
  building: z.string().trim().min(1).max(100),
  area: z.string().trim().max(100).optional().nullable(),
  parentLocationId: z.string().trim().optional().nullable()
});

export const createReportSchema = z.object({
  type: z.enum(['LOST', 'FOUND']),
  item: z.object({
    name: z.string().trim().min(2).max(140),
    category: z.enum(ITEM_CATEGORIES),
    colour: z.string().trim().max(40).optional().nullable(),
    brand: z.string().trim().max(60).optional().nullable(),
    model: z.string().trim().max(60).optional().nullable(),
    description: z.string().trim().min(5).max(1200),
    tags: z.array(z.string().trim().max(30)).max(12).optional().default([])
  }),
  locationId: z.string().trim().min(12),
  eventDate: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid eventDate'),
  privateVerification: z
    .object({
      description: z.string().trim().max(600).optional().nullable()
    })
    .optional(),
  onBehalfOfSecurity: z.boolean().optional()
});

export const updateReportSchema = z.object({
  item: z
    .object({
      name: z.string().trim().min(2).max(140).optional(),
      category: z.enum(ITEM_CATEGORIES).optional(),
      colour: z.string().trim().max(40).optional().nullable(),
      brand: z.string().trim().max(60).optional().nullable(),
      model: z.string().trim().max(60).optional().nullable(),
      description: z.string().trim().min(5).max(1200).optional(),
      tags: z.array(z.string().trim().max(30)).max(12).optional()
    })
    .optional(),
  locationId: z.string().trim().min(12).optional(),
  eventDate: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid eventDate')
    .optional(),
  privateVerification: z
    .object({
      description: z.string().trim().max(600).optional().nullable()
    })
    .optional()
});

export const createClaimSchema = z.object({
  matchId: z.string().trim().optional().nullable(),
  lostReportId: z.string().trim().optional().nullable(),
  foundReportId: z.string().trim().min(12),
  proofDescription: z.string().trim().min(10, 'Please provide at least 10 characters of ownership proof').max(1200)
});

export const reviewClaimSchema = z.object({
  decision: z.enum(['UNDER_REVIEW', 'APPROVED', 'REJECTED']),
  reviewNotes: z.string().trim().max(600).optional()
});

export const completeClaimSchema = z.object({
  handoverNotes: z.string().trim().max(600).optional()
});
