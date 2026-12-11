import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "@/components/login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <h1 className="text-2xl font-bold tracking-tight">登录 EventLite</h1>
      <p className="mt-2 mb-8 text-sm text-slate-500">管理你创建的活动</p>

      <LoginForm />

      <div className="mt-8 rounded-lg border border-slate-800 bg-slate-900/40 p-4 text-xs text-slate-500">
        <p className="font-medium text-slate-400">演示账号</p>
        <p className="mt-1 font-mono">demo@eventlite.local / demo1234</p>
      </div>

      <p className="mt-6 text-center">
        <Link href="/" className="text-sm text-slate-500 hover:text-slate-300">
          ← 返回公开页
        </Link>
      </p>
    </main>
  );
}
