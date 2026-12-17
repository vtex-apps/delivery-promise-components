import { matchesQueryParamRules } from '../utils/queryParamRules'

describe('matchesQueryParamRules', () => {
  const google = [{ key: 'utm_source', value: 'google' }]

  it('matches an exact key/value pair', () => {
    expect(matchesQueryParamRules({ utm_source: 'google' }, google)).toBe(true)
  })

  it('compares values case-insensitively and trims them', () => {
    expect(matchesQueryParamRules({ utm_source: 'Google' }, google)).toBe(true)
    expect(matchesQueryParamRules({ utm_source: ' google ' }, google)).toBe(
      true
    )
    expect(
      matchesQueryParamRules({ utm_source: 'google' }, [
        { key: 'utm_source', value: ' GOOGLE ' },
      ])
    ).toBe(true)
  })

  it('does not match a different value', () => {
    expect(matchesQueryParamRules({ utm_source: 'facebook' }, google)).toBe(
      false
    )
  })

  it('compares keys exactly', () => {
    expect(matchesQueryParamRules({ UTM_SOURCE: 'google' }, google)).toBe(false)
  })

  it('matches any non-empty value when the rule has no value', () => {
    const rules = [{ key: 'utm_campaign' }]

    expect(matchesQueryParamRules({ utm_campaign: 'anything' }, rules)).toBe(
      true
    )
    expect(matchesQueryParamRules({ utm_campaign: '' }, rules)).toBe(false)
    expect(matchesQueryParamRules({ utm_campaign: '  ' }, rules)).toBe(false)
    expect(matchesQueryParamRules({}, rules)).toBe(false)
  })

  it('treats an empty rule value as "any value"', () => {
    expect(
      matchesQueryParamRules({ utm_campaign: 'x' }, [
        { key: 'utm_campaign', value: '' },
      ])
    ).toBe(true)
  })

  it('ORs the rules', () => {
    const rules = [
      { key: 'utm_source', value: 'google' },
      { key: 'utm_source', value: 'meta' },
    ]

    expect(matchesQueryParamRules({ utm_source: 'meta' }, rules)).toBe(true)
    expect(matchesQueryParamRules({ utm_source: 'tiktok' }, rules)).toBe(false)
  })

  it('matches when any occurrence of a repeated param matches', () => {
    expect(
      matchesQueryParamRules({ utm_source: ['newsletter', 'google'] }, google)
    ).toBe(true)
    expect(
      matchesQueryParamRules({ utm_source: ['newsletter', 'email'] }, google)
    ).toBe(false)
  })

  it('is off without rules or query', () => {
    expect(matchesQueryParamRules({ utm_source: 'google' }, undefined)).toBe(
      false
    )
    expect(matchesQueryParamRules({ utm_source: 'google' }, [])).toBe(false)
    expect(matchesQueryParamRules(undefined, google)).toBe(false)
  })

  it('ignores rules with an empty key and non-string values', () => {
    expect(
      matchesQueryParamRules({ '': 'google' }, [{ key: '  ', value: 'google' }])
    ).toBe(false)
    expect(matchesQueryParamRules({ utm_source: 42 }, google)).toBe(false)
  })
})
