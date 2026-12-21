<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useClipboard } from '@vueuse/core'
import { toast } from 'vue-sonner'
import {
  CalendarClockIcon,
  ChartColumnIcon,
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  EyeIcon,
  MessageSquareTextIcon,
  MoreVerticalIcon,
  PencilIcon,
  SparklesIcon,
  Trash2Icon,
  UsersIcon,
} from '@lucide/vue'
import type { Invitation } from '@/api/types'
import { formatDate, formatNumber } from '@/lib/format'
import { invitationTitle } from '@/lib/invitation'
import { INVITATION_STATUS_LABELS, PLAN_LABELS } from '@/lib/labels'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'

const props = defineProps<{ invitation: Invitation }>()
const emit = defineEmits<{ delete: [invitation: Invitation] }>()

const title = computed(() => invitationTitle(props.invitation))
const publicUrl = computed(() => `${window.location.origin}/u/${props.invitation.slug}`)
const statusLabel = computed(() => INVITATION_STATUS_LABELS[props.invitation.status])
const planLabel = computed(() => PLAN_LABELS[props.invitation.plan])

const { copy, copied, isSupported } = useClipboard({
  source: publicUrl,
  legacy: true,
  copiedDuring: 2000,
})

async function copyLink() {
  if (!isSupported.value) {
    toast.error('Browser ini tidak mengizinkan salin otomatis. Salin tautan dari kolom di atas.')
    return
  }
  await copy()
  if (copied.value) toast.success('Tautan undangan disalin')
  else toast.error('Gagal menyalin tautan. Salin manual dari kolom tautan.')
}

/** Tapping the field selects the whole URL so it can be copied by hand. */
function selectLink(event: FocusEvent) {
  const input = event.target
  if (input instanceof HTMLInputElement) input.select()
}
</script>

<template>
  <Card class="h-full">
    <CardHeader>
      <CardTitle class="min-w-0 truncate">{{ title }}</CardTitle>
      <CardAction>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button variant="ghost" size="icon-sm" :aria-label="`Menu ${title}`">
              <MoreVerticalIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" class="w-52">
            <DropdownMenuItem as-child>
              <RouterLink :to="{ name: 'invitation-guests', params: { id: invitation.id } }">
                <UsersIcon aria-hidden="true" />
                Tamu
              </RouterLink>
            </DropdownMenuItem>
            <DropdownMenuItem as-child>
              <RouterLink :to="{ name: 'invitation-rsvps', params: { id: invitation.id } }">
                <MessageSquareTextIcon aria-hidden="true" />
                RSVP &amp; Ucapan
              </RouterLink>
            </DropdownMenuItem>
            <DropdownMenuItem as-child>
              <RouterLink :to="{ name: 'invitation-stats', params: { id: invitation.id } }">
                <ChartColumnIcon aria-hidden="true" />
                Statistik
              </RouterLink>
            </DropdownMenuItem>
            <DropdownMenuItem as-child>
              <RouterLink :to="{ name: 'invitation-upgrade', params: { id: invitation.id } }">
                <SparklesIcon aria-hidden="true" />
                Upgrade
              </RouterLink>
            </DropdownMenuItem>
            <DropdownMenuItem v-if="invitation.status === 'published'" as-child>
              <a :href="publicUrl" target="_blank" rel="noopener">
                <ExternalLinkIcon aria-hidden="true" />
                Lihat undangan
              </a>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" @select="emit('delete', invitation)">
              <Trash2Icon aria-hidden="true" />
              Hapus
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardAction>
    </CardHeader>

    <CardContent class="flex flex-col gap-4">
      <div class="flex flex-wrap gap-2">
        <Badge :variant="statusLabel.variant" :class="statusLabel.class">
          {{ statusLabel.label }}
        </Badge>
        <Badge :variant="planLabel.variant" :class="planLabel.class">{{ planLabel.label }}</Badge>
      </div>

      <InputGroup>
        <InputGroupInput
          :model-value="publicUrl"
          readonly
          aria-label="Tautan undangan publik"
          class="text-xs"
          @focus="selectLink"
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            :aria-label="copied ? 'Tautan tersalin' : 'Salin tautan undangan'"
            @click="copyLink"
          >
            <CheckIcon v-if="copied" class="text-success" />
            <CopyIcon v-else />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>

      <dl class="flex flex-col gap-1 text-xs text-muted-foreground">
        <div class="flex items-center gap-1.5">
          <EyeIcon class="size-3.5 shrink-0" aria-hidden="true" />
          <dt class="sr-only">Jumlah dilihat</dt>
          <dd>{{ formatNumber(invitation.view_count) }} kali dilihat</dd>
        </div>
        <div class="flex items-center gap-1.5">
          <CalendarClockIcon class="size-3.5 shrink-0" aria-hidden="true" />
          <dt class="sr-only">Masa aktif</dt>
          <dd>Aktif sampai {{ formatDate(invitation.plan_expires_at) }}</dd>
        </div>
      </dl>
    </CardContent>

    <CardFooter class="mt-auto">
      <Button variant="outline" class="w-full" as-child>
        <RouterLink :to="{ name: 'invitation-edit', params: { id: invitation.id } }">
          <PencilIcon data-icon="inline-start" />
          Edit undangan
        </RouterLink>
      </Button>
    </CardFooter>
  </Card>
</template>
