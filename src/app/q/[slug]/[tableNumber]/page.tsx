import { Suspense } from 'react';
import { CustomerQrDiningView } from '@/components/qr/CustomerQrDiningView';

async function CustomerQrLoader({
  params,
}: {
  params: Promise<{ slug: string; tableNumber: string }>;
}) {
  const { slug, tableNumber } = await params;
  return <CustomerQrDiningView slug={slug} tableNumber={tableNumber} />;
}

export default function CustomerQrTablePage({
  params,
}: {
  params: Promise<{ slug: string; tableNumber: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center px-4 text-sm text-rose-800/75">
          Loading digital table menu...
        </div>
      }
    >
      <CustomerQrLoader params={params} />
    </Suspense>
  );
}
