import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const dateFmt = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "long",
  day: "numeric",
  weekday: "long",
  hour: "2-digit",
  minute: "2-digit",
});

export default async function TicketPage({
  params,
}: {
  params: Promise<{ slug: string; code: string }>;
}) {
  const { slug, code } = await params;

  const registration = await prisma.registration.findUnique({
    where: { ticketCode: code },
    include: { event: true },
  });

  // code 必须与 slug 属于同一个活动，防止拿 A 活动的票去猜 B 活动
  if (!registration || registration.event.slug !== slug) {
    notFound();
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://127.0.0.1:3000";
  const qrDataUrl = await QRCode.toDataURL(
    `${appUrl}/e/${slug}/ticket/${registration.ticketCode}`,
    { margin: 1, width: 320, color: { dark: "#0f172a", light: "#ffffff" } },
  );

  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 text-center">
        <p className="text-xs font-medium tracking-widest text-emerald-400">
          报名成功
        </p>

        <h1 className="mt-3 text-2xl font-bold tracking-tight">
          {registration.event.title}
        </h1>

        <p className="mt-2 text-sm text-slate-400">
          {dateFmt.format(registration.event.startsAt)}
        </p>
        {registration.event.location && (
          <p className="text-sm text-slate-500">{registration.event.location}</p>
        )}

        <div className="mt-8 flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrDataUrl}
            alt="签到二维码"
            width={320}
            height={320}
            className="rounded-xl bg-white p-3"
          />
        </div>

        <p className="mt-6 text-sm text-slate-400">凭此码入场</p>
        <p className="mt-1 font-mono text-xs break-all text-slate-600">
          {registration.ticketCode}
        </p>

        <dl className="mt-8 space-y-1 border-t border-slate-800 pt-6 text-left text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-500">报名人</dt>
            <dd className="text-slate-200">{registration.name}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">邮箱</dt>
            <dd className="text-slate-200">{registration.email}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">状态</dt>
            <dd className="text-emerald-400">
              {registration.checkedInAt ? "已签到" : "未签到"}
            </dd>
          </div>
        </dl>
      </div>

      <p className="mt-6 text-center text-xs text-slate-600">
        请保存此页面链接，入场时出示二维码
      </p>

      <div className="mt-4 text-center">
        <Link href={`/e/${slug}`} className="text-sm text-slate-500 hover:text-slate-300">
          ← 返回活动
        </Link>
      </div>
    </main>
  );
}
