import { newSchemeId, uniqueSchemeName } from '../../domain/scheme/savedSchemes.js'
import { defaultSchemeName, setActiveScheme, snapshot } from '../../domain/scheme/session.js'

// Actions to save the scheme to the swatch book, or update the saved scheme it came from. Both can be undone.
export function schemeSaver({ session, update, scheme, roles, saved, setSaved, notify, onView }) {
  const active = saved.find(s => s.id === session.activeSchemeId)
  const view = { label: 'View', run: onView }

  const saveNew = () => {
    const name = uniqueSchemeName(defaultSchemeName(session, scheme), saved)
    const id = newSchemeId()
    const previous = session.activeSchemeId
    setSaved(old => [...old, { id, name, ...snapshot(session, scheme, roles) }])
    update(setActiveScheme, id)
    notify(`Saved to Schemes in your swatch book as ${name}`, () => {
      setSaved(old => old.filter(s => s.id !== id))
      update(setActiveScheme, previous)
    }, view)
  }

  const updateActive = () => {
    const before = active
    setSaved(old => old.map(s => s.id === before.id ? { ...s, ...snapshot(session, scheme, roles) } : s))
    notify(`${before.name} updated`, () => setSaved(old => old.map(s => s.id === before.id ? before : s)), view)
  }

  return { active, saveNew, updateActive }
}
