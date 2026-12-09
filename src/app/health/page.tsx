export default async function HealthPage() {
  const statusData = {
    status: "ok",
    service: "ai-frontend-capstone",
    environment: process.env.NODE_ENV ?? "production",
    timestamp: new Date().toISOString(),
  };

  return (
    <div className="max-w-2xl mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6 text-slate-900">System Health Check</h1>
      <div className="bg-white rounded-lg border shadow-sm p-6 space-y-4">
        <div className="flex justify-between items-center border-b pb-3">
          <span className="font-semibold text-slate-700">Status</span>
          <span className="px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 uppercase">
            {statusData.status}
          </span>
        </div>
        <div className="flex justify-between items-center border-b pb-3">
          <span className="font-semibold text-slate-700">Service</span>
          <span className="text-slate-900 font-mono text-sm">{statusData.service}</span>
        </div>
        <div className="flex justify-between items-center border-b pb-3">
          <span className="font-semibold text-slate-700">Environment</span>
          <span className="text-slate-900 font-mono text-sm">{statusData.environment}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="font-semibold text-slate-700">Timestamp</span>
          <span className="text-slate-900 font-mono text-xs">{statusData.timestamp}</span>
        </div>
      </div>
    </div>
  );
}
