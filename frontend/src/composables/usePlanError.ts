import { useRoute, useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import { ApiError, toUserMessage } from '@/api/errors'

/**
 * Turns a 402 PLAN_LIMIT from any editor action into a toast with an "Upgrade" action.
 * Returns `true` when it handled the error, so the caller can fall back to a generic toast.
 *
 *   const { handlePlanError } = usePlanError()
 *   catch (err) { if (!handlePlanError(err)) toast.error(toUserMessage(err)) }
 *
 * `invitationId` is optional: inside the editor the id comes from the current route.
 */
export function usePlanError() {
  const route = useRoute()
  const router = useRouter()

  function handlePlanError(err: unknown, invitationId?: string): boolean {
    if (!(err instanceof ApiError) || err.code !== 'PLAN_LIMIT') return false

    const id = invitationId ?? (typeof route.params.id === 'string' ? route.params.id : '')
    toast.error(toUserMessage(err), {
      duration: 8000,
      action: id
        ? {
            label: 'Upgrade',
            onClick: () => void router.push({ name: 'invitation-upgrade', params: { id } }),
          }
        : undefined,
    })
    return true
  }

  return { handlePlanError }
}
