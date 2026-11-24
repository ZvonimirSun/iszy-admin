<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { MinimalUser, PublicUser } from '@zvonimirsun/iszy-common'
import type { PageResult } from '~/composables/useRbacApi'

const open = defineModel<boolean>('open', { required: true })

const props = defineProps<{
  title: string
  description?: string
  fetchMembers: (params: { pageIndex: number, pageSize: number, keyword?: string }) => Promise<PageResult<PublicUser>>
  addMembers: (userIds: number[]) => Promise<unknown>
  removeMember: (userId: number) => Promise<unknown>
}>()

const emit = defineEmits<{
  changed: []
}>()

const toast = useToast()
const api = useRbacApi()

const pageIndex = ref(1)
const pageSize = 10
const memberKeyword = ref('')
const loading = ref(false)
const pageData = ref<PageResult<PublicUser>>({
  items: [],
  total: 0,
  pageIndex: 1,
  pageSize
})

const searchTerm = ref('')
const searching = ref(false)
const candidateUsers = ref<MinimalUser[]>([])
const selectedToAdd = ref<number[]>([])
const adding = ref(false)
const removingUserId = ref<number | null>(null)

const candidateOptions = computed(() => candidateUsers.value.map(user => ({
  id: user.userId,
  label: `${user.nickName || user.userName} (@${user.userName})`,
  description: `#${user.userId}`
})))

const columns: TableColumn<PublicUser>[] = [
  { accessorKey: 'userId', header: 'ID' },
  { id: 'user', header: '成员' },
  { accessorKey: 'status', header: '状态' },
  { id: 'actions', header: '操作' }
]

const debouncedLoadMembers = useDebounceFn(() => {
  pageIndex.value = 1
  void loadMembers()
}, 300)

const debouncedSearchCandidates = useDebounceFn(async (term: string) => {
  const trimmed = term.trim()
  if (!trimmed) {
    candidateUsers.value = []
    return
  }
  searching.value = true
  try {
    candidateUsers.value = await api.searchUsersByName(trimmed, {
      limit: 20,
      includeDisabled: true
    })
  } catch (error) {
    toast.add({
      title: '搜索候选用户失败',
      description: getApiErrorMessage(error),
      color: 'error'
    })
  } finally {
    searching.value = false
  }
}, 250)

watch(memberKeyword, () => {
  if (open.value) {
    debouncedLoadMembers()
  }
})

watch(pageIndex, () => {
  if (open.value) {
    void loadMembers()
  }
})

watch(searchTerm, (value) => {
  if (open.value) {
    void debouncedSearchCandidates(value)
  }
})

watch(open, async (isOpen) => {
  if (!isOpen) {
    return
  }
  pageIndex.value = 1
  memberKeyword.value = ''
  searchTerm.value = ''
  candidateUsers.value = []
  selectedToAdd.value = []
  await loadMembers()
})

async function loadMembers() {
  loading.value = true
  try {
    pageData.value = await props.fetchMembers({
      pageIndex: pageIndex.value,
      pageSize,
      keyword: memberKeyword.value.trim() || undefined
    })
  } catch (error) {
    toast.add({
      title: '加载成员列表失败',
      description: getApiErrorMessage(error),
      color: 'error'
    })
  } finally {
    loading.value = false
  }
}

async function handleAddMembers() {
  if (!selectedToAdd.value.length || adding.value) {
    return
  }

  adding.value = true
  try {
    await props.addMembers(selectedToAdd.value)
    toast.add({
      title: '成员已添加',
      description: `成功添加 ${selectedToAdd.value.length} 名成员。`,
      color: 'success'
    })
    selectedToAdd.value = []
    searchTerm.value = ''
    candidateUsers.value = []
    await loadMembers()
    emit('changed')
  } catch (error) {
    toast.add({
      title: '添加成员失败',
      description: getApiErrorMessage(error),
      color: 'error'
    })
  } finally {
    adding.value = false
  }
}

