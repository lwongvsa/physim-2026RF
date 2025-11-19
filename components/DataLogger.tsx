import React from 'react';
import { ExperimentResult } from '../types';
import { Download, Table as TableIcon, Trash2 } from 'lucide-react';

interface DataLoggerProps {
  results: ExperimentResult[];
  onClear: () => void;
}

export const DataLogger: React.FC<DataLoggerProps> = ({ results, onClear }) => {
  
  const downloadCSV = () => {
    if (results.length === 0) return;
    const headers = ["ID", "Timestamp", "DropHeight_cm", "InnerRadius_cm", "OuterRadius_cm", "Mass_g", "MaxHeight_cm"];
    const rows = results.map(r => [
      r.id,
      r.timestamp,
      r.params.dropHeight,
      r.params.innerRadius,
      r.params.outerRadius,
      r.params.mass,
      r.maxHeight.toFixed(2)
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "ring_fountain_data.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col h-full">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <TableIcon size={20} className="text-blue-600"/> Data Log
        </h2>
        <div className="flex gap-2">
          <button 
            onClick={onClear}
            className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
            title="Clear Data"
          >
            <Trash2 size={18} />
          </button>
          <button 
            onClick={downloadCSV}
            disabled={results.length === 0}
            className="flex items-center gap-1 px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded text-sm font-medium transition-colors disabled:opacity-50"
          >
            <Download size={16} /> Export CSV
          </button>
        </div>
      </div>

      <div className="overflow-auto flex-grow border rounded-lg border-slate-200">
        <table className="w-full text-sm text-left text-slate-600">
          <thead className="text-xs text-slate-700 uppercase bg-slate-50 sticky top-0">
            <tr>
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">H<sub>drop</sub> (cm)</th>
              <th className="px-4 py-3">R<sub>in</sub> (cm)</th>
              <th className="px-4 py-3">H<sub>max</sub> (cm)</th>
            </tr>
          </thead>
          <tbody>
            {results.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                  No experimental data yet. Start a simulation.
                </td>
              </tr>
            ) : (
              results.slice().reverse().map((row) => (
                <tr key={row.id} className="bg-white border-b hover:bg-slate-50">
                  <td className="px-4 py-2 font-mono">{row.id}</td>
                  <td className="px-4 py-2">{row.params.dropHeight}</td>
                  <td className="px-4 py-2">{row.params.innerRadius}</td>
                  <td className="px-4 py-2 font-bold text-blue-600">{row.maxHeight.toFixed(1)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
