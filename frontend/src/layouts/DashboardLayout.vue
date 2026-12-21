<script setup lang="ts">
import { computed } from 'vue'
import { MailIcon, PlusCircleIcon, ReceiptIcon, ShieldIcon, UserIcon } from '@lucide/vue'
import DashboardShell from '@/components/dashboard/DashboardShell.vue'
import type { NavAction, NavItem } from '@/components/dashboard/types'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()

const nav = computed<NavItem[]>(() => [
  { title: 'Undangan Saya', to: '/app/invitations', icon: MailIcon },
  { title: 'Riwayat Transaksi', to: '/app/orders', icon: ReceiptIcon },
  { title: 'Profil', to: '/app/profile', icon: UserIcon },
  ...(auth.isAdmin ? [{ title: 'Panel Admin', to: '/admin/stats', icon: ShieldIcon }] : []),
])

// InvitationsView opens the "Buat Undangan Baru" dialog when ?new=1 is present (T-04).
const action: NavAction = {
  title: 'Undangan Baru',
  to: '/app/invitations?new=1',
  icon: PlusCircleIcon,
}
</script>

<template>
  <DashboardShell :nav="nav" :action="action" area="app" />
</template>