async function handleRemoveMember(user: PublicUser) {
  if (removingUserId.value != null) {
    return
  }

  removingUserId.value = user.userId
  try {
    await props.removeMember(user.userId)
    toast.add({
      title: '成员已移出',
      description: `已将 ${getUserDisplayName(user)} 移出。`,
      color: 'success'
    })
    if (pageData.value.items.length === 1 && pageIndex.value > 1) {
      pageIndex.value--
    } else {
      await loadMembers()
    }
    emit('changed')
  } catch (error) {
    toast.add({
      title: '移出成员失败',
      description: getApiErrorMessage(error),
      color: 'error'
    })
  } finally {
    removingUserId.value = null
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="title"
    :description="description"
    :ui="{ content: 'sm:max-w-2xl' }"
  >
    <template #body>
      <div class="space-y-5">
        <div class="space-y-2 rounded-lg border border-default bg-elevated/30 p-3.5">
          <p class="text-sm font-medium text-highlighted">
            添加成员（增量添加，不影响其他已有成员）
          </p>
          <div class="flex flex-col gap-2 sm:flex-row">
            <USelectMenu
              v-model="selectedToAdd"
              v-model:search-term="searchTerm"
              multiple
              value-key="id"
              :items="candidateOptions"
              :loading="searching"
              ignore-filter
              :search-input="{ placeholder: '输入用户名、昵称或 ID 搜索用户', icon: 'i-lucide-search' }"
              placeholder="搜索并选择要添加的用户"
              class="flex-1"
            >
              <template #empty>
                {{ searchTerm.trim() ? '未找到匹配用户' : '请输入关键词搜索用户' }}
              </template>
            </USelectMenu>
            <UButton
              label="添加"
              icon="i-lucide-user-plus"
              :disabled="!selectedToAdd.length"
              :loading="adding"
              @click="handleAddMembers"
            />
          </div>
        </div>

        <div class="space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="text-sm font-medium text-highlighted">
              已绑定成员（共 {{ pageData.total }} 人）
            </p>
            <UInput
              v-model="memberKeyword"
              icon="i-lucide-search"
              size="sm"
              placeholder="在成员中筛选"
              class="w-full sm:w-56"
            />
          </div>

          <div class="overflow-hidden rounded-lg border border-default">
            <UTable
              :data="pageData.items"
              :columns="columns"
              :loading="loading"
              :ui="{
                thead: '[&>tr]:bg-elevated/50 [&>tr]:after:content-none',
                tbody: '[&>tr]:last:[&>td]:border-b-0',
                td: 'align-middle border-b border-default py-2.5',
                separator: 'h-0'
              }"
            >
              <template #empty>
                暂无已绑定成员
              </template>

              <template #userId-cell="{ row }">
                <span class="font-mono text-xs text-muted">#{{ row.original.userId }}</span>
              </template>

              <template #user-cell="{ row }">
                <NuxtLink
                  :to="{ path: '/users', query: { keyword: row.original.userName } }"
                  class="block min-w-0 hover:opacity-80"
                  @click="open = false"
                >
                  <p class="truncate text-sm font-medium text-highlighted">
                    {{ getUserDisplayName(row.original) }}
                  </p>
                  <p class="truncate text-xs text-muted">
                    @{{ row.original.userName }}
                  </p>
                </NuxtLink>
              </template>

              <template #status-cell="{ row }">
                <UBadge :color="getUserStatusMeta(row.original.status).color" variant="subtle" size="sm">
                  {{ getUserStatusMeta(row.original.status).label }}
                </UBadge>
              </template>

              <template #actions-cell="{ row }">
                <div class="flex justify-end">
                  <UButton
                    label="移出"
                    icon="i-lucide-user-minus"
                    size="xs"
                    color="error"
                    variant="ghost"
                    :loading="removingUserId === row.original.userId"
                    @click="handleRemoveMember(row.original)"
                  />
                </div>
              </template>
            </UTable>
          </div>

          <div v-if="pageData.total > pageSize" class="flex justify-end">
            <UPagination
              v-model:page="pageIndex"
              :items-per-page="pageSize"
              :total="pageData.total"
              size="sm"
            />
          </div>
        </div>
      </div>
    </template>
  </UModal>
</template>
