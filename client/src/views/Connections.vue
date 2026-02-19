<template>
  <div class="max-w-4xl mx-auto p-6 space-y-6">
    <h2 class="text-2xl font-bold">🔌 DB 연결 관리</h2>

    <!-- Current Connections -->
    <div class="space-y-3">
      <h3 class="text-sm font-medium text-gray-400 uppercase tracking-wider">현재 연결</h3>
      <div v-if="connections.length === 0" class="bg-gray-900 rounded-xl p-6 border border-gray-800 text-center text-gray-500 text-sm">
        연결된 데이터베이스가 없습니다
      </div>
      <div
        v-for="conn in connections"
        :key="conn.id"
        class="bg-gray-900 rounded-xl p-4 border border-gray-800 flex items-center justify-between"
      >
        <div class="flex items-center gap-3">
          <span class="w-2.5 h-2.5 rounded-full bg-green-400"></span>
          <div>
            <p class="font-medium text-sm">{{ conn.name }}</p>
            <p class="text-xs text-gray-500">{{ conn.type }} · {{ conn.id }}</p>
          </div>
        </div>
        <div class="flex gap-2">
          <button
            @click="viewSchema(conn.id)"
            class="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 rounded-lg text-xs text-gray-300 transition-colors"
          >
            스키마 보기
          </button>
          <button
            v-if="conn.id !== 'demo'"
            @click="disconnect(conn.id)"
            class="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg text-xs transition-colors"
          >
            연결 해제
          </button>
        </div>
      </div>
    </div>

    <!-- Schema Viewer -->
    <div v-if="schema" class="bg-gray-900 rounded-xl p-5 border border-gray-800">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-sm font-medium text-gray-400 uppercase tracking-wider">스키마 정보</h3>
        <button @click="schema = null" class="text-xs text-gray-500 hover:text-gray-300">닫기</button>
      </div>
      <div class="space-y-4">
        <div v-for="table in schema.tables" :key="table.table">
          <h4 class="text-cyan-400 font-mono text-sm mb-2">📁 {{ table.table }}</h4>
          <div class="bg-gray-950 rounded-lg p-3">
            <div
              v-for="col in table.columns"
              :key="col.name"
              class="flex items-center gap-2 py-1 text-xs"
            >
              <span v-if="col.primaryKey" class="text-yellow-400">🔑</span>
              <span v-else class="text-gray-600 pl-5">·</span>
              <span class="text-gray-300 font-mono">{{ col.name }}</span>
              <span class="text-gray-600">{{ col.type }}</span>
              <span v-if="col.nullable" class="text-gray-700">nullable</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- New Connection Form -->
    <div class="bg-gray-900 rounded-xl p-5 border border-gray-800">
      <h3 class="text-sm font-medium text-gray-400 uppercase tracking-wider mb-4">새 연결 추가</h3>
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-xs text-gray-500 mb-1">연결 이름</label>
          <input v-model="form.name" class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-cyan-500" placeholder="운영 DB" />
        </div>
        <div>
          <label class="block text-xs text-gray-500 mb-1">DB 타입</label>
          <select v-model="form.type" class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-cyan-500">
            <option value="mysql">MySQL</option>
            <option value="postgresql">PostgreSQL</option>
            <option value="sqlite">SQLite</option>
          </select>
        </div>
        <div>
          <label class="block text-xs text-gray-500 mb-1">호스트</label>
          <input v-model="form.host" class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-cyan-500" placeholder="localhost" />
        </div>
        <div>
          <label class="block text-xs text-gray-500 mb-1">포트</label>
          <input v-model="form.port" type="number" class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-cyan-500" placeholder="3306" />
        </div>
        <div>
          <label class="block text-xs text-gray-500 mb-1">데이터베이스</label>
          <input v-model="form.database" class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-cyan-500" placeholder="mydb" />
        </div>
        <div>
          <label class="block text-xs text-gray-500 mb-1">사용자</label>
          <input v-model="form.user" class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-cyan-500" placeholder="root" />
        </div>
        <div class="col-span-2">
          <label class="block text-xs text-gray-500 mb-1">비밀번호</label>
          <input v-model="form.password" type="password" class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-cyan-500" />
        </div>
      </div>
      <button
        @click="connect"
        :disabled="!form.name || !form.type"
        class="mt-4 px-6 py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:bg-gray-700 disabled:text-gray-500 rounded-lg text-sm font-medium transition-colors"
      >
        연결하기
      </button>
      <p v-if="connectError" class="mt-2 text-sm text-red-400">{{ connectError }}</p>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue';
import api from '../api.js';

const props = defineProps({ connections: Array });
const emit = defineEmits(['refresh-connections']);

const schema = ref(null);
const connectError = ref('');
const form = reactive({
  name: '', type: 'mysql', host: '', port: '', database: '', user: '', password: '',
});

async function viewSchema(id) {
  try {
    const res = await api.getSchema(id);
    schema.value = res.data.data;
  } catch {
    alert('스키마를 불러올 수 없습니다.');
  }
}

async function disconnect(id) {
  try {
    await api.disconnectDB(id);
    emit('refresh-connections');
  } catch {
    alert('연결 해제에 실패했습니다.');
  }
}

async function connect() {
  connectError.value = '';
  try {
    await api.connectDB({ ...form });
    emit('refresh-connections');
    Object.assign(form, { name: '', host: '', port: '', database: '', user: '', password: '' });
  } catch (err) {
    connectError.value = err.response?.data?.error || '연결에 실패했습니다.';
  }
}
</script>
