<script setup>
import { ref } from 'vue'
import * as store from '../store.js'

const emit = defineEmits(['close'])

const meds = ref([])
const times = ref([])
const remindOn = ref(true)

function load() {
  const s = store.getSettings()
  meds.value = s.medicines.map((m) => ({ id: m.id, name: m.name, target: m.target }))
  times.value = s.times.slice()
  remindOn.value = s.remindOn
}
load()

function persist() {
  const saved = store.saveMedicineList(meds.value)
  store.saveSettings({ times: times.value, remindOn: remindOn.value })
  meds.value = saved.map((m) => ({ id: m.id, name: m.name, target: m.target }))
}

function addMed() {
  if (meds.value.length >= 8) return
  meds.value.push({ id: 'm' + Date.now().toString(36), name: '', target: 3 })
  persist()
}

function onMedName(e, i) { meds.value[i].name = e.target.value }
function decMed(i) { meds.value[i].target = Math.max(1, meds.value[i].target - 1); persist() }
function incMed(i) { meds.value[i].target = Math.min(20, meds.value[i].target + 1); persist() }

function delMed(i) {
  const m = meds.value[i]
  const ok = confirm('删除「' + (m.name || '这个药') + '」？它的打卡记录也会一起删掉。')
  if (!ok) return
  store.removeMedicine(m.id)
  load()
}

function addTime(e) {
  const t = e.target.value
  if (!t || times.value.indexOf(t) > -1) return
  times.value.push(t)
  times.value.sort()
  persist()
}
function delTime(i) { times.value.splice(i, 1); persist() }
function onRemind(e) { remindOn.value = e.target.checked; persist() }

function clearAll() {
  const ok = confirm('清空全部记录？历史打卡和连续天数会一起清掉，药品设置保留。')
  if (!ok) return
  store.clearRecords()
  alert('已清空')
}
</script>

<template>
  <div class="overlay">
    <header class="s-top">
      <button class="back" @click="emit('close')">‹</button>
      <div class="s-title">设置</div>
      <div class="s-space"></div>
    </header>

    <div class="page">
      <div class="card">
        <div class="card-head">
          <div class="card-title">我的药</div>
          <div class="card-sub">每种药单独记，互不影响</div>
        </div>

        <div class="med-item" v-for="(m, i) in meds" :key="m.id">
          <div class="med-row">
            <input
              class="med-name-input"
              :value="m.name"
              placeholder="药名，例如 999感冒灵"
              maxlength="12"
              @input="onMedName($event, i)"
              @blur="persist"
            />
            <button class="med-del" @click="delMed(i)">删除</button>
          </div>
          <div class="med-row2">
            <span class="label">一天吃</span>
            <div class="stepper">
              <button class="step" @click="decMed(i)">−</button>
              <span class="step-num">{{ m.target }}</span>
              <button class="step" @click="incMed(i)">＋</button>
              <span class="step-unit">粒</span>
            </div>
          </div>
        </div>

        <div class="empty" v-if="!meds.length">还没有添加药品，点下面添加第一种药</div>
        <button class="add-med" @click="addMed">＋ 添加一种药</button>
      </div>

      <div class="card">
        <div class="row">
          <div>
            <div class="label">吃药提醒</div>
            <div class="sub">打开页面到点会弹窗提醒</div>
          </div>
          <label class="switch"><input type="checkbox" :checked="remindOn" @change="onRemind" /><span></span></label>
        </div>

        <div class="divider"></div>

        <div class="card-head"><div class="card-title">提醒时间</div></div>
        <div class="trow" v-for="(t, i) in times" :key="t">
          <span class="tval">{{ t }}</span>
          <button class="tdel" @click="delTime(i)">删除</button>
        </div>
        <label class="tadd">
          <input type="time" @change="addTime" />
        </label>
      </div>

      <div class="card danger-card">
        <div class="row">
          <div>
            <div class="label">清空全部记录</div>
            <div class="sub">历史打卡和连续天数会一起清掉，药品设置保留</div>
          </div>
          <button class="danger" @click="clearAll">清空</button>
        </div>
      </div>

      <div class="note">所有数据只存在这台设备的浏览器本地，不会上传。</div>
    </div>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed; inset: 0; z-index: 40;
  max-width: 480px; margin: 0 auto;
  background: var(--bg);
  display: flex; flex-direction: column;
}

.s-top {
  display: flex; align-items: center; justify-content: space-between;
  padding: 16px 8px 12px;
}
.back { border: none; background: transparent; font-size: 28px; color: #5C6B65; width: 40px; }
.s-title { font-size: 19px; font-weight: 600; }
.s-space { width: 40px; }

.row { display: flex; align-items: center; justify-content: space-between; min-height: 64px; }
.label { font-size: 15px; }
.sub { margin-top: 6px; font-size: 12px; color: #A9B3AE; }
.divider { height: 1px; background: var(--line); margin: 10px 0; }

.med-item { padding: 16px 0 20px; border-bottom: 1px solid var(--line); }
.med-item:last-of-type { border-bottom: none; }
.med-row { display: flex; align-items: center; }
.med-name-input {
  flex: 1; min-width: 0; height: 52px; padding: 0 16px;
  border-radius: 14px; background: #F7FAF8; font-size: 15px; outline: none;
}
.med-del { flex-shrink: 0; border: none; background: transparent; padding: 12px 0 12px 20px; font-size: 13px; color: #C0CAC5; }

.med-row2 { display: flex; align-items: center; justify-content: space-between; margin-top: 14px; }
.stepper { display: flex; align-items: center; }
.step { width: 40px; height: 40px; border: none; border-radius: 50%; background: #F0F7F3; color: #2C8E6F; font-size: 20px; }
.step-num { width: 56px; text-align: center; font-size: 18px; font-weight: 600; }
.step-unit { font-size: 13px; color: var(--sub); }

.add-med {
  margin-top: 18px; height: 52px; width: 100%;
  border: 1px dashed #C6DED2; border-radius: 16px;
  background: transparent; font-size: 15px; color: var(--green);
}

.trow { display: flex; align-items: center; justify-content: space-between; padding: 14px 0; border-bottom: 1px solid var(--line); }
.tval { padding: 10px 22px; border-radius: 12px; background: #F0F7F3; color: #2C8E6F; font-size: 15px; }
.tdel { border: none; background: transparent; font-size: 13px; color: #C0CAC5; }
.tadd { display: block; margin-top: 14px; }
.tadd input { height: 44px; border: 1px solid #DCEBE3; border-radius: 12px; padding: 0 14px; background: #FFFFFF; }

.switch { position: relative; display: inline-block; width: 48px; height: 28px; }
.switch input { opacity: 0; width: 0; height: 0; }
.switch span { position: absolute; inset: 0; border-radius: 999px; background: #DDE5E1; transition: 0.2s; }
.switch span::before { content: ''; position: absolute; width: 22px; height: 22px; left: 3px; top: 3px; border-radius: 50%; background: #FFFFFF; transition: 0.2s; box-shadow: 0 2px 6px rgba(0,0,0,0.15); }
.switch input:checked + span { background: var(--green); }
.switch input:checked + span::before { transform: translateX(20px); }

.danger-card { padding-top: 18px; padding-bottom: 18px; }
.danger { border: none; background: transparent; font-size: 14px; color: #E05B4B; }
.note { text-align: center; font-size: 12px; color: #B4BDB8; line-height: 1.8; padding: 8px 30px 30px; }
</style>
