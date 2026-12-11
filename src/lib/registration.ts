import { prisma } from "@/lib/db";
import type { RegisterInput } from "@/lib/validation";

export type RegisterErrorCode =
  | "NOT_FOUND"
  | "NOT_OPEN"
  | "STARTED"
  | "FULL"
  | "DUPLICATE";

export class RegisterError extends Error {
  constructor(
    public readonly code: RegisterErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "RegisterError";
  }
}

export interface RegisterResult {
  id: string;
  ticketCode: string;
}

function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: unknown }).code === "P2002"
  );
}

/**
 * 报名核心逻辑。
 *
 * 并发安全的关键：在事务里先 `SELECT ... FOR UPDATE` 把活动行锁住，
 * 再数已报名人数、再插入。后到的事务会阻塞在行锁上，等前一个提交后
 * 重新读取最新计数，因此不可能出现「都看到还剩 1 个，然后都插进去」。
 *
 * 第二道防线是数据库唯一约束 (event_id, email)，负责挡住重复报名；
 * 即使并发下两个请求同时通过了计数检查，邮箱重复的那个也会被约束拒绝。
 */
export async function registerForEvent(
  slug: string,
  input: RegisterInput,
): Promise<RegisterResult> {
  const ticketCode = crypto.randomUUID();

  try {
    const reg = await prisma.$transaction(
      async (tx) => {
        const rows = await tx.$queryRaw<
          Array<{ id: string; capacity: number; status: string; starts_at: Date }>
        >`
          SELECT id, capacity, status, starts_at
          FROM "events"
          WHERE slug = ${slug}
          FOR UPDATE
        `;

        const event = rows[0];
        if (!event) {
          throw new RegisterError("NOT_FOUND", "活动不存在");
        }
        if (event.status !== "PUBLISHED") {
          throw new RegisterError("NOT_OPEN", "活动未开放报名");
        }
        if (new Date(event.starts_at).getTime() <= Date.now()) {
          throw new RegisterError("STARTED", "活动已开始，报名已关闭");
        }

        const taken = await tx.registration.count({
          where: { eventId: event.id, status: "CONFIRMED" },
        });
        if (taken >= event.capacity) {
          throw new RegisterError("FULL", "名额已满");
        }

        return tx.registration.create({
          data: {
            eventId: event.id,
            name: input.name,
            email: input.email,
            phone: input.phone,
            ticketCode,
          },
          select: { id: true, ticketCode: true },
        });
      },
      // 并发高时事务要排队等锁，给足超时
      { maxWait: 10_000, timeout: 15_000 },
    );

    return reg;
  } catch (err) {
    if (err instanceof RegisterError) throw err;
    if (isUniqueViolation(err)) {
      throw new RegisterError("DUPLICATE", "该邮箱已报名此活动");
    }
    throw err;
  }
}
