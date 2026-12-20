import React from 'react';
import Card from '../components/ui/Card';

const faqs = [
  { q: 'How are the courses delivered?', a: 'All courses are delivered as downloadable PDF files accessible from your learning dashboard after purchase.' },
  { q: 'Can I preview a course before buying?', a: 'Yes, each Course Details page lets you inspect the table of contents and administrator-approved sample pages.' },
  { q: 'What payment methods are supported?', a: 'Payments are processed securely in INR through Razorpay (UPI, cards, netbanking).' },
  { q: 'Do I need an account to purchase?', a: 'Yes, an account ensures your purchased PDFs remain accessible in your dashboard whenever you need to re-download them.' },
  { q: 'Can I study offline?', a: 'Yes, once downloaded, you can read the PDF on any laptop, tablet, or mobile device.' },
  { q: 'What is the refund policy?', a: 'Please review our Refund Policy page for details regarding digital product purchases.' },
];

export default function FAQ() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-brand-text">Frequently Asked Questions</h1>
      <div className="space-y-4">
        {faqs.map((item) => (
          <Card key={item.q} className="space-y-2">
            <h2 className="text-base font-bold text-brand-gold">{item.q}</h2>
            <p className="text-sm text-brand-muted">{item.a}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
