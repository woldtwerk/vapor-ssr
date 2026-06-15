import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const rootDir = path.resolve(__dirname, '..')

const INPUT_HTML = path.join(rootDir, 'index.html')
const OUTPUT_HTML = path.join(rootDir, 'index-ssr.html')
const COMPONENT_FILE = path.join(rootDir, 'src/components/hello-world.vue')

const TAG_NAME = 'hello-world'
const EXTERNAL_SHADOW_STYLESHEETS = ['/foo.css']

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function extractFirstStyleBlock(vueSfcSource) {
  const match = vueSfcSource.match(/<style[^>]*>([\s\S]*?)<\/style>/i)
  return match ? match[1].trim() : ''
}

function findTagEndIndex(source, startIndex) {
  let inSingle = false
  let inDouble = false

  for (let i = startIndex; i < source.length; i += 1) {
    const ch = source[i]
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle
      continue
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble
      continue
    }
    if (ch === '>' && !inSingle && !inDouble) {
      return i
    }
  }

  return -1
}

function findElementRange(source, tagName, startIndex) {
  const openTagStart = source.indexOf(`<${tagName}`, startIndex)
  if (openTagStart === -1) {
    return null
  }

  const openTagEnd = findTagEndIndex(source, openTagStart)
  if (openTagEnd === -1) {
    return null
  }

  let depth = 1
  let cursor = openTagEnd + 1

  while (cursor < source.length) {
    const nextOpen = source.indexOf(`<${tagName}`, cursor)
    const nextClose = source.indexOf(`</${tagName}>`, cursor)

    if (nextClose === -1) {
      return null
    }

    if (nextOpen !== -1 && nextOpen < nextClose) {
      depth += 1
      const nestedOpenEnd = findTagEndIndex(source, nextOpen)
      if (nestedOpenEnd === -1) {
        return null
      }
      cursor = nestedOpenEnd + 1
      continue
    }

    depth -= 1
    if (depth === 0) {
      return {
        openTagStart,
        openTagEnd,
        closeTagStart: nextClose,
        closeTagEnd: nextClose + `</${tagName}>`.length,
      }
    }

    cursor = nextClose + `</${tagName}>`.length
  }

  return null
}

function getAttributeFromTag(openTagSource, attrName) {
  const quoted = new RegExp(`\\b${attrName}\\s*=\\s*([\"'])(.*?)\\1`, 'i')
  const quotedMatch = openTagSource.match(quoted)
  if (quotedMatch) {
    return quotedMatch[2]
  }

  const bare = new RegExp(`\\b${attrName}\\s*=\\s*([^\\s>]+)`, 'i')
  const bareMatch = openTagSource.match(bare)
  return bareMatch ? bareMatch[1] : ''
}

function renderShadowTemplate({ msg, inlineStyle, externalStylesheets }) {
  const safeMsg = escapeHtml(msg || '')
  const styleTag = inlineStyle ? `<style>${inlineStyle}</style>` : ''
  const links = externalStylesheets
    .map((href) => `<link rel="stylesheet" href="${escapeHtml(href)}">`)
    .join('')

  return `<template shadowrootmode="open"><section id="center"><h1>${safeMsg}</h1><button type="button" class="counter"> Count is 0</button><h2>Default slot</h2><slot></slot><h3>Named slot</h3><slot name="named"></slot></section>${styleTag}${links}</template>`
}

function injectDeclarativeShadow(sourceHtml, options) {
  function transformSegment(segment) {
    let output = ''
    let cursor = 0

    while (cursor < segment.length) {
      const range = findElementRange(segment, TAG_NAME, cursor)
      if (!range) {
        output += segment.slice(cursor)
        break
      }

      output += segment.slice(cursor, range.openTagStart)

      const openTag = segment.slice(range.openTagStart, range.openTagEnd + 1)
      const rawInnerHtml = segment.slice(range.openTagEnd + 1, range.closeTagStart)
      const innerHtml = transformSegment(rawInnerHtml)
      const hasOwnDeclarativeShadow = /^\s*<template\s+shadowrootmode\s*=\s*["']open["']/i.test(rawInnerHtml)

      if (hasOwnDeclarativeShadow) {
        output += `${openTag}${innerHtml}</${TAG_NAME}>`
      } else {
        const msg = getAttributeFromTag(openTag, 'msg')
        const template = renderShadowTemplate({
          msg,
          inlineStyle: options.inlineStyle,
          externalStylesheets: options.externalStylesheets,
        })
        output += `${openTag}${template}${innerHtml}</${TAG_NAME}>`
      }

      cursor = range.closeTagEnd
    }

    return output
  }

  return transformSegment(sourceHtml)
}

async function run() {
  const [htmlSource, componentSource] = await Promise.all([
    fs.readFile(INPUT_HTML, 'utf8'),
    fs.readFile(COMPONENT_FILE, 'utf8'),
  ])

  const inlineStyle = extractFirstStyleBlock(componentSource)

  const rendered = injectDeclarativeShadow(htmlSource, {
    inlineStyle,
    externalStylesheets: EXTERNAL_SHADOW_STYLESHEETS,
  })

  await fs.writeFile(OUTPUT_HTML, rendered, 'utf8')

  console.log(`Wrote ${path.relative(rootDir, OUTPUT_HTML)}`)
}

run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
