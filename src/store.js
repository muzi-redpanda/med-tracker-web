// src/store.js 本地数据层（与小程序版同一套逻辑，数据存 localStorage）

const SETTINGS_KEY = 'med_settings'
const RECORDS_KEY = 'med_records'

export const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const MAX_MEDS = 8
const MAX_TARGET = 20
const DEFAULT_TIMES = ['08:00', '20:00']

export function pad(n) {
  return n < 10 ? '0' + n : '' + n
}

export function dateKey(d) {
  const t = d || new Date()
  return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate())
}

export function timeLabel(d) {
  const t = d || new Date()
  return pad(t.getHours()) + ':' + pad(t.getMinutes())
}

export function dateText(d) {
  const t = d || new Date()
  return (t.getMonth() + 1) + '月' + t.getDate() + '日 ' + WEEK[t.getDay()]
}

function uid() {
  return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

function normName(v) {
  return String(v || '').trim().slice(0, 12)
}

function normTarget(v) {
  const n = parseInt(v, 10)
  if (!n || n < 1) return 1
  return Math.min(MAX_TARGET, n)
}

function normTimes(list) {
  const seen = {}
  return (Array.isArray(list) ? list : [])
    .map((t) => String(t).trim())
    .filter((t) => /^\d{1,2}:\d{2}$/.test(t))
    .map((t) => {
      const p = t.split(':')
      return pad(parseInt(p[0], 10)) + ':' + p[1]
    })
    .filter((t) => {
      if (seen[t]) return false
      seen[t] = 1
      return true
    })
    .sort()
}

function normalizeSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {}
  let meds = Array.isArray(s.medicines) ? s.medicines.slice() : []
  if (!meds.length && s.medName) {
    meds = [{ id: 'm_legacy', name: s.medName, target: s.dailyTarget }]
  }
  meds = meds
    .filter((m) => m && normName(m.name))
    .map((m) => ({ id: m.id || uid(), name: normName(m.name), target: normTarget(m.target) }))
    .slice(0, MAX_MEDS)
  const seenId = {}
  meds = meds.filter((m) => {
    if (seenId[m.id]) return false
    seenId[m.id] = 1
    return true
  })
  return {
    medicines: meds,
    times: normTimes(s.times && s.times.length ? s.times : DEFAULT_TIMES),
    remindOn: s.remindOn !== false,
    createdAt: s.createdAt || 0
  }
}

function normalizeRecords(raw, meds) {
  const src = raw && typeof raw === 'object' ? raw : {}
  const ids = (meds || []).map((m) => m.id)
  const out = {}
  Object.keys(src).forEach((k) => {
    const v = src[k]
    if (Array.isArray(v)) {
      if (v.length && ids.length) {
        out[k] = {}
        out[k][ids[0]] = v.filter((x) => x && x.ts)
      }
      return
    }
    if (v && typeof v === 'object') {
      const day = {}
      Object.keys(v).forEach((id) => {
        const arr = Array.isArray(v[id]) ? v[id].filter((x) => x && x.ts) : []
        if (arr.length) day[id] = arr
      })
      if (Object.keys(day).length) out[k] = day
    }
  })
  return out
}

function readSettings() {
  let raw = null
  try { raw = JSON.parse(localStorage.getItem(SETTINGS_KEY)) } catch (e) { raw = null }
  return normalizeSettings(raw)
}

function writeSettings(s) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s))
}

function readRecords() {
  let raw = null
  try { raw = JSON.parse(localStorage.getItem(RECORDS_KEY)) } catch (e) { raw = null }
  return normalizeRecords(raw, readSettings().medicines)
}

function writeRecords(all) {
  localStorage.setItem(RECORDS_KEY, JSON.stringify(all))
}

export function ensureInit() {
  const s = readSettings()
  if (!s.createdAt) s.createdAt = Date.now()
  writeSettings(s)
  writeRecords(normalizeRecords(readRecords(), s.medicines))
}

export function getSettings() {
  return readSettings()
}

export function saveSettings(patch) {
  const s = normalizeSettings(Object.assign({}, readSettings(), patch || {}))
  if (!s.createdAt) s.createdAt = Date.now()
  writeSettings(s)
  return s
}

export function getMedicines() {
  return readSettings().medicines
}

