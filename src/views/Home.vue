<script setup>
import { ref, onMounted } from 'vue'
import * as store from '../store.js'

const emit = defineEmits(['open-settings'])

const o = ref(null)
const popId = ref('')

function refresh() { o.value = store.overview() }
onMounted(refresh)

function takeOne(e) {
  const id = e.currentTarget.dataset.id
  const res = store.addPill(id)
  if (!res) { emit('open-settings'); return }
  refresh()
  popId.value = id
  setTimeout(() => { if (popId.value === id) popId.value = '' }, 240)
}

function undoOne(e) {
  const id = e.currentTarget.dataset.id
  const ts = e.currentTarget.dataset.ts
  if (confirm('撤销这一粒？')) {
    store.removePill(id, ts)
    refresh()
  }
}

function toggleRemind(e) {
  store.saveSettings({ remindOn: e.target.checked })
  refresh()
}
</script>

<template>
  <div class="page">
    <div class="sum" v-if="o && o.medCount">
      <div class="sum-row">
        <span class="sum-main">今天 <b>{{ o.doneMeds }}</b> / {{ o.medCount }} 种药达标</span>
        <span class="sum-side">共 {{ o.todayCount }} / {{ o.todayTarget }} 粒</span>
      </div>
      <div class="sum-bar"><div class="sum-in" :style="{ width: o.percent + '%' }"></div></div>
    </div>

    <div class="med-card" v-for="m in (o ? o.medicines : [])" :key="m.id">
      <div class="med-head">
        <div class="med-name">💊 {{ m.name }}</div>
        <div class="med-badge" :class="{ on: m.done }">{{ m.badgeText }}</div>
      </div>

      <button
        class="tap"
        :class="{ pop: popId === m.id, 'is-done': m.done }"
        :data-id="m.id"
        @click="takeOne"
      >
        <span class="tap-num">＋1</span>
        <span class="tap-hint">点一下记一粒</span>
      </button>

      <div class="med-foot">
        <div class="foot-left">
          <span class="foot-k">今天吃了</span>
          <span class="foot-v">{{ m.count }} / {{ m.target }} 粒</span>
        </div>
        <span class="foot-t">{{ m.lastTime ? '最近 ' + m.lastTime : '还没吃' }}</span>
      </div>

      <div class="times" v-if="m.times.length">
        <button
          class="tchip"
          v-for="t in m.times"
          :key="t.ts"
          :data-id="m.id"
          :data-ts="t.ts"
          @click="undoOne"
        >{{ t.time }}</button>
        <span class="times-tip">点时间可撤销</span>
      </div>
    </div>

    <div class="card empty-card" v-if="o && !o.medCount">
      <div class="empty-emoji">💊</div>
      <div class="empty-title">先添加你要吃的药</div>
      <div class="empty-sub">比如「999感冒灵 · 一天3粒」。添加后首页会出现点一下记一粒的大圆。</div>
      <button class="empty-btn" @click="emit('open-settings')">＋ 添加我的药</button>
    </div>

    <div class="card">
      <div class="card-head">
        <div>
          <div class="card-title">吃药提醒</div>
          <div class="card-sub">{{ o && o.remindOn ? (o.timesText ? '每天 ' + o.timesText : '还没设时间') : '已关闭' }}</div>
        </div>
        <label class="switch">
          <input type="checkbox" :checked="o && o.remindOn" @change="toggleRemind" />
          <span></span>
        </label>
      </div>
      <div class="more-link" @click="emit('open-settings')">添加药品 · 改每天几粒 · 提醒时间 ›</div>
    </div>
  </div>
</template>

<style scoped>
.sum {
  padding: 18px 20px;
  margin-bottom: 18px;
  border-radius: 20px;
  background: #FFFFFF;
  box-shadow: 0 6px 18px rgba(34, 90, 74, 0.05);
}

