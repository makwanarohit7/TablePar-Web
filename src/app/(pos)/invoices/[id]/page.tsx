import { Suspense } from 'react';
import { InvoiceDetailScreen } from '@/components/invoices/InvoiceDetailScreen';

async function InvoiceDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <InvoiceDetailScreen invoiceId={id} />;
}

export default function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-slate-500">Loading invoice...</div>
      }
    >
      <InvoiceDetailLoader params={params} />
    </Suspense>
  );
}
