import { z } from 'zod';

export const StatusSchema = z.enum(['active', 'hidden']);
export type Status = z.infer<typeof StatusSchema>;

export const CategoryIdSchema = z
  .string()
  .regex(/^[a-z0-9]+(_[a-z0-9]+)*$/, '分类 ID 必须为 snake_case（小写字母、数字、下划线）');

export const ItemIdSchema = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, '工具 ID 必须为 kebab-case（小写字母、数字、连字符）');

export const IsoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, '日期格式必须为 YYYY-MM-DD');

export const IconFilenameSchema = z
  .string()
  .regex(/^[a-z0-9][a-z0-9._-]*\.webp$/, '图标文件名必须为小写 .webp 文件名（如 openai.webp）');

export const SiteConfigSchema = z.object({
  title: z.string().min(1),
  subtitle: z.string().min(1),
  description: z.string().min(1),
  keywords: z.array(z.string().min(1)),
  siteUrl: z.url(),
  author: z.string().min(1),
  githubUrl: z.url(),
  contactEmail: z.string().default(''),
  utm: z.object({
    enabled: z.boolean(),
    source: z.string().min(1),
  }),
  adsense: z.object({
    enabled: z.boolean(),
    clientId: z.string(),
    slots: z.object({
      topBanner: z.string(),
      midList: z.string(),
    }),
  }),
  analytics: z.object({
    ga4Id: z.string(),
    baiduId: z.string(),
  }),
});
export type SiteConfig = z.infer<typeof SiteConfigSchema>;

export const TagsSchema = z.array(z.string().min(1));
export type TagsConfig = z.infer<typeof TagsSchema>;

export const CategorySchema = z.object({
  id: CategoryIdSchema,
  name: z.string().min(1),
  description: z.string().min(1),
  status: StatusSchema,
});
export type Category = z.infer<typeof CategorySchema>;

export const CategoriesSchema = z.array(CategorySchema);

export const ItemSchema = z.object({
  id: ItemIdSchema,
  categoryId: CategoryIdSchema,
  name: z.string().min(1),
  company: z.string().default(''),
  description: z.string().default(''),
  url: z
    .url('URL 格式不合法')
    .refine((u) => u.startsWith('http://') || u.startsWith('https://'), 'URL 必须以 http:// 或 https:// 开头'),
  icon: IconFilenameSchema,
  features: z.array(z.string().min(1)).default([]),
  status: StatusSchema,
  addedAt: IsoDateSchema.optional(),
  updatedAt: IsoDateSchema.optional(),
});
export type Item = z.infer<typeof ItemSchema>;

export const ItemsSchema = z.array(ItemSchema);
