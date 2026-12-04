// Local preview addition. The shared catalogue is not modified.
window.COURSE_INTRO_CONFIG = {id:308151,title:'Vue (pro)'};
const catalog = window.INTRO_CATALOG;
if (!catalog.courses.some(c => c.id === 308151)) {
 catalog.courses.push({id:308151,title:'Vue (pro)',track:'web',free:true,description:'Vue 3 на JavaScript. Компоненты, формы, Router, Pinia, HTTP API, тесты и публикация. Приложение доставки и самостоятельный проект записи на мероприятия.'});
 catalog.tracks.find(t => t.id === 'web').stages.splice(3,0,{title:'Vue',note:'После основ JavaScript',courses:[308151]});
}
