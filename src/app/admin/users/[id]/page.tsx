import { notFound } from 'next/navigation';
import { getUserById } from '@/lib/dao/users';
import { getUserSubmissions } from '@/lib/dao/submissions';
import { Badge } from '@/components/ui/badge';

interface Props { params: Promise<{ id: string }>; }

export default async function UserDetailPage({ params }: Props) {
  const { id } = await params;
  const user = await getUserById(id);
  if (!user) notFound();

  const submissions = await getUserSubmissions(id);

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">{user.display_name || 'Unknown User'}</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <dl className="grid grid-cols-2 gap-4 mb-6">
          <div><dt className="text-sm text-gray-500">Role</dt><dd><Badge>{user.role}</Badge></dd></div>
          <div><dt className="text-sm text-gray-500">Status</dt><dd><Badge variant={user.status === 'active' ? 'success' : 'danger'}>{user.status}</Badge></dd></div>
          <div><dt className="text-sm text-gray-500">Submissions</dt><dd>{user.submission_count}</dd></div>
          <div><dt className="text-sm text-gray-500">Joined</dt><dd>{new Date(user.created_at).toLocaleDateString()}</dd></div>
          {user.suspended_reason && <div className="col-span-2"><dt className="text-sm text-gray-500">Suspension Reason</dt><dd>{user.suspended_reason}</dd></div>}
        </dl>

        <form action={`/api/admin/users/${id}`} method="POST" className="flex flex-wrap gap-3">
          {user.role !== 'admin' && (
            <button name="action" value="promote" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700">Promote to Admin</button>
          )}
          {user.role === 'admin' && (
            <button name="action" value="demote" className="px-4 py-2 bg-yellow-600 text-white rounded-lg text-sm hover:bg-yellow-700">Demote to Submitter</button>
          )}
          {user.status === 'active' && (
            <button name="action" value="suspend" className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700">Suspend</button>
          )}
          {user.status === 'suspended' && (
            <button name="action" value="unsuspend" className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700">Unsuspend</button>
          )}
        </form>
      </div>

      <h2 className="text-lg font-semibold text-gray-900 mb-4">Submission History</h2>
      <div className="bg-white rounded-xl border border-gray-200 divide-y">
        {submissions.map((sub) => (
          <div key={sub.id} className="p-4 flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900">{sub.name}</p>
              <p className="text-sm text-gray-500">{sub.url}</p>
            </div>
            <Badge>{sub.status}</Badge>
          </div>
        ))}
        {submissions.length === 0 && <p className="p-4 text-gray-500 text-sm">No submissions yet.</p>}
      </div>
    </div>
  );
}
