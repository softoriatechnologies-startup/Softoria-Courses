import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import CourseCard from '../components/courses/CourseCard';
import { courseService } from '../services/courseService';

export default function Courses() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const difficulty = searchParams.get('difficulty') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page') || 1);

  useEffect(() => {
    courseService.getCategories().then((r) => setCategories(r.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    courseService
      .getCourses({ search, category, difficulty, sort, page, limit: 9 })
      .then((res) => {
        if (!active) return;
        setCourses(res.data || []);
        setPagination(res.pagination || { page: 1, pages: 1, total: 0 });
      })
      .catch(() => {
        if (active) setError('Unable to load courses right now. Please try again later.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [search, category, difficulty, sort, page]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-brand-text sm:text-4xl">Course Catalogue</h1>
        <p className="mt-1 text-sm text-brand-muted">
          Browse structured, downloadable PDF programming courses.
        </p>
      </div>

      {/* CATEGORY PILLS */}
      {categories.length > 0 && (
        <div
          className="mb-6 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter courses by category"
        >
          <button
            type="button"
            aria-pressed={!category}
            onClick={() => updateParam('category', '')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold ${
              !category
                ? 'bg-brand-gold text-brand-bg shadow-sm'
                : 'border border-brand-border bg-brand-surface text-brand-muted hover:border-brand-gold/60 hover:text-brand-text'
            }`}
          >
            All Categories
          </button>
          {categories.map((c) => {
            const active = category === c.slug;
            return (
              <button
                key={c._id}
                type="button"
                aria-pressed={active}
                onClick={() => updateParam('category', active ? '' : c.slug)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold ${
                  active
                    ? 'bg-brand-gold text-brand-bg shadow-sm'
                    : 'border border-brand-border bg-brand-surface text-brand-muted hover:border-brand-gold/60 hover:text-brand-text'
                }`}
              >
                {c.name}
              </button>
            );
          })}
        </div>
      )}

      {/* FILTERS */}
      <Card className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => updateParam('search', e.target.value)}
            placeholder="Search by course title..."
            aria-label="Search by course title"
            className="w-full rounded-lg border border-brand-border bg-brand-bg py-2 pl-9 pr-3 text-sm text-brand-text focus:border-brand-gold focus:outline-none"
          />
        </div>

        <select
          value={category}
          onChange={(e) => updateParam('category', e.target.value)}
          aria-label="Filter by category"
          className="rounded-lg border border-brand-border bg-brand-bg px-3 py-2 text-sm text-brand-text focus:border-brand-gold focus:outline-none"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c.slug}>{c.name}</option>
          ))}
        </select>

        <select
          value={difficulty}
          onChange={(e) => updateParam('difficulty', e.target.value)}
          aria-label="Filter by difficulty"
          className="rounded-lg border border-brand-border bg-brand-bg px-3 py-2 text-sm text-brand-text focus:border-brand-gold focus:outline-none"
        >
          <option value="">All Levels</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>

        <select
          value={sort}
          onChange={(e) => updateParam('sort', e.target.value)}
          aria-label="Sort courses"
          className="rounded-lg border border-brand-border bg-brand-bg px-3 py-2 text-sm text-brand-text focus:border-brand-gold focus:outline-none"
        >
          <option value="newest">Newest First</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </Card>

      {/* RESULTS */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Card key={n} className="h-72 animate-pulse bg-brand-surface/60" />
          ))}
        </div>
      ) : error ? (
        <Card className="text-center text-sm text-red-400">{error}</Card>
      ) : courses.length === 0 ? (
        <Card className="text-center space-y-3 py-12">
          <p className="text-base font-semibold text-brand-text">No matching courses found</p>
          <p className="text-sm text-brand-muted">Try adjusting your search or filter criteria.</p>
          <Button variant="secondary" onClick={() => setSearchParams({})}>
            Reset Filters
          </Button>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <CourseCard key={course._id} course={course} />
            ))}
          </div>

          {pagination.pages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <Button
                variant="secondary"
                disabled={page <= 1}
                onClick={() => updateParam('page', String(page - 1))}
              >
                Previous
              </Button>
              <span className="text-sm text-brand-muted">
                Page {pagination.page} of {pagination.pages}
              </span>
              <Button
                variant="secondary"
                disabled={page >= pagination.pages}
                onClick={() => updateParam('page', String(page + 1))}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
