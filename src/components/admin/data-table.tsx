'use client';

interface Column {
  key: string;
  header: string;
  type?: 'text' | 'badge';
  badgeColors?: Record<string, string>;
}

interface DataTableProps {
  columns: Column[];
  data: Record<string, string>[];
  rowHrefPrefix?: string;
}

export function DataTable({ columns, data, rowHrefPrefix }: DataTableProps) {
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
              key={item.id || String(i)}
              className={`border-b border-gray-100 ${
                rowHrefPrefix ? 'cursor-pointer hover:bg-gray-50' : ''
              }`}
              onClick={() => {
                if (rowHrefPrefix && item.id) {
                  window.location.href = `${rowHrefPrefix}/${item.id}`;
                }
              }}
            >
              {columns.map((col) => (
                <td key={col.key} className="py-3 px-4">
                  {col.type === 'badge' ? (
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      (col.badgeColors && col.badgeColors[item[col.key]]) || 'bg-gray-100 text-gray-700'
                    }`}>
                      {item[col.key]}
                    </span>
                  ) : (
                    item[col.key]
                  )}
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
