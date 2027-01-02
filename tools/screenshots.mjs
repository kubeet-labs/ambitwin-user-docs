// Takes the guide's screenshots from the real app, with invented data and no backend.
// Usage: APP_URL=http://localhost:4173 node tools/screenshots.mjs [twin|screens]
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const frontend = process.env.FRONTEND_DIR ?? `${root}../frontend`
const { chromium } = createRequire(`${frontend}/package.json`)('@playwright/test')
const appUrl = process.env.APP_URL ?? 'http://localhost:4173'

// The labels the script looks for, exactly as the app shows them in each language.
const LABELS = {
  it: {
    later: 'Più tardi', buildings: 'Strutture', rooms: 'Lista Stanze', toolbar: 'Controlli scena',
    zoomOut: 'Zoom Indietro', temperature: 'Modalità Temperatura', air: 'Modalità Qualità Aria',
    showSensors: 'Mostra sensori', editSensors: 'Modifica sensori', addSensor: 'Aggiungi sensore',
    roomLimit: 'Soglia di Allerta Stanza', edit: 'Modifica', editBuilding: 'Modifica edificio',
    maxTemp: 'Temp Max (°C)', save: 'Salva', sensors: 'Sensori', addToRoom: 'Aggiungi sensore a questa stanza',
    sensorName: 'Nome del sensore', atPoint: 'In un punto', area: 'Area coperta', place: 'Posiziona',
    placeHere: 'Posiziona qui', unplaced: /sensore senza posizione/, newRouter: 'Router cortile', yard: 'Cortile',
    newThermostat: 'Termostato Lab 2 bis', thermostat: 'Termostato',
    login: 'Accedi', start: 'Inizia', summary: "Riepilogo dell'edificio", editCards: 'Modifica schede',
    editColumns: 'Modifica colonne', addColumn: 'Aggiungi colonna', graphs: 'Grafici', focus: 'Modalità Focus',
    joinPrivate: 'Entra in un dominio privato', createDomain: 'Crea nuovo dominio', domainName: 'Dominio Principale',
    alerts: /Impostazioni avvisi/, register: 'Registra un edificio', svg: /Piante SVG/, useFloors: /^Usa 2/,
    preview: "Anteprima dell'edificio", settings: 'Impostazioni', changePassword: 'Cambia Password',
    editProfile: 'Modifica profilo', bell: 'Notifiche', assistant: 'Apri assistente', chat: 'Agente Ambitwin',
    unitsPerMetre: 'Unità del disegno per metro', newDomain: 'Aggiungi Nuovo Dominio', members: /^Membri di/, createCode: 'Crea codice', cancel: 'Annulla',
    question: 'Quali stanze hanno superato la soglia di temperatura?',
    answer: 'Adesso una: **Lab 2**, al primo piano, con 28,3 °C. Il suo limite è 27 °C.',
    planName: 'Palazzina Est', planRooms: [['Ingresso', 'Aula Est 1', 'Segreteria'], ['Aula Est 2', 'Sala riunioni', 'Archivio']],
  },
  en: {
    later: 'Later', buildings: 'Buildings', rooms: 'Rooms List', toolbar: 'Scene controls',
    zoomOut: 'Zoom Out', temperature: 'Temperature Mode', air: 'Air Quality Mode',
    showSensors: 'Show sensors', editSensors: 'Edit sensors', addSensor: 'Add sensor',
    roomLimit: 'Room Alert Threshold', edit: 'Edit', editBuilding: 'Edit building',
    maxTemp: 'Max Temp (°C)', save: 'Save', sensors: 'Sensors', addToRoom: 'Add sensor to this room',
    sensorName: 'Sensor name', atPoint: 'At a point', area: 'Area covered', place: 'Place',
    placeHere: 'Place here', unplaced: /unplaced sensor/, newRouter: 'Yard router', yard: 'Yard',
    newThermostat: 'Lab 2 thermostat B', thermostat: 'Thermostat',
    login: 'Login', start: 'Get Started', summary: 'Building summary', editCards: 'Edit cards',
    editColumns: 'Edit columns', addColumn: 'Add column', graphs: 'Graphs', focus: 'Focus Mode',
    joinPrivate: 'Enter in a private domain', createDomain: 'Create new domain', domainName: 'Domain name',
    alerts: /Alert settings/, register: 'Register a building', svg: /SVG floor plans/, useFloors: /^Use 2/,
    preview: 'Preview building', settings: 'Settings', changePassword: 'Change Password',
    editProfile: 'Edit profile', bell: 'Notifications', assistant: 'Open assistant', chat: 'Ambitwin Agent',
    unitsPerMetre: 'Drawing units per metre', newDomain: 'Add New Domain', members: /^Members of/, createCode: 'Create code', cancel: 'Cancel',
    question: 'Which rooms are over their temperature threshold?',
    answer: 'One right now: **Lab 2**, on the first floor, at 28.3 °C. Its limit is 27 °C.',
    planName: 'East building', planRooms: [['Entrance', 'East room 1', 'Front office'], ['East room 2', 'Meeting room', 'Archive']],
  },
}

