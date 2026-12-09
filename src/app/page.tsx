import Link from "next/link";

export default function Home() {
  return (
    <div className="max-w-4xl mx-auto py-12 px-4 text-center">
      <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl mb-6">
        ATS Resume Score Analyzer & Career Copilot
      </h1>
      <p className="text-lg text-slate-600 mb-8 max-w-2xl mx-auto">
        Supercharge your job search with instant ATS resume scoring, keyword optimization, and application tracking.
      </p>
      <div className="flex flex-wrap justify-center gap-4">
        <Link
          href="/analyzer"
          className="bg-indigo-600 text-white px-6 py-3 rounded-lg font-semibold shadow hover:bg-indigo-700 transition"
        >
          Start Resume Analysis
        </Link>
        <Link
          href="/health"
          className="bg-slate-200 text-slate-800 px-6 py-3 rounded-lg font-semibold hover:bg-slate-300 transition"
        >
          System Health Check
        </Link>
      </div>
    </div>
  );
}
