import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Eye, ArrowRight } from 'lucide-react';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Reveal from '../components/ui/Reveal';

export default function About() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-14 sm:px-6 lg:px-8">
      <Reveal className="space-y-2">
        <Badge>About Us</Badge>
        <h1 className="text-3xl font-extrabold text-brand-text sm:text-4xl">About Softoria Courses</h1>
        <p className="mt-2 text-base text-brand-muted">
          Practical programming education delivered as structured, self-paced downloadable PDFs.
        </p>
      </Reveal>

      <Reveal delay={70}>
        <Card className="space-y-4 rounded-2xl text-sm leading-relaxed text-brand-muted">
          <p>
            Softoria Courses provides clear, beginner-friendly programming guides designed to help learners understand core concepts and build confidence at their own pace.
          </p>
          <p>
            Courses are delivered as downloadable PDFs with structured details—such as difficulty level, language, page count, learning objectives, and table of contents—plus administrator-approved sample page previews where available.
          </p>
        </Card>
      </Reveal>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <Reveal delay={120}>
          <Card className="h-full space-y-3 rounded-2xl">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-brand-gold/30 bg-brand-gold/10 text-brand-gold">
              <BookOpen className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-bold text-brand-text">Structured Self-Paced PDFs</h2>
            <p className="text-sm leading-relaxed text-brand-muted">
              Download your purchased PDFs from your learning dashboard and study offline across laptop, tablet, or mobile devices.
            </p>
          </Card>
        </Reveal>
        <Reveal delay={170}>
          <Card className="h-full space-y-3 rounded-2xl">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-brand-gold/30 bg-brand-gold/10 text-brand-gold">
              <Eye className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-bold text-brand-text">Transparent Previews</h2>
            <p className="text-sm leading-relaxed text-brand-muted">
              Inspect each course&apos;s table of contents and administrator-approved sample pages before adding it to your cart.
            </p>
          </Card>
        </Reveal>
      </div>

      <Reveal delay={200} className="pt-2">
        <Link to="/courses" className="inline-block w-full sm:w-auto">
          <Button variant="primary" size="default" className="w-full sm:w-auto">
            Explore Courses <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </Reveal>
    </div>
  );
}
