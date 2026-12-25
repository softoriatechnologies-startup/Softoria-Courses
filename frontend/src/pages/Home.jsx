import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Download,
  ShieldCheck,
  Layers,
  Sparkles,
  ArrowRight,
  FileText,
  Eye,
  ListChecks,
  ExternalLink,
  Code2,
  Globe,
  ShoppingBag,
  Cpu,
  Workflow,
} from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Reveal from '../components/ui/Reveal';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '../components/ui/accordion';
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

const insideEveryCourse = [
  {
    icon: Layers,
    title: 'Structured Course Details',
    desc: 'Inspect difficulty level, language, page count, and learning objectives on course pages where provided.',
  },
  {
    icon: ListChecks,
    title: 'Table of Contents',
    desc: 'Review the module outline on course details pages before adding a guide to your cart.',
  },
  {
    icon: Eye,
    title: 'Approved Sample Previews',
    desc: 'Open administrator-approved sample pages in the built-in PDF preview modal when available.',
  },
  {
    icon: Download,
    title: 'Dashboard Re-Downloads',
    desc: 'Access purchased PDFs from your learning dashboard for offline reading across devices.',
  },
];

const softoriaServices = [
  { icon: Globe, label: 'Websites & Web Apps' },
  { icon: ShoppingBag, label: 'eCommerce' },
  { icon: Layers, label: 'SaaS' },
  { icon: Code2, label: 'ERP / CRM' },
  { icon: Workflow, label: 'API Integration & Automation' },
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
        if (active) setApiError('Unable to load live courses and categories right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  return (
    <div className="space-y-20 sm:space-y-24 pb-20">
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-brand-border bg-gradient-to-b from-brand-surface/80 via-brand-bg to-brand-bg py-16 sm:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-brand-gold/10 blur-3xl"
        />
        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8 animate-fade-up">
          <Badge className="mb-5 px-4 py-1">Downloadable Programming PDFs</Badge>
          <h1 className="text-4xl font-extrabold tracking-[-0.025em] leading-[1.08] text-brand-text sm:text-5xl lg:text-6xl">
            Learn Programming.{' '}
            <span className="bg-gradient-to-r from-brand-gold via-brand-gold-hover to-brand-gold bg-clip-text text-transparent">
              Build Your Future.
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-brand-muted sm:text-lg">
            Practical, beginner-friendly programming courses designed to help you understand technology, develop real skills, and grow with confidence.
          </p>
          <div className="mt-9 flex flex-col sm:flex-row flex-wrap justify-center gap-3.5 sm:gap-4">
            <Link to="/courses">
              <Button variant="primary" size="lg" className="w-full sm:w-auto">
                Explore Courses <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/courses?view=categories">
              <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                Browse Categories
              </Button>
            </Link>
          </div>

          <div className="mx-auto mt-10 grid max-w-3xl grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3 border-t border-brand-border/80 pt-6 text-xs font-medium text-brand-muted">
            <div className="flex items-center justify-start gap-2.5 rounded-xl border border-brand-border/60 bg-brand-surface/40 px-3 py-2.5 text-left">
              <FileText className="h-4 w-4 text-brand-gold shrink-0" />
              <span className="leading-tight">Downloadable PDFs</span>
            </div>
            <div className="flex items-center justify-start gap-2.5 rounded-xl border border-brand-border/60 bg-brand-surface/40 px-3 py-2.5 text-left">
              <Eye className="h-4 w-4 text-brand-gold shrink-0" />
              <span className="leading-tight">Course Previews</span>
            </div>
            <div className="flex items-center justify-start gap-2.5 rounded-xl border border-brand-border/60 bg-brand-surface/40 px-3 py-2.5 text-left">
              <ShieldCheck className="h-4 w-4 text-brand-gold shrink-0" />
              <span className="leading-tight">INR Razorpay Checkout</span>
            </div>
            <div className="flex items-center justify-start gap-2.5 rounded-xl border border-brand-border/60 bg-brand-surface/40 px-3 py-2.5 text-left">
              <Download className="h-4 w-4 text-brand-gold shrink-0" />
              <span className="leading-tight">Dashboard Re-Downloads</span>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED COURSES */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end justify-between">
          <div>
            <Badge className="mb-2">Curated Catalogue</Badge>
            <h2 className="text-2xl font-bold text-brand-text sm:text-3xl">Featured Courses</h2>
            <p className="mt-1 text-sm text-brand-muted">Structured PDF guides for modern developers.</p>
          </div>
          <Link to="/courses" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-gold hover:underline">
            <span>View All</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>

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
            {featured.map((course, idx) => (
              <Reveal key={course._id} delay={idx * 70}>
                <CourseCard course={course} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end justify-between">
          <div>
            <Badge className="mb-2">Topics</Badge>
            <h2 className="text-2xl font-bold text-brand-text sm:text-3xl">Course Categories</h2>
          </div>
          <Link to="/courses?view=categories" className="text-sm font-semibold text-brand-gold hover:underline">
            Filter in Catalogue &rarr;
          </Link>
        </Reveal>
        {categories.length === 0 ? (
          <Card className="text-sm text-brand-muted">Categories will appear here once configured in MongoDB.</Card>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((cat, idx) => (
              <Reveal key={cat._id} delay={(idx % 5) * 50}>
                <Link to={`/courses?category=${cat.slug}`} className="group block h-full">
                  <Card className="h-full rounded-2xl transition-all duration-200 hover:-translate-y-1 motion-reduce:hover:translate-y-0 hover:border-brand-gold/70 hover:shadow-md hover:shadow-brand-gold/10">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-brand-gold">{cat.name}</h3>
                      <ArrowRight className="h-3.5 w-3.5 text-brand-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand-gold" />
                    </div>
                    {cat.description && (
                      <p className="mt-1.5 text-xs text-brand-muted line-clamp-2">{cat.description}</p>
                    )}
                  </Card>
                </Link>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* WHAT'S INSIDE EVERY COURSE */}
      <section className="border-y border-brand-border bg-brand-surface/40 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="mb-10 max-w-2xl">
            <Badge className="mb-2">Course Platform</Badge>
            <h2 className="text-2xl font-bold text-brand-text sm:text-3xl">What You Can Expect</h2>
            <p className="mt-2 text-sm text-brand-muted sm:text-base">
              Built for focused, offline-friendly study with clear details and secure dashboard access.
            </p>
          </Reveal>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {insideEveryCourse.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Reveal key={item.title} delay={idx * 70}>
                  <Card className="h-full space-y-3 rounded-2xl hover:border-brand-gold/50 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-brand-gold/30 bg-brand-gold/10 text-brand-gold">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-brand-text">{item.title}</h3>
                    <p className="text-sm leading-relaxed text-brand-muted">{item.desc}</p>
                  </Card>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* WHY LEARN WITH US */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mb-8">
          <Badge className="mb-2">Self-Paced Learning</Badge>
          <h2 className="text-2xl font-bold text-brand-text sm:text-3xl">Why Learn With Us?</h2>
        </Reveal>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map((b, idx) => {
            const Icon = b.icon;
            return (
              <Reveal key={b.title} delay={(idx % 3) * 70}>
                <Card className="h-full space-y-3 rounded-2xl transition-all duration-200 hover:border-brand-gold/50 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-brand-gold/30 bg-brand-gold/10 text-brand-gold">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-brand-text">{b.title}</h3>
                  <p className="text-sm leading-relaxed text-brand-muted">{b.desc}</p>
                </Card>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mb-8">
          <Badge className="mb-2">Simple Workflow</Badge>
          <h2 className="text-2xl font-bold text-brand-text sm:text-3xl">How It Works</h2>
        </Reveal>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map((step, i) => (
            <Reveal key={step} delay={i * 60}>
              <Card className="h-full rounded-2xl text-center hover:border-brand-gold/50">
                <div className="mx-auto mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-brand-gold font-mono text-sm font-bold text-brand-bg">
                  0{i + 1}
                </div>
                <p className="text-sm font-semibold text-brand-text">{step}</p>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS (Genuine / Admin-approved only) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <h2 className="mb-4 text-2xl font-bold text-brand-text sm:text-3xl">Student Feedback</h2>
          <Card className="rounded-2xl text-sm text-brand-muted">
            Verified student reviews submitted after course completion will be published here once approved by an administrator.
          </Card>
        </Reveal>
      </section>

      {/* SOFTORIA TECHNOLOGIES */}
      <section
        aria-labelledby="softoria-technologies-heading"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-brand-border bg-gradient-to-br from-brand-surface via-brand-surface/80 to-brand-bg p-6 sm:p-10 lg:p-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-brand-gold/10 blur-3xl"
            />
            <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
              <div className="space-y-4 lg:col-span-7">
                <Badge>
                  <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>About Softoria Technologies</span>
                </Badge>
                <h2
                  id="softoria-technologies-heading"
                  className="text-2xl font-bold tracking-tight text-brand-text sm:text-3xl"
                >
                  Custom Software &amp; Modern Web Applications for Growing Businesses
                </h2>
                <p className="max-w-2xl text-sm leading-relaxed text-brand-muted sm:text-base">
                  Softoria Technologies builds customized software and modern web applications that help businesses simplify operations and grow with confidence—from customer-facing websites to full-scale enterprise platforms.
                </p>
                <div className="pt-2">
                  <Button asChild variant="primary" size="lg" className="w-full sm:w-auto">
                    <a
                      href="https://softoria-technologies.web.app"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>Visit Softoria Technologies</span>
                      <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </a>
                  </Button>
                </div>
              </div>

              <div className="lg:col-span-5">
                <Card className="rounded-2xl border-brand-border/80 bg-brand-bg/70 p-5 sm:p-6">
                  <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-brand-gold">
                    Core Engineering Services
                  </p>
                  <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                    {softoriaServices.map((service) => {
                      const Icon = service.icon;
                      return (
                        <li
                          key={service.label}
                          className="flex items-center gap-3 rounded-xl border border-brand-border/70 bg-brand-surface/70 px-3.5 py-2.5 text-sm font-medium text-brand-text"
                        >
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-gold/30 bg-brand-gold/10 text-brand-gold">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <span>{service.label}</span>
                        </li>
                      );
                    })}
                  </ul>
                </Card>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* FAQ PREVIEW */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-brand-text">Frequently Asked Questions</h2>
          <Link to="/faq" className="text-sm font-semibold text-brand-gold hover:underline">
            All FAQs &rarr;
          </Link>
        </Reveal>
        <Accordion type="single" collapsible className="space-y-3">
          {faqsPreview.map((item, idx) => (
            <AccordionItem key={item.q} value={`home-faq-${idx}`}>
              <AccordionTrigger>{item.q}</AccordionTrigger>
              <AccordionContent>{item.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* BOTTOM CTA BANNER */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-brand-gold/30 bg-gradient-to-br from-brand-surface via-brand-bg to-brand-surface p-8 text-center sm:p-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-gold/10 blur-3xl"
            />
            <div className="relative z-10 mx-auto max-w-2xl space-y-5">
              <Badge>Start Learning</Badge>
              <h2 className="text-2xl font-extrabold text-brand-text sm:text-4xl">
                Ready to Start Your Next Programming Guide?
              </h2>
              <p className="text-sm leading-relaxed text-brand-muted sm:text-base">
                Browse the course catalogue to preview table of contents and sample pages, or reach out if you have questions about an order.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-3.5 pt-2">
                <Link to="/courses">
                  <Button variant="primary" size="lg" className="w-full sm:w-auto">
                    Explore Courses <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/contact">
                  <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                    Contact Support
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