const ROOMS = [
  // id, name, capacity, floor, x, z, width, depth, temperature, people, air quality
  ['aula-magna', 'Aula Magna', 120, 0, -7, 0, 12, 14, 23.4, 64, 38],
  ['atrio', 'Atrio', 60, 0, 3, 0, 8, 14, 21.8, 18, 31],
  ['biblioteca', 'Biblioteca', 40, 0, 12, 0, 10, 14, 22.6, 27, 42],
  ['lab-1', 'Lab 1', 24, 1, -8, -3.5, 10, 7, 24.1, 12, 55],
  ['lab-2', 'Lab 2', 30, 1, -8, 3.5, 10, 7, 28.3, 26, 88],
  ['aula-21', 'Aula 2.1', 45, 1, 3, 0, 12, 14, 22.9, 31, 47],
  ['ufficio', 'Ufficio docenti', 8, 1, 13, 0, 8, 14, 22.1, 3, 29],
]
const FLOOR_HEIGHT = 2.4
// Fits the building between the two side panels.
const SCALE = 0.55
const building = {
  id: 'campus-nord',
  name: 'Campus Nord',
  domains: ['ateneo.example'],
  rooms: ROOMS.map(([id, name, capacity, floor, x, z, width, depth]) => ({
    id,
    name,
    capacity,
    position: { x: x * SCALE, y: floor * FLOOR_HEIGHT + FLOOR_HEIGHT / 2, z: z * SCALE },
    dimensions: { width: width * SCALE, height: FLOOR_HEIGHT, depth: depth * SCALE },
  })),
}
const readings = (valueOf) => ({
  data: ROOMS.map((room) => ({ roomId: room[0], timestamp: Date.now(), value: valueOf(room) })),
})

const HOUR = 3_600_000
/** One value an hour for the last day: `night`, rising to `night + rise` in the middle of the day. */
const history = (night, rise) => {
  const lastHour = Math.floor(Date.now() / HOUR) * HOUR
  return {
    data: Array.from({ length: 24 }, (_, index) => {
      const timestamp = lastHour - (23 - index) * HOUR
      const hour = new Date(timestamp).getHours()
      const daylight = Math.max(0, Math.sin(((hour - 7) / 12) * Math.PI))
      return { timestamp, value: Math.round((night + rise * daylight) * 10) / 10 }
    }),
  }
}

const SENSORS = [
  // id, name, kind, room, area, height above the floor's centre (none: no point in the scene)
  ['s1', 'Router atrio', 'router', 'atrio', 'Atrio', 0.7],
  ['s2', 'Router Lab', 'router', 'lab-2', 'Laboratori', 0.7],
  ['s3', 'Termostato Lab 2', 'temperature', 'lab-2', null, null],
  ['s4', 'Aria Lab 2', 'air_quality', 'lab-2', null, 0],
  ['s5', 'Contapersone Aula Magna', 'people_count', 'aula-magna', null, 0],
  ['s6', 'Termostato biblioteca', 'temperature', 'biblioteca', null, 0],
  ['s7', 'Termostato magazzino', 'temperature', null, null, null],
]
const sensors = SENSORS.map(([sensorId, name, sensorType, roomId, area]) => ({
  buildingId: building.id, sensorId, name, sensorType, roomId, area, actions: [],
}))
const placements = SENSORS.filter((sensor) => sensor[5] !== null).map((sensor) => {
  const { x, y, z } = building.rooms.find((room) => room.id === sensor[3]).position
  return { sensorId: sensor[0], position: { x, y: y + sensor[5], z } }
})
const devices = [
  ['router', 'Router'],
  ['temperature', 'Thermostat'],
  ['air_quality', 'Air quality station'],
  ['people_count', 'People counter'],
].map(([kind, label]) => ({ kind, label, metrics: [] }))

