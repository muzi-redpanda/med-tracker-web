<script setup>
import { ref, nextTick } from 'vue'
import * as store from '../store.js'
import { reply } from '../ai.js'

const msgs = ref([])
const input = ref('')
const typing = ref(false)
const seq = ref(1)
const listRef = ref(null)

function push(role, text) {
  msgs.value.push({ id: 'm' + (seq.value++), role, text, time: store.timeLabel() })
  nextTick(() => {
    if (listRef.value) listRef.value.scrollTop = listRef.value.scrollHeight
  })
}

function buildCtx() {
  const o = store.overview()
  return {
    medName: o.medCount ? o.medicines[0].name : '我的药',
    medCount: o.medCount,
    target: o.todayTarget,
    todayCount: o.todayCount,
    left: o.left,
    lastTime: o.lastTime,
    streak: o.streak,
    longest: o.longest,
    detail: o.medicines.map((m) => m.name + ' ' + m.count + '/' + m.target + ' 粒' + (m.done ? '（已吃满）' : '')).join('\n')
  }
}

const o0 = store.overview()
const welcome = o0.medCount && o0.todayCount > 0
  ? '今天已经记了 ' + o0.todayCount + ' 粒，还差 ' + o0.left + ' 粒。'
  : o0.medCount ? '今天还没记吃药，你现在要吃 ' + o0.medCount + ' 种药。' : '今天还没记吃药，吃完记得点一下打卡。'
push('ai', '你好，我是你的吃药小助手 💊\n' + welcome + '\n\n吃药过程中有哪里不舒服、拿不准能不能这样吃，都可以直接问我。')

const quicks = ['漏服了怎么办', '吃药能喝酒吗', '今天每种药吃了几粒', '有点恶心正常吗']

function send(text) {
  const t = (text || input.value).trim()
  if (!t || typing.value) return
  push('me', t)
  input.value = ''
  typing.value = true
  setTimeout(() => {
    const ans = reply(t, buildCtx())
    typing.value = false
    push('ai', ans)
  }, 520)
}
</script>

<template>
  <div class="chat">
    <div class="list" ref="listRef">
      <div class="msg" v-for="m in msgs" :key="m.id" :class="m.role">
        <div class="bubble">{{ m.text }}</div>
        <div class="time">{{ m.time }}</div>
      </div>
      <div v-if="typing" class="msg ai"><div class="bubble typing">正在输入…</div></div>
    </div>

    <div class="quicks">
      <button class="q" v-for="q in quicks" :key="q" @click="send(q)">{{ q }}</button>
    </div>

    <div class="input-bar">
      <input v-model="input" class="input" placeholder="问点吃药相关的问题…" @keyup.enter="send()" />
      <button class="send" @click="send()">发送</button>
    </div>
  </div>
</template>

<style scoped>
.chat { display: flex; flex-direction: column; height: calc(100vh - 64px); }

.list { flex: 1; overflow-y: auto; padding: 18px 16px 10px; }

.msg { display: flex; flex-direction: column; margin-bottom: 16px; }
.msg.me { align-items: flex-end; }
.bubble {
  max-width: 78%;
  padding: 12px 14px;
  border-radius: 18px;
  font-size: 15px; line-height: 1.7; white-space: pre-line;
}
.msg.ai .bubble { background: #FFFFFF; border-top-left-radius: 6px; color: #2C3A34; }
.msg.me .bubble { background: var(--green); color: #FFFFFF; border-top-right-radius: 6px; }
.time { margin-top: 4px; font-size: 11px; color: #B7C1BC; }
.typing { color: #A9B3AE; }

.quicks { display: flex; gap: 10px; overflow-x: auto; padding: 8px 16px; }
.q {
  flex-shrink: 0; border: 1px solid #DCEBE3; background: #FFFFFF;
  border-radius: 999px; padding: 8px 14px; font-size: 13px; color: #2C8E6F;
}

.input-bar {
  display: flex; gap: 10px; padding: 10px 16px calc(10px + env(safe-area-inset-bottom));
  background: #FFFFFF; border-top: 1px solid var(--line);
}
.input {
  flex: 1; height: 44px; border: none; border-radius: 14px;
  background: #F2F7F4; padding: 0 16px; font-size: 15px; outline: none;
}
.send {
  height: 44px; padding: 0 22px; border: none; border-radius: 14px;
  background: var(--green); color: #FFFFFF; font-size: 15px;
}
</style>
