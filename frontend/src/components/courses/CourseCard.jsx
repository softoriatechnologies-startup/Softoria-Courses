import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, FileText, ShoppingCart } from 'lucide-react';
import { toast } from 'sonner';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { useCart } from '../../context/CartContext';

export default function CourseCard({ course }) {
  const { addToCart } = useCart();
  const [addedMsg, setAddedMsg] = useState('');

  const handleAdd = async () => {
    try {
      await addToCart(course._id);
      setAddedMsg('Added');
      toast.success(`"${course.title}" added to cart`);
    } catch (err) {
      const msg = err.response?.data?.message || 'Unable to add course to cart.';
      setAddedMsg(msg.includes('already') ? 'In Cart' : 'Error');
      toast.error(msg);
    }
  };
  const hasDiscount =
    typeof course.discountPrice === 'number' &&
    course.discountPrice >= 0 &&
    course.discountPrice < course.price;

  return (
    <Card className="group flex h-full flex-col justify-between rounded-2xl transition-all duration-200 hover:-translate-y-1 motion-reduce:hover:translate-y-0 hover:border-brand-gold/60 hover:shadow-lg hover:shadow-brand-gold/10">
      <div className="space-y-3">
        <div className="flex aspect-video items-center justify-center overflow-hidden rounded-xl border border-brand-border bg-brand-bg">
          {course.thumbnail ? (
            <img
              src={course.thumbnail}
              alt={course.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-brand-gold">
              <FileText className="h-9 w-9" />
              <span className="text-[11px] font-semibold uppercase tracking-wider">PDF Course</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {course.category?.name && <Badge>{course.category.name}</Badge>}
          <span className="text-xs text-brand-muted">{course.difficulty}</span>
          {course.pageCount ? (
            <span className="ml-auto inline-flex items-center gap-1 text-xs text-brand-muted">
              <BookOpen className="h-3.5 w-3.5 text-brand-gold" />
              {course.pageCount} pages
            </span>
          ) : null}
        </div>

        <h3 className="text-lg font-bold text-brand-text line-clamp-2">{course.title}</h3>
        <p className="text-sm text-brand-muted line-clamp-2">{course.shortDescription}</p>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-brand-border pt-4">
        <div className="flex items-baseline gap-2">
          <span className="text-lg font-bold text-brand-gold">
            &#8377;{hasDiscount ? course.discountPrice : course.price}
          </span>
          {hasDiscount && (
            <span className="text-xs text-brand-muted line-through">&#8377;{course.price}</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button variant="primary" onClick={handleAdd} className="px-3 py-1.5 text-xs">
            <ShoppingCart className="h-3.5 w-3.5" /> {addedMsg || 'Add'}
          </Button>
          <Link to={`/courses/${course.slug}`}>
            <Button variant="secondary" className="px-3 py-1.5 text-xs">
              Details
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
}
