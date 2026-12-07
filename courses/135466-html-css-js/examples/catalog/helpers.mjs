export const variant=(label,html='',css='',js='',extra={})=>({label,html,css,js,...extra});
export const entry=(step,title,variants,extra={})=>({step,title,variants,...extra});
export const consoleExample=(step,title,js,expect,extra={})=>entry(step,title,[variant('Пример','','',js,{expectLogs:expect})],{presentation:'console',defaultLanguage:'js',...extra});
export const art='../assets/landscape.svg';
