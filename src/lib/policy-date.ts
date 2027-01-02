export function policyDate(lang: string) {
  return new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' })
    .format(new Date('2027-01-02T00:00:00Z'));
}
