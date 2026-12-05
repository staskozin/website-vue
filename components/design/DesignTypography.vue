<template>
  <div class="typography">
    <div class="body-example">
      <p>Отмерьте <strong>450&nbsp;г риса</strong> и промойте его <em>до прозрачной воды</em>.</p>
      <small class="type-spec">IBM Plex Sans · 24&nbsp;px · 400 · 90% · 1</small>
      <small class="type-spec">Полужирное · 600. Курсив · 400.</small>
    </div>

    <PageDocument class="heading-examples" aria-label="Образцы заголовков статьи">
      <div class="heading-example">
        <h2 role="presentation">Как варить рис</h2>
        <small class="type-spec">H2 · 36&nbsp;px · 400 · 90% · 1</small>
      </div>
      <div class="heading-example">
        <h3 role="presentation">Подготовка</h3>
        <small class="type-spec">H3 · ≈28&nbsp;px · 600 · 90% · 1.4</small>
      </div>
      <div class="heading-example">
        <h4 role="presentation">Промыть рис</h4>
        <small class="type-spec">H4 · 24&nbsp;px · 600 · 90% · 1.4</small>
      </div>
    </PageDocument>

    <div class="axes">
      <div>
        <h3>Насыщенность</h3>
        <dl class="axis">
          <div v-for="weight in weights" :key="weight">
            <dt>{{ weight }}</dt>
            <dd :style="{ fontWeight: weight }">Рис и прозрачная вода</dd>
          </div>
        </dl>
      </div>
      <div>
        <h3>Ширина</h3>
        <dl class="axis">
          <div v-for="width in widths" :key="width">
            <dt>{{ width }}</dt>
            <dd :style="{ fontStretch: width }">Рис и прозрачная вода</dd>
          </div>
        </dl>
      </div>
    </div>

    <h3>Символы</h3>
    <div class="glyphs">
      <p>А Б В Г Д Е Ё Ж З И Й К Л М Н О П Р С Т У Ф Х Ц Ч Ш Щ Ъ Ы Ь Э Ю Я<br>
        а б в г д е ё ж з и й к л м н о п р с т у ф х ц ч ш щ ъ ы ь э ю я</p>
      <p>A B C D E F G H I J K L M N O P Q R S T U V W X Y Z<br>
        a b c d e f g h i j k l m n o p q r s t u v w x y z</p>
      <p>0 1 2 3 4 5 6 7 8 9<br>« » „ “ ‘ ’ — – -<br>+ − × ÷ = ≠ ≤ ≥ ± √ ∞ ¼ ½ ¾ ⅓ 2⁄3 % ₽ € $ £ ¥</p>
    </div>
  </div>
</template>

<script setup lang="ts">
const weights = [100, 200, 300, 400, 500, 600]
const widths = ['75%', '80%', '85%', '90%', '95%', '100%']
</script>

<style scoped>
.typography {
  line-height: 1.4;
}

.body-example p {
  margin: 0;
  line-height: 1;
}

.heading-examples {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));
  align-items: baseline;
  gap: 0.75em 1em;
  margin-block: 1em;
}

.heading-examples .heading-example > :is(h2, h3, h4) {
  margin: 0;
}

.axes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
  gap: 0 1em;
}

.axes h3 {
  margin-bottom: 0.5em;
}

.axis {
  margin: 0;
}

.axis > div {
  display: grid;
  grid-template-columns: 4ch minmax(0, 1fr);
  gap: 0.5em;
  align-items: baseline;
  padding-block: 4px;
}

.axis dt {
  font-size: 0.75em;
  white-space: nowrap;
}

.axis dd {
  margin: 0;
}

.glyphs p {
  margin-block: 0.5em;
}
</style>
