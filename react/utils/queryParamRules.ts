export interface QueryParamRule {
  /** Exact query param name, e.g. `utm_source`. */
  key: string
  /** Expected value, compared case-insensitively. Absent: any non-empty value. */
  value?: string
}

type RuntimeQuery = Record<string, unknown> | undefined

function toValues(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((item): item is string => typeof item === 'string')
  }

  return typeof raw === 'string' ? [raw] : []
}

function ruleMatches(query: Record<string, unknown>, rule: QueryParamRule) {
  const key = rule?.key?.trim()

  if (!key) {
    return false
  }

  const expected = rule.value?.trim().toLowerCase()
  const values = toValues(query[key])
    .map((value) => value.trim())
    .filter(Boolean)

  if (!expected) {
    return values.length > 0
  }

  return values.some((value) => value.toLowerCase() === expected)
}

/**
 * True when any rule matches the page query (rules are ORed).
 * A rule matches when its `key` is present with a non-empty value and,
 * if `value` is set, one of the occurrences equals it (case-insensitive).
 */
export function matchesQueryParamRules(
  query: RuntimeQuery,
  rules: QueryParamRule[] | undefined
): boolean {
  if (!query || !Array.isArray(rules) || rules.length === 0) {
    return false
  }

  return rules.some((rule) => ruleMatches(query, rule))
}
