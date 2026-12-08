export interface GpuInfo {
  id?: number | string
  name?: string
  info?: number | string | null
  mem_used?: number | string | null
  mem_total?: number | string | null
  sm_clock?: number | string | null
  power?: number | string | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** 同时兼容 REST 的 JSON 字符串和 WebSocket 的数组。 */
export function parseGpuInfo(raw: unknown): GpuInfo[] {
  if (!raw)
    return []
  if (Array.isArray(raw))
    return raw.filter(isRecord) as GpuInfo[]
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed.filter(isRecord) as GpuInfo[] : []
    }
    catch {
      return []
    }
  }
  return []
}

export function normalizeGpuInfo(raw: unknown): string {
  if (!raw)
    return ''
  if (typeof raw === 'string') {
    if (raw.startsWith('[') || raw.startsWith('{'))
      return raw
    return JSON.stringify([{ name: raw }])
  }
  if (Array.isArray(raw))
    return JSON.stringify(raw)
  return String(raw)
}

export function getGpuName(raw: unknown): string {
  const list = parseGpuInfo(raw)
  if (list.length > 0)
    return list.map(gpu => gpu.name || gpu.id || 'GPU').join(' / ')
  return String(raw ?? '')
}

/**
 * GPU 实时样本可能只带部分卡片或部分字段。按 id（无 id 时按位置）合并，
 * 未出现在本次样本中的旧卡也保留，避免增量更新把显存等字段抹掉。
 */
export function mergeGpuInfoJson(previousRaw: unknown, nextRaw: unknown): string {
  const previous = parseGpuInfo(previousRaw)
  const next = parseGpuInfo(nextRaw)
  if (!next.length)
    return normalizeGpuInfo(nextRaw)
  if (!previous.length)
    return normalizeGpuInfo(next)

  const usedPrevious = new Set<number>()
  const merged = next.map((gpu, index) => {
    let previousIndex = gpu.id === undefined
      ? -1
      : previous.findIndex((item, itemIndex) => !usedPrevious.has(itemIndex) && item.id === gpu.id)
    if (previousIndex === -1 && previous[index] && !usedPrevious.has(index))
      previousIndex = index
    if (previousIndex === -1)
      return { ...gpu }

    usedPrevious.add(previousIndex)
    return { ...previous[previousIndex], ...gpu }
  })

  previous.forEach((gpu, index) => {
    if (!usedPrevious.has(index))
      merged.push({ ...gpu })
  })
  return JSON.stringify(merged)
}

export function gpuNumber(value: unknown): number | null {
  if (value === undefined || value === null || value === '')
    return null
  const number = Number.parseFloat(String(value))
  return Number.isFinite(number) ? number : null
}

export function gpuUtilization(gpu: GpuInfo): number | null {
  const value = gpuNumber(gpu.info)
  return value === null ? null : Math.max(0, Math.min(100, value))
}

export function gpuMemoryPercentage(gpu: GpuInfo): number | null {
  const used = gpuNumber(gpu.mem_used)
  const total = gpuNumber(gpu.mem_total)
  if (used === null || total === null || total <= 0)
    return null
  return Math.max(0, Math.min(100, used / total * 100))
}

export function gpuLabel(gpu: GpuInfo, index: number): string {
  return `GPU ${gpu.id ?? index}`
}

export function gpuName(gpu: GpuInfo, index: number): string {
  return gpu.name?.trim() || gpuLabel(gpu, index)
}

/** 硬件信息里只保留型号摘要，逐卡实时数据由 GPU 面板展示。 */
export function gpuModelSummary(raw: unknown): string {
  const counts = new Map<string, number>()
  for (const [index, gpu] of parseGpuInfo(raw).entries()) {
    const name = gpuName(gpu, index)
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  return Array.from(counts.entries(), ([name, count]) => count > 1 ? `${name} × ${count}` : name)
    .join(' / ')
}
