'use client';

import { useUIStore } from '@/store/uiStore';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search as SearchIcon } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { CldImage } from 'next-cloudinary';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import type { ProductSummary } from '@/types';
import AppLoader from '@/components/AppLoader';

type SearchResult = Pick<ProductSummary, '_id' | 'slug' | 'name' | 'price' | 'images'>;

export default function SearchModal() {
  const hasCloudinary = !!process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const { searchOpen, closeSearch } = useUIStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      setQuery('');
      setResults([]);
    }
  }, [searchOpen]);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (query.trim().length < 2) {
        setResults([]);
        return;
      }
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        setResults(data.results || []);
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < results.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && results[selectedIndex]) {
        router.push(`/shop/${results[selectedIndex].slug}`);
        closeSearch();
      } else if (query.trim()) {
        router.push(`/search?q=${encodeURIComponent(query)}`);
        closeSearch();
      }
    } else if (e.key === 'Escape') {
      closeSearch();
    }
  };

  return (
    <AnimatePresence>
      {searchOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-[#4d4635]/18 backdrop-blur-sm z-[80] flex flex-col items-center pt-20 px-4"
        >
          <div className="w-full max-w-3xl bg-[#fcf9f3] border border-[#d0c5af] shadow-[0_24px_48px_-12px_rgba(28,28,24,0.18)] overflow-hidden flex flex-col">
            <div className="flex items-center p-5 border-b border-[#d0c5af]">
              <SearchIcon className="w-6 h-6 text-[#7f7663] mr-3" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(-1);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Search pieces..."
                className="flex-1 bg-transparent text-lg text-[#1c1c18] outline-none placeholder:text-[#7f7663] font-sans"
              />
              {loading && <AppLoader label="Searching" className="mr-3" />}
              <button onClick={closeSearch} className="p-2 text-[#4d4635] hover:text-[#1c1c18] transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto">
              {results.length > 0 ? (
                <ul className="py-2">
                  {results.map((product, idx) => (
                    <li key={product._id}>
                      <Link
                        href={`/shop/${product.slug}`}
                        onClick={closeSearch}
                        className={`flex items-center p-5 hover:bg-[#f6f3ed] transition-colors ${
                          idx === selectedIndex ? 'bg-[#f6f3ed]' : ''
                        }`}
                      >
                        <div className="w-12 h-12 relative bg-[#f6f3ed] overflow-hidden mr-4 flex-shrink-0 border border-[#d0c5af]">
                          {product.images?.[0]?.url ? (
                            hasCloudinary ? (
                              <CldImage
                                src={product.images[0].url}
                                alt={product.name}
                                fill
                                className="object-cover"
                                sizes="48px"
                              />
                            ) : (
                              <Image src={product.images[0].url} alt={product.name} fill className="object-cover" sizes="48px" />
                            )
                          ) : null}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="truncate font-medium text-[#1c1c18]">{product.name}</h4>
                          <p className="text-sm text-[#4d4635]">₹{product.price}</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : query.trim().length >= 2 && !loading ? (
                <div className="p-10 text-center text-[#7f7663] text-sm">
                  No results found for {`"${query}"`}
                </div>
              ) : (
                <div className="p-10 text-center text-[#7f7663] text-sm">
                  Start typing to search...
                </div>
              )}
            </div>
            {query.trim().length > 0 && (
              <div className="p-4 bg-[#ffffff] border-t border-[#d0c5af] text-center">
                <Link
                  href={`/search?q=${encodeURIComponent(query)}`}
                  onClick={closeSearch}
                  className="text-xs tracking-[0.24em] uppercase text-[#1c1c18] underline underline-offset-8 decoration-[#d4af37]"
                >
                  View all results
                </Link>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
