<script setup>
import { ref } from 'vue'
import { exportBackup, importBackup, resetData } from '../storage/repository.js'

defineProps({ data: Object, ready: Boolean })
const emit = defineEmits(['changed'])
const message = ref('')
const error = ref(false)
const busy = ref(false)
async function run(operation, success, changed = false) {
  busy.value = true
  try {
    await operation()
    message.value = success
    error.value = false
    if (changed) emit('changed')
  } catch (e) {
    message.value = e.message
    error.value = true
  } finally { busy.value = false }
}
function download() {
  return run(async () => {
    const raw = await exportBackup()
    const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }))
    const link = document.createElement('a')
    const date = new Date()
    const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
      .map(value => String(value).padStart(2, '0')).join('-')
    link.href = url
    link.download = 'backup-' + day + '.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }, 'Резервная копия выгружена.')
}
async function restore(event) {
  const file = event.target.files[0]
  event.target.value = ''
  if (file && confirm('Заменить текущие записи данными из файла?'))
    await run(async () => importBackup(await file.text()), 'Данные восстановлены.', true)
}
function reset() {
  if (confirm('Заменить текущие записи демонстрационными?'))
    return run(resetData, 'Начальное наполнение восстановлено.', true)
}
</script>

<template>
  <section class="panel">
    <h2>Данные библиотеки</h2>
    <p v-if="ready">Книг: {{ data.books.length }} · Авторов: {{ data.authors.length }} ·
      Экземпляров: {{ data.copies.length }}</p>
    <p>Резервная копия содержит каталог, авторов и расположение экземпляров.</p>
    <fieldset :disabled="busy">
      <div class="actions">
        <button @click="download" :disabled="!ready">Выгрузить JSON</button>
        <button class="danger" @click="reset">Сбросить данные</button>
      </div>
      <label>Восстановить из файла JSON<input type="file" accept=".json,application/json" @change="restore"></label>
    </fieldset>
    <p v-if="message" :class="error ? 'error' : 'success'" role="status">{{ message }}</p>
  </section>
</template>
