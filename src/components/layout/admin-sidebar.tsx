'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/submissions', label: 'Submissions' },
  { href: '/admin/ingested', label: 'Ingested' },
  { href: '/admin/tools', label: 'Tools' },
  { href: '/admin/users', label: 'Users' },
  { href: '/admin/categories', label: 'Categories' },
  { href: '/admin/sources', label: 'Sources' },
  { href: '/admin/settings', label: 'Settings' },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-56 bg-gray-900 text-white min-h-screen shrink-0">
      <div className="p-4">
        <Link href="/admin" className="text-lg font-bold text-white">
          Admin Panel
        </Link>
      </div>
      <nav className="mt-4">
        {links.map((link) => {
          const isActive = pathname === link.href || (link.href !== '/admin' && pathname.startsWith(link.href));
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                isActive
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
      <div className="absolute bottom-4 left-4">
        <Link href="/" className="text-xs text-gray-500 hover:text-gray-300">
          &larr; Back to site
        </Link>
      </div>
    </aside>
  );
}
