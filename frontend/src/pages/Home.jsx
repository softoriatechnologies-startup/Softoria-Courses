import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, Download, ShieldCheck, Layers, Sparkles } from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import CourseCard from '../components/courses/CourseCard';
import { courseService } from '../services/courseService';

const benefits = [
  { icon: BookOpen, title: 'Beginner-Friendly Materials', desc: 'Clear explanations designed for self-paced study.' },
  { icon: Layers, title: 'Structured Course Content', desc: 'Step-by-step modules from fundamentals to projects.' },
  { icon: Sparkles, title: 'Practical Examples', desc: 'Real-world code snippets, labs, and exercises.' },
  { icon: Download, title: 'Downloadable PDFs', desc: 'Study offline anytime on laptop, tablet, or mobile.' },
  { icon: CheckCircle2, title: 'Learn at Your Own Pace', desc: 'No deadlines—review concepts whenever you need.' },
  { icon: ShieldCheck, title: 'Secure Course Access', desc: 'Protected account delivery for all purchased PDFs.' },
];

const steps = [
  'Explore courses',
  'Choose a course',
  'Purchase securely',
  'Access your learning dashboard',
  'Download and study your PDF',
];

const faqsPreview = [
  { q: 'What format are the courses delivered in?', a: 'Every course is delivered as a downloadable, cleanly formatted PDF.' },
  { q: 'Can I preview a course before purchasing?', a: 'Yes, approved sample pages and the full table of contents are visible on each course details page.' },
  { q: 'How do I access my purchased PDF?', a: 'Once your order is confirmed, your PDF is available for secure download in your learning dashboard.' },
];

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([courseService.getFeatured(), courseService.getCategories()])
      .then(([featRes, catRes]) => {
        if (!active) return;
        setFeatured(featRes.data || []);
        setCategories(catRes.data || []);
      })
      .catch(() => {
        if (active) setApiError('Connect MongoDB Atlas to load live courses and categories.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  return (
    <div className="space-y-20 pb-20">
      {/* HERO */}
      <section className="border-b border-brand-border bg-gradient-to-b from-brand-surface/70 to-brand-bg py-20">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <Badge className="mb-5">Downloadable Programming PDFs</Badge>
          <h1 className="text-4xl font-extrabold text-brand-text sm:text-5xl lg:text-6xl">
            Learn Programming. <span className="text-brand-gold">Build Your Future.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-brand-muted sm:text-lg">
            Practical, beginner-friendly programming courses designed to help you understand technology, develop real skills, and grow with confidence.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link to="/courses">
              <Button variant="primary">Explore Courses</Button>
            </Link>
            <Link to="/courses?view=categories">
              <Button variant="secondary">Browse Categories</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* FEATURED COURSES */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold text-brand-text sm:text-3xl">Featured Courses</h2>
            <p className="mt-1 text-sm text-brand-muted">Structured PDF guides for modern developers.</p>
          </div>
          <Link to="/courses" className="text-sm font-semibold text-brand-gold hover:underline">
            View All &rarr;
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <Card key={n} className="h-72 animate-pulse bg-brand-surface/60" />
            ))}
          </div>
        ) : apiError ? (
          <Card className="text-center text-sm text-brand-muted">{apiError}</Card>
        ) : featured.length === 0 ? (
          <Card className="text-center text-sm text-brand-muted">
            No published courses available yet.
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((course) => (
              <CourseCard key={course._id} course={course} />
            ))}
          </div>
        )}
      </section>

      {/* CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="mb-6 text-2xl font-bold text-brand-text sm:text-3xl">Course Categories</h2>
        {categories.length === 0 ? (
          <Card className="text-sm text-brand-muted">Categories will appear here once configured in MongoDB.</Card>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((cat) => (
              <Link key={cat._id} to={`/courses?category=${cat.slug}`}>
                <Card className="h-full transition-colors hover:border-brand-gold">
                  <h3 className="font-bold text-brand-gold">{cat.name}</h3>
                  {cat.description && (
                    <p className="mt-1 text-xs text-brand-muted line-clamp-2">{cat.description}</p>
                  )}
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* WHY LEARN WITH US */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="mb-8 text-2xl font-bold text-brand-text sm:text-3xl">Why Learn With Us?</h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map((b) => {
            const Icon = b.icon;
            return (
              <Card key={b.title} className="space-y-2">
                <Icon className="h-6 w-6 text-brand-gold" />
                <h3 className="text-base font-bold text-brand-text">{b.title}</h3>
                <p className="text-sm text-brand-muted">{b.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="mb-8 text-2xl font-bold text-brand-text sm:text-3xl">How It Works</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-5">
          {steps.map((step, i) => (
            <Card key={step} className="text-center">
              <div className="mx-auto mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-brand-gold text-sm font-bold text-brand-bg">
                {i + 1}
              </div>
              <p className="text-sm font-semibold text-brand-text">{step}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS (Genuine / Admin-approved only) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="mb-4 text-2xl font-bold text-brand-text sm:text-3xl">Student Feedback</h2>
        <Card className="text-sm text-brand-muted">
          Verified student reviews submitted after course completion will be published here once approved by an administrator.
        </Card>
      </section>

      {/* FAQ PREVIEW */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-brand-text">Frequently Asked Questions</h2>
          <Link to="/faq" className="text-sm font-semibold text-brand-gold hover:underline">
            All FAQs &rarr;
          </Link>
        </div>
        <div className="space-y-3">
          {faqsPreview.map((item) => (
            <Card key={item.q} className="p-4">
              <h3 className="text-sm font-bold text-brand-text">{item.q}</h3>
              <p className="mt-1 text-sm text-brand-muted">{item.a}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