.sum-row { display: flex; align-items: baseline; justify-content: space-between; }
.sum-main { font-size: 14px; color: #5C6B65; }
.sum-main b { font-size: 18px; color: var(--green); }
.sum-side { font-size: 13px; color: #A9B3AE; }
.sum-bar { margin-top: 12px; height: 8px; border-radius: 999px; background: #EDF3EF; overflow: hidden; }
.sum-in { height: 100%; border-radius: 999px; background: linear-gradient(90deg, #57C8A9, #2E9E7E); transition: width 0.3s; }

.med-card {
  padding: 22px 22px 20px;
  margin-bottom: 18px;
  border-radius: 26px;
  background: #FFFFFF;
  box-shadow: 0 8px 24px rgba(34, 90, 74, 0.07);
}

.med-head { display: flex; align-items: center; justify-content: space-between; }
.med-name { flex: 1; min-width: 0; font-size: 18px; font-weight: 600; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.med-badge {
  flex-shrink: 0; margin-left: 12px;
  padding: 6px 14px; border-radius: 999px;
  background: #EEF7F2; color: var(--green); font-size: 12px;
}
.med-badge.on { background: var(--green); color: #FFFFFF; }

.tap {
  position: relative;
  width: 200px; height: 200px;
  margin: 20px auto 16px;
  border: none; border-radius: 50%;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  color: #FFFFFF;
  background: linear-gradient(150deg, #58C9AA 0%, #2E9E7E 58%, #22886B 100%);
  box-shadow: 0 16px 32px rgba(35, 137, 108, 0.32), inset 0 -8px 18px rgba(0, 0, 0, 0.06);
  transition: transform 0.15s ease;
}
.tap::after {
  content: ''; position: absolute; inset: 18px;
  border-radius: 50%; border: 1.5px solid rgba(255, 255, 255, 0.26);
}
.tap.pop { transform: scale(0.94); }
.tap:active { filter: brightness(1.05); }
.tap.is-done { background: linear-gradient(150deg, #7FD3BC, #4CB494 60%, #3AA487); }
.tap-num { font-size: 52px; font-weight: 600; line-height: 1.05; text-shadow: 0 3px 8px rgba(0,0,0,0.1); }
.tap-hint { margin-top: 8px; font-size: 13px; opacity: 0.9; letter-spacing: 1.5px; }

.med-foot { display: flex; align-items: baseline; justify-content: space-between; }
.foot-left { display: flex; align-items: baseline; }
.foot-k { font-size: 13px; color: var(--sub); }
.foot-v { margin-left: 8px; font-size: 16px; font-weight: 600; }
.foot-t { font-size: 12px; color: #A9B3AE; }

.times { display: flex; flex-wrap: wrap; align-items: center; margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--line); }
.tchip {
  padding: 7px 16px; margin: 0 10px 8px 0;
  border: none; border-radius: 999px;
  background: #F0F7F3; color: #2C8E6F; font-size: 13px;
}
.times-tip { margin-bottom: 8px; font-size: 11px; color: #C2CBC6; }

.empty-card { text-align: center; padding: 32px 26px 28px; }
.empty-emoji { font-size: 44px; }
.empty-title { margin-top: 12px; font-size: 18px; font-weight: 600; }
.empty-sub { margin-top: 10px; font-size: 14px; color: var(--sub); line-height: 1.7; }
.empty-btn {
  margin-top: 22px; height: 52px; width: 100%;
  border: none; border-radius: 16px;
  font-size: 16px; font-weight: 600; color: #FFFFFF;
  background: linear-gradient(135deg, #47BFA0, #2E9E7E);
  box-shadow: 0 10px 22px rgba(46, 158, 126, 0.26);
}

.switch { position: relative; display: inline-block; width: 48px; height: 28px; }
.switch input { opacity: 0; width: 0; height: 0; }
.switch span {
  position: absolute; inset: 0; border-radius: 999px; background: #DDE5E1; transition: 0.2s;
}
.switch span::before {
  content: ''; position: absolute; width: 22px; height: 22px; left: 3px; top: 3px;
  border-radius: 50%; background: #FFFFFF; transition: 0.2s; box-shadow: 0 2px 6px rgba(0,0,0,0.15);
}
.switch input:checked + span { background: var(--green); }
.switch input:checked + span::before { transform: translateX(20px); }
</style>