export function saveMedicineList(list) {
  const s = readSettings()
  const oldIds = s.medicines.map((m) => m.id)
  const next = (Array.isArray(list) ? list : [])
    .filter((m) => m && normName(m.name))
    .map((m) => ({ id: m.id || uid(), name: normName(m.name), target: normTarget(m.target) }))
    .slice(0, MAX_MEDS)
  s.medicines = next
  writeSettings(s)

  const keep = {}
  next.forEach((m) => { keep[m.id] = 1 })
  const gone = oldIds.filter((id) => !keep[id])
  if (gone.length) {
    const all = readRecords()
    let changed = false
    Object.keys(all).forEach((k) => {
      gone.forEach((id) => {
        if (all[k][id]) { delete all[k][id]; changed = true }
      })
      if (!Object.keys(all[k]).length) { delete all[k]; changed = true }
    })
    if (changed) writeRecords(all)
  }
  return next
}

export function removeMedicine(id) {
  const s = readSettings()
  s.medicines = s.medicines.filter((m) => m.id !== id)
  writeSettings(s)
  const all = readRecords()
  let changed = false
  Object.keys(all).forEach((k) => {
    if (all[k][id]) { delete all[k][id]; changed = true }
    if (!Object.keys(all[k]).length) { delete all[k]; changed = true }
  })
  if (changed) writeRecords(all)
  return s.medicines
}

export function addPill(medId, ts) {
  const meds = getMedicines()
  if (!meds.length) return null
  let med = meds.find((m) => m.id === medId) || meds[0]
  const t = ts || Date.now()
  const d = new Date(t)
  const key = dateKey(d)
  const all = readRecords()
  if (!all[key]) all[key] = {}
  if (!all[key][med.id]) all[key][med.id] = []
  all[key][med.id].push({ ts: t, time: timeLabel(d) })
  all[key][med.id].sort((a, b) => a.ts - b.ts)
  writeRecords(all)
  const list = all[key][med.id]
  return { medId: med.id, name: med.name, count: list.length, target: med.target, done: list.length >= med.target }
}

export function removePill(medId, ts) {
  const all = readRecords()
  let hit = false
  Object.keys(all).forEach((k) => {
    const day = all[k]
    if (!day[medId]) return
    const before = day[medId].length
    day[medId] = day[medId].filter((x) => String(x.ts) !== String(ts))
    if (day[medId].length !== before) hit = true
    if (!day[medId].length) delete day[medId]
    if (!Object.keys(day).length) delete all[k]
  })
  if (hit) writeRecords(all)
  return hit
}

export function clearRecords() {
  writeRecords({})
  Object.keys(localStorage).forEach((k) => {
    if (k.indexOf('med_reminded_') === 0) localStorage.removeItem(k)
  })
}

function dayArr(all, key, medId) {
  return ((all[key] || {})[medId] || []).slice()
}

function dayAllDone(all, key, meds) {
  if (!meds.length) return false
  return meds.every((m) => dayArr(all, key, m.id).length >= m.target)
}

function streakAll(all, meds) {
  if (!meds.length) return 0
  const cur = new Date()
  if (!dayAllDone(all, dateKey(cur), meds)) cur.setDate(cur.getDate() - 1)
  let n = 0
  while (dayAllDone(all, dateKey(cur), meds)) { n++; cur.setDate(cur.getDate() - 1) }
  return n
}

function longestRun(keys) {
  let longest = 0, run = 0, prev = null
  keys.forEach((k) => {
    const d = new Date(k.replace(/-/g, '/') + ' 00:00:00')
    if (prev && d.getTime() - prev.getTime() === 86400000) run++
    else run = 1
    prev = d
    if (run > longest) longest = run
  })
  return longest
}

function longestAll(all, meds) {
  if (!meds.length) return 0
  const keys = Object.keys(all).filter((k) => dayAllDone(all, k, meds)).sort()
  return longestRun(keys)
}

function medStatsOf(all, med, monthPrefix) {
  const cur = new Date()
  if (dayArr(all, dateKey(cur), med.id).length < med.target) cur.setDate(cur.getDate() - 1)
  let streak = 0
  while (dayArr(all, dateKey(cur), med.id).length >= med.target) {
    streak++; cur.setDate(cur.getDate() - 1)
  }
  let monthDone = 0, totalPills = 0
  Object.keys(all).forEach((k) => {
    const c = dayArr(all, k, med.id).length
    if (!c) return
    totalPills += c
    if (monthPrefix && k.indexOf(monthPrefix) === 0 && c >= med.target) monthDone++
  })
  const keys = Object.keys(all)
    .filter((k) => dayArr(all, k, med.id).length >= med.target)
    .sort()
  return { streak, longest: longestRun(keys), monthDone, totalPills }
}

