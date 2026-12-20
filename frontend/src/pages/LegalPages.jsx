import React from 'react';
import Card from '../components/ui/Card';

function LegalLayout({ title, children }) {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-brand-text">{title}</h1>
      <Card className="space-y-4 text-sm leading-relaxed text-brand-muted">{children}</Card>
    </div>
  );
}

export function PrivacyPolicy() {
  return (
    <LegalLayout title="Privacy Policy">
      <p>We collect only the account, order, and contact information needed to deliver purchased digital courses and respond to support enquiries.</p>
      <p>Payment details are handled directly by Razorpay. We never store raw card or banking credentials, and passwords are always hashed.</p>
    </LegalLayout>
  );
}

export function TermsConditions() {
  return (
    <LegalLayout title="Terms & Conditions">
      <p>Purchased course PDFs are licensed for individual, non-commercial learning use. Redistributing, reselling, or republishing course PDFs without written permission is prohibited.</p>
    </LegalLayout>
  );
}

export function RefundPolicy() {
  return (
    <LegalLayout title="Refund Policy">
      <p>Because our courses are downloadable digital PDF products, purchases are generally final once a file has been downloaded. If you experience duplicate charges or technical delivery issues, please contact support with your order ID for review.</p>
    </LegalLayout>
  );
}

export function DigitalDeliveryPolicy() {
  return (
    <LegalLayout title="Digital Product / Download Policy">
      <p>After payment verification, purchased PDFs are unlocked immediately in your Customer Dashboard for authorized download.</p>
    </LegalLayout>
  );
}