const SIZE = { width: 1360, height: 820 }

/** A page of the app with the user signed in, unless `guest`; `stubs` answers win over the shared ones. */
async function openPage(browser, language, path, { guest = false, stubs = {} } = {}) {
  const context = await browser.newContext({
    viewport: SIZE,
    deviceScaleFactor: 2,
    colorScheme: 'light',
    serviceWorkers: 'block',
  })
  await context.addInitScript((locale) => localStorage.setItem('locale', locale), language)
  const page = await context.newPage()
  const stub = (pattern, body) => page.route(pattern, (route) => route.fulfill({ json: body }))

  // Playwright tries the last matching route first, so the catch-all goes in first.
  await stub(/\/(gateway|tenancy|twin|telemetry|agent|notification)\//, {})
  if (guest) await page.route('**/gateway/me', (route) => route.fulfill({ status: 401 }))
  else await stub('**/gateway/me', { sub: 'u1', accountName: 'Sam Rossi' })
  await stub('**/tenancy/me/memberships', [{ domain: 'ateneo.example', role: 'business_admin' }])
  await stub('**/twin/buildings/*', [building])
  await stub('**/twin/building/*/placements', placements)
  await stub('**/telemetry/devices', { devices })
  await stub('**/telemetry/contracts', { metrics: [] })
  await stub('**/telemetry/sensors/buildings/*', { data: sensors })
  await stub('**/telemetry/temperature/entireBuilding*', readings((room) => room[8]))
  await stub('**/telemetry/people_count/entireBuilding*', readings((room) => room[9]))
  await stub('**/telemetry/indoor_aqi/entireBuilding*', readings((room) => room[10]))
  for (const [pattern, body] of Object.entries(stubs)) await stub(pattern, body)
  // The production build does not ship the app's font, so it is served from the package.
  await page.route('**/files/inter-*', (route) =>
    route.fulfill({
      path: `${frontend}/node_modules/@fontsource-variable/inter/files/${route.request().url().split('/').pop()}`,
    }),
  )

  if (!guest) await connectSocket(page)
  // Blurred backdrops take seconds each without a graphics card.
  await page.addInitScript(() =>
    addEventListener('DOMContentLoaded', () => {
      document.head.append(Object.assign(document.createElement('style'), { textContent: '*{backdrop-filter:none!important}' }))
    }),
  )
  await page.goto(`${appUrl}${path}`)
  return page
}

async function openTwin(browser, language) {
  const labels = LABELS[language]
  const page = await openPage(browser, language, '/model')
  await page.getByRole('heading', { name: 'Lab 2' }).waitFor()
  const later = page.getByRole('button', { name: labels.later })
  if (await later.isVisible()) await later.click()
  await page.waitForTimeout(2000)
  for (let step = 0; step < 6; step++) {
    await page.getByRole('button', { name: labels.zoomOut }).click()
    await page.waitForTimeout(500)
  }
  await page.mouse.move(680, 100)
  return page
}

/** Draws numbered badges and rings over the page, so the pictures never need hand editing. */
const annotate = (page, marks) =>
  page.evaluate((items) => {
    document.querySelectorAll('.guide-mark').forEach((mark) => mark.remove())
    for (const { x, y, width, height, number } of items) {
      const mark = document.createElement('div')
      mark.className = 'guide-mark'
      const place = number
        ? `left:${x - 13}px;top:${y - 13}px;width:26px;height:26px;background:#006948;color:#fff;border:2px solid #fff;font:600 13px/22px 'Inter Variable',sans-serif;text-align:center`
        : `left:${x - 6}px;top:${y - 6}px;width:${width + 12}px;height:${height + 12}px;border:3px solid #c2410c`
      mark.style.cssText = `position:fixed;z-index:9999;box-sizing:border-box;border-radius:99px;pointer-events:none;box-shadow:0 1px 6px rgb(0 0 0 / .3);${place}`
      mark.textContent = number ?? ''
      document.body.append(mark)
    }
  }, marks)

const around = (box, margin = 20) => {
  const x = Math.max(0, box.x - margin)
  const y = Math.max(0, box.y - margin)
  return {
    x,
    y,
    width: Math.min(SIZE.width, box.x + box.width + margin) - x,
    height: Math.min(SIZE.height, box.y + box.height + margin) - y,
  }
}
/** Saves a picture of the page into the guide, with its marks drawn on top. */
const saver = (page, language) => async (name, clip, marks = []) => {
  await annotate(page, marks)
  await page.screenshot({ path: `${root}${language}/public/images/${name}.png`, clip })
  await annotate(page, [])
}
const corner = async (locator, number) => {
  const { x, y } = await locator.boundingBox()
  return { number, x: x + 4, y: y + 4 }
}
const SCENE = { x: 345, y: 66, width: 670, height: 754 }

async function takeTwin(browser, language) {
  const labels = LABELS[language]
  const page = await openTwin(browser, language)
  const button = (name, scope = page) => scope.getByRole('button', { name, exact: true })
  const save = saver(page, language)
  const settle = () => page.waitForTimeout(900)
  const panel = (name) => page.getByRole('complementary', { name })
  const card = page.getByRole('article').filter({ hasText: 'Lab 2' })
  const bar = page.getByRole('toolbar', { name: labels.toolbar })

  await save('overview', undefined, [
    await corner(panel(labels.buildings), 1),
    { number: 2, x: 680, y: 150 },
    await corner(panel(labels.rooms), 3),
    await corner(bar, 4),
  ])
  const left = await panel(labels.buildings).boundingBox()
  await save('buildings-panel', around({ ...left, height: 290 }, 12))

  const tools = await bar.getByRole('button').all()
  const toolMarks = []
  for (const [index, tool] of tools.entries()) {
    const box = await tool.boundingBox()
    toolMarks.push({ number: index + 1, x: box.x + box.width / 2, y: box.y - 22 })
  }
  await save('toolbar', around({ ...(await bar.boundingBox()) }, 40), toolMarks)

  // The app paints the glow grey the first time the mode opens, so temperature is taken second.
  await button(labels.temperature).click()
  await settle()
  await button(labels.air).click()
  await settle()
  await save('air-quality', SCENE)
  await button(labels.temperature).click()
  await settle()
  await save('temperature', SCENE)
  await button(labels.temperature).click()

  await card.scrollIntoViewIfNeeded()
  const pencil = button(labels.roomLimit, card)
  await save('room-card', around(await card.boundingBox(), 16))
  await save('room-pencil', around(await card.boundingBox(), 16), [await pencil.boundingBox()])
  await pencil.click()
  const roomDialog = page.getByRole('dialog', { name: labels.roomLimit })
  await roomDialog.getByLabel(labels.maxTemp).fill('26')
  await settle()
  await save('room-window', around(await roomDialog.boundingBox()), [
    await button(labels.save, roomDialog).boundingBox(),
  ])
  await page.keyboard.press('Escape')
  await settle()

  await button(labels.edit, panel(labels.buildings)).click()
  const buildingDialog = page.getByRole('dialog', { name: labels.editBuilding })
  await settle()
  await save('building-window', around(await buildingDialog.boundingBox()), [
    await button(labels.save, buildingDialog).boundingBox(),
  ])
  await page.keyboard.press('Escape')
  await settle()

  await card.getByRole('heading').click()
  await settle()

  await button(labels.showSensors).click()
  await settle()
  await save('sensors-mode', SCENE)

  await button(labels.editSensors).click()
  await settle()
  const roomSensors = page.getByRole('region', { name: labels.sensors, exact: true })
  await button(labels.addToRoom, roomSensors).click()
  await roomSensors.getByLabel(labels.sensorName).fill(labels.newThermostat)
  await button(labels.thermostat, roomSensors.locator('form')).click()
  await roomSensors.scrollIntoViewIfNeeded()
  await settle()
  await save('add-in-room', around(await roomSensors.locator('form').boundingBox(), 14))
  await page.keyboard.press('Escape')

  await button(labels.addSensor, bar).click()
  const form = page.locator('form').filter({ hasText: labels.atPoint })
  await form.getByLabel(labels.sensorName).fill(labels.newRouter)
  await button('Router', form).click()
  await form.getByLabel(labels.area).fill(labels.yard)
  await form.getByRole('radio', { name: labels.atPoint }).click()
  await settle()
  await save('add-at-point', around(await form.boundingBox(), 14))
  await button(labels.place, form).click()
  await settle()
  await page.mouse.click(560, 640)
  await settle()
  await save('placing', SCENE)
  await button(labels.placeHere).click()
  await settle()
  const status = page.getByRole('status').first()
  await save('unsaved', around(await status.boundingBox(), 14), [
    await button(labels.save, status).boundingBox(),
  ])

  const unplaced = page.getByRole('region', { name: labels.unplaced })
  await unplaced.scrollIntoViewIfNeeded()
  await settle()
  await save('unplaced', around(await unplaced.boundingBox(), 14))
  await page.context().close()
}

const contracts = JSON.parse(readFileSync(`${frontend}/contracts/metric-contract.json`)).metrics
const DOMAINS = [
  ['ateneo.example', 214], ['biblioteca-civica.example', 58], ['comune.example', 31], ['museo.example', 12],
].map(([name, memberCount]) => ({ id: name, name, displayName: name, joinPolicy: 'open-via-idp', isPublic: true, memberCount }))
const MEMBERS = [
  ['u1', 'Sam Rossi', 'sam.rossi', 'business_admin', '2026-09-14'],
  ['u2', 'Ada Conti', 'ada.conti', 'business_staff', '2026-09-21'],
  ['u3', 'Leo Bianchi', 'leo.bianchi', 'standard_customer', '2026-10-05'],
  ['u4', 'Marta Galli', 'marta.galli', 'standard_customer', '2026-10-19'],
].map(([accountId, name, user, role, day]) => ({ accountId, name, email: `${user}@ateneo.example`, role, joinedAt: `${day}T10:00:00Z` }))
const CHAT_ID = '65f0000000000000000000aa'
const NOW = new Date().toISOString()

/** Two rooms side by side and one below, drawn at 20 units a metre. */
const plan = (names) => {
  const boxes = [[0, 0, 200, 160], [200, 0, 240, 160], [0, 160, 440, 120]]
  const shapes = boxes.map(([x, y, width, height], index) =>
    `<rect x="${x}" y="${y}" width="${width}" height="${height}"/><text x="${x + 30}" y="${y + 60}">${names[index]}</text>`)
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 280">${shapes.join('')}</svg>`)
}

/** Speaks just enough of the socket.io protocol to be connected and deliver one alert. */
const connectSocket = (page) =>
  page.routeWebSocket(/socket\.io/, (socket) => {
    socket.send('0{"sid":"guide","upgrades":[],"pingInterval":100000000,"pingTimeout":100000000,"maxPayload":1000000}')
    socket.onMessage((message) => {
      if (message !== '40') return
      socket.send('40{"sid":"guide"}')
      const alert = {
        id: '1', type: 'danger', timestamp: NOW, domainName: 'ateneo.example', metric: 'temperature',
        title: 'Temperature Alert - Campus Nord',
        message: 'Campus Nord : Lab 2 Temperature is 28.3 °C (above maximum)',
      }
      setTimeout(() => socket.send(`42${JSON.stringify(['notification', alert])}`), 1500)
    })
  })

async function takeScreens(browser, language) {
  const labels = LABELS[language]
  const stubs = {
    '**/telemetry/contracts': { metrics: contracts },
    '**/dashboard': { metrics: contracts },
    '**/telemetry/humidity/entireBuilding*': readings((room) => 40 + Math.round(room[9] / 6)),
    '**/telemetry/co2/entireBuilding*': readings((room) => 420 + room[9] * 9),
    '**/telemetry/connected-devices/buildings/*': { buildingId: building.id, totalDeviceCount: 212, timestamp: Date.now() },
    '**/telemetry/people_count/dashboard*': history(4, 168),
    '**/telemetry/temperature/dashboard*': history(19.4, 4.6),
    '**/telemetry/indoor_aqi/dashboard*': history(24, 31),
    '**/dashboard/preferences/*': { allowed_columns: ['room_name', 'status', 'room_max_occupancy', 'people_count', 'temperature', 'indoor_aqi', 'co2'] },
    '**/dashboard/preferences/*/cards': {},
    '**/tenancy/domains': DOMAINS,
    '**/tenancy/domains/*/subdomains': [{ name: 'ingegneria.ateneo.example' }, { name: 'medicina.ateneo.example' }],
    '**/tenancy/domains/*/invite-codes': { code: '0123456789abcdef0123456789abcdef' },
    '**/gateway/domains/*/members*': { members: MEMBERS, hasMore: false },
    '**/twin/buildings/counts': { counts: { 'ateneo.example': 1, 'biblioteca-civica.example': 2, 'comune.example': 4, 'museo.example': 1 } },
    '**/notification/preferences**': { success: true, accountPreferences: [{ domainName: 'ateneo.example', preferences: [
      { notificationType: 'temperature', isSubscribed: true }, { notificationType: 'co2', isSubscribed: true },
    ] }] },
    '**/gateway/profile': { name: 'Sam Rossi', email: 'sam.rossi@ateneo.example' },
    '**/chat/conversations': { conversations: [{ _id: CHAT_ID, title: labels.question, createdAt: NOW, updatedAt: NOW }] },
    [`**/chat/conversations/${CHAT_ID}`]: {
      _id: CHAT_ID, title: labels.question, createdAt: NOW, updatedAt: NOW,
      messages: [
        { _id: '1', role: 'user', content: labels.question, createdAt: NOW },
        { _id: '2', role: 'assistant', content: labels.answer, citations: [], createdAt: NOW },
      ],
    },
  }

  const guest = await openPage(browser, language, '/', { guest: true })
  const guestButton = (name) => guest.getByRole('button', { name, exact: true }).first()
  const saveGuest = saver(guest, language)
  await guest.waitForTimeout(1500)
  await saveGuest('home', { x: 0, y: 0, width: SIZE.width, height: 460 }, [
    await guestButton(labels.login).boundingBox(),
    await guestButton(labels.start).boundingBox(),
  ])
  for (const [name, opener] of [['sign-in', labels.login], ['register', labels.start]]) {
    await guestButton(opener).click()
    await guest.waitForTimeout(700)
    await saveGuest(name, around(await guest.getByRole('dialog').boundingBox(), 14))
    await guest.keyboard.press('Escape')
    await guest.waitForTimeout(500)
  }
  await guest.context().close()

  const page = await openPage(browser, language, '/dashboards', { stubs })
  const save = saver(page, language)
  const button = (name, scope = page) => scope.getByRole('button', { name, exact: typeof name === 'string' })
  const settle = () => page.waitForTimeout(900)
  const dialog = () => page.getByRole('dialog').last()
  const close = async () => {
    await page.keyboard.press('Escape')
    await settle()
  }
  const BELOW_MENU = { x: 0, y: 66, width: SIZE.width, height: SIZE.height - 66 }
  const toToolbar = async () => {
    const { y } = await page.getByRole('radiogroup').first().boundingBox()
    await page.mouse.wheel(0, y - 100)
    await settle()
  }
  const goTo = async (path) => {
    await page.goto(`${appUrl}${path}`)
    await page.waitForTimeout(2500)
  }

  await page.waitForTimeout(3000)
  const summary = page.getByRole('region', { name: labels.summary })
  await save('dashboard', undefined, [
    await corner(page.getByRole('combobox').first(), 1),
    await corner(button(labels.focus), 2),
    await corner(summary.getByRole('listitem').first(), 3),
    await corner(page.getByRole('radiogroup').or(button(labels.graphs)).first(), 4),
    await corner(page.getByRole('table'), 5),
  ])
  await toToolbar()
  await save('table', BELOW_MENU)
  await page.evaluate(() => scrollTo(0, 0))
  await button(labels.editCards).click()
  await settle()
  await save('cards-edit', around(await summary.boundingBox(), 12))
  await button(labels.cancel, summary).click()
  await button(labels.editColumns).click()
  await button(labels.addColumn).first().click()
  await settle()
  await toToolbar()
  await save('columns-edit', BELOW_MENU)
  await button(labels.cancel).last().click()
  await page.getByText(labels.graphs, { exact: true }).click()
  await page.waitForTimeout(2000)
  await toToolbar()
  await save('charts', BELOW_MENU)
  await button(labels.bell).click()
  await settle()
  await save('notifications', { x: SIZE.width - 640, y: 0, width: 640, height: 240 })
  await page.keyboard.press('Escape')
  await button(labels.assistant).click()
  await page.waitForTimeout(1500)
  await save('assistant', around(await page.getByRole('region', { name: labels.chat }).boundingBox(), 14))

  await goTo('/domains')
  await save('domains', { x: 0, y: 0, width: SIZE.width, height: 520 })
  await button(labels.alerts).click()
  await settle()
  await save('alerts-menu', around(await dialog().boundingBox(), 14))
  await close()
  await button(labels.joinPrivate).click()
  await settle()
  await save('join-code', around(await dialog().boundingBox(), 14))
  await close()
  await button(labels.createDomain).click()
  await settle()
  await dialog().getByLabel(labels.domainName).fill('biblioteca.example')
  await save('create-domain', around(await dialog().boundingBox(), 14))

  await goTo('/admin-panel')
  await button(/ateneo\.example/).first().click()
  await settle()
  await save('members', around(await page.getByRole('region', { name: labels.members }).boundingBox(), 14))
  await button(labels.createCode).click()
  await page.waitForTimeout(1500)
  await save('administration', { x: 0, y: 0, width: SIZE.width, height: 720 })
  await button(labels.newDomain).click()
  await settle()
  await dialog().getByLabel(labels.domainName).fill('lettere')
  await save('create-subdomain', around(await dialog().boundingBox(), 14))
  await close()

  await button(labels.register).first().click()
  await settle()
  await save('register-source', around(await dialog().boundingBox(), 14))
  await button(labels.svg).click()
  await settle()
  for (const names of labels.planRooms) {
    await dialog().locator('input[type=file]').setInputFiles({ name: `${labels.planName}.svg`, mimeType: 'image/svg+xml', buffer: plan(names) })
    await settle()
  }
  await dialog().getByLabel(labels.unitsPerMetre).fill('20')
  await save('floor-plans', around(await dialog().boundingBox(), 14))
  await button(labels.useFloors).click()
  await page.waitForTimeout(1500)
  await save('register-form', around(await dialog().boundingBox(), 14))
  await button(labels.preview).click()
  await settle()
  await save('building-preview', around(await dialog().boundingBox(), 14))

  await goTo('/domains')
  await button(/Sam Rossi/).click()
  await settle()
  await save('profile-menu', { x: SIZE.width - 460, y: 0, width: 460, height: 230 })
  await page.getByRole('menuitem', { name: labels.settings }).or(button(labels.settings)).first().click()
  await settle()
  await save('account', around(await dialog().boundingBox(), 14))
  await button(labels.changePassword).click()
  await settle()
  await save('password', around(await dialog().boundingBox(), 14))
  await page.context().close()
}

const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
try {
  const parts = { twin: takeTwin, screens: takeScreens }
  const chosen = process.argv[2] ? [parts[process.argv[2]]] : Object.values(parts)
  for (const language of Object.keys(LABELS)) for (const take of chosen) await take(browser, language)
} finally {
  await browser.close()
}
