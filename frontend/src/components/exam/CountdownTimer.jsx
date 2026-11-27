import { useEffect, useState } from 'react'
import { Clock } from 'lucide-react'

export default function CountdownTimer({ initialSeconds, onExpire }) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds)

  useEffect(() => {
    setSecondsLeft(initialSeconds)
  }, [initialSeconds])

  useEffect(() => {
    if (secondsLeft <= 0) {
      onExpire()
      return
    }
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [secondsLeft <= 0])

  const hrs = Math.floor(secondsLeft / 3600)
  const mins = Math.floor((secondsLeft % 3600) / 60)
  const secs = secondsLeft % 60
  const pad = (n) => String(n).padStart(2, '0')
  const isLow = secondsLeft <= 300

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-sm font-semibold ${
        isLow
          ? 'border-red-300 bg-red-50 text-red-700'
          : 'border-slate-300 bg-slate-50 text-slate-800'
      }`}
    >
      <Clock className="h-4 w-4" />
      <span>
        {hrs > 0 ? `${pad(hrs)}:` : ''}
        {pad(mins)}:{pad(secs)}
      </span>
    </div>
  )
}
