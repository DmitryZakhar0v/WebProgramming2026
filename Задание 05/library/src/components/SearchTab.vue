<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({ data: Object })
const query = ref('')
const author = ref('')
const topic = ref('')
const publisher = ref('')
const selectedId = ref('')
const topics = computed(() => [...new Set(props.data.books.map(book => book.topic))].sort())
const publishers = computed(() => [...new Set(props.data.books.map(book => book.publisher))].sort())
const results = computed(() => props.data.books.filter(book =>
  book.title.toLocaleLowerCase('ru').includes(query.value.trim().toLocaleLowerCase('ru')) &&
  (!author.value || book.authorIds.includes(author.value)) &&
  (!topic.value || book.topic === topic.value) &&
  (!publisher.value || book.publisher === publisher.value)))
const selected = computed(() => results.value.find(book => book.id === selectedId.value))
const places = computed(() => props.data.copies.filter(copy => copy.bookId === selectedId.value))
function authorNames(book) {
  return book.authorIds.map(id => props.data.authors.find(author => author.id === id)?.name).join(', ')
}
function clearFilters() {
  query.value = author.value = topic.value = publisher.value = ''
}
watch(results, rows => {
  if (!rows.some(book => book.id === selectedId.value))
    selectedId.value = rows[0]?.id || ''
}, { immediate: true })
watch(() => props.data, () => {
  if (!props.data.authors.some(row => row.id === author.value)) author.value = ''
  if (!topics.value.includes(topic.value)) topic.value = ''
  if (!publishers.value.includes(publisher.value)) publisher.value = ''
})
</script>

<template>
  <section class="panel">
    <h2>Поиск книги</h2>
    <div class="filters">
      <label>Название<input v-model="query" placeholder="Например, Код и сети"></label>
      <label>Автор<select v-model="author" aria-label="Автор"><option value="">Все авторы</option>
        <option v-for="row in data.authors" :key="row.id" :value="row.id">{{ row.name }}</option>
      </select></label>
      <label>Тематика<select v-model="topic" aria-label="Тематика"><option value="">Все тематики</option>
        <option v-for="row in topics" :key="row">{{ row }}</option></select></label>
      <label>Издательство<select v-model="publisher" aria-label="Издательство"><option value="">Все издательства</option>
        <option v-for="row in publishers" :key="row">{{ row }}</option></select></label>
    </div>
    <button class="secondary" @click="clearFilters">Сбросить фильтры</button>
    <div class="split">
      <div>
        <h3>Найдено книг: {{ results.length }}</h3>
        <select class="list" aria-label="Результаты поиска" size="8" v-model="selectedId">
          <option v-for="book in results" :key="book.id" :value="book.id">
            {{ book.title }} — {{ book.year }} г.
          </option>
        </select>
        <p v-if="!results.length">По заданным условиям книг нет.</p>
      </div>
      <div v-if="selected" class="detail">
        <h3>{{ selected.title }}</h3>
        <dl>
          <dt>Авторы</dt><dd>{{ authorNames(selected) }}</dd>
          <dt>Издательство</dt><dd>{{ selected.publisher }}, {{ selected.year }}</dd>
          <dt>Тематика</dt><dd>{{ selected.topic }}</dd>
        </dl>
        <h3>Местонахождение</h3>
        <table v-if="places.length">
          <thead><tr><th>Номер</th><th>Шкаф</th><th>Полка</th><th>Место</th></tr></thead>
          <tbody><tr v-for="copy in places" :key="copy.id">
            <td>{{ copy.inventory }}</td><td>{{ copy.caseNo }}</td>
            <td>{{ copy.shelfNo }}</td><td>{{ copy.position }}</td>
          </tr></tbody>
        </table>
        <p v-else>Экземпляры пока не зарегистрированы.</p>
      </div>
    </div>
  </section>
</template>
