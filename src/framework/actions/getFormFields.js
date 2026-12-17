export default function getFormFields(form) {
  const fields = new Map()

  for (const [name, value] of form) {
    const previous = fields.get(name)

    if (previous === undefined) {
      fields.set(name, value)
    } else if (Array.isArray(previous)) {
      previous.push(value)
    } else {
      fields.set(name, [previous, value])
    }
  }

  return Object.fromEntries(fields)
}
