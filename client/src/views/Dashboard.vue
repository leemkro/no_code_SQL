<template>
  <div class="max-w-5xl mx-auto p-6 space-y-6">
    <!-- Header -->
    <div>
      <h2 class="text-2xl font-bold">💬 데이터에게 질문하세요</h2>
      <p class="text-gray-500 text-sm mt-1">자연어로 질문하면 AI가 SQL을 생성하고 결과를 보여줍니다</p>
    </div>

    <!-- Question Input -->
    <div class="bg-gray-900 rounded-xl p-5 border border-gray-800">
      <div class="flex gap-3 mb-4">
        <select
          v-model="selectedConnection"
          class="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-300 focus:outline-none focus:border-cyan-500"
        >
          <option value="" disabled>DB 선택</option>
          <option v-for="conn in connections" :key="conn.id" :value="conn.id">
            {{ conn.name }} ({{ conn.type }})
          </option>
        </select>
      </div>
      <div class="flex gap-3">
        <input
          v-model="question"
          @keyup.enter="ask"
          type="text"
          placeholder="예: 지난달 공장별 생산량 보여줘"
          class="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-cyan-500 placeholder-gray-600"
        />
        <button
          @click="ask"
          :disabled="loading || !question.trim() || !selectedConnection"
          class="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 disabled:bg-gray-700 disabled:text-gray-500 rounded-lg text-sm font-medium transition-colors"
        >
          {{ loading ? '분석 중...' : '질문하기' }}
        </button>
      </div>
      <!-- Quick questions -->
      <div class="flex flex-wrap gap-2 mt-3">
        <button
          v-for="q in quickQuestions"
          :key="q"
          @click="question = q"
          class="text-xs bg-gray-800 border border-gray-700 rounded-full px-3 py-1.5 text-gray-400 hover:text-cyan-400 hover:border-cyan-500/30 transition-colors"
        >
          {{ q }}
        </button>
      </div>
    </div>

    <!-- Error -->
    <div v-if="error" class="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm">
      ⚠️ {{ error }}
    </div>

    <!-- Result -->
    <div v-if="result" class="space-y-4">
      <!-- AI Explanation -->
      <div class="bg-gray-900 rounded-xl p-5 border border-gray-800">
        <p class="text-sm text-gray-300">🤖 {{ result.explanation }}</p>
      </div>

      <!-- SQL -->
      <div class="bg-gray-900 rounded-xl border border-gray-800">
        <button
          @click="showSQL = !showSQL"
          class="w-full flex items-center justify-between px-5 py-3 text-sm text-gray-400 hover:text-gray-200"
        >
          <span>📝 생성된 SQL</span>
          <span>{{ showSQL ? '▲' : '▼' }}</span>
        </button>
        <div v-if="showSQL" class="px-5 pb-4">
          <pre class="bg-gray-950 rounded-lg p-4 text-sm text-cyan-300 overflow-x-auto"><code>{{ result.sql }}</code></pre>
        </div>
      </div>

      <!-- Chart Toggle -->
      <div class="flex gap-2">
        <button
          v-for="mode in viewModes"
          :key="mode.key"
          @click="viewMode = mode.key"
          class="px-4 py-2 rounded-lg text-sm transition-colors"
          :class="viewMode === mode.key
            ? 'bg-cyan-600 text-white'
            : 'bg-gray-800 text-gray-400 hover:text-gray-200'"
        >
          {{ mode.label }}
        </button>
        <div class="flex-1"></div>
        <button
          @click="saveAsReport"
          class="px-4 py-2 bg-gray-800 text-gray-400 hover:text-cyan-400 rounded-lg text-sm transition-colors"
        >
          💾 리포트 저장
        </button>
      </div>

      <!-- Data Table -->
      <div v-if="viewMode === 'table'" class="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-gray-800">
                <th
                  v-for="col in result.columns"
                  :key="col"
                  class="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider"
                >
                  {{ col }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(row, i) in result.results"
                :key="i"
                class="border-b border-gray-800/50 hover:bg-gray-800/30"
              >
                <td v-for="col in result.columns" :key="col" class="px-4 py-2.5 text-gray-300">
                  {{ row[col] }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="px-4 py-2 text-xs text-gray-500 border-t border-gray-800">
          총 {{ result.rowCount }}건
        </div>
      </div>

      <!-- Charts -->
      <div v-if="viewMode === 'bar'" class="bg-gray-900 rounded-xl p-5 border border-gray-800">
        <Bar :data="chartData" :options="chartOptions" />
      </div>
      <div v-if="viewMode === 'line'" class="bg-gray-900 rounded-xl p-5 border border-gray-800">
        <Line :data="chartData" :options="chartOptions" />
      </div>
      <div v-if="viewMode === 'pie'" class="bg-gray-900 rounded-xl p-5 border border-gray-800 flex justify-center">
        <div class="w-80 h-80">
          <Pie :data="chartData" :options="pieOptions" />
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div v-if="!result && !loading && !error" class="text-center py-20 text-gray-600">
      <p class="text-4xl mb-4">🔍</p>
      <p class="text-lg">데이터에 대해 궁금한 것을 물어보세요</p>
      <p class="text-sm mt-2">AI가 자동으로 SQL을 생성하고 결과를 보여드립니다</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { Bar, Line, Pie } from 'vue-chartjs';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import api from '../api.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend);

const props = defineProps({ connections: Array });

const question = ref('');
const selectedConnection = ref('demo');
const loading = ref(false);
const error = ref('');
const result = ref(null);
const showSQL = ref(false);
const viewMode = ref('table');

const viewModes = [
  { key: 'table', label: '📋 테이블' },
  { key: 'bar', label: '📊 바 차트' },
  { key: 'line', label: '📈 라인 차트' },
  { key: 'pie', label: '🥧 파이 차트' },
];

const quickQuestions = [
  '이번달 매출 보여줘',
  '공장별 생산량',
  '불량률 추이',
  '카테고리별 제품 수',
  '최근 판매 TOP 10',
];

const CHART_COLORS = [
  '#06b6d4', '#8b5cf6', '#f59e0b', '#10b981', '#ef4444',
  '#3b82f6', '#ec4899', '#14b8a6', '#f97316', '#6366f1',
];

const chartData = computed(() => {
  if (!result.value || result.value.columns.length < 2) return { labels: [], datasets: [] };
  const rows = result.value.results;
  const cols = result.value.columns;
  const labelCol = cols[0];
  const valueCols = cols.slice(1).filter(c => {
    return rows.some(r => typeof r[c] === 'number' || !isNaN(Number(r[c])));
  });

  return {
    labels: rows.map(r => String(r[labelCol])),
    datasets: valueCols.map((col, i) => ({
      label: col,
      data: rows.map(r => Number(r[col]) || 0),
      backgroundColor: CHART_COLORS[i % CHART_COLORS.length],
      borderColor: CHART_COLORS[i % CHART_COLORS.length],
      borderWidth: 1,
    })),
  };
});

const chartOptions = {
  responsive: true,
  plugins: {
    legend: { labels: { color: '#9ca3af' } },
  },
  scales: {
    x: { ticks: { color: '#6b7280' }, grid: { color: '#1f2937' } },
    y: { ticks: { color: '#6b7280' }, grid: { color: '#1f2937' } },
  },
};

const pieOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'bottom', labels: { color: '#9ca3af' } },
  },
};

async function ask() {
  if (!question.value.trim() || !selectedConnection.value) return;
  loading.value = true;
  error.value = '';
  result.value = null;

  try {
    const res = await api.askQuestion(question.value, selectedConnection.value);
    result.value = res.data.data;
  } catch (err) {
    error.value = err.response?.data?.error || '요청 처리 중 오류가 발생했습니다.';
  } finally {
    loading.value = false;
  }
}

async function saveAsReport() {
  if (!result.value) return;
  try {
    await api.saveReport({
      title: question.value,
      description: result.value.explanation,
      sql: result.value.sql,
      results: result.value.results,
      columns: result.value.columns,
      connectionId: selectedConnection.value,
    });
    alert('리포트가 저장되었습니다!');
  } catch {
    alert('리포트 저장에 실패했습니다.');
  }
}
</script>