function medToday(all, key, med) {
  const arr = dayArr(all, key, med.id)
  const count = arr.length
  const left = Math.max(0, med.target - count)
  const done = count >= med.target
  return {
    id: med.id, name: med.name, target: med.target, count, left, done,
    badgeText: done ? '已达标' : '还差 ' + left + ' 粒',
    percent: Math.min(100, Math.round((count / med.target) * 100)),
    times: arr,
    lastTime: arr.length ? arr[arr.length - 1].time : ''
  }
}

export function overview() {
  const s = readSettings()
  const all = readRecords()
  const key = dateKey()
  const meds = s.medicines.map((m) => medToday(all, key, m))
  let todayCount = 0, todayTarget = 0, doneMeds = 0, lastTs = 0, lastTime = ''
  meds.forEach((m) => {
    todayCount += m.count
    todayTarget += m.target
    if (m.done) doneMeds++
    m.times.forEach((x) => {
      if (x.ts >= lastTs) { lastTs = x.ts; lastTime = x.time }
    })
  })
  let totalPills = 0
  Object.keys(all).forEach((k) => {
    Object.keys(all[k]).forEach((id) => { totalPills += all[k][id].length })
  })
  return {
    settings: s,
    times: s.times,
    timesText: s.times.join(' / '),
    remindOn: s.remindOn,
    todayKey: key,
    medicines: meds,
    medCount: meds.length,
    todayCount, todayTarget,
    target: todayTarget,
    left: Math.max(0, todayTarget - todayCount),
    percent: todayTarget ? Math.min(100, Math.round((todayCount / todayTarget) * 100)) : 0,
    doneMeds,
    allDone: meds.length > 0 && doneMeds === meds.length,
    lastTime,
    streak: streakAll(all, s.medicines),
    longest: longestAll(all, s.medicines),
    totalDays: Object.keys(all).length,
    totalPills,
    monthPrefix: key.slice(0, 7)
  }
}

export function medStats() {
  const s = readSettings()
  const all = readRecords()
  const key = dateKey()
  const monthPrefix = key.slice(0, 7)
  return s.medicines.map((m) => {
    const st = medStatsOf(all, m, monthPrefix)
    const today = dayArr(all, key, m.id).length
    return {
      id: m.id, name: m.name, target: m.target,
      streak: st.streak, longest: st.longest, monthDone: st.monthDone, totalPills: st.totalPills,
      todayText: today + '/' + m.target + ' 粒',
      todayDone: today >= m.target
    }
  })
}

export function monthData(year, month) {
  const s = readSettings()
  const all = readRecords()
  const meds = s.medicines
  const todayKey = dateKey()
  const startWeek = new Date(year, month - 1, 1).getDay()
  const daysInMonth = new Date(year, month, 0).getDate()
  const cells = []
  for (let i = 0; i < startWeek; i++) cells.push({ id: 'blank' + i, blank: true })
  let done = 0, pills = 0, active = 0
  for (let d = 1; d <= daysInMonth; d++) {
    const k = year + '-' + pad(month) + '-' + pad(d)
    let c = 0
    Object.keys(all[k] || {}).forEach((id) => { c += all[k][id].length })
    const future = k > todayKey
    let status = 'none'
    if (c > 0) status = dayAllDone(all, k, meds) ? 'full' : 'part'
    if (future) status = 'future'
    cells.push({ id: k, day: d, status, isToday: k === todayKey, count: c })
    if (!future && c > 0) {
      active++; pills += c
      if (status === 'full') done++
    }
  }
  return { cells, done, pills, active }
}

export function recentDays(n) {
  const s = readSettings()
  const all = readRecords()
  const list = []
  const cur = new Date()
  for (let i = 0; i < (n || 7); i++) {
    const k = dateKey(cur)
    const parts = s.medicines.map((m) => {
      const c = dayArr(all, k, m.id).length
      return { name: m.name, count: c, target: m.target, ok: c >= m.target }
    })
    let count = 0, target = 0
    parts.forEach((p) => { count += p.count; target += p.target })
    const ok = parts.length > 0 && count >= target
    const isToday = i === 0
    list.push({
      key: k, isToday,
      dayText: isToday ? '今天' : (cur.getMonth() + 1) + '月' + cur.getDate() + '日',
      weekText: WEEK[cur.getDay()],
      parts, count, target, ok,
      percent: target ? Math.min(100, Math.round((count / target) * 100)) : 0,
      lineText: parts.length ? parts.map((p) => p.name + ' ' + p.count + '/' + p.target).join(' · ') : '没有记录'
    })
    cur.setDate(cur.getDate() - 1)
  }
  return list
}
