<template>
  <div class="max-w-4xl mx-auto p-6 space-y-6">
    <h2 class="text-2xl font-bold">📊 저장된 리포트</h2>

    <div v-if="loading" class="text-center py-10 text-gray-500">불러오는 중...</div>

    <div v-else-if="reports.length === 0" class="text-center py-20 text-gray-600">
      <p class="text-4xl mb-4">📋</p>
      <p>저장된 리포트가 없습니다</p>
      <p class="text-sm mt-2">질문 결과에서 💾 리포트 저장을 클릭하세요</p>
    </div>

    <div v-else class="space-y-3">
      <div
        v-for="report in reports"
        :key="report.id"
        @click="openReport(report.id)"
        class="bg-gray-900 rounded-xl p-4 border border-gray-800 cursor-pointer hover:border-cyan-500/30 transition-colors"
      >
        <p class="font-medium text-sm text-gray-200">{{ report.title }}</p>
        <p class="text-xs text-gray-500 mt-1">{{ report.description }}</p>
        <p class="text-xs text-gray-600 mt-2">{{ formatDate(report.createdAt) }}</p>
      </div>
    </div>

    <!-- Report Detail Modal -->
    <div v-if="activeReport" class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-6" @click.self="activeReport = null">
      <div class="bg-gray-900 rounded-2xl border border-gray-800 max-w-4xl w-full max-h-[80vh] overflow-auto p-6">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-lg font-bold">{{ activeReport.title }}</h3>
          <button @click="activeReport = null" class="text-gray-500 hover:text-gray-300 text-xl">✕</button>
        </div>
        <p class="text-sm text-gray-400 mb-2">{{ activeReport.description }}</p>
        <details class="mb-4">
          <summary class="text-xs text-gray-500 cursor-pointer hover:text-gray-300">SQL 보기</summary>
          <pre class="mt-2 bg-gray-950 rounded-lg p-3 text-xs text-cyan-300 overflow-x-auto"><code>{{ activeReport.sql }}</code></pre>
        </details>
        <div v-if="activeReport.results && activeReport.results.length > 0" class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-gray-800">
                <th v-for="col in activeReport.columns" :key="col" class="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase">{{ col }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, i) in activeReport.results" :key="i" class="border-b border-gray-800/50">
                <td v-for="col in activeReport.columns" :key="col" class="px-3 py-2 text-gray-300 text-xs">{{ row[col] }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import api from '../api.js';

const reports = ref([]);
const loading = ref(true);
const activeReport = ref(null);

function formatDate(iso) {
  return new Date(iso).toLocaleString('ko-KR');
}

async function load() {
  loading.value = true;
  try {
    const res = await api.getReports();
    reports.value = res.data.data;
  } catch {
    reports.value = [];
  } finally {
    loading.value = false;
  }
}

async function openReport(id) {
  try {
    const res = await api.getReport(id);
    activeReport.value = res.data.data;
  } catch {
    alert('리포트를 불러올 수 없습니다.');
  }
}

onMounted(load);
</script>
