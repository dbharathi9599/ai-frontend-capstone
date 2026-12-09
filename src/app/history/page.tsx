export default function HistoryPage() {
  return (
    <div className="max-w-4xl mx-auto py-8">
      <h1 className="text-3xl font-bold mb-4">Saved Scan History</h1>
      <p className="text-slate-600 mb-6">
        View your past resume analysis scores and feedback history.
      </p>
      <div className="bg-white rounded-lg border shadow-sm p-6 text-center text-slate-500">
        No scan history found. Perform a scan in the Analyzer to see results here.
      </div>
    </div>
  );
}
