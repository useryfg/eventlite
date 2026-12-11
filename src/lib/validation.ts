import { z } from "zod";

/**
 * 报名表单校验。
 * 邮箱先 trim + 转小写，保证 zhangsan@x.com 与 ZhangSan@X.com 被视为同一个人。
 */
export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "请填写姓名")
    .max(50, "姓名过长"),

  email: z
    .string()
    .trim()
    .min(5, "请填写邮箱")
    .max(200, "邮箱过长")
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "邮箱格式不正确")
    .transform((v) => v.toLowerCase()),

  phone: z
    .string()
    .trim()
    .max(30, "手机号过长")
    .optional()
    .default(""),
});

export type RegisterInput = z.infer<typeof registerSchema>;

/** 登录表单 */
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "请填写邮箱")
    .transform((v) => v.toLowerCase()),
  password: z.string().min(1, "请填写密码").max(200),
});

export type LoginInput = z.infer<typeof loginSchema>;

/** 新建 / 编辑活动 */
export const createEventSchema = z.object({
  title: z.string().trim().min(1, "请填写活动名称").max(100, "名称过长"),

  description: z.string().trim().max(2000, "描述过长").optional().default(""),

  location: z.string().trim().max(200, "地点过长").optional().default(""),

  // 前端传 ISO 8601 字符串（已含时区），服务端一律按 UTC 存
  startsAt: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), "开始时间格式不正确")
    .transform((v) => new Date(v)),

  capacity: z.coerce
    .number()
    .int("名额必须是整数")
    .min(1, "名额至少 1 人")
    .max(10000, "名额过多"),

  status: z.enum(["DRAFT", "PUBLISHED"]).optional().default("PUBLISHED"),

  // 留空则自动生成
  slug: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine(
      (v) => v === "" || /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(v),
      "链接标识只能用小写字母、数字和连字符，3–40 位",
    ),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
