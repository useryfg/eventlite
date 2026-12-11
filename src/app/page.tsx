export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <p className="mb-3 text-sm font-medium tracking-widest text-emerald-400">
        PHASE 2 · SCAFFOLD
      </p>
      <h1 className="text-5xl font-bold tracking-tight">EventLite</h1>
      <p className="mt-4 max-w-xl text-lg text-slate-400">
        面向小团队的轻量活动报名系统：创建活动、分享链接、收集报名、扫码签到、查看统计。
      </p>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {[
          { t: "公开报名页", d: "无需登录，一条链接就能收集报名" },
          { t: "名额硬约束", d: "并发抢名额不会超员" },
          { t: "签到与统计", d: "二维码签到 + 趋势图表" },
        ].map((f) => (
          <div
            key={f.t}
            className="rounded-xl border border-slate-800 bg-slate-900/50 p-5"
          >
            <h2 className="text-sm font-semibold text-slate-200">{f.t}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">{f.d}</p>
          </div>
        ))}
      </div>

      <p className="mt-10 text-sm text-slate-600">
        骨架已就绪 · 后续阶段将接入数据库与报名核心逻辑
      </p>
    </main>
  );
}
