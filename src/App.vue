<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import * as store from './store.js'
import Home from './views/Home.vue'
import History from './views/History.vue'
import Assistant from './views/Assistant.vue'
import Settings from './views/Settings.vue'

const tab = ref('home')
const settingsOpen = ref(false)
const remindMsg = ref('')
let timer = null

function greeting() {
  const h = new Date().getHours()
  if (h < 5) return '夜深了'
  if (h < 9) return '早上好'
  if (h < 12) return '上午好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  if (h < 23) return '晚上好'
  return '夜深了'
}

const dateText = computed(() => store.dateText())

function goSettings() { settingsOpen.value = true }
function closeSettings() { settingsOpen.value = false }

function checkRemind() {
  const s = store.getSettings()
  if (!s.remindOn || !s.medicines.length) return
  const now = new Date()
  const hm = store.pad(now.getHours()) + ':' + store.pad(now.getMinutes())
  if (s.times.indexOf(hm) === -1) return
  const flag = 'med_reminded_' + store.dateKey() + '_' + hm
  if (localStorage.getItem(flag)) return
  localStorage.setItem(flag, '1')
  const o = store.overview()
  const left = o.medicines.filter((m) => !m.done)
  remindMsg.value = left.length
    ? hm + ' 该吃药啦\n' + left.map((m) => m.name + ' 还差 ' + m.left + ' 粒').join('\n')
    : hm + ' 今天的量都吃完了，不用再吃。'
}

onMounted(() => {
  store.ensureInit()
  checkRemind()
  timer = setInterval(checkRemind, 30000)
})

onUnmounted(() => { if (timer) clearInterval(timer) })

const tabs = [
  { key: 'home', label: '吃药', icon: '💊' },
  { key: 'history', label: '记录', icon: '📅' },
  { key: 'assistant', label: '问问', icon: '💬' }
]
</script>

<template>
  <div class="shell">
    <header class="top">
      <div>
        <div class="hi">{{ greeting() }}</div>
        <div class="date">{{ dateText }}</div>
      </div>
      <button class="gear" @click="goSettings">设置</button>
    </header>

    <main>
      <Home v-if="tab === 'home'" @open-settings="goSettings" />
      <History v-else-if="tab === 'history'" />
      <Assistant v-else />
    </main>

    <nav class="tabbar">
      <button v-for="t in tabs" :key="t.key" class="tab" :class="{ on: tab === t.key }" @click="tab = t.key">
        <span class="tab-icon">{{ t.icon }}</span>
        <span class="tab-label">{{ t.label }}</span>
      </button>
    </nav>

    <Settings v-if="settingsOpen" @close="closeSettings" />

    <div v-if="remindMsg" class="modal-mask" @click.self="remindMsg = ''">
      <div class="modal">
        <div class="modal-title">提醒</div>
        <div class="modal-body">{{ remindMsg }}</div>
        <button class="modal-btn" @click="remindMsg = ''">知道了</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.shell { min-height: 100vh; }

.top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 16px 8px 18px;
}

.hi { font-size: 22px; font-weight: 600; letter-spacing: 0.5px; }
.date { margin-top: 4px; font-size: 13px; color: var(--sub); }

.gear {
  padding: 8px 18px;
  border: none;
  border-radius: 999px;
  background: #FFFFFF;
  font-size: 14px;
  color: #5C6B65;
  box-shadow: 0 3px 10px rgba(34, 90, 74, 0.06);
}

.tabbar {
  position: fixed;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: 480px;
  display: flex;
  background: #FFFFFF;
  border-top: 1px solid var(--line);
  padding: 8px 0 calc(8px + env(safe-area-inset-bottom));
  z-index: 20;
}

.tab {
  flex: 1;
  border: none;
  background: transparent;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  color: #A9B3AE;
}

.tab.on { color: var(--green); }
.tab-icon { font-size: 22px; }
.tab-label { font-size: 12px; }

.modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
}

.modal {
  width: 300px;
  background: #FFFFFF;
  border-radius: 20px;
  padding: 24px;
}

.modal-title { font-size: 17px; font-weight: 600; margin-bottom: 12px; }
.modal-body { font-size: 15px; line-height: 1.8; white-space: pre-line; color: #3D4A44; }
.modal-btn {
  margin-top: 18px;
  width: 100%;
  height: 44px;
  border: none;
  border-radius: 14px;
  background: var(--green);
  color: #FFFFFF;
  font-size: 15px;
}
</style>
