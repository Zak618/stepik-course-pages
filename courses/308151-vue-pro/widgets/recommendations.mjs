export const recommendationsVersion='vue-pro-next-20261207-1';
export const recommendations=[
  {id:305734,title:'Go-шечка Pro MAX',tag:'Серверная разработка',text:'Хотите написать не только интерфейс, но и сервер? В Go-шечке Pro MAX есть Go, PostgreSQL и работа над сервисом доставки целиком.',note:'Часть Vue, Git и Docker будет знакома. Сначала сравните программу с уже пройденными темами.'},
  {id:183142,title:'FullStack Pro MAX',tag:'Frontend и Backend на PHP',text:'Если хотите делать серверную часть на PHP, присмотритесь к FullStack Pro MAX. В программе PHP, SQL и MySQL, работа с базой данных и проекты, в которых интерфейс соединяется с сервером.',note:'В курсе есть и основы HTML, CSS и JavaScript. Часть тем уже знакома, поэтому перед покупкой сравните программы.'},
  {id:200517,title:'React (pro)',tag:'Интерфейсы на React',text:'В React (pro) будете делать интерфейсы на React. Можно сравнить работу компонентов и состояния с тем, что вы изучили во Vue.',note:'Это отдельное направление, а не обязательное продолжение Vue. Перед покупкой посмотрите программу и требования.'},
];
const e=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function renderRecommendations(){
  const cards=recommendations.map(item=>`<article class="recommendation"><div class="recommendation-top"><img src="../../../assets/course-covers/${item.id}.png" alt="" width="64" height="64"><div><small>${e(item.tag)}</small><h2>${e(item.title)}</h2></div></div><p>${e(item.text)}</p><p class="overlap">${e(item.note)}</p><a href="https://stepik.org/a/${item.id}" target="_blank" rel="noopener noreferrer">Посмотреть программу ↗</a></article>`).join('');
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="recommendations.css?v=${recommendationsVersion}"><link rel="icon" href="data:,"><title>Продолжение после Vue</title></head><body><main>${cards}</main></body></html>`;
}
