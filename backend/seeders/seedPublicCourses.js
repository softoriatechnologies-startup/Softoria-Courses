/**
 * Development / Demo Seeder for Public Courses & Categories.
 * Run manually with `node seeders/seedPublicCourses.js` once MONGODB_URI is configured.
 * Does NOT expose or copy any paid PDFs into public folders.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Category = require('../models/Category');
const Course = require('../models/Course');

const categoriesSeed = [
  { name: 'HTML', slug: 'html', description: 'Semantic HTML5, forms, accessibility, and SEO fundamentals.' },
  { name: 'CSS', slug: 'css', description: 'Modern CSS3, Flexbox, Grid, responsive design, and animations.' },
  { name: 'JavaScript', slug: 'javascript', description: 'ES6+, DOM, async/await, Fetch API, and browser APIs.' },
  { name: 'React.js', slug: 'reactjs', description: 'Components, Hooks, Router, state management, and performance.' },
  { name: 'Node.js', slug: 'nodejs', description: 'Server-side JavaScript, streams, file system, and APIs.' },
  { name: 'Express.js', slug: 'expressjs', description: 'REST APIs, middleware, JWT auth, and security.' },
  { name: 'MySQL', slug: 'mysql', description: 'Relational databases, SQL queries, JOINs, and indexing.' },
  { name: 'MongoDB', slug: 'mongodb', description: 'Document modeling, Aggregation Pipeline, and Mongoose.' },
  { name: 'Full-Stack Development', slug: 'full-stack-development', description: 'End-to-end web application architecture.' },
];

async function seed() {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is required to run the development seeder.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);

  const categoryMap = {};
  for (const cat of categoriesSeed) {
    const doc = await Category.findOneAndUpdate(
      { slug: cat.slug },
      { ...cat, isActive: true },
      { upsert: true, new: true }
    );
    categoryMap[cat.slug] = doc._id;
  }

  const coursesSeed = [
    {
      title: 'HTML5 Complete Course',
      slug: 'html-complete-course',
      shortDescription: 'Master semantic HTML5, forms, tables, accessibility, and SEO-ready markup.',
      description: 'A structured, beginner-friendly guide to modern HTML5 with real-world examples, lab exercises, and interview preparation.',
      category: categoryMap.html,
      price: 499,
      discountPrice: 299,
      difficulty: 'Beginner',
      language: 'English',
      pageCount: 68,
      fileFormat: 'PDF',
      learningObjectives: ['Write valid semantic HTML5', 'Build accessible forms & tables', 'Optimize document metadata for SEO'],
      prerequisites: ['Basic computer literacy', 'Any modern web browser and code editor'],
      courseContents: ['01. Web Foundations', '02. Elements & Attributes', '03. Metadata & SEO', '04. Forms & Validation', '05. Semantic Landmarks'],
      previewPages: [1, 2, 3],
      isPublished: true,
    },
    {
      title: 'CSS3 Complete Course',
      slug: 'css3-complete-course',
      shortDescription: 'Build responsive layouts with Flexbox, CSS Grid, custom properties, and animations.',
      description: 'Learn modern CSS3 from the box model and specificity to responsive design, dark mode, and production architecture.',
      category: categoryMap.css,
      price: 599,
      discountPrice: 349,
      difficulty: 'Beginner',
      language: 'English',
      pageCount: 92,
      fileFormat: 'PDF',
      learningObjectives: ['Master Flexbox & CSS Grid', 'Create mobile-first responsive UIs', 'Use CSS variables and transitions'],
      prerequisites: ['Basic HTML5 knowledge'],
      courseContents: ['01. Selectors & Cascade', '02. Box Model', '03. Flexbox', '04. CSS Grid', '05. Responsive Media Queries'],
      previewPages: [1, 2, 3],
      isPublished: true,
    },
    {
      title: 'JavaScript ES6+ Complete Course',
      slug: 'javascript-complete-course',
      shortDescription: 'Learn core JavaScript, DOM manipulation, Promises, async/await, and Fetch API.',
      description: 'A complete guide to modern JavaScript for frontend and backend development, packed with examples and lab exercises.',
      category: categoryMap.javascript,
      price: 799,
      discountPrice: 499,
      difficulty: 'Intermediate',
      language: 'English',
      pageCount: 110,
      fileFormat: 'PDF',
      learningObjectives: ['Master ES6+ syntax & closures', 'Manipulate the DOM & events', 'Handle async APIs with async/await'],
      prerequisites: ['HTML5 & CSS3 fundamentals'],
      courseContents: ['01. Variables & Types', '02. Functions & Closures', '03. Arrays & Objects', '04. DOM & Events', '05. Async/Await & Fetch'],
      previewPages: [1, 2, 3],
      isPublished: true,
    },
  ];

  for (const c of coursesSeed) {
    await Course.findOneAndUpdate({ slug: c.slug }, c, { upsert: true, new: true });
  }

  console.log('Development categories and sample courses seeded.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
