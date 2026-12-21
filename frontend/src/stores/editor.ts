import type { Invitation, UpdateInvitationBody } from '@/api/types'
import { computed, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { api, unwrap } from '@/api/client'

/** Theme choices shown in the preview before they are saved, including themes above the plan. */
export type ThemePreview = { themeId: string; primaryColor: string }

/**
 * The invitation being edited, shared by the header, every tab and the preview.
 * Tabs call `save` with only their own section; the server response replaces the local copy.
 */
export const useEditorStore = defineStore('editor', () => {
  const invitation = shallowRef<Invitation | null>(null)
  const loading = shallowRef(false)
  const saving = shallowRef(false)
  const publishing = shallowRef(false)
  const error = shallowRef<unknown>(null)
  /**
   * Set by a tab as soon as its form differs from the saved invitation, and cleared after a
   * successful save. The editor uses it to warn before leaving a tab or the page.
   */
  const dirty = shallowRef(false)
  const themePreview = shallowRef<ThemePreview | null>(null)

  /** A suspended invitation can still be opened, but nothing may be changed. */
  const readOnly = computed(() => invitation.value?.status === 'suspended')

  // Only the newest load may write state, so switching ids quickly cannot mix the two.
  let loadTicket = 0

  async function load(id: string) {
    const ticket = ++loadTicket
    loading.value = true
    error.value = null

    try {
      const { data } = await unwrap(
        api.GET('/api/v1/invitations/{id}', { params: { path: { id } } }),
      )
      if (ticket !== loadTicket) return
      invitation.value = data
      dirty.value = false
    } catch (err) {
      if (ticket !== loadTicket) return
      invitation.value = null
      error.value = err
    } finally {
      if (ticket === loadTicket) loading.value = false
    }
  }

  /** Rejects on failure so the calling tab can show its own error, including 402. */
  async function save(patch: UpdateInvitationBody) {
    if (!invitation.value) throw new Error('Belum ada undangan yang dimuat.')
    saving.value = true
    try {
      const { data } = await unwrap(
        api.PUT('/api/v1/invitations/{id}', {
          params: { path: { id: invitation.value.id } },
          body: patch,
        }),
      )
      invitation.value = data
      dirty.value = false
      return data
    } finally {
      saving.value = false
    }
  }

  function setThemePreview(value: ThemePreview | null) {
    themePreview.value = value
  }

  function setDirty(value: boolean) {
    dirty.value = value
  }

  /** Rejects on failure: 422 carries `details.missing`, 402 needs an upgrade prompt. */
  async function publish(published: boolean) {
    if (!invitation.value) throw new Error('Belum ada undangan yang dimuat.')
    publishing.value = true
    try {
      const { data } = await unwrap(
        api.PATCH('/api/v1/invitations/{id}/publish', {
          params: { path: { id: invitation.value.id } },
          body: { published },
        }),
      )
      invitation.value = data
      return data
    } finally {
      publishing.value = false
    }
  }

  return {
    invitation,
    loading,
    saving,
    publishing,
    error,
    dirty,
    themePreview,
    readOnly,
    load,
    save,
    publish,
    setDirty,
    setThemePreview,
  }
})
