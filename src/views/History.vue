<script setup>
import { ref, onMounted } from 'vue'
import * as store from '../store.js'

const o = ref(null)
const medCards = ref([])
const cells = ref([])
const recent = ref([])
const done = ref(0), active = ref(0), pillsMonth = ref(0)
const year = ref(new Date().getFullYear())
const month = ref(new Date().getMonth() + 1)
const monthLabel = ref('')
const canNext = ref(false)
const weekHead = ['日', '一', '二', '三', '四', '五', '六']

function load() {
  o.value = store.overview()
  medCards.value = store.medStats()
  const m = store.monthData(year.value, month.value)
  cells.value = m.cells
  done.value = m.done
  active.value = m.active
  pillsMonth.value = m.pills
  recent.value = store.recentDays(7)
  monthLabel.value = year.value + ' 年 ' + month.value + ' 月'
  const now = new Date()
  canNext.value = (year.value * 12 + month.value - 1) < (now.getFullYear() * 12 + now.getMonth())
}

function prevMonth() {
  let y = year.value, m = month.value - 1
  if (m < 1) { m = 12; y-- }
  year.value = y; month.value = m
  load()
}

function nextMonth() {
  if (!canNext.value) return
  let y = year.value, m = month.value + 1
  if (m > 12) { m = 1; y++ }
  year.value = y; month.value = m
  load()
}

function goToday() {
  const now = new Date()
  year.value = now.getFullYear(); month.value = now.getMonth() + 1
  load()
}

onMounted(load)
</script>

<template>
  <div class="page">
    <div class="streak">
      <div class="streak-deco"></div>
      <div class="streak-left">
        <div class="streak-label">连续打卡</div>
        <div class="streak-nums">
          <span class="streak-num">{{ o ? o.streak : 0 }}</span>
          <span class="streak-unit">天</span>
        </div>
        <div class="streak-sub">{{ o && o.totalDays > 0 ? '最长纪录 ' + o.longest + ' 天' : '今天吃满所有药就开始啦' }}</div>
      </div>
      <div class="flame">🔥</div>
    </div>

    <div class="stats">
      <div class="stat">
        <div class="stat-num">{{ o ? o.totalDays : 0 }}</div>
        <div class="stat-label">打卡天数</div>
      </div>
      <div class="stat-line"></div>
      <div class="stat">
        <div class="stat-num">{{ o ? o.totalPills : 0 }}</div>
        <div class="stat-label">累计粒数</div>
      </div>
      <div class="stat-line"></div>
      <div class="stat">
        <div class="stat-num">{{ done }}</div>
        <div class="stat-label">本月达标</div>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <div class="card-title">每种药的连续天数</div>
        <div class="card-sub">一天吃满才算一天</div>
      </div>
      <div class="medstat" v-for="m in medCards" :key="m.id">
        <div class="ms-left">
          <div class="ms-name">{{ m.name }}</div>
          <div class="ms-sub">一天 {{ m.target }} 粒 · 今天 {{ m.todayText }} · 本月达标 {{ m.monthDone }} 天</div>
        </div>
        <div class="ms-right">
          <div class="ms-num-wrap">
            <span class="ms-num">{{ m.streak }}</span><span class="ms-unit">天</span>
          </div>
          <span class="ms-longest">最长 {{ m.longest }}</span>
        </div>
      </div>
      <div class="empty" v-if="!medCards.length">还没有添加药品</div>
    </div>

    <div class="card">
      <div class="cal-head">
        <div class="card-title">{{ monthLabel }}</div>
        <div class="cal-nav">
          <button class="nav-btn" @click="prevMonth">‹</button>
          <button class="nav-today" @click="goToday">今天</button>
          <button class="nav-btn" :class="{ 'nav-off': !canNext }" @click="nextMonth">›</button>
        </div>
      </div>

      <div class="cal-week">
        <span class="cal-w" v-for="w in weekHead" :key="w">{{ w }}</span>
      </div>

      <div class="cal-grid">
        <div class="cal-cell" v-for="c in cells" :key="c.id">
          <div v-if="!c.blank" class="cal-day" :class="[c.status, c.isToday ? 'today' : '']">{{ c.day }}</div>
        </div>
      </div>

      <div class="legend">
        <div class="lg"><span class="lg-dot full"></span>吃满</div>
        <div class="lg"><span class="lg-dot part"></span>吃了一些</div>
        <div class="lg"><span class="lg-dot none"></span>没吃</div>
      </div>

      <div class="month-sum">本月：{{ active }} 天有吃药，共 {{ pillsMonth }} 粒，全部吃满 {{ done }} 天</div>
    </div>

    <div class="card">
      <div class="card-head">
        <div class="card-title">最近 7 天</div>
        <div class="card-sub">{{ o ? o.doneMeds + '/' + o.medCount : '0/0' }} 种今天已达标</div>
      </div>
      <div class="day" v-for="d in recent" :key="d.key">
        <div class="day-left">
          <span class="day-name" :class="{ 'day-today': d.isToday }">{{ d.dayText }}</span>
          <span class="day-week">{{ d.weekText }}</span>
        </div>
        <div class="day-mid">
          <div class="mini-bar"><div class="mini-in" :class="{ ok: d.ok }" :style="{ width: d.percent + '%' }"></div></div>
          <span class="day-times">{{ d.lineText }}</span>
        </div>
        <div class="day-right"><span class="day-count">{{ d.count }}/{{ d.target }}</span></div>
      </div>
    </div>

    <div class="note">记录只保存在本机浏览器，清缓存会丢失</div>
  </div>
