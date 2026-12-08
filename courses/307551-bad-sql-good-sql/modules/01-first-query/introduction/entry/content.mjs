// These two Stepik steps contain only their animated banner, with no extra copy.
// Social URLs are intentionally absent until the channels have public addresses.
const base = 'https://zak618.github.io/stepik-course-pages/courses/307551-bad-sql-good-sql/modules/01-first-query/introduction/entry/';
export const version = 'entry-clean-20261208';
const frame = (name, height) => `<p><iframe height="${height}" scrolling="no" src="${base}${name}.html?v=${version}" style="background:#ffffff;border:0;" width="100%"></iframe></p>`;

export const steps = [
  {
    id: 12563994,
    lesson: 2740167,
    text: frame('welcome', 336),
  },
  {
    id: 12564375,
    lesson: 2740167,
    text: frame('channels', 280),
  },
];
