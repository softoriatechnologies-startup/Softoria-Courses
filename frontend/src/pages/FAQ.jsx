import React from 'react';
import Badge from '../components/ui/Badge';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '../components/ui/accordion';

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
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-14 sm:px-6 lg:px-8">
      <div className="space-y-2 text-center">
        <Badge>Help Center</Badge>
        <h1 className="text-3xl font-extrabold text-brand-text sm:text-4xl">
          Frequently Asked Questions
        </h1>
        <p className="text-sm text-brand-muted">
          Everything you need to know about our downloadable programming courses.
        </p>
      </div>

      <Accordion type="single" collapsible defaultValue="item-0" className="space-y-3">
        {faqs.map((item, idx) => (
          <AccordionItem key={item.q} value={`item-${idx}`}>
            <AccordionTrigger>{item.q}</AccordionTrigger>
            <AccordionContent>{item.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
