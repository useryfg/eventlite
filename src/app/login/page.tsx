import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "@/components/login-form";
import { Brand, BrandMark } from "@/components/brand";
import { ArrowLeftIcon, CheckCircleIcon } from "@/components/icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "管理登录" };

const HIGHLIGHTS = [
  "发布活动，一键生成公开报名链接",
  "实时查看报名名单，支持搜索与导出 CSV",
  "扫描二维码或输入票码，现场快速签到",
  "报名趋势与访问来源，数据一目了然",
];

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <main className="relative min-h-screen bg-[#f5f6f2] lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* ── 左侧品牌区（桌面端显示） ── */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-brand-950 p-12 text-white lg:flex xl:p-16">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute -left-24 top-1/4 h-96 w-96 rounded-full bg-brand-500/25 blur-3xl" />
          <div className="absolute right-[-10%] top-[-10%] h-[30rem] w-[30rem] rounded-full bg-amber-400/10 blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage: "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)",
              backgroundSize: "26px 26px",
            }}
          />
          <div className="absolute -right-20 bottom-16 h-72 w-72 rounded-full border border-white/10" />
          <div className="absolute right-6 bottom-28 h-44 w-44 rounded-full border border-white/10" />
        </div>

        <Link href="/" className="relative inline-flex items-center gap-2.5">
          <BrandMark className="h-10 w-10" />
          <span className="leading-none">
            <span className="block text-base font-bold tracking-wide text-white">
              天津能源 · 文娱
            </span>
            <span className="mt-1 block text-[10px] tracking-[0.22em] text-white/50">
              CULTURE &amp; ENTERTAINMENT
            </span>
          </span>
        </Link>

        <div className="relative max-w-md">
          <p className="text-xs font-medium uppercase tracking-[0.24em] text-amber-300/80">
            For Organizers
          </p>
          <h1 className="mt-4 font-serif text-4xl font-bold leading-snug xl:text-[2.75rem]">
            让每一场活动，
            <br />
            都被认真对待。
          </h1>
          <p className="mt-5 text-[15px] leading-relaxed text-brand-100/70">
            发布活动、管理报名、现场签到、查看数据 —— 组织者需要的一切，都在一个后台里。
          </p>
          <ul className="mt-9 space-y-3 text-sm text-brand-50/85">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/40">天津能源集团 · 文娱部门</p>
      </section>

      {/* ── 右侧登录表单 ── */}
      <section className="flex min-h-screen items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Brand />
          </div>

          <div className="rounded-3xl border border-slate-900/[0.06] bg-white p-8 shadow-lift sm:p-10">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
              Organizer Console
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold text-slate-900">欢迎回来</h2>
            <p className="mt-2 text-sm text-slate-500">登录后台，管理你发布的活动与报名。</p>

            <div className="mt-8">
              <LoginForm />
            </div>

            <div className="mt-8 rounded-2xl border border-brand-100 bg-brand-50/70 px-4 py-3.5 text-xs leading-relaxed text-brand-900/80">
              <p className="font-semibold text-brand-800">演示账号</p>
              <p className="mt-1 font-mono">demo@eventlite.local / demo1234</p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between text-sm text-slate-500">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 transition hover:text-slate-900"
            >
              <ArrowLeftIcon className="h-3.5 w-3.5" />
              返回活动广场
            </Link>
            <span className="text-xs text-slate-400">仅限活动组织者使用</span>
          </div>
        </div>
      </section>
    </main>
  );
}
