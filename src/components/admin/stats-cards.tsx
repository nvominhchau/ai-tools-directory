interface StatsCardsProps {
  stats: {
    totalTools: number;
    totalUsers: number;
    pendingSubmissions: number;
    pendingIngested: number;
    totalSources: number;
    activeSources: number;
  };
}

export function StatsCards({ stats }: StatsCardsProps) {
  const cards = [
    { label: 'Total Tools', value: stats.totalTools, color: 'text-indigo-600' },
    { label: 'Total Users', value: stats.totalUsers, color: 'text-blue-600' },
    { label: 'Pending Submissions', value: stats.pendingSubmissions, color: 'text-yellow-600' },
    { label: 'Pending Ingested', value: stats.pendingIngested, color: 'text-orange-600' },
    { label: 'Active Sources', value: `${stats.activeSources}/${stats.totalSources}`, color: 'text-green-600' },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
      {cards.map((card) => (
        <div key={card.label} className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-sm text-gray-500 mb-1">{card.label}</p>
          <p className={`text-3xl font-bold ${card.color}`}>{card.value}</p>
        </div>
      ))}
    </div>
  );
}
