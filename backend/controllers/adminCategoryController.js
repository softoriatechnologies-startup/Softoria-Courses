const mongoose = require('mongoose');
const Category = require('../models/Category');
const Course = require('../models/Course');
const { logAdminAction } = require('../utils/adminLogger');

const safeRegex = (val) =>
  String(val || '').trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.listCategories = async (req, res, next) => {
  try {
    const { search = '' } = req.query;
    const match = {};
    if (search) {
      const rx = safeRegex(search);
      match.$or = [{ name: { $regex: rx, $options: 'i' } }, { slug: { $regex: rx, $options: 'i' } }];
    }

    const categories = await Category.aggregate([
      { $match: match },
      {
        $lookup: {
          from: 'courses',
          localField: '_id',
          foreignField: 'category',
          as: 'courses',
        },
      },
      {
        $addFields: {
          courseCount: { $size: '$courses' },
        },
      },
      { $project: { courses: 0 } },
      { $sort: { name: 1 } },
    ]);

    res.status(200).json({ success: true, data: categories });
  } catch (error) {
    next(error);
  }
};

exports.createCategory = async (req, res, next) => {
  try {
    const { name, slug, description = '', isActive = true } = req.body;
    if (!name || !slug) {
      return res.status(400).json({ success: false, message: 'Name and slug are required.' });
    }

    const normalizedSlug = String(slug).trim().toLowerCase();
    const existing = await Category.findOne({
      $or: [{ slug: normalizedSlug }, { name: String(name).trim() }],
    }).lean();
    if (existing) {
      return res.status(409).json({ success: false, message: 'Category name or slug already exists.' });
    }

    const created = await Category.create({
      name: String(name).trim().slice(0, 80),
      slug: normalizedSlug,
      description: String(description || '').trim(),
      isActive: Boolean(isActive),
    });

    await logAdminAction({
      adminId: req.user._id,
      action: 'CATEGORY_CREATE',
      resourceType: 'Category',
      resourceId: created._id,
      details: { name: created.name, slug: created.slug },
    });

    res.status(201).json({ success: true, data: created });
  } catch (error) {
    next(error);
  }
};

exports.updateCategory = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid category ID.' });
    }

    const updates = {};
    if (req.body.name !== undefined) updates.name = String(req.body.name).trim().slice(0, 80);
    if (req.body.slug !== undefined) updates.slug = String(req.body.slug).trim().toLowerCase();
    if (req.body.description !== undefined) updates.description = String(req.body.description).trim();
    if (typeof req.body.isActive === 'boolean') updates.isActive = req.body.isActive;

    const updated = await Category.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();
    if (!updated) return res.status(404).json({ success: false, message: 'Category not found.' });

    await logAdminAction({
      adminId: req.user._id,
      action: 'CATEGORY_UPDATE',
      resourceType: 'Category',
      resourceId: updated._id,
      details: { name: updated.name },
    });

    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid category ID.' });
    }

    const hasCourses = await Course.exists({ category: req.params.id });
    if (hasCourses) {
      return res.status(409).json({
        success: false,
        message: 'Cannot delete category while courses are assigned to it.',
      });
    }

    const deleted = await Category.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Category not found.' });

    await logAdminAction({
      adminId: req.user._id,
      action: 'CATEGORY_DELETE',
      resourceType: 'Category',
      resourceId: deleted._id,
      details: { name: deleted.name },
    });

    res.status(200).json({ success: true, message: 'Category deleted.' });
  } catch (error) {
    next(error);
  }
};
