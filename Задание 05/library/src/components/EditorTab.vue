<script setup>
import { computed, ref, watch } from 'vue'
import { saveRecord, removeRecord } from '../storage/repository.js'

const props = defineProps({ kind: String, data: Object })
const emit = defineEmits(['changed'])
const headings = { books: 'Каталог книг', copies: 'Экземпляры на полках', authors: 'Справочник авторов' }
const selectedId = ref('')
const draft = ref({})
const message = ref('')
const error = ref(false)
const busy = ref(false)
const rows = computed(() => props.data[props.kind])
function blank() {
  if (props.kind === 'books') return {
    title: '', authorIds: [], publisher: '', topic: '', year: new Date().getFullYear()
  }
  if (props.kind === 'copies') return {
    bookId: '', inventory: '', caseNo: 1, shelfNo: 1, position: 1
  }
  return { name: '' }
}
function selectRecord() {
  const row = rows.value.find(row => row.id === selectedId.value)
  draft.value = row ? JSON.parse(JSON.stringify(row)) : blank()
  message.value = ''
}
function newRecord() {
  selectedId.value = ''
  selectRecord()
}
function label(row) {
  if (props.kind === 'books') return row.title + ' — ' + row.year
  if (props.kind === 'copies') return row.inventory + ' — ' +
    (props.data.books.find(book => book.id === row.bookId)?.title || '')
  return row.name
}
async function save() {
  busy.value = true
  try {
    const record = await saveRecord(props.kind, selectedId.value, draft.value)
    selectedId.value = record.id
    draft.value = record
    message.value = 'Запись сохранена.'
    error.value = false
    emit('changed')
  } catch (e) {
    message.value = e.message
    error.value = true
  } finally { busy.value = false }
}
async function remove() {
  if (!selectedId.value || !confirm('Удалить выбранную запись?')) return
  busy.value = true
  try {
    await removeRecord(props.kind, selectedId.value)
    newRecord()
    message.value = 'Запись удалена.'
    error.value = false
    emit('changed')
  } catch (e) {
    message.value = e.message
    error.value = true
  } finally { busy.value = false }
}
watch(rows, records => {
  if (selectedId.value && !records.some(row => row.id === selectedId.value)) {
    newRecord()
    message.value = 'Запись удалена в другой вкладке.'
    error.value = true
  }
})
newRecord()
</script>

<template>
  <section class="panel">
    <h2>{{ headings[kind] }}</h2>
    <div class="split">
      <div>
        <h3>Записей: {{ rows.length }}</h3>
        <select class="list" aria-label="Записи справочника" size="10"
          v-model="selectedId" @change="selectRecord" :disabled="busy">
          <option v-for="row in rows" :key="row.id" :value="row.id">{{ label(row) }}</option>
        </select>
        <button class="secondary" @click="newRecord" :disabled="busy">Новая запись</button>
      </div>
      <form class="detail" @submit.prevent="save">
        <h3>{{ selectedId ? 'Редактирование записи' : 'Добавление записи' }}</h3>
        <fieldset :disabled="busy">
          <template v-if="kind === 'books'">
            <label>Название<input v-model.trim="draft.title" required maxlength="150"></label>
            <label>Авторы
              <select aria-label="Авторы" v-model="draft.authorIds" multiple size="4" required>
                <option v-for="row in data.authors" :key="row.id" :value="row.id">{{ row.name }}</option>
              </select>
            </label>
            <small>Для соавторства выберите несколько имён с Ctrl.</small>
            <label>Издательство<input v-model.trim="draft.publisher" required maxlength="150"></label>
            <label>Тематика<input v-model.trim="draft.topic" required maxlength="150"></label>
            <label>Год издания<input v-model.number="draft.year" type="number" min="1000"
              :max="new Date().getFullYear()" required></label>
          </template>
          <template v-else-if="kind === 'copies'">
            <label>Книга<select aria-label="Книга" v-model="draft.bookId" required>
              <option value="" disabled>Выберите издание</option>
              <option v-for="book in data.books" :value="book.id" :key="book.id">
                {{ book.title }} — {{ book.year }}
              </option>
            </select></label>
            <label>Инвентарный номер<input v-model.trim="draft.inventory" required maxlength="150"></label>
            <label>Шкаф<input v-model.number="draft.caseNo" type="number" min="1" max="999" required></label>
            <label>Полка<input v-model.number="draft.shelfNo" type="number" min="1" max="99" required></label>
            <label>Место<input v-model.number="draft.position" type="number" min="1" max="999" required></label>
          </template>
          <label v-else>Имя автора<input v-model.trim="draft.name" required maxlength="150"></label>
          <div class="actions">
            <button type="submit">{{ selectedId ? 'Сохранить' : 'Добавить' }}</button>
            <button type="button" class="danger" @click="remove" :disabled="!selectedId">Удалить</button>
          </div>
        </fieldset>
        <p v-if="message" :class="error ? 'error' : 'success'" role="status">{{ message }}</p>
      </form>
    </div>
  </section>
</template>
