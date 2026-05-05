'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

export function ReviewActions({ submissionId }: { submissionId: string }) {
  const router = useRouter();
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleAction(action: 'approve' | 'reject') {
    setSubmitting(true);
    const res = await fetch(`/api/admin/submissions/${submissionId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, notes }),
    });

    if (res.ok) {
      router.push('/admin/submissions');
      router.refresh();
    } else {
      const json = await res.json();
      alert(json.error || 'Action failed');
    }
    setSubmitting(false);
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="font-semibold text-gray-900 mb-4">Review Action</h2>
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Notes (required for rejection)
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          placeholder="Reason for rejection or internal notes..."
        />
      </div>
      <div className="flex gap-3">
        <Button onClick={() => handleAction('approve')} disabled={submitting}>
          {submitting ? 'Processing...' : 'Approve'}
        </Button>
        <Button
          variant="danger"
          onClick={() => handleAction('reject')}
          disabled={submitting || !notes.trim()}
        >
          {submitting ? 'Processing...' : 'Reject'}
        </Button>
      </div>
    </div>
  );
}
