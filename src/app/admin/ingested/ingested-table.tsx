'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface Row {
  id: string;
  name: string;
  url: string;
  status: string;
  created_at: string;
}

interface Props {
  rows: Row[];
  statusBadgeColors: Record<string, string>;
  currentStatus: string;
}

export function IngestedTable({ rows, statusBadgeColors, currentStatus }: Props) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkSubmitting, setBulkSubmitting] = useState(false);

  const allSelected = rows.length > 0 && selected.size === rows.length;

  function toggleAll() {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(rows.map((r) => r.id)));
    }
  }

  function toggleOne(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  }

  async function bulkApprove() {
    if (selected.size === 0) return;
    setBulkSubmitting(true);
    const res = await fetch('/api/admin/ingested/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'approve', ids: Array.from(selected) }),
    });
    const json = await res.json();
    setBulkSubmitting(false);
    if (res.ok) {
      alert(`Approved: ${json.approved}. Errors: ${json.errors?.length || 0}`);
    } else {
      alert(json.error || 'Bulk approve failed');
    }
    router.refresh();
  }

  return (
    <div>
      {currentStatus === 'pending' && rows.length > 0 && (
        <div className="mb-3 flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={toggleAll}
              className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            Select all
          </label>
          {selected.size > 0 && (
            <button
              onClick={bulkApprove}
              disabled={bulkSubmitting}
              className="px-4 py-1.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
            >
              {bulkSubmitting ? 'Approving...' : `Bulk Approve (${selected.size})`}
            </button>
          )}
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              {currentStatus === 'pending' && (
                <th className="text-left py-3 px-4 font-medium text-gray-600 w-10">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                </th>
              )}
              <th className="text-left py-3 px-4 font-medium text-gray-600">Name</th>
              <th className="text-left py-3 px-4 font-medium text-gray-600">URL</th>
              <th className="text-left py-3 px-4 font-medium text-gray-600">Status</th>
              <th className="text-left py-3 px-4 font-medium text-gray-600">Ingested</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((item) => (
              <tr
                key={item.id}
                className="border-b border-gray-100 hover:bg-gray-50"
              >
                {currentStatus === 'pending' && (
                  <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selected.has(item.id)}
                      onChange={() => toggleOne(item.id)}
                      className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                  </td>
                )}
                <td className="py-3 px-4">
                  <a href={`/admin/ingested/${item.id}`} className="text-indigo-600 hover:underline font-medium">
                    {item.name}
                  </a>
                </td>
                <td className="py-3 px-4 text-gray-500 max-w-xs truncate">{item.url}</td>
                <td className="py-3 px-4">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusBadgeColors[item.status] || 'bg-gray-100 text-gray-700'}`}>
                    {item.status}
                  </span>
                </td>
                <td className="py-3 px-4 text-gray-500">{item.created_at}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className="text-center text-gray-500 py-8">No items found.</p>
        )}
      </div>
    </div>
  );
}
