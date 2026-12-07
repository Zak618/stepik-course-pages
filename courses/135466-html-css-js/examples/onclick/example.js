// One local prototype. No course content is changed by this file.
window.INTERACTIVE_EXAMPLE={
  step:5810132,
  title:'Обработчик onclick',
  variants:[
    {
      id:'function',label:'Вызов функции',
      hint:'Нажмите на кнопку. Затем поменяйте сообщение в JavaScript и запустите код ещё раз.',
      html:'<button type="button" onclick="showMessage()">\n  Нажмите меня\n</button>\n\n<p id="message" aria-live="polite">\n  Пока ничего не произошло.\n</p>',
      js:"function showMessage() {\n  const message = document.querySelector('#message');\n  message.textContent = 'Получилось! Обработчик сработал.';\n}",
    },
    {
      id:'inline',label:'Код в атрибуте',
      hint:'Здесь обработчик меняет саму кнопку. Весь JavaScript находится в HTML.',
      html:'<button\n  type="button"\n  onclick="this.textContent = \'Готово\'; this.disabled = true"\n>\n  Подтвердить\n</button>\n\n<p>После нажатия кнопка станет недоступной.</p>',
      js:'',
    },
    {
      id:'arguments',label:'Аргументы',
      hint:'Две кнопки вызывают одну функцию, но передают ей разные сообщения.',
      html:'<div class="buttons">\n  <button type="button" onclick="showMessage(\'Привет!\')">\n    Поздороваться\n  </button>\n  <button type="button" onclick="showMessage(\'Пока!\')">\n    Попрощаться\n  </button>\n</div>\n\n<p id="message" aria-live="polite">\n  Какое сообщение покажем?\n</p>',
      js:"function showMessage(text) {\n  const message = document.querySelector('#message');\n  message.textContent = text;\n}",
    },
  ],
  css:`body {
  margin: 0;
  padding: 36px 22px;
  font: 16px/1.6 system-ui, sans-serif;
  color: #29334b;
  text-align: center;
}

button {
  padding: 12px 20px;
  border: 0;
  border-radius: 10px;
  background: #6260df;
  color: white;
  font: 600 15px system-ui, sans-serif;
  cursor: pointer;
}

button:focus-visible {
  outline: 3px solid #b8b5ff;
  outline-offset: 4px;
}

button:disabled {
  background: #e2e2ef;
  color: #6c6e89;
  cursor: default;
}

.buttons {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px;
}

p {
  margin: 22px 0 0;
}

#message {
  padding: 16px;
  border: 1px solid #e8e8f3;
  border-radius: 12px;
  background: #f8f8fd;
}
`,
};
