import type { ProjectId, StackGroup } from '../config/site'

export type Lang = 'tr' | 'en'

export interface Dictionary {
  meta: { title: string; description: string }
  nav: { about: string; experience: string; work: string; stack: string; contact: string; menu: string; close: string; switchTo: string; skip: string }
  hero: {
    eyebrow: string
    titleLines: string[]
    /** Index of the line set in the serif italic accent */
    accentLine: number
    /** Short introduction shown under the headline, after "{hello} {name}." */
    intro: string
    role: string
    location: string
    ctaWork: string
    ctaContact: string
    scroll: string
    status: string
    hello: string
  }
  about: {
    label: string
    lead: string
    leadAccent: string
    paragraphs: string[]
    languagesLabel: string
    languages: string[]
    facts: { k: string; v: string }[]
  }
  experience: {
    label: string
    title: string
    current: string
    /** Labels for the entry types used in journey[].type */
    /** Word used in a period for something still going on, e.g. "Devam ediyor". Ongoing work/company entries get the "current" badge. */
    ongoing: string
    types: { education: string; work: string; company: string; project: string }
    /** Your journey, oldest first. type must be education, work, company or project. */
    journey: { type: string; period: string; title: string; org: string; body: string }[]
    /** Shown under the current work entry */
    focusTitle: string
    focus: { title: string; body: string }[]
  }
  work: {
    label: string
    title: string
    hint: string
    github: string
    demo: string
    more: string
    moreBody: string
    items: Record<ProjectId, { name: string; kind: string; description: string }>
  }
  stack: {
    label: string
    title: string
    groups: Record<StackGroup, string>
  }
  contact: {
    label: string
    titleA: string
    titleB: string
    body: string
    cta: string
    copy: string
    copied: string
    email: string
    footer: string
    top: string
  }
}
