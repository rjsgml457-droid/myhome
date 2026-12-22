import { useState } from 'react'
import { errorText } from './api'

// 보내는 동안 두 번 눌리지 않게 막고, 실패하면 이유를 보여 준다.
export function useSubmit(action) {
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  async function onSubmit(event) {
    event.preventDefault()
    if (sending) return
    setSending(true)
    setError('')
    try {
      await action()
    } catch (e) {
      setError(errorText(e))
    } finally {
      setSending(false)
    }
  }

  return { sending, error, onSubmit }
}
