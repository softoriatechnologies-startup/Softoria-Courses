const Coupon = require('../models/Coupon');
const CouponUsage = require('../models/CouponUsage');

const toPaise = (rupees) => Math.round(Number(rupees || 0) * 100);
const toRupees = (paise) => Math.round(paise) / 100;

const getEffectivePricePaise = (course) => {
  const basePaise = toPaise(course.price);
  if (
    typeof course.discountPrice === 'number' &&
    course.discountPrice >= 0 &&
    course.discountPrice < course.price
  ) {
    return toPaise(course.discountPrice);
  }
  return basePaise;
};

const validateAndCalculateCoupon = async ({ code, courses, userId }) => {
  if (!code) {
    return { valid: false, reason: 'Coupon code is required.' };
  }

  const normalizedCode = String(code).trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: normalizedCode }).lean();
  if (!coupon || !coupon.isActive) {
    return { valid: false, reason: 'Invalid or inactive coupon code.' };
  }

  const now = new Date();
  if (coupon.startsAt && now < new Date(coupon.startsAt)) {
    return { valid: false, reason: 'This coupon is not active yet.' };
  }
  if (now > new Date(coupon.expiresAt)) {
    return { valid: false, reason: 'This coupon has expired.' };
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, reason: 'This coupon has reached its usage limit.' };
  }

  if (userId && coupon.perCustomerLimit) {
    const userUses = await CouponUsage.countDocuments({
      coupon: coupon._id,
      user: userId,
    });
    if (userUses >= coupon.perCustomerLimit) {
      return { valid: false, reason: 'You have already used this coupon.' };
    }
  }

  // Determine eligible courses
  const hasCourseFilter = Array.isArray(coupon.applicableCourses) && coupon.applicableCourses.length > 0;
  const hasCatFilter = Array.isArray(coupon.applicableCategories) && coupon.applicableCategories.length > 0;

  let eligibleCourses = courses;
  if (hasCourseFilter || hasCatFilter) {
    const allowedCourseIds = new Set((coupon.applicableCourses || []).map(String));
    const allowedCatIds = new Set((coupon.applicableCategories || []).map(String));
    eligibleCourses = courses.filter((c) => {
      const cid = String(c._id);
      const catId = c.category?._id ? String(c.category._id) : String(c.category || '');
      return allowedCourseIds.has(cid) || (catId && allowedCatIds.has(catId));
    });
    if (eligibleCourses.length === 0) {
      return { valid: false, reason: 'Coupon is not applicable to the courses in your cart.' };
    }
  }

  const totalSubtotalPaise = courses.reduce((sum, c) => sum + getEffectivePricePaise(c), 0);
  const eligibleSubtotalPaise = eligibleCourses.reduce(
    (sum, c) => sum + getEffectivePricePaise(c),
    0
  );

  const minPurchasePaise = toPaise(coupon.minimumPurchase || 0);
  if (totalSubtotalPaise < minPurchasePaise) {
    return {
      valid: false,
      reason: `Minimum order amount of ₹${coupon.minimumPurchase} is required for this coupon.`,
    };
  }

  let discountPaise = 0;
  if (coupon.discountType === 'percentage') {
    discountPaise = Math.round((eligibleSubtotalPaise * coupon.discountValue) / 100);
    if (coupon.maximumDiscount !== null && coupon.maximumDiscount !== undefined) {
      discountPaise = Math.min(discountPaise, toPaise(coupon.maximumDiscount));
    }
  } else if (coupon.discountType === 'fixed') {
    discountPaise = toPaise(coupon.discountValue);
  }

  discountPaise = Math.max(0, Math.min(discountPaise, eligibleSubtotalPaise, totalSubtotalPaise));

  return {
    valid: true,
    coupon: {
      id: coupon._id,
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
    },
    discountPaise,
  };
};

const buildPricingSummary = async ({ courses, couponCode = null, userId = null }) => {
  const items = courses.map((c) => {
    const originalPricePaise = toPaise(c.price);
    const effectivePricePaise = getEffectivePricePaise(c);
    return {
      courseId: c._id,
      title: c.title,
      slug: c.slug,
      thumbnail: c.thumbnail || '',
      difficulty: c.difficulty,
      category: c.category ? { name: c.category.name, slug: c.category.slug } : null,
      originalPrice: toRupees(originalPricePaise),
      effectivePrice: toRupees(effectivePricePaise),
      effectivePricePaise,
      hasCourseDiscount: effectivePricePaise < originalPricePaise,
    };
  });

  const subtotalPaise = items.reduce((sum, it) => sum + it.effectivePricePaise, 0);
  let discountPaise = 0;
  let appliedCoupon = null;
  let couponError = null;

  if (couponCode && items.length > 0) {
    const check = await validateAndCalculateCoupon({ code: couponCode, courses, userId });
    if (check.valid) {
      discountPaise = check.discountPaise;
      appliedCoupon = check.coupon;
    } else {
      couponError = check.reason;
    }
  }

  const finalAmountPaise = Math.max(0, subtotalPaise - discountPaise);

  return {
    items,
    currency: 'INR',
    subtotalPaise,
    discountPaise,
    finalAmountPaise,
    subtotal: toRupees(subtotalPaise),
    discount: toRupees(discountPaise),
    finalAmount: toRupees(finalAmountPaise),
    appliedCoupon,
    couponError,
  };
};

module.exports = {
  toPaise,
  toRupees,
  getEffectivePricePaise,
  validateAndCalculateCoupon,
  buildPricingSummary,
};
