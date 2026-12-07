import {htmlExamples} from './html.mjs';
import {cssExamples} from './css.mjs';
import {javascriptExamples} from './javascript.mjs';
import {browserExamples} from './browser.mjs';
export const examples=[...htmlExamples,...cssExamples,...javascriptExamples,...browserExamples].map(example=>({
  ...example,
  drag:[4007705,5816219,5816233].includes(example.step),
  variants:example.variants.map((variant,index)=>({...variant,id:String(index+1),css:variant.css.replace('translateX(180px)','translateX(120px)')})),
}));
export const version='html-interactive-20261207-1';
export const folder='courses/135466-html-css-js/examples';
export const base='https://zak618.github.io/stepik-course-pages/';
