// Fallback for the explore and general subagents:
// prefer opencode/hy4-flash-free#high, switch to opencode-go/hy4-flash#high
// when the free model is unavailable or hits its free usage/quota limit.
const FREE = { providerID: "opencode", id: "hy4-flash-free", variant: "high" }
const PAID = { providerID: "opencode-go", id: "hy4-flash", variant: "high" }
const AGENTS = new Set(["explore", "general"])

function isFree(model) {
  return model?.providerID === FREE.providerID && model?.id === FREE.id
}

function isAvailabilityError(error) {
  if ([401, 403, 404, 429, 500, 502, 503, 504].includes(error?.status)) return true
  const text = `${error?.type ?? ""} ${error?.message ?? ""}`.toLowerCase()
  return /free usage|free message|quota|rate.?limit|too many requests|not available|unavailable|unauthorized|forbidden|not found|limit reached|insufficient|subscribe|connect a provider/.test(
    text,
  )
}

export default {
  id: "subagent-free-fallback",
  async setup(ctx) {
    let usePaid = false

    await ctx.agent.transform((editor) => {
      const model = usePaid
        ? { providerID: PAID.providerID, id: PAID.id, variant: PAID.variant }
        : { providerID: FREE.providerID, id: FREE.id, variant: FREE.variant }
      for (const id of AGENTS) {
        editor.update(id, (agent) => {
          agent.model = model
        })
      }
    })

    const refreshCatalog = async () => {
      const result = await ctx.model.list()
      const models = Array.isArray(result) ? result : result?.data ?? []
      const hasFree = models.some(isFree)
      const hasPaid = models.some(
        (m) => m.providerID === PAID.providerID && m.id === PAID.id,
      )
      const next = !hasFree && hasPaid
      if (next !== usePaid) {
        usePaid = next
        await ctx.agent.reload()
      }
    }

    await refreshCatalog()

    const controller = new AbortController()
    void (async () => {
      for await (const event of ctx.event.subscribe({
        types: [
          "model.updated",
          "provider.updated",
          "credential.updated",
          "config.updated",
        ],
        signal: controller.signal,
      })) {
        await refreshCatalog().catch((err) =>
          console.error("[subagent-free-fallback] catalog refresh failed", err),
        )
      }
    })()

    await ctx.session.hook("retry", async (event) => {
      if (!AGENTS.has(event.agent) || !isFree(event.model)) return
      if (event.kind && event.kind !== "primary") return
      if (!isAvailabilityError(event.error)) return
      try {
        await ctx.session.switchModel({
          sessionID: event.sessionID,
          model: {
            providerID: PAID.providerID,
            id: PAID.id,
            variant: PAID.variant,
          },
        })
        event.decision = { retry: true, delay: 0 }
      } catch (err) {
        console.error("[subagent-free-fallback] paid fallback failed", err)
      }
    })

    return () => controller.abort()
  },
}
