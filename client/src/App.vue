<template>
  <div class="flex h-screen bg-gray-950 text-gray-100">
    <!-- Sidebar -->
    <aside class="w-60 bg-gray-900 border-r border-gray-800 flex flex-col">
      <div class="p-5 border-b border-gray-800">
        <h1 class="text-lg font-bold text-cyan-400">🗄️ No-code SQL</h1>
        <p class="text-xs text-gray-500 mt-1">AI 데이터 비서</p>
      </div>
      <nav class="flex-1 p-3 space-y-1">
        <router-link
          v-for="item in navItems"
          :key="item.path"
          :to="item.path"
          class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors"
          :class="$route.path === item.path
            ? 'bg-cyan-500/10 text-cyan-400'
            : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'"
        >
          <span>{{ item.icon }}</span>
          <span>{{ item.label }}</span>
        </router-link>
      </nav>
      <div class="p-4 border-t border-gray-800">
        <div class="flex items-center gap-2">
          <span class="w-2 h-2 rounded-full" :class="connected ? 'bg-green-400' : 'bg-red-400'"></span>
          <span class="text-xs text-gray-500">{{ connected ? 'DB 연결됨' : 'DB 미연결' }}</span>
        </div>
      </div>
    </aside>

    <!-- Main Content -->
    <main class="flex-1 overflow-auto">
      <router-view :connections="connections" @refresh-connections="loadConnections" />
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import api from './api.js';

const navItems = [
  { path: '/', icon: '💬', label: '질문하기' },
  { path: '/connections', icon: '🔌', label: 'DB 연결' },
  { path: '/history', icon: '📜', label: '히스토리' },
  { path: '/reports', icon: '📊', label: '리포트' },
];

const connections = ref([]);
const connected = computed(() => connections.value.length > 0);

async function loadConnections() {
  try {
    const res = await api.getConnections();
    connections.value = res.data.data;
  } catch {
    connections.value = [];
  }
}

onMounted(loadConnections);
</script>
