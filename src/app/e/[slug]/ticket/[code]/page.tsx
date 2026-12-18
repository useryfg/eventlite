import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { prisma } from "@/lib/db";
import { Brand } from "@/components/brand";
import {
  ArrowLeftIcon,
  CalendarIcon,
  CheckCircleIcon,
  MapPinIcon,
  TicketIcon,
} from "@/components/icons";
import { formatFullDateTime } from "@/lib/presentation";

export const dynamic = "force-dynamic";
export const metadata = { title: "电子票" };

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
    { margin: 1, width: 320, color: { dark: "#0f2a24", light: "#ffffff" } },
  );

  const checkedIn = Boolean(registration.checkedInAt);

  return (
    <div className="min-h-screen bg-[#f5f6f2]">
      <header className="border-b border-slate-900/5 bg-white/70">
        <div className="mx-auto flex h-16 max-w-lg items-center justify-between px-4">
          <Brand />
          <Link
            href={`/e/${slug}`}
            className="text-sm text-slate-500 transition hover:text-slate-900"
          >
            活动详情
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 py-8 sm:px-6 sm:py-12">
        <div className="animate-fade-up mb-6 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3.5 py-1.5 text-xs font-medium text-brand-700 ring-1 ring-brand-600/10">
            <CheckCircleIcon className="h-3.5 w-3.5" />
            报名成功 · 请保存本页面
          </span>
        </div>

        {/* 电子票 */}
        <div className="animate-fade-up overflow-hidden rounded-[28px] bg-white shadow-lift ring-1 ring-slate-900/5">
          {/* 票头 */}
          <div className="relative overflow-hidden bg-brand-950 px-6 pb-7 pt-6 text-white sm:px-8">
            <div className="pointer-events-none absolute inset-0" aria-hidden>
              <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-brand-500/25 blur-2xl" />
              <div className="absolute -bottom-24 -left-10 h-48 w-48 rounded-full bg-amber-400/10 blur-2xl" />
              <div className="absolute right-8 top-6 h-24 w-24 rounded-full border border-white/10" />
            </div>

            <div className="relative flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.22em] text-white/55">
              <span>电子票 · E-Ticket</span>
              <TicketIcon className="h-4 w-4" />
            </div>

            <h1 className="relative mt-4 font-serif text-2xl font-bold leading-snug sm:text-[28px]">
              {registration.event.title}
            </h1>

            <div className="relative mt-3 space-y-1.5 text-sm text-brand-100/85">
              <p className="flex items-center gap-2">
                <CalendarIcon className="h-4 w-4 shrink-0 text-brand-300" />
                {formatFullDateTime(registration.event.startsAt)}
              </p>
              <p className="flex items-center gap-2">
                <MapPinIcon className="h-4 w-4 shrink-0 text-brand-300" />
                {registration.event.location || "地点待定"}
              </p>
            </div>

            {checkedIn && (
              <span className="absolute right-5 top-14 rotate-6 rounded-xl border-2 border-brand-300/70 px-3 py-1 font-serif text-lg font-bold text-brand-200/90">
                已签到
              </span>
            )}
          </div>

          {/* 票根分隔：两侧半圆缺口的虚线 */}
          <div className="relative flex items-center" aria-hidden>
            <span className="absolute -left-3 h-6 w-6 rounded-full bg-[#f5f6f2]" />
            <span className="mx-6 flex-1 border-t border-dashed border-slate-200" />
            <span className="absolute -right-3 h-6 w-6 rounded-full bg-[#f5f6f2]" />
          </div>

          {/* 二维码与票码 */}
          <div className="px-6 pb-8 pt-6 text-center sm:px-8">
            <div className="mx-auto inline-flex rounded-2xl bg-white p-2 ring-1 ring-slate-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrDataUrl}
                alt="签到二维码"
                width={220}
                height={220}
                className="h-[220px] w-[220px] rounded-xl"
              />
            </div>

            <p className="mt-4 text-sm font-medium text-slate-700">
              入场时向工作人员出示此二维码
            </p>
            <p className="mt-1 text-xs text-slate-400">或提供下方票码</p>

            <p className="mx-auto mt-3 inline-block max-w-full break-all rounded-xl bg-slate-50 px-4 py-2 font-mono text-[13px] tracking-wide text-slate-700 ring-1 ring-slate-900/5">
              {registration.ticketCode}
            </p>

            <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-100 pt-5 text-left text-sm">
              <div>
                <dt className="text-xs text-slate-400">报名人</dt>
                <dd className="mt-0.5 font-medium text-slate-800">{registration.name}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">状态</dt>
                <dd
                  className={`mt-0.5 font-medium ${checkedIn ? "text-brand-700" : "text-slate-800"}`}
                >
                  {checkedIn ? "已签到" : "未签到"}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-slate-400">邮箱</dt>
                <dd className="mt-0.5 break-all font-medium text-slate-800">
                  {registration.email}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <p className="mt-5 text-center text-xs leading-relaxed text-slate-400">
          请保存本页面链接或截图，活动开始前到场出示二维码即可签到。
          <br />
          同一邮箱对同一活动仅可报名一次。
        </p>

        <div className="mt-6 text-center">
          <Link
            href={`/e/${slug}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            返回活动详情
          </Link>
        </div>
      </main>
    </div>
  );
}
