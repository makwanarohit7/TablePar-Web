import { Suspense } from 'react';
import { TableOrderScreen } from '@/components/orders/TableOrderScreen';

async function TableOrderLoader({
  params,
}: {
  params: Promise<{ tableId: string }>;
}) {
  const { tableId } = await params;
  return <TableOrderScreen tableId={tableId} />;
}

export default function TableOrderPage({
  params,
}: {
  params: Promise<{ tableId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-slate-500">Loading table order...</div>
      }
    >
      <TableOrderLoader params={params} />
    </Suspense>
  );
}
