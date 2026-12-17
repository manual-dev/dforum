import { Parser } from 'acorn'
import jsx from 'acorn-jsx'

const ViewParser = Parser.extend(jsx())

export function prepareView(source) {
  const tree = ViewParser.parse(source, {
    ecmaVersion: 'latest',
    sourceType: 'module'
  })

  const imports = tree.body.filter(
    (node) => node.type === 'ImportDeclaration'
  )

  const declarations = new Map()
  const handlers = new Set()

  for (const node of tree.body) {
    const declaration =
      node.type === 'ExportNamedDeclaration' ? node.declaration : node

    if (
      declaration?.type === 'FunctionDeclaration' &&
      declaration.id
    ) {
      declarations.set(declaration.id.name, declaration)
    }

    if (declaration?.type === 'VariableDeclaration') {
      for (const variable of declaration.declarations) {
        if (variable.id.type === 'Identifier') {
          declarations.set(variable.id.name, declaration)
        }
      }
    }
  }

  walk(tree, (node) => {
    if (
      node.type === 'JSXAttribute' &&
      node.name.type === 'JSXIdentifier' &&
      node.name.name.startsWith('on') &&
      node.value?.type === 'JSXExpressionContainer' &&
      node.value.expression.type === 'Identifier'
    ) {
      handlers.add(node.value.expression.name)
    }
  })

  const handlerNames = [...handlers]
  const importedLocals = imports.flatMap((node) =>
    node.specifiers.map(({ local }) => local.name)
  )

  const referencedInHandlers = new Set()
  const browserDeclarations = new Map()
  const pending = [...handlers]

  while (pending.length) {
    const declarationName = pending.pop()
    const declaration = declarations.get(declarationName)

    if (!declaration || browserDeclarations.has(declarationName)) {
      continue
    }

    browserDeclarations.set(declarationName, declaration)
    walk(declaration, (node) => {
      if (node.type === 'Identifier') {
        referencedInHandlers.add(node.name)

        if (declarations.has(node.name)) {
          pending.push(node.name)
        }
      }
    })
  }

  const handlerRanges = [...browserDeclarations.values()].map(
    ({ start, end }) => [start, end]
  )

  const browserImports = imports
    .filter((node) =>
      node.specifiers.some(
        ({ local }) =>
          referencedInHandlers.has(local.name) ||
          handlers.has(local.name)
      )
    )
    .map((node) => source.slice(node.start, node.end))

  const browserSource = [
    ...browserImports,
    ...browserDeclarations
      .values()
      .map(({ start, end }) => source.slice(start, end)),
    `export { ${handlerNames.join(', ')} }`
  ].join('\n')

  const serverImports = imports.map((node) => {
    const browserOnly = node.specifiers.filter(
      ({ local }) =>
        importedLocals.includes(local.name) &&
        referencedInHandlers.has(local.name) &&
        !isUsedOutsideHandlers(tree, local.name, handlerRanges)
    )

    const serverHandlers = node.specifiers.filter(({ local }) =>
      handlers.has(local.name)
    )

    const removed = new Set([...browserOnly, ...serverHandlers])
    const retained = node.specifiers.filter(
      (specifier) => !removed.has(specifier)
    )

    if (removed.size === 0) {
      return null
    }

    const stubs = serverHandlers.map(
      ({ local }) => `function ${local.name}() {}`
    )

    const replacement = retained.length
      ? `${formatImport(node, retained)}\n${stubs.join('\n')}`
      : stubs.join('\n')

    return { start: node.start, end: node.end, replacement }
  })

  const edits = serverImports
    .filter(Boolean)
    .sort((a, b) => b.start - a.start)

  let serverSource = source

  for (const edit of edits) {
    serverSource =
      serverSource.slice(0, edit.start) +
      edit.replacement +
      serverSource.slice(edit.end)
  }

  return { serverSource, browserSource, handlers: handlerNames }
}

function formatImport(node, specifiers) {
  const defaultImport = specifiers.find(
    ({ type }) => type === 'ImportDefaultSpecifier'
  )

  const namespaceImport = specifiers.find(
    ({ type }) => type === 'ImportNamespaceSpecifier'
  )

  const namedImports = specifiers.filter(
    ({ type }) => type === 'ImportSpecifier'
  )

  const parts = []

  if (defaultImport) {
    parts.push(defaultImport.local.name)
  }

  if (namespaceImport) {
    parts.push(`* as ${namespaceImport.local.name}`)
  }

  if (namedImports.length) {
    parts.push(
      `{ ${namedImports
        .map(({ imported, local }) =>
          imported.name === local.name
            ? imported.name
            : `${imported.name} as ${local.name}`
        )
        .join(', ')} }`
    )
  }

  return `import ${parts.join(', ')} from ${JSON.stringify(node.source.value)}`
}

function isUsedOutsideHandlers(tree, name, ranges) {
  let used = false

  walk(tree, (node) => {
    if (node.type !== 'Identifier' || node.name !== name) {
      return
    }

    if (
      !ranges.some(
        ([start, end]) => node.start >= start && node.end <= end
      )
    ) {
      used = true
    }
  })

  return used
}

function walk(node, visit) {
  if (!node || typeof node !== 'object') {
    return
  }

  if (typeof node.type === 'string') {
    visit(node)
  }

  if (node.type === 'ImportDeclaration') {
    return
  }

  for (const value of Object.values(node)) {
    if (Array.isArray(value)) {
      for (const child of value) {
        walk(child, visit)
      }
    } else if (
      value &&
      typeof value === 'object' &&
      typeof value.type === 'string'
    ) {
      walk(value, visit)
    }
  }
}
