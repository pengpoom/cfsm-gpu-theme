<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { computed } from 'vue'
import { ProgressThin } from '@/components/ui/progress-thin'
import { useAppStore } from '@/stores/app'
import { gpuLabel, gpuMemoryPercentage, gpuName, gpuNumber, gpuUtilization, parseGpuInfo } from '@/utils/gpuHelper'
import { formatBytesWithConfig, getStatus } from '@/utils/helper'

const props = withDefaults(defineProps<{
  gpuInfo?: string
  detailed?: boolean
}>(), {
  gpuInfo: '',
  detailed: false,
})

const appStore = useAppStore()
const gpus = computed(() => parseGpuInfo(props.gpuInfo))

function formatMiB(value: unknown): string {
  const number = gpuNumber(value)
  return number === null ? '-' : formatBytesWithConfig(number * 1024 * 1024, appStore.byteDecimals)
}

function formatClock(value: unknown): string {
  const number = gpuNumber(value)
  return number === null ? '-' : `${number.toFixed(0)} MHz`
}

function formatPower(value: unknown): string {
  const number = gpuNumber(value)
  return number === null ? '-' : `${number.toFixed(1)} W`
}
</script>

<template>
  <div v-if="gpus.length" :class="detailed ? 'grid grid-cols-1 gap-3 xl:grid-cols-2' : 'rounded-sm bg-slate-500/5 p-2'">
    <div v-if="!detailed" class="mb-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
      <Icon icon="tabler:gpu" :width="13" :height="13" />
      <span>GPU 显存 / 利用率</span>
      <span class="ml-auto">{{ gpus.length }} 卡</span>
    </div>

    <div
      v-for="(gpu, index) in gpus" :key="`${gpu.id ?? index}-${gpu.name ?? ''}`"
      :class="detailed ? 'min-w-0 rounded-sm bg-slate-500/5 p-3' : 'min-w-0 py-1.5'"
    >
      <div class="flex min-w-0 items-center gap-2" :class="detailed ? 'mb-2.5' : 'mb-1'">
        <span class="shrink-0 text-[11px] font-medium text-muted-foreground">{{ gpuLabel(gpu, index) }}</span>
        <span class="min-w-0 flex-1 truncate text-[11px]" :title="gpuName(gpu, index)">
          {{ gpuName(gpu, index) }}
        </span>
        <span v-if="gpuUtilization(gpu) !== null" class="shrink-0 text-[11px] font-medium text-emerald-600">
          {{ gpuUtilization(gpu)!.toFixed(0) }}%
        </span>
      </div>

      <template v-if="gpuMemoryPercentage(gpu) !== null">
        <div class="flex items-center gap-2">
          <ProgressThin
            class="min-w-0 flex-1" :percentage="gpuMemoryPercentage(gpu) ?? 0"
            :status="getStatus(gpuMemoryPercentage(gpu) ?? 0)" :height="4"
          />
          <span class="shrink-0 text-right text-[10px] text-muted-foreground" :class="detailed ? 'w-32' : 'w-27'">
            {{ formatMiB(gpu.mem_used) }} / {{ formatMiB(gpu.mem_total) }}
          </span>
        </div>
        <div v-if="detailed" class="mt-1.5 text-right text-[10px] text-muted-foreground">
          显存占用 {{ gpuMemoryPercentage(gpu)!.toFixed(1) }}%
        </div>
      </template>
      <div v-else class="text-[10px] text-muted-foreground">
        显存数据未上报
      </div>

      <div v-if="detailed" class="mt-3 grid grid-cols-3 gap-2 border-t border-slate-500/10 pt-2.5 text-[11px]">
        <div>
          <div class="text-muted-foreground">
            利用率
          </div>
          <div class="mt-0.5 font-medium">
            {{ gpuUtilization(gpu) === null ? '-' : `${gpuUtilization(gpu)!.toFixed(0)}%` }}
          </div>
        </div>
        <div>
          <div class="text-muted-foreground">
            SM 频率
          </div>
          <div class="mt-0.5 font-medium">
            {{ formatClock(gpu.sm_clock) }}
          </div>
        </div>
        <div>
          <div class="text-muted-foreground">
            功耗
          </div>
          <div class="mt-0.5 font-medium">
            {{ formatPower(gpu.power) }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
