<script setup lang="ts">
import { useClipboard } from '@vueuse/core'
import { toast } from 'vue-sonner'
import { CheckIcon, CopyIcon, GiftIcon } from '@lucide/vue'
import type { PublicInvitation } from '@/api/types'
import type { ThemeVariant } from '../themes'
import { mediaSrc } from '@/lib/media'
import { Button } from '@/components/ui/button'

const { accounts, qrisUrl, variant } = defineProps<{
  accounts: PublicInvitation['gift_accounts']
  qrisUrl: PublicInvitation['gift_qris_url']
  variant: ThemeVariant
}>()

const { copy, copied, text: copiedText } = useClipboard({ legacy: true })

async function copyAccount(accountNo: string, bank: string) {
  await copy(accountNo)
  toast.success(`Nomor rekening ${bank} disalin.`)
}
</script>

<template>
  <section v-if="accounts.length > 0 || qrisUrl" class="inv-section inv-gifts px-5 py-10">
    <div class="inv-head text-center">
      <p class="inv-eyebrow text-xs font-medium tracking-[0.2em] uppercase opacity-70">Tanda Kasih</p>
      <h2 class="inv-title mt-1 text-2xl font-semibold" :class="variant.heading">Amplop Digital</h2>
    </div>

    <figure
      v-if="qrisUrl"
      class="inv-card mt-6 flex flex-col items-center gap-3 rounded-2xl p-4"
      :class="variant.surface"
    >
      <img
        :src="mediaSrc(qrisUrl)"
        alt="Kode QRIS untuk tanda kasih"
        loading="lazy"
        class="w-full max-w-64 rounded-xl object-contain"
      />
      <figcaption class="text-center text-xs opacity-75">
        Pindai kode QRIS dengan aplikasi bank atau e-wallet.
      </figcaption>
    </figure>

    <div v-if="accounts.length > 0" class="mt-6 flex flex-col gap-3">
      <div
        v-for="(account, index) in accounts"
        :key="`${account.bank}-${account.account_no}-${index}`"
        class="inv-card flex items-center justify-between gap-3 rounded-2xl p-4"
        :class="variant.surface"
      >
        <div class="min-w-0">
          <div
            class="flex items-center gap-1.5 text-xs font-semibold uppercase"
            :class="variant.accentText"
          >
            <GiftIcon class="size-3.5" aria-hidden="true" />
            <span>{{ account.bank }}</span>
          </div>
          <p class="mt-1 font-mono text-base font-semibold tracking-wide">
            {{ account.account_no }}
          </p>
          <p class="mt-0.5 truncate text-xs opacity-75">a.n. {{ account.account_name }}</p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          class="shrink-0 text-foreground"
          @click="copyAccount(account.account_no, account.bank)"
        >
          <CheckIcon
            v-if="copied && copiedText === account.account_no"
            data-icon="inline-start"
            aria-hidden="true"
          />
          <CopyIcon v-else data-icon="inline-start" aria-hidden="true" />
          {{ copied && copiedText === account.account_no ? 'Tersalin' : 'Salin' }}
        </Button>
      </div>
    </div>
  </section>
</template>