</template>

<style scoped>
.streak {
  position: relative; overflow: hidden;
  display: flex; align-items: center; justify-content: space-between;
  padding: 28px 30px; margin-bottom: 18px; border-radius: 26px;
  color: #FFFFFF;
  background: linear-gradient(135deg, #FFC46B 0%, #FF9F5A 60%, #F8863F 100%);
  box-shadow: 0 14px 28px rgba(248, 134, 63, 0.26);
}
.streak-deco { position: absolute; width: 240px; height: 240px; border-radius: 50%; background: rgba(255,255,255,0.14); top: -110px; right: -50px; }
.streak-left { position: relative; }
.streak-label { font-size: 14px; opacity: 0.9; letter-spacing: 1px; }
.streak-nums { display: flex; align-items: baseline; margin-top: 8px; }
.streak-num { font-size: 72px; line-height: 1; font-weight: 600; }
.streak-unit { margin-left: 8px; font-size: 20px; opacity: 0.9; }
.streak-sub { margin-top: 10px; font-size: 13px; opacity: 0.88; }
.flame { position: relative; font-size: 44px; }

.stats {
  display: flex; align-items: center; padding: 20px 0; margin-bottom: 18px;
  border-radius: 20px; background: #FFFFFF;
}
.stat { flex: 1; text-align: center; }
.stat-num { font-size: 22px; font-weight: 600; }
.stat-label { margin-top: 4px; font-size: 12px; color: var(--sub); }
.stat-line { width: 1px; height: 36px; background: var(--line); }

.medstat { display: flex; align-items: center; justify-content: space-between; padding: 18px 0; border-bottom: 1px solid var(--line); }
.medstat:last-of-type { border-bottom: none; padding-bottom: 4px; }
.ms-left { flex: 1; min-width: 0; padding-right: 16px; }
.ms-name { font-size: 16px; font-weight: 600; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ms-sub { margin-top: 6px; font-size: 12px; color: #A9B3AE; line-height: 1.6; }
.ms-right { flex-shrink: 0; text-align: right; }
.ms-num-wrap { display: flex; align-items: baseline; justify-content: flex-end; }
.ms-num { font-size: 30px; font-weight: 600; color: var(--green); }
.ms-unit { margin-left: 4px; font-size: 12px; color: var(--sub); }
.ms-longest { display: block; margin-top: 6px; font-size: 11px; color: #C2CBC6; }

.cal-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.cal-nav { display: flex; align-items: center; gap: 10px; }
.nav-btn { border: none; background: #F0F7F3; width: 30px; height: 30px; border-radius: 10px; color: #2C8E6F; font-size: 16px; }
.nav-off { opacity: 0.4; }
.nav-today { border: none; background: transparent; font-size: 13px; color: #5C6B65; }

.cal-week { display: flex; margin-bottom: 10px; }
.cal-w { flex: 1; text-align: center; font-size: 12px; color: #A9B3AE; }
.cal-grid { display: flex; flex-wrap: wrap; }
.cal-cell { width: calc(100% / 7); aspect-ratio: 1; display: flex; align-items: center; justify-content: center; }
.cal-day { width: 34px; height: 34px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 14px; }
.cal-day.today { outline: 1.5px solid var(--green); }
.cal-day.full { background: var(--green); color: #FFFFFF; }
.cal-day.part { background: #F3C98B; color: #5C4420; }
.cal-day.none { color: #B7C1BC; }
.cal-day.future { color: #DDE5E1; }

.legend { display: flex; gap: 18px; margin-top: 16px; }
.lg { display: flex; align-items: center; font-size: 12px; color: #5C6B65; }
.lg-dot { width: 10px; height: 10px; border-radius: 50%; margin-right: 6px; }
.lg-dot.full { background: var(--green); }
.lg-dot.part { background: #F3C98B; }
.lg-dot.none { background: #E4ECE8; }
.month-sum { margin-top: 14px; font-size: 13px; color: var(--sub); }

.day { display: flex; align-items: center; padding: 16px 0; border-bottom: 1px solid var(--line); }
.day:last-child { border-bottom: none; }
.day-left { width: 84px; }
.day-name { display: block; font-size: 15px; font-weight: 600; }
.day-today { color: var(--green); }
.day-week { font-size: 12px; color: #A9B3AE; }
.day-mid { flex: 1; padding: 0 12px; }
.mini-bar { height: 8px; border-radius: 999px; background: #EDF3EF; overflow: hidden; }
.mini-in { height: 100%; border-radius: 999px; background: #F3C98B; }
.mini-in.ok { background: var(--green); }
.day-times { display: block; margin-top: 8px; font-size: 12px; color: #A9B3AE; }
.day-right { width: 64px; text-align: right; }
.day-count { font-size: 14px; color: #5C6B65; font-weight: 500; }

.note { text-align: center; font-size: 12px; color: #B4BDB8; padding: 12px 0 20px; }
</style>
