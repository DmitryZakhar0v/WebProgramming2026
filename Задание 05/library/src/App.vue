<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import SearchTab from './components/SearchTab.vue'
import EditorTab from './components/EditorTab.vue'
import DataTab from './components/DataTab.vue'
import HelpTab from './components/HelpTab.vue'
import { listData, storageKey } from './storage/repository.js'

const tabs = ['Поиск', 'Книги', 'Экземпляры', 'Авторы', 'Данные', 'Справка']
const tab = ref(tabs[0])
const data = ref({ authors: [], books: [], copies: [] })
const ready = ref(false)
const loadError = ref('')
async function refresh() {
  try {
    data.value = await listData()
    ready.value = true
    loadError.value = ''
  } catch (error) {
    ready.value = false
    loadError.value = error.message
  }
}
function onStorage(event) {
  if (event.key === storageKey || event.key === null) refresh()
}
onMounted(() => {
  refresh()
  window.addEventListener('storage', onStorage)
})
onBeforeUnmount(() => window.removeEventListener('storage', onStorage))
</script>

<template>
  <header>
    <div class="shell">
      <h1>Частная библиотека</h1>
      <nav aria-label="Разделы библиотеки">
        <button v-for="name in tabs" :key="name" @click="tab = name"
          :aria-current="tab === name ? 'page' : null">{{ name }}</button>
      </nav>
    </div>
  </header>
  <main class="shell">
    <p v-if="loadError" role="alert" class="error">{{ loadError }}
      Восстановление доступно на вкладке «Данные».</p>
    <p v-else-if="!ready" role="status">Загрузка каталога…</p>
    <template v-if="ready">
      <SearchTab v-show="tab === 'Поиск'" :data="data" />
      <EditorTab v-show="tab === 'Книги'" kind="books" :data="data" @changed="refresh" />
      <EditorTab v-show="tab === 'Экземпляры'" kind="copies" :data="data" @changed="refresh" />
      <EditorTab v-show="tab === 'Авторы'" kind="authors" :data="data" @changed="refresh" />
    </template>
    <DataTab v-show="tab === 'Данные'" :data="data" :ready="ready" @changed="refresh" />
    <HelpTab v-show="tab === 'Справка'" />
  </main>
</template>
