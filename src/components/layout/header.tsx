import Link from 'next/link';
import { SearchBar } from '@/components/search/search-bar';

export function Header() {
  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="text-xl font-bold text-indigo-600 shrink-0">
          AI Directory
        </Link>
        <div className="flex-1 max-w-lg">
          <SearchBar />
        </div>
        <nav className="flex items-center gap-4 text-sm shrink-0">
          <Link href="/categories" className="text-gray-600 hover:text-gray-900">
            Categories
          </Link>
          <Link href="/submit" className="text-gray-600 hover:text-gray-900">
            Submit
          </Link>
        </nav>
      </div>
    </header>
  );
}
