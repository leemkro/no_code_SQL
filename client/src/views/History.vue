<template>
  <div class="max-w-4xl mx-auto p-6 space-y-6">
    <h2 class="text-2xl font-bold">📜 쿼리 히스토리</h2>

    <div v-if="loading" class="text-center py-10 text-gray-500">불러오는 중...</div>

    <div v-else-if="history.length === 0" class="text-center py-20 text-gray-600">
      <p class="text-4xl mb-4">📭</p>
      <p>아직 질문한 내용이 없습니다</p>
    </div>

    <div v-else class="space-y-3">
      <div
        v-for="item in history"
        :key="item.id"
        class="bg-gray-900 rounded-xl p-4 border border-gray-800"
      >
        <div class="flex items-start justify-between">
          <div class="flex-1">
            <p class="text-sm font-medium text-gray-200">💬 {{ item.question }}</p>
            <p class="text-xs text-gray-500 mt-1">{{ item.explanation }}</p>
            <div class="flex items-center gap-3 mt-2 text-xs text-gray-600">
              <span>{{ formatDate(item.executedAt) }}</span>
              <span>{{ item.rowCount }}건</span>
            </div>
            <details class="mt-2">
              <summary class="text-xs text-gray-500 cursor-pointer hover:text-gray-300">SQL 보기</summary>
              <pre class="mt-2 bg-gray-950 rounded-lg p-3 text-xs text-cyan-300 overflow-x-auto"><code>{{ item.sql }}</code></pre>
            </details>
          </div>
          <button
            @click="remove(item.id)"
            class="text-gray-600 hover:text-red-400 transition-colors ml-4"
          >
            🗑️
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import api from '../api.js';

const history = ref([]);
const loading = ref(true);

function formatDate(iso) {
  return new Date(iso).toLocaleString('ko-KR');
}

async function load() {
  loading.value = true;
  try {
    const res = await api.getHistory();
    history.value = res.data.data;
  } catch {
    history.value = [];
  } finally {
    loading.value = false;
  }
}

async function remove(id) {
  try {
    await api.deleteHistory(id);
    history.value = history.value.filter(h => h.id !== id);
  } catch {
    alert('삭제에 실패했습니다.');
  }
}

onMounted(load);
</script>
