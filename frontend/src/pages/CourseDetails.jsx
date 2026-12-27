import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { BookOpen, CheckCircle2, Eye, FileText, Globe, Layers, ShoppingCart } from 'lucide-react';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import CourseCard from '../components/courses/CourseCard';
import PdfPreviewModal from '../components/courses/PdfPreviewModal';
import FormattedDescription from '../components/courses/FormattedDescription';
import { courseService } from '../services/courseService';
import { useCart } from '../context/CartContext';

export default function CourseDetails() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cartMsg, setCartMsg] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewData, setPreviewData] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    courseService
      .getBySlug(slug)
      .then((res) => {
        if (active) setCourse(res.data);
      })
      .catch(() => {
        if (active) setError('Course not found or unavailable.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [slug]);

  const handleOpenPreview = async () => {
    try {
      const res = await courseService.getPreview(slug);
      setPreviewData(res.data);
      setPreviewOpen(true);
    } catch {
      setPreviewData({ title: course?.title, pageCount: course?.pageCount, approvedPreviewPages: [] });
      setPreviewOpen(true);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <Card className="h-96 animate-pulse" />
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <Card className="space-y-4">
          <h1 className="text-2xl font-bold text-brand-text">{error || 'Course not found'}</h1>
          <Link to="/courses">
            <Button variant="secondary">Back to Courses</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const hasDiscount =
    typeof course.discountPrice === 'number' &&
    course.discountPrice >= 0 &&
    course.discountPrice < course.price;

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-3">
            {course.category?.name && <Badge>{course.category.name}</Badge>}
            <span className="text-xs text-brand-muted">{course.difficulty}</span>
          </div>

          <h1 className="text-3xl font-extrabold text-brand-text sm:text-4xl">{course.title}</h1>
          <FormattedDescription text={course.description} />

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Card className="p-3.5 text-xs">
              <Layers className="mb-1 h-4 w-4 text-brand-gold" />
              <div className="text-brand-muted">Difficulty</div>
              <div className="font-semibold text-brand-text">{course.difficulty}</div>
            </Card>
            <Card className="p-3.5 text-xs">
              <Globe className="mb-1 h-4 w-4 text-brand-gold" />
              <div className="text-brand-muted">Language</div>
              <div className="font-semibold text-brand-text">{course.language}</div>
            </Card>
            <Card className="p-3.5 text-xs">
              <BookOpen className="mb-1 h-4 w-4 text-brand-gold" />
              <div className="text-brand-muted">Length</div>
              <div className="font-semibold text-brand-text">{course.pageCount} pages</div>
            </Card>
            <Card className="p-3.5 text-xs">
              <FileText className="mb-1 h-4 w-4 text-brand-gold" />
              <div className="text-brand-muted">Format</div>
              <div className="font-semibold text-brand-text">{course.fileFormat}</div>
            </Card>
          </div>

          {course.learningObjectives?.length > 0 && (
            <Card className="space-y-3">
              <h2 className="text-lg font-bold text-brand-text">What You Will Learn</h2>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {course.learningObjectives.map((obj, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-brand-text">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-gold" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {course.courseContents?.length > 0 && (
            <Card className="space-y-3">
              <h2 className="text-lg font-bold text-brand-text">Table of Contents</h2>
              <ul className="space-y-2 text-sm text-brand-muted">
                {course.courseContents.map((item, i) => (
                  <li key={i} className="border-b border-brand-border/60 pb-2 last:border-none">
                    {item}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        {/* SIDEBAR */}
        <div>
          <Card className="sticky top-24 space-y-5">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-brand-gold">
                &#8377;{hasDiscount ? course.discountPrice : course.price}
              </span>
              {hasDiscount && (
                <span className="text-sm text-brand-muted line-through">&#8377;{course.price}</span>
              )}
            </div>

            <div className="space-y-2.5">
              <Button
                variant="primary"
                className="w-full"
                onClick={async () => {
                  try {
                    await addToCart(course._id);
                    navigate('/cart');
                  } catch {
                    navigate('/cart');
                  }
                }}
              >
                Buy Now
              </Button>
              <Button
                variant="secondary"
                className="w-full"
                onClick={async () => {
                  setCartMsg('');
                  try {
                    await addToCart(course._id);
                    setCartMsg('Added to cart.');
                  } catch (err) {
                    setCartMsg(err.response?.data?.message || err.message);
                  }
                }}
              >
                <ShoppingCart className="h-4 w-4" /> Add to Cart
              </Button>
              {cartMsg && <p className="text-xs text-brand-gold text-center">{cartMsg}</p>}
              <Button variant="ghost" className="w-full" onClick={handleOpenPreview}>
                <Eye className="h-4 w-4" /> Preview Sample Pages
              </Button>
            </div>

            {course.prerequisites?.length > 0 && (
              <div className="border-t border-brand-border pt-4">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-brand-muted">
                  Prerequisites
                </h3>
                <ul className="space-y-1 text-xs text-brand-text">
                  {course.prerequisites.map((p, i) => (
                    <li key={i}>• {p}</li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </div>
      </div>

      {course.relatedCourses?.length > 0 && (
        <section className="space-y-6 border-t border-brand-border pt-10">
          <h2 className="text-2xl font-bold text-brand-text">Related Courses</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {course.relatedCourses.map((rc) => (
              <CourseCard key={rc._id} course={rc} />
            ))}
          </div>
        </section>
      )}

      <PdfPreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        previewData={previewData}
      />
    </div>
  );
}
