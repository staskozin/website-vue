<template>
  <PageDocument>
    <h2 id="article-example">Как иллюстрации помогают читать рецепт</h2>
    <p>
      По фотографии проще понять, что должно получиться на каждом этапе.
      В <NuxtLink to="/rice-calculator">рецепте риса</NuxtLink> кадр с промыванием показывает уровень воды,
      а кадр с кастрюлей — момент, когда кипение уже заметно.
    </p>
    <p>
      Подпись сообщает <strong>что делать дальше</strong>. Слова <em>промыть до прозрачности</em>
      дают читателю ориентир, который можно проверить на кухне.
    </p>
    <p>Количество воды меняется вместе с массой риса. Время под крышкой указано отдельно.</p>

    <h3 id="article-preparation">Что подготовить</h3>
    <ul>
      <li>Продукты
        <ul>
          <li>Круглый рис</li>
          <li>Вода</li>
        </ul>
      </li>
      <li>Кастрюлю с крышкой</li>
    </ul>

    <h4 id="article-steps">Порядок действий</h4>
    <ol>
      <li>Промойте рис.</li>
      <li>Доведите воду до кипения.
        <ol>
          <li>Накройте кастрюлю крышкой.</li>
          <li>Убавьте огонь.</li>
        </ol>
      </li>
      <li>Дайте рису постоять под крышкой.</li>
    </ol>

    <blockquote>
      <p>Подпись к фотографии отвечает на вопрос, что делать на этом шаге.</p>
    </blockquote>

    <table>
      <caption>Время приготовления</caption>
      <thead>
        <tr><th scope="col">Этап</th><th scope="col">Время</th></tr>
      </thead>
      <tbody>
        <tr><td>На огне</td><td>15&nbsp;мин</td></tr>
        <tr><td>Под крышкой</td><td>15&nbsp;мин</td></tr>
      </tbody>
    </table>

    <p>В коде количество воды хранится в переменной <code>water</code>. Пример расчёта для круглого риса:</p>
    <pre><code>const rice = 450
const water = Math.round(rice * 1.15)</code></pre>

    <figure id="article-figure">
      <ImageResponsive>
        <NuxtImg
          class="article-image"
          src="/img/rice-calculator/pot-sushi-1.jpg"
          alt="Рис промывают в кастрюле под струёй воды"
          width="1024"
          height="768"
          loading="lazy"
        />
      </ImageResponsive>
      <figcaption>
        Первый шаг рецепта. Промойте рис до прозрачности воды.
        <small class="type-spec">Подпись в статье · 24&nbsp;px · 400 · 90% · 1.4</small>
      </figcaption>
    </figure>

    <h3 id="typesetting">Правила набора текста</h3>
    <dl>
      <dt>Кавычки</dt>
      <dd>«В разделе „Рецепты“ появилась новая статья».</dd>
      <dt>Длинное тире, короткое тире и дефис</dt>
      <dd>Рис — гарнир. Варить 12–15&nbsp;минут. Цель — пошаговый веб-рецепт.</dd>
      <dt>Неразрывные пробелы после коротких предлогов и союзов</dt>
      <dd>Промойте рис в&nbsp;кастрюле и&nbsp;добавьте воду.</dd>
      <dt>Число с единицей измерения</dt>
      <dd>450&nbsp;г риса, 15&nbsp;минут, 20&nbsp;°C.</dd>
      <dt>Деньги, даты, проценты, диапазоны и большие числа</dt>
      <dd>1 250&nbsp;₽, 5&nbsp;декабря 2026&nbsp;года, 15&nbsp;%, 3–5&nbsp;кг, 1 250 000.</dd>
    </dl>
  </PageDocument>
</template>

<style scoped>
.article-image {
  max-width: 100%;
  height: auto;
}

pre {
  overflow-x: auto;
  overflow-wrap: normal;
}
</style>
