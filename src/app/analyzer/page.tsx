export default function AnalyzerPage() {
  return (
    <div className="max-w-4xl mx-auto py-8">
      <h1 className="text-3xl font-bold mb-4">Resume & Job Description Analyzer</h1>
      <p className="text-slate-600 mb-6">
        Paste your resume and job description below to get detailed match scores and suggestions.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div>
          <label className="block text-sm font-medium mb-2">Resume Text</label>
          <textarea
            className="w-full h-64 p-3 border rounded-lg bg-white shadow-sm"
            placeholder="Paste resume contents here..."
            disabled
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Job Description</label>
          <textarea
            className="w-full h-64 p-3 border rounded-lg bg-white shadow-sm"
            placeholder="Paste target job description here..."
            disabled
          />
        </div>
      </div>
      <button
        className="bg-indigo-600 text-white px-6 py-2 rounded-lg opacity-60 cursor-not-allowed font-medium"
        disabled
      >
        Analyze Resume (Placeholder)
      </button>
    </div>
  );
}
