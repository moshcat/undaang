<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { api, unwrap } from '@/api/client'
import { toUserMessage } from '@/api/errors'
import type { Theme } from '@/api/types'
import { useAuthStore } from '@/stores/auth'
import LandingFooter from '@/components/landing/LandingFooter.vue'
import LandingHero from '@/components/landing/LandingHero.vue'
import LandingNavbar from '@/components/landing/LandingNavbar.vue'
import LandingFeatures from '@/components/landing/LandingFeatures.vue'
import PricingSection from '@/components/landing/PricingSection.vue'
import FaqSection from '@/components/landing/FaqSection.vue'
import ThemeGallery from '@/components/landing/ThemeGallery.vue'

const auth = useAuthStore()

const themes = ref<Theme[]>([])
const loading = shallowRef(true)
const error = shallowRef<string | null>(null)

const router = useRouter()
const ctaTo = computed(() => (auth.isLoggedIn ? router.resolve({ name: auth.homeRoute }).path : '/register'))

async function loadThemes() {
  loading.value = true
  error.value = null
  try {
    const { data } = await unwrap(api.GET('/api/v1/themes'))
    themes.value = data
  } catch (err) {
    error.value = toUserMessage(err)
  } finally {
    loading.value = false
  }
}

onMounted(loadThemes)
</script>

<template>
  <div class="min-h-svh bg-background">
    <LandingNavbar :cta-to="ctaTo" :is-logged-in="auth.isLoggedIn" />

    <main>
      <LandingHero :cta-to="ctaTo" />
      <LandingFeatures />
      <ThemeGallery :themes="themes" :loading="loading" :error="error" @retry="loadThemes" />
      <PricingSection :cta-to="ctaTo" />
      <FaqSection />
    </main>

    <LandingFooter :cta-to="ctaTo" :is-logged-in="auth.isLoggedIn" />
  </div>
</template>
