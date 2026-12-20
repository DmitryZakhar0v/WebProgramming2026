import seed from '../../seed.json'

export const storageKey = 'web05.private-library'
const schemaVersion = 1

class DataError extends Error {
  constructor(field, message) {
    super(message)
    this.field = field
  }
}
function fail(field, message) {
  throw new DataError(field, message)
}
function required(value, field) {
  if (typeof value !== 'string' || !value.trim() || value.length > 150)
    fail(field, 'Обязательное поле: ' + field)
  return value.trim()
}
const norm = value => value.trim().toLocaleLowerCase('ru')
function integer(value, field, min, max) {
  if (!Number.isInteger(value) || value < min || value > max)
    fail(field, field + ': допустимо от ' + min + ' до ' + max)
  return value
}
function fields(kind, row) {
  if (kind === 'authors') return { name: required(row.name, 'Имя автора') }
  if (kind === 'books') {
    if (!Array.isArray(row.authorIds) || !row.authorIds.length ||
        row.authorIds.some(id => typeof id !== 'string') ||
        new Set(row.authorIds).size !== row.authorIds.length)
      fail('authorIds', 'Выберите одного или нескольких авторов.')
    return {
      title: required(row.title, 'Название'), authorIds: [...row.authorIds],
      publisher: required(row.publisher, 'Издательство'),
      topic: required(row.topic, 'Тематика'),
      year: integer(row.year, 'Год', 1000, new Date().getFullYear())
    }
  }
  if (kind === 'copies') return {
    bookId: required(row.bookId, 'Книга'),
    inventory: required(row.inventory, 'Инвентарный номер'),
    caseNo: integer(row.caseNo, 'Шкаф', 1, 999),
    shelfNo: integer(row.shelfNo, 'Полка', 1, 99),
    position: integer(row.position, 'Место', 1, 999)
  }
  fail('collection', 'Неизвестный справочник.')
}
function unique(rows, key, message) {
  const values = rows.map(key)
  if (new Set(values).size !== values.length) fail('unique', message)
}
function validate(data) {
  if (!data || data.version !== schemaVersion)
    fail('version', 'Версия данных не поддерживается.')
  for (const kind of ['authors', 'books', 'copies']) {
    if (!Array.isArray(data[kind])) fail(kind, 'В копии отсутствует раздел ' + kind)
    for (const row of data[kind]) {
      if (!row || typeof row.id !== 'string' || !row.id.trim())
        fail('id', 'Отсутствует идентификатор.')
      fields(kind, row)
    }
    unique(data[kind], row => row.id, 'Повторяющийся идентификатор.')
  }
  const authorIds = new Set(data.authors.map(row => row.id))
  const bookIds = new Set(data.books.map(row => row.id))
  unique(data.authors, row => norm(row.name), 'Автор с таким именем уже есть.')
  unique(data.books, row => JSON.stringify([norm(row.title), norm(row.publisher),
    row.year, [...row.authorIds].sort()]), 'Такое издание уже внесено.')
  unique(data.copies, row => norm(row.inventory), 'Инвентарный номер уже занят.')
  unique(data.copies, row => [row.caseNo, row.shelfNo, row.position].join('/'),
    'Указанное место на полке уже занято.')
  for (const book of data.books)
    if (book.authorIds.some(id => !authorIds.has(id)))
      fail('authorIds', 'У книги указан отсутствующий автор.')
  for (const copy of data.copies)
    if (!bookIds.has(copy.bookId)) fail('bookId', 'Экземпляр ссылается на отсутствующую книгу.')
}
function parse(raw) {
  let data
  try { data = JSON.parse(raw) }
  catch { fail('json', 'Файл JSON повреждён.') }
  if (data && (data.version === 0 || data.version === undefined))
    data = { ...data, version: schemaVersion }
  validate(data)
  return data
}
function write(data) {
  validate(data)
  try { localStorage.setItem(storageKey, JSON.stringify(data)) }
  catch (error) {
    fail('storage', error.name === 'QuotaExceededError'
      ? 'Хранилище заполнено.' : 'Хранилище браузера недоступно.')
  }
}
function read() {
  let raw
  try { raw = localStorage.getItem(storageKey) }
  catch { fail('storage', 'Хранилище браузера недоступно.') }
  if (raw === null) {
    const data = structuredClone(seed)
    write(data)
    return data
  }
  const data = parse(raw)
  if (JSON.parse(raw).version !== schemaVersion) write(data)
  return data
}
// Операции одного источника выполняются последовательно во всех вкладках.
async function locked(operation) {
  return navigator.locks.request(storageKey, operation)
}
export async function listData() {
  return locked(read)
}
export async function saveRecord(kind, id, dto) {
  return locked(() => {
    const data = read()
    const rows = data[kind]
    const record = { id: id || crypto.randomUUID(), ...fields(kind, dto) }
    if (id) {
      const index = rows.findIndex(row => row.id === id)
      if (index < 0) fail('id', 'Запись уже удалена.')
      rows[index] = record
    } else rows.push(record)
    write(data)
    return record
  })
}
export async function removeRecord(kind, id) {
  return locked(() => {
    const data = read()
    if (kind === 'authors' && data.books.some(book => book.authorIds.includes(id)))
      fail('id', 'Автор указан в каталоге книг. Сначала измените книги.')
    if (kind === 'books' && data.copies.some(copy => copy.bookId === id))
      fail('id', 'У книги есть экземпляры. Сначала удалите или перенесите их.')
    if (!data[kind].some(row => row.id === id)) fail('id', 'Запись уже удалена.')
    data[kind] = data[kind].filter(row => row.id !== id)
    write(data)
  })
}
export async function exportBackup() {
  return locked(() => JSON.stringify(read(), null, 2) + '\n')
}
export async function importBackup(raw) {
  return locked(() => write(parse(raw)))
}
export async function resetData() {
  return locked(() => write(structuredClone(seed)))
}
