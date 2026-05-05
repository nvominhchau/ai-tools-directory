'use client';

interface Column<T> {
  key: string;
  header: string;
  render?: (item: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  getRowHref?: (item: T) => string;
}

export function DataTable<T>({
  columns,
  data,
  getRowHref,
}: DataTableProps<T>) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200">
            {columns.map((col) => (
              <th key={col.key} className="text-left py-3 px-4 font-medium text-gray-600">
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((item, i) => (
            <tr
              key={String((item as any).id || i)}
              className={`border-b border-gray-100 ${
                getRowHref ? 'cursor-pointer hover:bg-gray-50' : ''
              }`}
              onClick={() => {
                if (getRowHref) {
                  window.location.href = getRowHref(item);
                }
              }}
            >
              {columns.map((col) => (
                <td key={col.key} className="py-3 px-4">
                  {col.render ? col.render(item) : String((item as any)[col.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {data.length === 0 && (
        <p className="text-center text-gray-500 py-8">No items found.</p>
      )}
    </div>
  );
}
