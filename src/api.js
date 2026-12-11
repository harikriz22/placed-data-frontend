import { useEffect, useState } from 'react'

export async function getJSON(url) {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`Request failed (${r.status})`)
  return r.json()
}

// Small fetch hook: { data, error } for a GET endpoint.
export function useApi(url) {
  const [state, setState] = useState({ data: null, error: null })
  useEffect(() => {
    let live = true
    getJSON(url)
      .then((data) => live && setState({ data, error: null }))
      .catch((error) => live && setState({ data: null, error }))
    return () => { live = false }
  }, [url])
  return state
}

// Write request with Django's CSRF token (cookie set by /api/staff/me/). body: object (sent as JSON) or FormData.
export function send(method, url, body) {
  const headers = { 'X-CSRFToken': document.cookie.match(/(?:^|; )csrftoken=([^;]+)/)?.[1] || '' }
  if (body !== undefined && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(body)
  }
  return fetch(url, { method, headers, body })
}
