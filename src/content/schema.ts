import { z } from 'zod'
import { FOLDER_IDS } from '../config/buildings.ts'

const yearMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'expected YYYY-MM')
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'expected kebab-case')
const folders = z.array(z.enum(FOLDER_IDS)).min(1)
const status = z.enum(['active', 'done', 'archived'])
const links = z.record(z.string(), z.url()).default({})

const cover = {
  cover: z.string().startsWith('/media/').optional(),
  coverAlt: z.string().optional(),
  coverCaption: z.string().optional(), // shown under the image, e.g. to say it is an illustration
}

export const projectSchema = z
  .object({
    title: z.string().min(1),
    slug,
    summary: z.string().min(1),
    buildings: folders,
    status,
    date: yearMonth.optional(),
    end: yearMonth.optional(),
    team: z.boolean().default(false),
    role: z.string().optional(),
    tags: z.array(z.string()).default([]),
    ...cover,
    links,
    featured: z.boolean().default(false),
  })
  .strict()
  .refine((p) => !p.team || p.role, { message: "team projects must state Chris's role", path: ['role'] })

export const experienceSchema = z
  .object({
    title: z.string().min(1),
    slug,
    org: z.string().min(1),
    summary: z.string().min(1),
    advisor: z.string().optional(),
    buildings: folders,
    status,
    start: yearMonth,
    end: yearMonth.optional(),
    dateLabel: z.string().optional(), // overrides the formatted date range, e.g. "Fall 2026–now"
    tags: z.array(z.string()).default([]),
    ...cover,
    links,
  })
  .strict()

export const certificationsSchema = z
  .object({
    items: z.array(z.object({ name: z.string(), issuer: z.string(), date: yearMonth }).strict()).min(1),
  })
  .strict()

export const nowSchema = z.object({ updated: yearMonth }).strict()

export const profileSchema = z
  .object({
    name: z.string(),
    preferredName: z.string(),
    headline: z.string(),
    email: z.email(),
    location: z.string(),
    photo: z.string().startsWith('/media/').optional(),
    links,
    education: z.array(
      z
        .object({
          degree: z.string(),
          school: z.string(),
          end: yearMonth,
          expected: z.boolean().default(false),
          gpa: z.string().optional(),
        })
        .strict(),
    ),
    skills: z.record(z.string(), z.array(z.string())),
    community: z.array(z.string()).default([]),
  })
  .strict()

export type Project = z.infer<typeof projectSchema> & { body: string }
export type Experience = z.infer<typeof experienceSchema> & { body: string }
export type Certification = z.infer<typeof certificationsSchema>['items'][number]
export type Now = z.infer<typeof nowSchema> & { body: string }
export type Profile = z.infer<typeof profileSchema> & { body: string }
