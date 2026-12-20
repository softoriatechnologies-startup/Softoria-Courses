import React from 'react';
import Card from '../components/ui/Card';

export default function About() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-14 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-extrabold text-brand-text">About Softoria Courses</h1>
        <p className="mt-2 text-base text-brand-muted">
          Practical programming education delivered as structured, self-paced downloadable PDFs.
        </p>
      </div>

      <Card className="space-y-4 text-sm leading-relaxed text-brand-muted">
        <p>
          Softoria Courses provides clear, beginner-friendly programming guides designed to help learners understand core concepts, practice with real code examples, and build confidence at their own pace.
        </p>
        <p>
          Every course is organized into logical modules, complete with syntax reference tables, hands-on exercises, and knowledge checks—accessible offline anytime after purchase.
        </p>
      </Card>
    </div>
  );
}
