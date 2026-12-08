// Native Stepik text. The small external frames contain only the animated art.
// Social URLs are intentionally absent until the channels have public addresses.
const base = 'https://zak618.github.io/stepik-course-pages/courses/307551-bad-sql-good-sql/modules/01-first-query/introduction/entry/';
export const version = 'entry-20261208';
const frame = (name, height) => `<p><iframe height="${height}" scrolling="no" src="${base}${name}.html?v=${version}" style="background:#ffffff;border:0;" width="100%"></iframe></p>`;
const p = text => `<p style="font-size:18px;color:#352b45;margin:0 0 20px;">${text}</p>`;

export const steps = [
  {
    id: 12563994,
    lesson: 2740167,
    text: frame('welcome', 336) + '\n\n' + p('Запрос выполнился без ошибок. Но почему тогда в отчёте пропал покупатель, а сумма заказов выросла вдвое? На курсе будем разбирать такие случаи, писать свои запросы и проверять, что на самом деле получилось.'),
  },
  {
    id: 12564375,
    lesson: 2740167,
    text: frame('channels', 280) + '\n\n' + p('В Telegram и VK будем разбирать код и ошибки, которые легко пропустить. Иногда уйдём в другие темы, не всё же крутиться вокруг SQL. Там же будут новые задачи и новости курсов.') + '\n\n' + p('Вопросы по заданиям оставляйте под нужным шагом. Так рядом будут и условие, и ваш запрос. Всё, что нужно для прохождения курса, останется здесь, на Stepik.'),
  },
];
