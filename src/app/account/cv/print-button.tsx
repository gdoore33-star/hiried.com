'use client';

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="rounded-full bg-violet px-6 py-3 font-bold text-white hover:bg-violet-dark">
      حمّل PDF
    </button>
  );
}
