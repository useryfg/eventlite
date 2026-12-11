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
