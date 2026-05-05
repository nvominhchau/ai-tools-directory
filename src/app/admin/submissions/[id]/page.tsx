import { notFound } from 'next/navigation';
import { getSubmissionById } from '@/lib/dao/submissions';
import { getCategories } from '@/lib/dao/categories';
import { Badge } from '@/components/ui/badge';
import { ReviewActions } from '@/components/admin/review-actions';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function SubmissionReviewPage({ params }: Props) {
  const { id } = await params;
  const submission = await getSubmissionById(id);
  if (!submission) notFound();

  const categories = await getCategories();
  const category = categories.find((c) => c.id === submission.category_id);

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Review Submission</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-sm text-gray-500">Name</dt>
            <dd className="font-medium">{submission.name}</dd>
          </div>
          <div>
            <dt className="text-sm text-gray-500">URL</dt>
            <dd className="font-medium break-all">
              <a href={submission.url} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline">
                {submission.url}
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-sm text-gray-500">Pricing</dt>
            <dd><Badge>{submission.pricing_model}</Badge></dd>
          </div>
          <div>
            <dt className="text-sm text-gray-500">Category</dt>
            <dd>{category?.name || 'N/A'}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-sm text-gray-500">Description</dt>
            <dd className="mt-1">{submission.description}</dd>
          </div>
          {submission.tags.length > 0 && (
            <div className="col-span-2">
              <dt className="text-sm text-gray-500">Tags</dt>
              <dd className="flex gap-1 mt-1">
                {submission.tags.map((t: string) => <Badge key={t}>{t}</Badge>)}
              </dd>
            </div>
          )}
          <div className="col-span-2">
            <dt className="text-sm text-gray-500">Platforms</dt>
            <dd className="flex gap-1 mt-1">
              {submission.platform_web && <Badge>Web</Badge>}
              {submission.platform_mobile && <Badge>Mobile</Badge>}
              {submission.platform_desktop && <Badge>Desktop</Badge>}
              {submission.platform_api && <Badge>API</Badge>}
            </dd>
          </div>
        </dl>
      </div>

      {submission.status === 'pending' && (
        <ReviewActions submissionId={submission.id} />
      )}
    </div>
  );
}
